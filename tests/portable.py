"""Start a subpath server, install the app, then shut down the origin before playback."""
import functools
import hashlib
import http.server
import json
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def wait(page, expr):
    for _ in range(200):
        if page.evaluate(expr):
            return
        page.wait_for_timeout(100)
    raise AssertionError(expr)

with sync_playwright() as pw:
    engine = sys.argv[1] if len(sys.argv)>1 else "webkit"
    browser = (pw.chromium.launch(channel="msedge") if engine == "edge"
               else getattr(pw,engine).launch())
    page = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors = []
    page.on("pageerror",lambda err: errors.append(str(err)))
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory="build")) as origin:
        threading.Thread(target=origin.serve_forever,daemon=True).start()
        page.goto(f"http://127.0.0.1:{origin.server_port}/pages/")
        page.wait_for_selector("#deck")
        page.locator(".getApp").click()
        assert "Safari" in page.locator("#portablePanel").inner_text()
        page.locator("#portablePanel button").first.click()
        wait(page,"!!navigator.serviceWorker.controller")
        page.evaluate("start(0);beginQuiz();answer(db.run.options.findIndex(a=>!a[1]))")
        origin.shutdown()
    page.reload()
    page.wait_for_selector("#deck")
    assert page.evaluate("stats().n===1 && db.run.pick!=null")
    print("PASS offline restart and saved answer",flush=True)
    assert page.evaluate("""async()=>{
      const result=await fetch('bgm0.mp3',{headers:{Range:'bytes=0-2'}});
      return result.status===206 && (await result.blob()).size===3
    }""")
    sha=page.evaluate("""async()=>{
      const data=await (await fetch('audio/tip_4.mp3')).arrayBuffer();
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
    }""")
    assert sha == hashlib.sha256(Path("build/pages/audio/tip_4.mp3").read_bytes()).hexdigest()
    print("PASS offline clip digest and range playback requests",flush=True)
    for width in (320,375,390,430):
        page.set_viewport_size({"width":width,"height":844})
        for tab in ("home","special","settings","user","plan","exams","report","radio","skins","book","path"):
            assert page.evaluate("tab=>{go(tab);return document.documentElement.scrollWidth<=innerWidth}",tab),(width,tab)
    page.evaluate("part=3;go('write')")
    page.fill("#essay","My first draft.")
    page.reload()
    page.wait_for_selector("#deck")
    assert page.evaluate("s.drafts[3]==='My first draft.'")
    print("PASS layouts and offline draft",flush=True)
    page.evaluate("openLesson('listening','methods')")
    page.evaluate("""()=>{document.addEventListener('click',()=>document.querySelector('audio').play().catch(e=>console.error(e.message)),{once:true})}""")
    page.locator("h1").first.click()
    if engine=="webkit" and sys.platform=="win32":
        print("Windows WebKit uses a separate system media loader. Verify actual decoding on macOS.")
    else:
        wait(page,"document.querySelector('audio').currentTime>0")
        print("PASS playing cached audio",flush=True)
    assert not errors,errors
    browser.close()
