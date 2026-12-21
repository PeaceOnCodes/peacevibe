from pathlib import Path
import base64, zipfile, re
dist=Path("dist")
def read(name):
    return (dist/name).read_text(encoding="utf8")
def data(name,mime):
    return "data:"+mime+";base64,"+base64.b64encode((dist/name).read_bytes()).decode("ascii")
html=read("index.html")
css=read("app.css")
for asset,mime in [("products.webp","image/webp"),("inter.woff2","font/woff2")]:
    assert "url("+asset+")" in css
    css=css.replace("url("+asset+")","url("+data(asset,mime)+")")
html=html.replace('<link rel="stylesheet" href="app.css" />','<style>'+css+'</style>')
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+read(m[1])+'</script>',html)
for license in ("Inter-LICENSE.txt","Lucide-LICENSE.txt"):
    html+="\n<!-- "+read(license)+" -->"
assert '<script src=' not in html and 'href="app.css"' not in html
Path("BorrowBoard-Premium.html").write_text(html,encoding="utf8")
files=[dist/n for n in ("index.html","app.js","app.css","model.js","workspace.js","icons.js","products.webp","inter.woff2","Inter-LICENSE.txt","Lucide-LICENSE.txt")]
files+=[Path(n) for n in ("README.md","AI_USAGE.md","DEMO.md","TEST_REPORT.md","test.cjs","browser-test.cjs","package.py","BorrowBoard-Premium.html")]
with zipfile.ZipFile("BorrowBoard-Premium.zip","w",zipfile.ZIP_DEFLATED) as archive:
    for file in files:
        archive.write(file)
with zipfile.ZipFile("BorrowBoard-Premium.zip") as archive:
    assert archive.testzip() is None
    assert all(archive.read(p.as_posix())==p.read_bytes() for p in files)
    print(len(files),"files verified")
