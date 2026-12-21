"""Build web first. Run from repo root with python tests/stage_music.py [optional demo.zip]."""
import functools
import http.server
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
from zipfile import ZipFile, ZIP_DEFLATED
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with tempfile.TemporaryDirectory(dir="tmp") as tmp, sync_playwright() as pw:
    work = Path(tmp).resolve()
    demo = work / "demo.zip"
    browser = pw.chromium.launch(channel="msedge")
    page = browser.new_page(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(7500)
    ev = page.evaluate

    def wait(expr):
        for _ in range(80):
            if ev(expr):
                return
            page.wait_for_timeout(100)
        raise AssertionError((expr, errors, ev("document.body.innerText.slice(-180)")))

    page.goto(Path("theme-maker.html").resolve().as_uri())
    assert page.locator("#stage option").count() == 43
    page.fill("#name", "夜行双曲")
    page.set_input_files("#cover", "app/mint.png")
    music = []
    for i, name in enumerate(["夜班电车", "霓虹汽水"]):
        music.append(dict(name=name+".mp3", mimeType="audio/mpeg", buffer=Path(f"app/bgm{i}.mp3").read_bytes()))
    page.select_option("#stage", "43")
    page.set_input_files("#mp3", music)
    page.wait_for_selector("#songMsg:not(:empty)")
    assert ev("songs.size===0")
    page.select_option("#stage", "1")
    page.set_input_files("#mp3", music[0])
    page.wait_for_selector("#songs div")
    page.select_option("#stage", "2")
    page.set_input_files("#mp3", music[1])
    page.wait_for_selector("#songs div:nth-child(2)")
    page.click("#songs div:first-child button")
    wait("document.querySelector('#player').currentTime>0")
    page.click("#reuse")
    assert ev("songs.size===43")
    assert ev("document.documentElement.scrollWidth<=innerWidth")
    with page.expect_download() as event:
        page.click("#export")
    event.value.save_as(demo)
    with ZipFile(demo) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == {"theme.json", "cover.png", "stage01.mp3", "stage02.mp3"}
        mapping = json.loads(z.read("theme.json"))["music"]
        assert mapping["1"]["title"] == "夜班电车" and mapping["43"]["file"] == "stage02.mp3"
    if len(sys.argv) > 1:
        shutil.copyfile(demo, sys.argv[1])
    print("PASS maker playback, 43 levels, two files, overflow handling", flush=True)
    subprocess.run(["javac", "-encoding", "UTF-8", "-d", str(work), "android/SkinZip.java", "tests/SkinCheck.java"], check=True)
    def unpack(file):
        return subprocess.run(["java", "-cp", str(work), "me.mayonaka.cet.community.local.SkinCheck", str(file), str(work/"read")], capture_output=True).returncode
    assert unpack(demo) == 0
    assert (work/"read/stage02.mp3").read_bytes() == music[1]["buffer"]
    for name, data in [("stage44.mp3", music[0]["buffer"]), ("../stage01.mp3", music[0]["buffer"]),
                       ("stage01.mp3", b"hello"*100), ("stage01.mp3", b"ID3"+bytes(12*1024*1024))]:
        with ZipFile(work/"bad.zip", "w", ZIP_DEFLATED) as z:
            z.writestr("theme.json", "{}")
            z.writestr(name, data)
        assert unpack(work/"bad.zip") != 0, name
    print("PASS Android ZIP reader, invalid path, number, MP3 and size", flush=True)
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory="build/pages")) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        page.add_init_script("""window.players=[];
        window.Audio=class extends Audio{constructor(...args){super(...args);players.push(this)}}""")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.wait_for_selector("#deck")
        ev("go('skins')")
        with page.expect_file_chooser() as choose:
            page.click(".importSkin")
        choose.value.set_files(str(demo))
        wait("skin.preview?.name==='夜行双曲'")
        assert ev("Object.keys(skin.preview.songs).length===43")
        ev("useSkin()")
        page.reload()
        page.wait_for_selector("#deck")
        ev("theme(7);go('path')")
        page.click(".station.now button")
        wait("players.some(p=>p.src.startsWith('blob:')&&p.currentTime>0)")
        assert ev("trackName()==='夜班电车'&&page==='study'&&s.theme===7")
        ev("beginQuiz()")
        page.click("#stageMusic button")
        assert ev("!playing&&players.every(p=>p.paused)")
        page.click("#stageMusic button")
        ev("db.run.index=8;go('quiz')")
        assert ev("!canHear()&&players.every(p=>p.paused)")
        ev("db.run.index=9;go('quiz')")
        wait("players.some(p=>!p.paused)")
        ev("db.run.right=8;answer(0);next()")
        assert ev("page==='finish'&&trackName()==='夜班电车'")
        page.click('button[onclick="start(1)"]')
        wait("players.filter(p=>p.src.startsWith('blob:')&&p.currentTime>0).length===2")
        assert ev("trackName()==='霓虹汽水'&&players.filter(p=>!p.paused).length===1")
        ev("go('home');change(6);start(0)")
        assert ev("trackName()==='夜班电车'&&level===6")
        ev("start('V')")
        assert ev("!stageSong&&!playing&&players.every(p=>p.paused)")
        ev("go('skins');useSkin(true);start(0)")
        assert ev("stageSong===null&&trackNo()===0")
        ev("go('skins');previewSkin(skin.list[0].id);removeSkin();removeSkin()")
        assert ev("!skin.list.some(p=>p.custom)")
        assert not errors, errors
        server.shutdown()
    browser.close()
    print("PASS real web audio, persistence, CET4/6, quiz, listening, finish, next, drills, reset and remove")
