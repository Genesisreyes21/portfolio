"""Bake the procedural island into assets/world.glb. Usage: python3 tools/bake.py  (needs Python + `pip install playwright` and Chromium)."""
import base64,json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
avoid=[[-40,-35],[64,-58],[49,17],[44,45]]
srv=subprocess.Popen([sys.executable,'-m','http.server','8181'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print('console',m.text[:200]) if m.type in('error','warning') else None)
        pg.goto('http://localhost:8181/tools/bake.html');pg.wait_for_function('window.ready',timeout=60000)
        r=pg.evaluate(f'window.bake({json.dumps(avoid)})')
        open(os.path.join(root,'assets','world.glb'),'wb').write(base64.b64decode(r['glb']))
        print(json.dumps(r['info']));b.close()
finally:
    srv.kill()
print('wrote assets/world.glb',os.path.getsize(os.path.join(root,'assets','world.glb'))//1024,'KB')
