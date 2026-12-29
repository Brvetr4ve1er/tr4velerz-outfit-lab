from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
 errors=[]; failures=[]
 page.on('pageerror', lambda e: errors.append(str(e)))
 page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r: failures.append(str(r.status)+' '+r.url) if r.status>=400 else None)
 page.goto('http://127.0.0.1:8765/?test',wait_until='networkidle')
 page.wait_for_function('window.__lab?.ready || !document.getElementById("stageError").hidden',timeout=60000)
 page.wait_for_timeout(1500); page.screenshot(path='source/desktop-initial.png')
 print('ready',page.evaluate('window.__lab?.ready'),'errors',errors,'failed requests',failures,flush=True)
 if not page.evaluate('window.__lab?.ready'): raise Exception('3D load failed')
 def state():return page.evaluate('window.__lab.scene')
 def look():return page.evaluate('window.__lab.look')
 print('initial',state(),look(),flush=True)
 page.locator('[data-gear="coat"]').click();page.locator('[data-gear="denim"]').click()
 assert state()['visible']['coat'] and state()['visible']['denim'] and not state()['visible']['parka']
 page.locator('#next').click();page.wait_for_function('Math.abs(window.__lab.scene.angle - 60) <= 2', timeout=20000)
 page.locator('#stashBtn').click();assert page.locator('#stashDialog').is_visible();page.locator('#closeStash').click()
 page.locator('#saveLook').click();assert page.locator('#stashCount').inner_text()=='1'
 page.locator('[data-character="nour"]').click();page.wait_for_timeout(1000);page.screenshot(path='source/desktop-nour.png')
 page.locator('#motion').click();page.locator('#next').click();page.wait_for_function('window.__lab.scene.stepped && window.__lab.scene.angle === 60', timeout=20000)
 page.locator('#stashBtn').click();page.get_by_role('button',name='RESTORE').click();assert look()['character']=='idir' and look()['equipped']['outer']=='coat'
 page.locator('[data-character="tiziri"]').click();assert page.locator('#stageError').is_visible()
 page.locator('[data-character="idir"]').click();assert not page.locator('#stageError').is_visible()
 page.locator('#language').select_option('ar');assert page.locator('html').get_attribute('lang')=='ar'
 page.locator('#language').select_option('fr');assert 'VESTIAIRE' in page.locator('.gear-panel').inner_text()
 page.locator('#language').select_option('en')
 page.reload(wait_until='networkidle');page.wait_for_function('window.__lab?.ready');assert page.locator('#stashCount').inner_text()=='1'
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(700);page.screenshot(path='source/mobile.png',full_page=True)
 print('overflow',page.evaluate('document.documentElement.scrollWidth > innerWidth'),flush=True);assert not page.evaluate('document.documentElement.scrollWidth > innerWidth')
 print('final',errors,failures,flush=True);assert not errors and not failures
 b.close()
