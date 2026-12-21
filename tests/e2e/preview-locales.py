"""Real Chromium regression for source/preview parity and localized menu checks."""
import json
import sys
from playwright.sync_api import sync_playwright

payload=json.load(sys.stdin)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    try:
        page=browser.new_page()
        page.add_script_tag(content=payload['script'])
        result=page.evaluate("""async()=>{
            const {INITIAL_FILES,starterFiles,previewDocument,checkLayout,inspectMenu}=PreviewQA;
            const original=INITIAL_FILES;
            const fixed={...original,'index.html':original['index.html'].replace('우리 동네 카페','モノカフェ'),'style.css':original['style.css'].replace('width: 960px','width: 100%')};
            const assertions=[];
            const expect=(ok,message)=>{if(!ok)throw new Error(message);assertions.push(message);};
            for(const language of ['ko','en','ja','zh']){
                const doc=new DOMParser().parseFromString(previewDocument(original,language),'text/html');
                expect(doc.querySelector('h1').textContent==='우리 동네 카페',language+': preview preserves the saved heading');
                expect(doc.querySelector('.menu-card h2').textContent==='아메리카노',language+': preview preserves the saved menu text');
            }
            expect((await checkLayout(fixed)).every(c=>c.passed),'Authored Japanese heading and responsive width pass');
            for(const title of ['Mono Café','ﾓﾉｶﾌｪ','Ｍｏｎｏ　Ｃａｆｅ']){
                const files={...fixed,'index.html':fixed['index.html'].replace('モノカフェ',title)};
                expect((await checkLayout(files))[0].passed,'A visible heading in the player’s keyboard form passes: '+title);
                expect(previewDocument(files).includes(title),'The original characters are preserved: '+title);
            }
            const localized={...fixed,'index.html':fixed['index.html'].replace('아메리카노','アメリカーノ').replace('카페 라테','カフェラテ').replace('바닐라 라테','バニララテ')};
            expect((await checkLayout(localized)).every(c=>c.passed),'Learner-authored Japanese menu labels pass');
            for(const [language,title] of [['en','Mono Cafe'],['ja','モノカフェ'],['zh','莫诺咖啡馆']]){
                const starter=starterFiles(language);
                const responsive={...starter,'index.html':starter['index.html'].replace(new RegExp('(<h1>)[^<]*(</h1>)'),'$1'+title+'$2'),'style.css':starter['style.css'].replace('width: 960px','width: 100%')};
                expect((await checkLayout(responsive)).every(c=>c.passed),language+': localized starter passes after the two intended edits');
            }
            for(const lang of ['ko','en','ja','zh']){
                const code=starterFiles(lang);
                const html=code['index.html'];
                const originalPhone=(await inspectMenu(html,code['style.css'],lang,360)).phone;
                const h=originalPhone.heading, menu=originalPhone.boxes[0];
                expect(h&&h.top>=0&&h.top+h.height<menu.top,lang+': heading and drink are separate targets');
                expect(menu.top+menu.height/2<305&&originalPhone.overflow,lang+': clipped menu can be investigated before scrolling');
                const css=code['style.css'].replace('width: 960px','width: 312px');
                const customer=await inspectMenu(html,css,lang,360);
                const smaller=await inspectMenu(html,css,lang,320);
                const larger=await inspectMenu(html,css,lang,414);
                expect(!customer.overflow&&customer.phone.room.available===312,lang+': fixed 312px fits this phone only');
                expect(smaller.phone.width===320&&smaller.phone.room.available===272&&smaller.overflow===16,lang+': a compact screen exposes 16px of clipping');
                expect(larger.phone.width===414&&!larger.overflow&&larger.phone.room.available===366,lang+': a wider device measures the same draft independently');
                const alternate=css.replace('width: 312px','width: min(100%, 960px)');
                for(const width of [320,360,414]){
                    const fit=await inspectMenu(html,alternate,lang,width);
                    expect(fit.phone.width===width&&fit.visible&&!fit.overflow&&fit.row,lang+': responsive solution works at '+width);
                }
                expect((await inspectMenu(html,css,lang)).phone.width===360,lang+': default customer stays at 360');
            }
            const parse=markup=>new DOMParser().parseFromString(markup,'text/html');
            expect(!parse(previewDocument(fixed)).querySelector('[popover]'),'Normal previews and the grading document have no test cart');
            for(const [lang,caption] of [['ko','테스트 장바구니'],['en','Test basket'],['ja','テスト用カート'],['zh','试用购物车']]){
                const code=starterFiles(lang);
                const old=code['index.html'];
                const doc=parse(previewDocument(code,lang,{drink:0}));
                expect(doc.querySelectorAll('[popover]').length===3,lang+': three separate test orders');
                for(const card of doc.querySelectorAll('.menu-card')){
                    const target=card.querySelector('.order-button').getAttribute('popovertarget');
                    const basket=doc.getElementById(target);
                    expect(basket?.textContent.includes(caption)&&basket.textContent.includes(card.querySelector('h2').textContent)
                        &&basket.textContent.includes(card.querySelector('strong').textContent),lang+': actual item and price in basket');
                    expect(basket.querySelector('button[popovertargetaction="hide"]').getAttribute('popovertarget')===target,lang+': clear own test order');
                }
                expect(old===code['index.html']&&!doc.querySelector('script,[onclick]'),lang+': no script or file edit');
            }
            const asText={...fixed,'index.html':fixed['index.html'].replace('아메리카노','&lt;em&gt;Coffee&lt;/em&gt;')};
            const firstBasket=parse(previewDocument(asText,'en',{drink:0})).querySelector('[popover]');
            expect(!firstBasket.querySelector('em')&&firstBasket.textContent.includes('<em>Coffee</em>'),'Drink names stay text, including escaped tags');
            for(const [label,replacement] of [
                ['disabled', '<button disabled'],['inert','<button inert'],['aria-disabled','<button aria-disabled="true"'],
                ['decoration','<div']
            ]){
                const invalid={...fixed,'index.html':fixed['index.html'].replace('<button',replacement).replace('</button>',replacement==='<div'?'</div>':'</button>')};
                expect(!(await checkLayout(invalid))[1].passed,label+' order target fails');
                const doc=parse(previewDocument(invalid,'ko',{drink:0}));
                expect(!doc.querySelector('.order-button').hasAttribute('popovertarget'),label+' order target stays unbound');
            }
            const phoneWidth=fixed['style.css'].replace('width: 100%;','width: 360px;');
            const measured=await inspectMenu(fixed['index.html'],phoneWidth,'ja');
            expect(measured.phone.room.available===312&&measured.phone.room.grid===360,'Parent padding is measured on a 360px phone');
            expect(measured.phone.room.left===24&&measured.phone.room.right===24&&measured.overflow===24,'Fixed screen width still clips the last 24px');
            expect(measured.desktop.issue==='narrow','A three-column grid can still have undersized cards');
            const responsiveCSS=fixed['style.css'].replace('width: 100%;','width: min(100%, 960px);');
            for(const alternative of ['width: auto;','width: 96%;','max-width: 100%;','']){
                const code={...fixed,'style.css':fixed['style.css'].replace('width: 100%;',alternative)};
                expect((await checkLayout(code)).every(c=>c.passed),'Responsive alternative works: '+alternative);
            }
            const padded=await inspectMenu(fixed['index.html'],responsiveCSS+' .cafe-main {padding: 8px 11px 0 19px;}');
            expect(padded.phone.room.available===330&&padded.phone.room.left===19&&padded.phone.room.right===11,'Asymmetric padding is not hardcoded');
            const languageCSS=responsiveCSS+' html:lang(ja) .menu-grid { width:960px; }';
            const ja=await inspectMenu(fixed['index.html'],languageCSS,'ja');
            const en=await inspectMenu(fixed['index.html'],languageCSS,'en');
            expect(ja.overflow>0&&!en.overflow,'Changing UI locale also refreshes the layout cache');
            expect(!(await checkLayout({...fixed,'style.css':languageCSS},undefined,'ja'))[1].passed,'Check and live view use the same locale');
            const originalChecks=await checkLayout(original);
            expect(!originalChecks[0].passed&&!originalChecks[1].passed,'Original heading and 960px menu still fail');
            for(const [label,css,index] of [
                ['hidden cards','.menu-card { display:none; }',1],
                ['invisible parent','.menu-grid { opacity:0; }',1],
                ['clipped parent','.cafe-main { height:90px; overflow:hidden; }',1],
                ['unclickable order control','.order-button { pointer-events:none; }',1],
                ['stacked cards','.menu-card { grid-area:1/1; }',1],
                ['overlapping buttons','.order-button { position:fixed; left:20px; top:200px; width:180px; }',1],
                ['narrow cards','.menu-grid { width:360px; }',2],
                ['hidden menu labels','.menu-card h2 { display:none; }',1],
                ['hidden overflow','.menu-grid { width:960px; } body { overflow:hidden; }',1],
                ['tiny buttons','.order-button { min-height:0; height:10px; }',1],
                ['one desktop column','@media (min-width:601px) { .menu-grid { grid-template-columns:1fr; } }',2],
            ]){
                const checks=await checkLayout({...fixed,'style.css':fixed['style.css']+'\\n'+css});
                expect(!checks[index].passed,label+' still fails');
            }
            return assertions;
        }""")
        print(json.dumps({'passed':len(result),'checks':result},ensure_ascii=False))
    finally:
        browser.close()
