"""Demo boundary/save/locale regression. Imported full save is a regression fixture,
not evidence of earning campaign progress during this run. coach.py plays fresh.
"""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright, expect

out=Path(os.environ.get('CODESHIFT_QA_DIR','output/demo-20261010'));out.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CODESHIFT_QA_BASE','http://127.0.0.1:5173').rstrip('/')
key='codeshift-intro-demo-v1'
seed=Path(os.environ.get('CODESHIFT_FULL_SAVE','output/0.13.1-qa/ko-chosen-route-save.json'))
reports=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True)
 try:
  # Hold the title at first paint. Links already work, but buttons without
  # attached handlers must never advertise that they are ready for input.
  for device,query,lang,store in [
   ('ja-JP','','ja','japanese'),('ko-KR','','ko','koreana'),
   ('en-US','','en','english'),('zh-CN','','zh','schinese'),
   ('ko-KR','/?lang=zh','zh','schinese'),('zh-CN','/?lang=ja&lang=ko','ja','japanese')]:
   context=browser.new_context(locale=device,java_script_enabled=False)
   page=context.new_page()
   page.goto(base+query,wait_until='domcontentloaded')
   title=page.locator('.pc-title-screen')
   expect(page.locator('html')).to_have_attribute('lang',lang)
   expect(title).to_have_attribute('lang',lang)
   expect(title).to_have_attribute('aria-busy','true')
   headline,start,preparing={
    'ko':('카페가 곧 문을 열어요','새로 시작','게임 준비 중…'),
    'en':('The café opens soon','New game','Preparing the game…'),
    'ja':('もうすぐカフェが開店','はじめから','ゲームを準備中…'),
    'zh':('咖啡馆快开门了','新游戏','正在准备游戏…'),
   }[lang]
   expect(title.locator('.title-home-description')).to_contain_text(headline)
   expect(page.get_by_test_id('title-new')).to_have_text(start)
   expect(title.get_by_role('status')).to_have_text(preparing)
   for control in ['title-new','title-continue','title-settings']:
    expect(page.get_by_test_id(control)).to_be_disabled()
   preview='/about' if lang=='ko' else '/about/'+lang
   assert page.get_by_test_id('title-trailer').get_attribute('href')==preview+'#trailer-title'
   assert '?l='+store+'&' in page.get_by_test_id('title-steam').get_attribute('href')
   reports.append({'firstPaint':lang,'documentLanguage':lang,'browser':device,'url':query,'controlsWaiting':True,'linksLocalized':True})
   context.close()
  # A supported device language wins, even when traveling. Only unsupported
  # locales fall back to regional hints. A manual choice wins on the next visit.
  for region, edge_country, browser_locale, expected in [
   ('ko',None,'en-US','en'), ('ja',None,'zh-CN','zh'), ('en',None,'ko-KR','ko'), ('zh',None,'ja-JP','ja'),
   ('ko',None,'fr-FR','ko'), ('ja',None,'fr-FR','ja'), ('zh',None,'fr-FR','zh'), ('en',None,'fr-FR','en'),
   (None,'KR','fr-FR','ko'), (None,'JP','fr-FR','ja'), (None,'CN','fr-FR','zh'), (None,None,'fr-FR','en')
  ]:
   context=browser.new_context(locale=browser_locale,timezone_id='Europe/Paris',viewport={'width':1280,'height':720})
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   lookups=[]
   def reply_region(route):
    lookups.append('region')
    route.fulfill(json={'language':region})
   def reply_edge(route):
    lookups.append('edge')
    route.fulfill(content_type='text/plain',body='loc='+edge_country+'\n' if edge_country else '')
   page.route('**/api/locale',reply_region)
   page.route('**/cdn-cgi/trace',reply_edge)
   page.goto(base,wait_until='networkidle');expect(page.locator('html')).to_have_attribute('lang',expected)
   assert lookups==([] if browser_locale!='fr-FR' else ['region'] if region else ['region','edge']),lookups
   assert page.evaluate("localStorage.getItem('codeshift-language')") in (None,'auto')
   chosen='en' if expected!='en' else 'ja'
   page.get_by_test_id('title-settings').click();page.get_by_role('combobox',name='Language').select_option(chosen);page.keyboard.press('Escape')
   lookups.clear()
   page.reload(wait_until='networkidle');expect(page.locator('html')).to_have_attribute('lang',chosen)
   assert page.evaluate("localStorage.getItem('codeshift-language')")==chosen and not lookups
   assert not errors,errors
   reports.append({'mockRegionLanguage':region,'mockEdgeCountry':edge_country,'browser':browser_locale,'detected':expected,'manualChoiceSurvivesReload':True})
   context.close()

  # Neither leg of an ordinary slow fallback may spend the other's budget.
  # Settings must work while the second request is still outstanding.
  for manual in [False,True]:
   context=browser.new_context(locale='fr-FR',timezone_id='Europe/Paris',viewport={'width':1280,'height':720})
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.add_init_script("""(()=>{
    const request=window.fetch.bind(window)
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    window.fetch=async (input,init)=>{
      const path=new URL(input,location.href).pathname
      if(path==='/api/locale'){
        await delay(700)
        return Response.json({language:null})
      }
      if(path==='/cdn-cgi/trace'){
        window.edgeStarted=true
        init.signal.addEventListener('abort',()=>{window.edgeAborted=true},{once:true})
        if(MANUAL)await new Promise(resolve=>{window.answerEdge=resolve})
        else await delay(720)
        window.edgeAnswered=true
        return new Response('loc=CN\\n')
      }
      return request(input,init)
    }
   })()""".replace('MANUAL',json.dumps(manual)))
   page.goto(base,wait_until='domcontentloaded')
   page.wait_for_function('window.edgeStarted===true')
   expect(page.locator('.pc-title-screen')).to_have_attribute('aria-busy','false')
   expect(page.get_by_test_id('title-settings')).to_be_enabled()
   if manual:
    page.get_by_test_id('title-settings').click()
    page.get_by_role('combobox',name='Language').select_option('ja')
    assert page.evaluate('window.edgeAborted===true && !window.edgeAnswered')
    page.evaluate('window.answerEdge()')
   page.wait_for_function('window.edgeAnswered===true')
   expect(page.locator('html')).to_have_attribute('lang','ja' if manual else 'zh')
   choice=page.evaluate("localStorage.getItem('codeshift-language')")
   assert (choice=='ja' if manual else choice in (None,'auto')),choice
   assert not errors,errors
   reports.append({'delayedRegionalFallback':True,'manualDuringDetection':manual,'detected':'ja' if manual else 'zh'})
   context.close()

  context=browser.new_context(locale='en-US',viewport={'width':1366,'height':768},accept_downloads=True)
  page=context.new_page();page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base,wait_until='networkidle');page.get_by_test_id('title-settings').click();page.get_by_role('combobox',name='Language').select_option('en');page.keyboard.press('Escape')
  # Import through the real confirmation UI, preserving all earned full-game data.
  page.locator('.pc-title-screen').get_by_role('button',name='Settings',exact=True).click()
  page.locator('.save-tools input[type=file]').set_input_files(str(seed.resolve()))
  expect(page.locator('.save-confirm')).to_be_visible()
  page.get_by_role('button',name='Continue from this save',exact=True).click()
  page.locator('.pc-play').click();expect(page.get_by_test_id('demo-complete')).to_be_visible()
  before=page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',key)
  expected_seed=json.loads(seed.read_text(encoding='utf-8'))
  # Older saves predate the optional post-release studio. Check every field,
  # including a populated studio on a current save or its null legacy default.
  expected_career={**expected_seed['gameplay']['career']}
  expected_career.setdefault('studio',None)
  assert before['gameplay']['career']==expected_career
  page.get_by_test_id('demo-workspace').click()
  expect(page.locator('.pc-window[data-window=career]')).to_have_count(0)
  expect(page.get_by_test_id('opening-first-client')).to_have_count(0)
  page.screenshot(path=str(out/'demo-imported-full-save.png'),animations='disabled')
  page.get_by_test_id('taskbar-start').click()
  # The sample contract is available after OPEN. Importing a complete campaign
  # must never add other clients, the release workspace or any paid apps.
  apps=page.locator('.pc-start-apps')
  for title in ['Python Automation','SQL Database','Practice jobs']:
   expect(apps.get_by_role('button',name=title,exact=True)).to_have_count(0)
  apps.get_by_role('button',name='Contracts',exact=True).click()
  expect(page.get_by_test_id('career-job-bakery-price')).to_be_visible()
  expect(page.locator('[data-testid^="career-job-"]')).to_have_count(1)
  for name in ['career-job-library-loans','career-map-button','career-release-button','career-tools-button','studio-start','studio-editor']:
   expect(page.get_by_test_id(name)).to_have_count(0)
  # Full data must still be exportable; no save truncation on load/reload/export.
  page.get_by_test_id('taskbar-start').click()
  page.get_by_role('button',name='Settings',exact=True).click()
  with page.expect_download() as dl:
   page.get_by_role('button',name='Export backup',exact=True).click()
  backup=out/'demo-full-save-backup.json';dl.value.save_as(str(backup))
  exported=json.loads(backup.read_text(encoding='utf-8'))
  for field in ['career','lab','practice']:
   assert exported['gameplay'][field]==before['gameplay'][field],field
  assert not errors,errors
  reports.append({'fullSaveImportedThroughUI':True,'onlyBakeryContract':True,'fullSaveBackupPreserved':True,'pageErrors':errors})
  context.close()
  for path,lang in [('/about','ko'),('/about/en','en'),('/about/ja','ja'),('/about/zh','zh')]:
   page=browser.new_page(viewport={'width':1280,'height':720})
   page.goto(base+path,wait_until='networkidle')
   expect(page.locator('html')).to_have_attribute('lang',lang)
   cases=page.locator('#requests ol > li')
   assert cases.count()==4
   assert 'pricing.json' in cases.nth(3).inner_text()
   assert page.locator('link[rel=canonical]').get_attribute('href')=='https://code.yeolmaeapps.kr'+path
   assert page.locator('meta[name=description]').get_attribute('content')
   assert page.locator('meta[name="twitter:card"]').get_attribute('content')=='summary_large_image'
   data=json.loads(page.locator('script[type="application/ld+json"]').inner_text())
   assert data['@type']=='VideoGame' and data['isAccessibleForFree'] is True
   page.screenshot(path=str(out/f'demo-about-{lang}.png'),animations='disabled')
   reports.append({'aboutLanguage':lang,'threeChapters':True,'bakeryCase':True,'canonicalAndStructuredData':True})
   page.close()
 finally:browser.close()
(out/'demo-release-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(reports,ensure_ascii=False))
