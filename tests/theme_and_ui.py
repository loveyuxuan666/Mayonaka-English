"""Run with python tests/theme_and_ui.py after building the APK."""
from pathlib import Path
from zipfile import ZipFile
from tempfile import TemporaryDirectory
from subprocess import run
from playwright.sync_api import sync_playwright
import os

root = Path(__file__).resolve().parents[1]
os.chdir(root)
out = root / "outputs"
with TemporaryDirectory(dir="tmp") as td:
    work = Path(td).resolve()
    run(["javac", "-encoding", "UTF-8", "-d", str(work),
         "android/SkinZip.java", "tests/SkinCheck.java"], check=True)
    with ZipFile(out / "Mayonaka-English.apk") as apk:
        for item in apk.namelist():
            if item.startswith("assets/") and item.endswith((".html", ".js", ".png", ".css")):
                apk.extract(item, work)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width":412,"height":862}, is_mobile=True, has_touch=True)
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("dialog",lambda d: d.accept())
        page.goto((root / "theme-maker.html").as_uri())
        page.set_input_files("#cover","app/mint.png")
        with page.expect_download() as download:
            page.click("#export")
        packed = work / "sample.zip"
        download.value.save_as(packed)
        run(["java","-cp",str(work),"me.mayonaka.cet.community.local.SkinCheck",
             str(packed),str(work/"skin")], check=True)
        assert (work/"skin/cover.png").read_bytes()==Path("app/mint.png").read_bytes()
        page.add_init_script("window.Night={music(){},sync(){throw Error('unexpected sync')}}")
        page.goto((work / "assets/index.html").as_uri())
        for name in ["album","skins","methods","path","home"]:
            page.evaluate("name=>go(name)",name)
            page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        page.click(".quizEntry")
        page.wait_for_selector(".pal.think")
        page.evaluate("document.getElementById('notice').style.display='none'")
        page.wait_for_timeout(300)
        page.screenshot(path=str(out/"Practice.png"))
        page.evaluate("answer(db.run.options.findIndex(x=>x[1]))")
        page.wait_for_selector(".pal.yes")
        page.evaluate("go('home'); start('V'); beginQuiz(); answer(db.run.options.findIndex(x=>!x[1]))")
        page.wait_for_selector(".pal.oops")
        page.evaluate("currentPaper=paperOutcome('42023121','careful','10101',[2,4]); go('reaction')")
        page.wait_for_selector(".scoreSheet .pal.yes")
        assert not errors,errors
        browser.close()
print("PASS editor ZIP, Java reader, covers, quiz, drills and exam feedback")
