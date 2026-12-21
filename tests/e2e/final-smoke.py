from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json, os

base=os.environ.get('CODESHIFT_QA_BASE','http://127.0.0.1:5173').rstrip('/')
out=Path(os.environ.get('CODESHIFT_QA_DIR','output/pc-qa'));out.mkdir(parents=True,exist_ok=True);results=[];errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    try:
        for lang,route in [('ko','/about'),('en','/about/en'),('ja','/about/ja'),('zh','/about/zh')]:
            context=browser.new_context(viewport={'width':1440,'height':900})
            page=context.new_page();page.set_default_timeout(10000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            response=page.goto(base+route,wait_until='networkidle')
            assert response.status==200
            video=page.locator('video')
            poster=video.evaluate("""async v => {
                const img = new Image(); img.src = v.poster; await img.decode();
                return {width:img.naturalWidth,height:img.naturalHeight};
            }""")
            assert poster == {'width':1920,'height':1080},poster
            expected_poster='/media/localhost-hero-receipt.png'
            expected_image='https://code.yeolmaeapps.kr'+expected_poster
            assert video.get_attribute('poster')==expected_poster
            canonical='https://code.yeolmaeapps.kr'+route
            assert page.locator('link[rel="canonical"]').get_attribute('href')==canonical
            assert page.locator('meta[property="og:image"]').get_attribute('content')==expected_image
            assert page.locator('meta[name="twitter:image"]').get_attribute('content')==expected_image
            assert page.locator('meta[name="twitter:card"]').get_attribute('content')=='summary_large_image'
            assert video.locator('source').get_attribute('src') == f'/media/localhost-hero-{lang}.mp4'
            assert video.get_attribute('preload') == 'none' and video.get_attribute('autoplay') is None
            expect(video).to_have_accessible_name(page.locator('#trailer-title').inner_text())
            expect(page.locator('#trailer-title')).to_contain_text('Localhost Hero')
            expect(page.locator('#trailer-summary')).to_contain_text('4,503')
            expect(page.locator('#trailer-credit a')).to_have_attribute('href','/media/ATTRIBUTION.txt')
            expect(page.locator('#trailer-credit')).to_contain_text('Last Stop')
            credit=page.request.get(base+'/media/ATTRIBUTION.txt')
            assert credit.ok and '"Last Stop"' in credit.text() and 'ACE-Step v1.5 XL' in credit.text()
            assert 'Voxel Revolution' in credit.text() and 'Original tempo retained' in credit.text()
            video.evaluate('(v)=>{v.muted=true;v.load();return v.play()}')
            page.wait_for_function("document.querySelector('video').currentTime>0.3")
            media=video.evaluate('(v)=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration,error:v.error,currentTime:v.currentTime})')
            assert media['width']==1920 and media['height']==1080 and abs(media['duration']-36)<.1 and media['error'] is None
            video.evaluate('(v)=>{v.pause();v.currentTime=16}')
            page.wait_for_function("!document.querySelector('video').seeking")
            page.screenshot(path=str(out/f'about-video-{lang}.png'),animations='disabled')
            results.append({'language':lang,'poster':poster,'credit':'Last Stop / ACE Music','video':media,'metadata':page.locator('link[rel="canonical"]').get_attribute('href')})
            page.goto(base+'/?lang='+lang,wait_until='networkidle')
            assert page.locator('meta[property="og:image"]').get_attribute('content')==expected_image
            assert page.locator('meta[name="twitter:image"]').get_attribute('content')==expected_image
            page.get_by_test_id('title-new').click()
            assert page.locator('.pc-window:visible').count()==0
            page.locator('.pc-shortcuts').get_by_role('button',name={'ko':'터미널','en':'Terminal','ja':'ターミナル','zh':'终端'}[lang],exact=True).click()
            field=page.locator('.pc-window[data-active="true"] .terminal-form input')
            field.fill('help');field.press('Enter')
            expect(page.locator('.pc-window[data-active="true"]')).to_contain_text('echo/cat >> file')
            context.close()
        assert not errors,errors
        (out/'final-smoke.json').write_text(json.dumps({'checks':results,'pageErrors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
        print('PASS: KO/EN/JA/ZH video playback, metadata, empty desktop start and localized terminal help; no page errors')
    finally:
        browser.close()
