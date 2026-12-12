from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
    b=p.chromium.launch()
    errs=[]
    for name,vp in (('d',{'width':1280,'height':800}),('m',{'width':390,'height':780})):
        for lang in ('en','ar','pt'):
            pg=b.new_page(viewport=vp); pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto('http://localhost:8765/?lang='+lang); pg.wait_for_timeout(900)
            ov=pg.evaluate('document.documentElement.scrollWidth>innerWidth')
            print(name,lang,'overflow',ov)
            pg.screenshot(path='/tmp/claude-0/-home-claude/3769e18c-8cf3-5398-9d2f-c65f2e5b8725/scratchpad/s_%s_%s.png'%(name,lang))
    print(errs)
