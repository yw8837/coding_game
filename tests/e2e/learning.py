"""Continue the four actual café saves through inspection, repair, replies and 1.0."""
from pathlib import Path
import json
import os
import re
from playwright.sync_api import sync_playwright, expect
from counter_desk import exercise_counter

base = os.getenv('CODESHIFT_QA_URL','http://127.0.0.1:5173/')
out = Path(os.getenv('CODESHIFT_QA_DIR','output/coach-qa'))
out.mkdir(parents=True,exist_ok=True)
locales = {'ko':('ko-KR','의뢰 센터'), 'en':('en-US','Contracts'),
           'ja':('ja-JP','依頼センター'), 'zh':('zh-CN','委托中心')}
# Authored test inputs, independent of the game's answer key.
values={
 'bakery-price':['6','10000'],'library-loans':['true','false'],'florist-stock':['5','3'],
 'bike-hours':['17','["sun"]'],'contacts-clean':['email.trim()','email.toLowerCase()','true','email','true'],'clinic-form':['name','true','submit'],
 'market-filter':['>','true'],'school-sort':['desc'],'workshop-slots':['10:00'],
 'delivery-fees':['20000','10'],'museum-layout':['100%','border-box'],'bookstore-invoice':['15000','true'],
 'community-api':['"path": "/api/events"','"method": "GET"','"persist": true'],
 'photo-cache':['"privateMaxAge": 0','"varyAuth": true'],'transit-logs':['"level": "ERROR"','"status": 503'],
 'archive-backup':['7 >= daysOld'],'tutor-timezone':['"offsetHours": 9','"carryDay": true'],
 'festival-report':['"includeStatus": "paid"','unit*quantity'],
}


def state(p):
    return p.evaluate("JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'))")


def wait_saved(p, path, expected):
    p.wait_for_function("""([path,expected]) => {
        const save = JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'));
        const value = path.split('.').reduce((value,key) => value?.[key],save?.gameplay?.career);
        return value === expected;
    }""",arg=[path,expected])


def open_contracts(p, lang):
    # No progress flags are fabricated. This is the saved output of coach.py.
    seed=json.loads((out/f'{lang}-cafe-save.json').read_text(encoding='utf-8'))
    assert seed['completed']==[0,1,2] and seed['gameplay']['openingCelebrated']
    assert not seed['gameplay']['career']['completed']
    p.goto(base,wait_until='networkidle')
    p.evaluate("""({seed,lang}) => {
        localStorage.setItem('codeshift-intro-demo-v1',JSON.stringify(seed));
        localStorage.setItem('codeshift-language',lang);
    }""",{'seed':seed,'lang':lang})
    p.reload(wait_until='networkidle')
    p.get_by_test_id('title-continue').click()
    p.locator('.pc-shortcuts').get_by_role('button',name=locales[lang][1],exact=True).click()
    return p.locator('.pc-window[data-active=true]')


def expect_shop_in_view(page, get, name):
    """The customer view must remain discoverable without a scroll on a short desk."""
    stages={'shop-trial':('bakery-price','library-loans','delivery-fees'),
            'career-scene-stage':('clinic-form','workshop-slots','museum-layout','tutor-timezone'),
            'event-desk':('community-api',),'photo-counter':('photo-cache',),'transit-desk':('transit-logs',)}
    visible=get(next((stage for stage,jobs in stages.items() if name in jobs),'client-counter'))
    expect(visible).to_be_in_viewport()
    # IntersectionObserver respects the game window and all intermediate scroll clips.
    height=visible.evaluate("""node=>new Promise(resolve=>{
        const observer=new IntersectionObserver(([entry])=>{
            observer.disconnect()
            resolve(entry.intersectionRect.height)
        })
        observer.observe(node)
    })""")
    assert height>=128, (name,height,page.viewport_size)
    expect(get('career-inspect')).to_be_in_viewport(ratio=0.98)
    expect(get('career-scenario-result')).to_be_in_viewport(ratio=0.98)
    for choice in get('case-options').get_by_role('button').all():
        expect(choice).to_be_in_viewport(ratio=0.98)


def check_first_choice(browser, lang):
    """A first-time player can start at any open pin, including on a short desktop."""
    opened=[]
    for name, width, height in [
        ('bike-hours',960,640), ('library-loans',1024,600), ('contacts-clean',1152,648),
        ('florist-stock',1024,600), ('clinic-form',960,640), ('bakery-price',1152,648),
    ]:
        case=browser.new_context(viewport={'width':width,'height':height},locale=locales[lang][0])
        p=case.new_page()
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_default_timeout(12000)
        p.set_default_navigation_timeout(45000)
        try:
            w=open_contracts(p,lang)
            get=w.get_by_test_id
            before=state(p)
            pin=get('map-pin-'+name)
            pin.click()
            expect(pin).to_have_attribute('aria-pressed','true')
            get('map-open-request').click()
            expect(get('career-accept')).to_be_enabled()
            assert state(p)==before
            get('career-accept').click()
            wait_saved(p,'accepted.length',1)
            expect(get('career-scenario-select')).to_be_focused()
            expect(get('career-inspect')).to_be_disabled()
            accepted=state(p)
            expect_shop_in_view(p,get,name)
            p.keyboard.press('Tab')
            expect(get('career-scenario-run')).to_be_focused()
            p.keyboard.press('Enter')
            expect(get('career-scenario-result')).to_have_class('career-scenario-ticket mismatched')
            expect_shop_in_view(p,get,name)
            assert state(p)==accepted
            p.keyboard.press('Tab')
            expect(get('career-inspect')).to_be_focused()
            p.keyboard.press('Enter')
            wait_saved(p,'inspected.length',1)
            field=get('career-learning-input')
            pinned=get('career-pinned')
            expect(field).to_be_focused()
            expect(get('career-learning-apply')).to_be_disabled()
            field.fill('???')
            field.press('Enter')
            feedback=get('career-learning-feedback')
            expect(feedback).to_have_attribute('data-retry','true')
            expect(feedback).to_be_in_viewport(ratio=0.98)
            expect(field).to_be_focused()
            expect(field).to_be_in_viewport(ratio=0.99)
            expect(field).to_have_attribute('aria-invalid','true')
            expect(get('career-deliver')).to_have_count(0)
            assert state(p)['credits']==before['credits'] and state(p)['xp']==before['xp']
            field.fill('')
            expect(field).to_have_attribute('aria-invalid','false')
            if name=='bakery-price':
                # Four per box is valid input, but changes the price for this customer.
                field.fill('4')
                get('career-learning-apply').click()
                customer=get('retry-customer')
                expect(customer).to_be_in_viewport(ratio=0.99)
                expect(customer).to_contain_text('12,600')
                expect(customer).to_contain_text('14,400')
                expect(get('retry-packing')).to_have_text({
                    'ko':'1상자 · 낱개 2개','ja':'1箱 · 単品2個','en':'1 box · 2 singles','zh':'1盒 · 散装2个'
                }[lang])
                expect(field).to_be_focused()
                expect(field).to_have_attribute('aria-invalid','false')
                expect(get('career-deliver')).to_have_count(0)
                p.screenshot(path=str(out/f'{lang}-customer-retry.png'),animations='disabled')
                field.fill('')
                expect(customer).to_have_count(0)
            for i in range(2):
                expect(field).to_be_focused()
                expect(field).to_be_in_viewport(ratio=0.99)
                expect(pinned).to_be_in_viewport(ratio=0.99)
                expect(get('career-learning-apply')).to_be_in_viewport(ratio=0.99)
                expect(get('career-learning').get_by_role('heading',level=4)).to_be_in_viewport(ratio=0.99)
                source=get('career-step-source')
                summary=source.locator('summary')
                expect(summary).to_be_in_viewport(ratio=0.99)
                expect(source).not_to_have_attribute('open','')
                if (name,i) in [('clinic-form',0),('florist-stock',1)]:
                    # The source is real evidence. Reading it must keep any draft and pay nothing.
                    baseline=state(p)
                    field.fill('draft')
                    summary.click()
                    code=source.locator('pre')
                    expect(code).to_be_in_viewport(ratio=0.99)
                    expect(code).to_contain_text('<input id="name"' if i==0 else 'lily,3,0')
                    if name=='florist-stock':
                        expect(code).to_contain_text('rose,12,5')
                    expect(field).to_be_in_viewport(ratio=0.99)
                    expect(field).to_have_value('draft')
                    summary.press('Enter')
                    expect(code).to_be_hidden()
                    expect(field).to_have_value('draft')
                    assert state(p)==baseline
                if i==0:
                    if name=='bike-hours':
                        expect(get('career-learning').get_by_role('heading',level=4)).to_contain_text('18:00')
                    field.fill(values[name][0])
                    field.press('Enter')
                    expect(get('career-learning-next')).to_be_focused()
                    get('career-learning-next').press('Enter')
            assert not state(p)['gameplay']['career']['completed']
            assert state(p)['credits']==before['credits'] and state(p)['xp']==before['xp']
            assert not errors,errors
            opened.append(name)
            print('first job',lang,name,width,height,flush=True)
        except Exception:
            p.screenshot(path=str(out/f'{lang}-{name}-first-failure.png'),animations='disabled')
            raise
        finally:
            case.close()
    return opened


def visit_repair(p,w,lang,name):
    """Serve all guests with the delivered files. No default solution or extra credits."""
    previous=state(p)
    w.get_by_test_id('career-cafe-return').click()
    view=w.get_by_test_id('cafe-return')
    get=view.get_by_test_id
    expect(view).to_be_visible()
    expect(get('cafe-return-'+name)).to_have_attribute('aria-pressed','true')
    if name=='bakery-price':
        rounds=[[(5,9000,'room'),(8,13600,'over'),(6,10000,'served')],
                [(6,10000,'room'),(7,11800,'served')],[(6,10000,'over'),(5,9000,'served')]]
    else:
        rounds=[[(2,False,'over'),(1,True,'served')],[(1,True,'room'),(3,True,'served')],
                [(3,False,'over'),(2,True,'served')]]
    for i,trials in enumerate(rounds):
        expect(get('cafe-return-run')).to_be_disabled()
        expect(get('cafe-return-amount')).to_have_value('0')
        expect(get('cafe-return-next')).to_have_count(0)
        if i:
            expect(get('cafe-return-amount')).to_be_focused()
        for amount,expected,decision in trials:
            get('cafe-return-amount').select_option(str(amount))
            result=get('cafe-return-result')
            assert result.get_attribute('data-outcome') is None
            get('cafe-return-run').click()
            expect(result).to_have_attribute('data-outcome',str(expected).lower())
            expect(result).to_have_attribute('data-decision',decision)
            expect(get('cafe-return-next')).to_have_count(int(decision=='served'))
            if lang!='ko':
                assert not re.search('[가-힣]',view.inner_text())
            if i==0 and decision!='room':
                p.screenshot(path=str(out/f'{lang}-visit-{name}-{decision}.png'),animations='disabled')
        if i<2:
            get('cafe-return-next').click()
    expect(get('cafe-return-done')).to_be_visible()
    expect(get('cafe-return-score').locator('b')).to_have_text('0 / 3')
    expect(get('cafe-return-impact')).to_contain_text('₩1,600' if name=='bakery-price' else '6')
    expect(get('cafe-return-amount')).to_be_disabled()
    get('cafe-return-next').click()
    expect(get('cafe-return-visit')).to_have_attribute('data-shift','1')
    for i,answer in enumerate([8,5,4] if name=='bakery-price' else [2,1,3]):
        expect(get('cafe-return-run')).to_be_disabled()
        expect(get('cafe-return-amount')).to_be_focused()
        expect(get('cafe-return-amount')).to_have_value('0')
        get('cafe-return-amount').select_option(str(answer))
        get('cafe-return-run').click()
        expect(get('cafe-return-result')).to_have_attribute('data-decision','served')
        expect(get('cafe-return-score').locator('b')).to_have_text(f'{i+1} / 3')
        expect(get('cafe-return-previous')).to_contain_text('0 / 3')
        if i<2:
            get('cafe-return-next').click()
    expect(get('cafe-return-done')).to_be_visible()
    expect(get('cafe-return-impact')).to_contain_text('₩800' if name=='bakery-price' else '6')
    if lang!='ko':
        assert not re.search('[가-힣]',view.inner_text())
    p.screenshot(path=str(out/f'{lang}-visit-{name}-perfect.png'),animations='disabled')
    assert state(p)['gameplay']['career']==previous['gameplay']['career']
    expected=exercise_counter(p,view,name,lang,out)
    get('cafe-return-skip').click()
    after=state(p)
    assert after['credits']==previous['credits'] and after['gameplay']==expected
    assert after['machines']['local']['files']==previous['machines']['local']['files']


def try_follow_up(p, w, lang, name):
    """A client invitation switches to the right workspace without accepting or solving it."""
    job, kind = ('bakery-receipts', 'ops') if name=='bakery-price' else ('stock', 'lab')
    invite = w.get_by_test_id('client-request')
    expect(invite).to_have_attribute('data-client-job',job)
    expect(invite).to_have_attribute('data-status','new')
    title = invite.locator('strong').inner_text()
    assert title.strip()
    if lang!='ko':
        assert not re.search('[가-힣]',invite.inner_text())
    before = state(p)
    invite.scroll_into_view_if_needed()
    p.screenshot(path=str(out/f'{lang}-client-{name}.png'),animations='disabled')
    invite.get_by_role('button').click()
    guide = p.locator('[data-testid=context-work-guide]:visible').first
    expect(guide).to_have_attribute('data-work-kind',kind)
    expect(guide).to_have_attribute('data-work-id',job)
    expect(guide).to_contain_text(title)
    expect(p.get_by_test_id('progress-moment')).to_have_count(0,timeout=1200)
    if kind=='ops':
        expect(w.get_by_test_id('ops-job-'+job)).to_have_attribute('aria-current','true')
        expect(w.get_by_test_id('ops-accept')).to_be_enabled()
    else:
        expect(w.get_by_test_id('lab-job-'+job)).to_be_visible()
    p.screenshot(path=str(out/f'{lang}-client-work-{name}.png'),animations='disabled')
    p.locator('.pc-taskbar').get_by_role('button',name=locales[lang][1],exact=True).click()
    expect(w.get_by_test_id('career-payoff')).to_be_visible()
    expect(w.get_by_test_id('client-request')).to_have_attribute('data-client-job',job)
    after = state(p)
    assert after['credits']==before['credits']
    for key in ('career','ops','lab'):
        assert after['gameplay'].get(key)==before['gameplay'].get(key),key
    assert after['machines']['local']['files']==before['machines']['local']['files']


def try_gallery_widths(p, get, lang, repaired):
    """Custom widths are a local preview. They cannot inspect, save, test, or deliver."""
    initial=state(p)
    stage=get('museum-exhibit')
    slider=get('museum-slider')
    meter=get('museum-total')
    spill=get('museum-spill')
    receipt=get('career-scenario-result').inner_text()
    selected=slider.input_value()
    expect(stage).to_have_attribute('data-preview','false')
    pictures=stage.locator('.museum-cards img')
    expect(pictures).to_have_count(3)
    # Confirm all three local works decoded, including a first visit with a cold cache.
    pictures.evaluate_all("imgs=>Promise.all(imgs.map(img=>img.decode()))")
    assert pictures.evaluate_all("imgs=>imgs.every(img=>img.naturalWidth>0 && img.clientHeight>0)")
    expect(slider).to_have_accessible_name(re.compile(r'.+'))
    # Exercise an exact change with a keyboard and test the cap on both sides.
    slider.press('Home')
    slider.press('ArrowRight')
    expect(slider).to_have_value('321')
    expect(stage).to_have_attribute('data-preview','true')
    for view in [360,899,900,901,1200]:
        slider.fill(str(view))
        expected=min(view,900) if repaired else 932
        expect(meter).to_have_text(f'{expected}px')
        expect(stage).to_have_attribute('data-fit','true' if repaired else 'false')
        if expected>view:
            expect(spill).to_have_text(f'+{expected-view}px')
        else:
            expect(spill).to_have_count(0)
        assert get('career-scenario-result').inner_text()==receipt
        if not repaired:
            expect(get('career-inspect')).to_be_disabled()
            expect(get('case-options').locator('[data-result=unknown]')).to_have_count(3)
        if view==360:
            expect(get('museum-before')).to_have_count(int(repaired))
            if repaired:
                expect(get('museum-before')).to_contain_text('932px')
                expect(get('museum-before')).to_contain_text('572px')
            if lang!='ko':
                assert not re.search('[가-힣]',stage.inner_text()),stage.inner_text()
            stage.scroll_into_view_if_needed()
            p.screenshot(path=str(out/f'{lang}-gallery-{"fixed" if repaired else "before"}.png'),animations='disabled')
    slider.fill('560')
    expect(get('museum-restore')).to_be_visible()
    get('museum-restore').click()
    expect(slider).to_have_value(selected)
    expect(stage).to_have_attribute('data-preview','false')
    expect(get('museum-restore')).to_have_count(0)
    assert state(p)==initial
    assert stage.evaluate("node=>node.scrollWidth<=node.clientWidth+1")


def inspect(p,w,lang,name,index):
    get=w.get_by_test_id
    # Exercise both the top quest strip and the right-hand quest panel with
    # three, four, five and six cases. Restore the campaign view before edits.
    short={'library-loans':(960,640),'bike-hours':(960,640),'market-filter':(1024,600),
           'community-api':(1024,600),'festival-report':(960,640)}.get(name)
    original=p.viewport_size
    if short:
        p.set_viewport_size({'width':short[0],'height':short[1]})
    entry=get('career-job-'+name)
    if not entry.is_visible():
        w.locator('.career-list-toggle').click()
    entry.click()
    get('career-accept').click()
    wait_saved(p,'accepted.length',index+1)
    scenario=get('career-scenario-select')
    run=get('career-scenario-run')
    inspect=get('career-inspect')
    receipt=get('career-scenario-result')
    if not index:
        expect(scenario).to_be_focused()
        expect(run).to_be_in_viewport(ratio=0.99)
        expect(inspect).to_be_in_viewport(ratio=0.99)
        p.screenshot(path=str(out/f'{lang}-first-counter.png'),animations='disabled')
    expect(inspect).to_be_disabled()
    before=state(p)
    # A single that works must not be mistaken for the reported pricing bug.
    if name=='bakery-price':
        scenario.select_option('2')
        expect(get('shop-trial').get_by_role('slider')).to_have_value('1')
        run.click()
        expect(receipt).to_have_class('career-scenario-ticket matched')
        expect(inspect).to_be_disabled()
        scenario.select_option('0')
        scenario.focus()
        p.keyboard.press('Tab')
        expect(run).to_be_focused()
        p.keyboard.press('Enter')
    else:
        # Later jobs present inputs without highlighting the failed test in advance.
        options=get('case-options').get_by_role('button')
        expect(options.first).to_be_focused()
        count=options.count()
        assert count>=3 and get('career-scenario-actual').count()==0
        expect(get('customer-note')).to_be_visible()
        expect(get('case-comparison')).to_have_count(0)
        if short:
            expect_shop_in_view(p,get,name)
        expect(get('case-options').locator('[data-result=unknown]')).to_have_count(count)
        if lang!='ko':
            assert not re.search('[가-힣]',receipt.inner_text()+get('case-options').inner_text()),(lang,name,receipt.inner_text())
        if name=='museum-layout':
            try_gallery_widths(p,get,lang,False)
            options.first.focus()
        if name=='library-loans':
            # Four books are declined as expected. Contrast this with the third book.
            p.keyboard.press('Tab')
            expect(options.nth(1)).to_be_focused()
            p.keyboard.press('Enter')
            expect(options.nth(1)).to_have_attribute('data-result','match')
            expect(get('customer-note')).to_have_count(0)
            expect(get('case-comparison')).to_have_count(0)
            previous_name=options.nth(1).inner_text()
            previous_result=get('career-scenario-actual').inner_text()
            expect(get('loan-meter')).to_contain_text('3 + 1 = 4')
            expect(inspect).to_be_disabled()
            p.keyboard.press('Shift+Tab')
            expect(options.first).to_be_focused()
        for i in range(count):
            options.nth(i).press('Enter')
            if inspect.is_enabled():
                expect(options.nth(i)).to_have_attribute('data-result','difference')
                break
            expect(options.nth(i)).to_have_attribute('data-result','match')
            expect(receipt).to_have_class('career-scenario-ticket matched')
        if short:
            expect_shop_in_view(p,get,name)
            p.set_viewport_size(original)
        if name=='library-loans':
            expect(options.nth(1)).to_have_attribute('data-result','match')
            expect(get('loan-meter')).to_contain_text('2 + 1 = 3')
            comparison=get('case-comparison')
            expect(comparison).to_have_attribute('data-result','match')
            expect(comparison).to_contain_text(previous_name)
            expect(comparison).to_contain_text(previous_result)
            p.screenshot(path=str(out/f'{lang}-library-cases.png'),animations='disabled')
        if name=='delivery-fees':
            sliders=get('shop-trial').get_by_role('slider')
            expect(sliders.first).to_have_value('10')
            expect(sliders.last).to_have_value('20000')
            expect(get('route-meter').locator('b')).to_have_text('10 km')
            options.nth(3).click()
            expect(sliders.last).to_have_value('19999')
            expect(inspect).to_be_disabled()
            options.nth(2).click()
            expect(sliders.first).to_have_value('11')
            expect(sliders.last).to_have_value('30000')
            w.locator('.trial-boundary button').nth(2).click()
            expect(sliders.last).to_have_value('20001')
            get('shop-trial').scroll_into_view_if_needed()
            p.screenshot(path=str(out/f'{lang}-delivery-cases.png'),animations='disabled')
        if name=='market-filter':
            expect(inspect).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out/f'{lang}-market-cases.png'),animations='disabled')
    expect(receipt).to_have_class('career-scenario-ticket mismatched')
    expect(inspect).to_be_enabled()
    assert state(p)==before,'Trying a customer case must not pay rewards or change saved files'
    if lang!='ko':
        assert not re.search('[가-힣]',receipt.inner_text()),(lang,name,receipt.inner_text())
    if name=='bakery-price':
        scenario.select_option('1')
        expect(get('shop-trial').get_by_role('slider')).to_have_value('8')
        expect(inspect).to_be_disabled()
        expect(get('career-scenario-actual')).to_have_text('—')
        # Pick seven instead of a built-in ticket. The pinned price must use this exact quantity.
        w.locator('.bakery-quantity-buttons button').first.click()
        expect(get('shop-trial').get_by_role('slider')).to_have_value('7')
        start=get('shop-output').inner_text()
        get('track-shop-order').click()
        expect(get('tracked-order')).to_contain_text('7')
        expect(get('career-pinned').locator('b')).to_have_text(start)
    else:
        inspect.click()
    wait_saved(p,'inspected.length',index+1)
    expect(get('career-learning-input')).to_be_focused()
    expect(get('career-learning-input')).to_be_in_viewport(ratio=0.99)
    assert not get('career-deliver').count()
    assert not w.locator('.career-learning-choices').count()
    if not index:
        expect(get('career-pinned')).to_be_in_viewport(ratio=0.99)
        expect(get('show-career-tools')).to_have_attribute('aria-expanded','false')
        expect(get('career-code-mode')).to_have_count(0)
        expect(get('career-diagnostic')).to_have_count(0)
        expect(get('career-learning-apply')).to_be_disabled()
        p.screenshot(path=str(out/f'{lang}-first-edit.png'),animations='disabled')
        get('career-learning-input').fill('bad input')
        get('career-learning-apply').click()
        assert state(p)['credits']==before['credits']
        expect(get('career-learning-feedback')).to_be_in_viewport(ratio=0.95)
        expect(get('career-learning-input')).to_have_value('bad input')
        get('show-career-tools').click()
        expect(get('career-code-mode')).to_be_visible()
        expect(get('career-learning-input')).to_have_value('bad input')
        get('career-test').click()
        wait_saved(p,'proofs.'+name+'.passed',False)
        assert not get('career-deliver').count()
        w.get_by_role('tab').first.click()
        get('show-career-tools').click()
        expect(get('career-learning-input')).to_have_value('bad input')
    else:
        expect(get('show-career-tools')).to_have_count(0)
        expect(get('career-code-mode')).to_be_visible()
    return before


# Independent alternatives entered through the same editor as the player.
programs={
    'market-filter':'''function solve(input) {
  const shelf = [];
  for (const p of input.products) {
    if (p.fresh && p.stock > 0) shelf.push(p.name);
  }
  return shelf;
}''',
    'school-sort':'''function solve(input) {
  return input.scores.toSorted((a, b) =>
    b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
  ).map(student => student.name);
}''',
    'bookstore-invoice':'''function solve(input) {
  let subtotal = 0;
  for (const item of input.items) subtotal += item.unit * item.quantity;
  const discount = subtotal < 15000 ? 0 : 2000;
  const taxBase = subtotal - discount;
  const tax = Math.floor(taxBase / 10);
  return {subtotal, discount, taxBase, tax, total: taxBase + tax};
}''',
}


def try_program(p,w,lang,name):
    """Real alternate route, then resume the guided path on the same documents."""
    get=w.get_by_test_id
    get('career-use-javascript').click()
    editor=get('career-js-editor').locator('textarea')
    probe=get('customer-probes')
    outcome=get('customer-probe-result')
    expect(get('career-code-save')).to_be_disabled()
    expect(editor).to_have_value(re.compile(r'function solve'))
    starter=editor.input_value()
    brief=w.locator('.career-request > p').first
    expect(brief).to_contain_text('solution.js')
    expect(brief).not_to_contain_text('.json')
    task=p.locator('#mission-sidebar .quest-goal')
    expect(task).to_contain_text('solution.js')
    expect(p.get_by_test_id('quest-open-app')).to_have_count(0)
    expect(task).not_to_contain_text('.json')
    manual_input=get('career-code-input').input_value()
    before=state(p)
    for i in (0,1):
        get('customer-probe-'+str(i)).click()
    expect(probe.locator('[data-result=pass]')).to_have_count(1)
    expect(probe.locator('[data-result=retry]')).to_have_count(1)
    probe.locator('[data-result=retry]').click()
    expect(outcome).to_have_attribute('data-passed','false')
    if lang!='ko':
        assert not re.search('[가-힣]',probe.inner_text())
    assert state(p)==before and editor.input_value()==starter
    if name=='market-filter':
        probe.scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-shelf-before.png'),animations='disabled')
    editor.fill(programs[name])
    expect(get('career-code-test')).to_be_disabled()
    expect(get('career-use-config')).to_be_disabled()
    expect(outcome).to_have_count(0)
    for i in (0,1):
        get('customer-probe-'+str(i)).click()
        expect(outcome).to_have_attribute('data-passed','true')
    expect(probe.locator('[data-result=pass]')).to_have_count(2)
    assert get('career-code-input').input_value()==manual_input and state(p)==before
    assert not get('career-deliver').count()
    if name=='market-filter':
        probe.scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-shelf-draft.png'),animations='disabled')
    get('career-code-save').click()
    expect(get('career-code-test')).to_be_enabled()
    get('career-code-test').click()
    wait_saved(p,'proofs.'+name+'.passed',True)
    assert state(p)['credits']==before['credits']
    expect(task).not_to_contain_text('.json')
    expect(task).not_to_contain_text('solution.js')
    get('career-scenario-toggle').click()
    for option in get('career-scenario-select').locator('option').all():
        get('career-scenario-select').select_option(option.get_attribute('value'))
        get('career-scenario-run').click()
        expect(get('career-scenario-result')).to_have_class('career-scenario-ticket matched')
    get('career-scenario-toggle').click()
    w.get_by_role('tab').first.click()
    get('career-use-config').click()
    expect(get('career-learning-input')).to_be_visible()
    expect(brief).to_contain_text('.json')
    expect(task).to_contain_text('.json')
    expect(get('career-deliver')).to_have_count(0)
    get('career-use-javascript').click()
    expect(editor).to_have_value(programs[name])
    get('career-use-config').click()
    expect(get('career-learning-input')).to_be_visible()


def edit(p,w,lang,name,index):
    get=w.get_by_test_id
    clues={}
    for _ in range(len(values[name])+1):
        test=get('career-learning-test')
        if test.is_visible():
            test.click()
            break
        feedback=get('career-learning-feedback')
        if 'done' not in (feedback.get_attribute('class') or ''):
            field=get('career-learning-input')
            draft=field.input_value()
            if get('career-learning-help').get_attribute('aria-expanded')!='true':
                get('career-learning-help').click()
            clue=get('career-learning-clue')
            expect(clue).to_be_visible()
            expect(get('career-learning-evidence')).to_be_in_viewport(ratio=0.97)
            key=clue.get_attribute('data-step')
            assert key and field.get_attribute('id')=='learning-'+name+'-'+key
            evidence=get('career-learning-evidence').inner_text().strip()
            assert evidence and evidence not in clues.values(),(lang,name,key,evidence)
            clues[key]=evidence
            readings=get('career-clue-readings')
            expect(readings).to_be_in_viewport(ratio=0.97)
            expect(w.locator('.clue-source')).to_be_in_viewport(ratio=0.97)
            outcomes=readings.locator('dd')
            assert 1<=outcomes.count()<=2
            if name=='contacts-clean' and key=='trim':
                expect(outcomes).to_have_text(['␣LUNA@example.test␣'])
            if name=='community-api' and key=='persist':
                assert '/api/' not in evidence and 'GET' not in evidence
                expect(outcomes).to_have_text(['201 Created','0'])
                p.screenshot(path=str(out/f'{lang}-signup-evidence.png'),animations='disabled')
            if name=='bakery-price' and key=='packSize':
                # Short windows must show the actual observation, and a
                # keyboard return must leave the player's draft intact.
                original=p.viewport_size
                get('career-learning-help').press('Enter')
                expect(clue).to_have_count(0)
                expect(field).to_be_focused()
                p.set_viewport_size({'width':360,'height':640})
                saved=state(p)
                get('career-learning-help').click()
                expect(get('career-learning-evidence')).to_be_in_viewport(ratio=0.97)
                expect(readings).to_be_in_viewport(ratio=0.97)
                expect(get('career-learning-help')).to_be_in_viewport(ratio=0.97)
                expect(field).to_be_in_viewport(ratio=0.97)
                if field.get_attribute('aria-invalid')=='true':
                    expect(feedback).to_be_in_viewport(ratio=0.97)
                    assert feedback.inner_text().strip() not in clue.inner_text()
                expect(w.locator('.clue-source')).to_be_in_viewport(ratio=0.97)
                p.screenshot(path=str(out/f'{lang}-short-clue.png'),animations='disabled')
                get('career-learning-help').press('Enter')
                expect(field).to_be_focused()
                expect(field).to_be_in_viewport(ratio=0.97)
                expect(field).to_have_value(draft)
                assert state(p)==saved
                p.set_viewport_size(original)
                get('career-learning-help').click()
                expect(clue).to_be_visible()
                expect(get('career-learning-evidence')).to_have_text(evidence)
            expect(field).to_have_value(draft)
            assert get('career-learning-apply').is_disabled()==(not draft.strip())
            step=w.locator('.career-learning-progress [aria-current=step]').get_attribute('data-testid')
            i=int(step.rsplit('-',1)[1])
            value='100.0%' if name=='museum-layout' and i==0 and lang in ('ja','zh') else values[name][i]
            field.fill(value)
            field.press('Enter')
            expect(feedback).to_have_class(re.compile(r'\bdone\b'))
            if name=='community-api' and key=='persist':
                expect(outcomes).to_have_text(['201 Created','1'])
            if name=='contacts-clean' and key in ('trim','lowercase'):
                expect(outcomes).to_have_text(['LUNA@example.test' if key=='trim' else 'luna@example.test'])
            action=get('career-learning-next').or_(get('career-learning-test'))
            expect(action).to_be_focused()
            expect(action).to_be_in_viewport(ratio=0.99)
            if name in ('bakery-price','tutor-timezone') and i==1:
                p.screenshot(path=str(out/f'{lang}-{name}-feedback.png'),animations='disabled')
            if name=='tutor-timezone':
                assert 'D+1 ' not in get('career-learning').inner_text()
            if lang!='ko':
                for locator in [feedback,get('career-learning-clue')]:
                    assert not re.search('[가-힣]',locator.inner_text()),(lang,name,locator.inner_text())
            if name=='bakery-price' and i==0:
                expect(get('career-pinned')).to_contain_text('12,600')
                expect(get('career-learning-impact')).to_contain_text('14,400 → 12,600')
                expect(get('career-pinned')).to_have_attribute('data-ok','false')
            if name=='bakery-price' and i==1:
                expect(get('career-pinned')).to_contain_text('11,800')
                expect(get('career-learning-impact')).to_contain_text('14,400 → 11,800')
                expect(get('saved-order')).to_contain_text('7')
                expect(get('career-learning-comparison')).to_have_attribute('data-changed','true')
                expect(get('career-learning-comparison')).to_contain_text('→ 10,000 ₩')
                expect(get('career-pinned')).to_have_attribute('data-ok','true')
        nxt=get('career-learning-next')
        if nxt.is_visible():
            nxt.click()
            expect(get('career-learning-input')).to_be_focused()
            expect(get('career-learning-input')).to_be_in_viewport(ratio=0.99)
    else:
        raise AssertionError('No bounded completion: '+name)
    assert len(clues)==len(values[name]),(lang,name,list(clues))
    wait_saved(p,'proofs.'+name+'.passed',True)
    expect(get('career-deliver')).to_be_disabled()
    jump=get('career-impact-reply')
    expect(jump).to_be_in_viewport(ratio=0.98)
    jump.click()
    expect(get('career-reply-care')).to_be_focused()
    expect(get('career-reply-care')).not_to_be_checked()
    expect(get('career-reply-craft')).not_to_be_checked()
    expect(get('career-deliver')).to_be_disabled()
    if name=='tutor-timezone':
        assert 'D+1 ' not in w.locator('.career-checks').inner_text()
    if name=='transit-logs':
        assert '["' not in w.locator('.career-checks').inner_text()
    get('career-scenario-toggle').click()
    expect(get('career-scenario-actual')).to_have_text('—')
    options=get('career-scenario-select').locator('option').all()
    assert len(options)>=3
    for option in options:
        get('career-scenario-select').select_option(option.get_attribute('value'))
        get('career-scenario-run').click()
        expect(get('career-scenario-result')).to_have_class('career-scenario-ticket matched')
        if name in ('bakery-price','delivery-fees','library-loans'):
            # The large control below the ticket is a real copy of that exact transaction.
            expect(get('shop-trial').locator('[data-ok=true]')).to_be_visible()
    if name=='museum-layout':
        try_gallery_widths(p,get,lang,True)
        expect(get('career-deliver')).to_be_disabled()
    get('career-scenario-toggle').click()
    if index in (0,6,12):
        w.get_by_role('tab').first.click()
        expect(get('career-learning-test')).to_have_count(0)
        expect(get('career-learning-reply')).to_be_visible()
        if name=='bakery-price':
            expect(get('career-learning-saved').locator('[data-changed=true]').first).to_contain_text('→ 10,000 ₩')
        get('career-learning').scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-learning-act-{index//6+1}.png'),animations='disabled')
        p.set_viewport_size({'width':390,'height':844})
        expect(p.locator('#mission-sidebar')).to_have_count(0)
        assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
        get('career-learning').scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-learning-act-{index//6+1}-mobile.png'),animations='disabled')
        p.set_viewport_size({'width':1366,'height':768})
        expect(p.locator('#mission-sidebar')).to_be_visible()
        get('career-learning-reply').click()
        expect(get('career-reply-care')).to_be_focused()
        expect(get('career-deliver')).to_be_disabled()
    return len(options)


def watch_preview(page):
    # Replacing the visible frame can swallow clicks even after its heading appears.
    # Check every edit, including intermediate, incomplete documents.
    page.locator('.authored-preview-viewport').evaluate("""host=>{
        const front=host.querySelector('[data-testid="project-preview"]')
        const problems=window.previewProblems=[]
        const check=records=>{
            const shown=host.querySelectorAll('[data-testid="project-preview"]')
            if(shown.length!==1 || shown[0].inert)problems.push('missing active preview')
            if(records.some(r=>r.attributeName==='srcdoc' && r.target===front))
                problems.push('reloaded the visible document')
            if(shown[0]!==front || !front?.isConnected || host.querySelectorAll('iframe').length!==1)
                problems.push('replaced the preview frame')
            if(front?.getAttribute('sandbox')!=='allow-scripts allow-forms')problems.push('sandbox')
            if(records.some(r=>r.type==='childList' && [...r.removedNodes].includes(front)))
                problems.push('removed the active document')
        }
        check([])
        const observer=new MutationObserver(check)
        observer.observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:['srcdoc','data-testid','inert','sandbox']})
    }""")


def check_project_workspace(page, field, lang, authored):
    """A long line should wrap on screen without changing the saved source or losing the error."""
    get = page.get_by_test_id
    frame = get('project-preview')
    drawer = page.locator('.career-list-toggle')
    expect(drawer).to_be_visible()
    expect(drawer).to_have_attribute('aria-expanded','false')
    expect(page.locator('.career-job-list')).to_be_hidden()
    field.evaluate("e=>e.scrollIntoView({block:'center'})")
    expect(field).to_be_in_viewport(ratio=.96)
    expect(frame).to_be_in_viewport(ratio=.55)
    code,preview = field.bounding_box(),frame.bounding_box()
    assert preview['x'] >= code['x']+code['width'] and abs(preview['width']-360)<1
    before=field.input_value()
    drawer.click()
    expect(page.locator('.career-job-list')).to_be_visible()
    expect(field).to_be_hidden()
    drawer.click()
    expect(field).to_have_value(before)
    # The project and record stay one Tab apart even with the clients tucked away.
    record=get('career-record-button')
    expect(record).to_have_count(1)
    expect(record).to_be_in_viewport(ratio=.98)
    get('career-release-button').focus()
    page.keyboard.press('Tab')
    expect(record).to_be_focused()
    page.keyboard.press('Enter')
    expect(get('career-conclusion')).to_be_visible()
    expect(record).to_have_attribute('aria-pressed','true')
    get('ending-open-release').click()
    expect(field).to_have_value(before)
    expect(drawer).to_have_attribute('aria-expanded','false')
    expect(record).to_have_attribute('aria-pressed','false')
    # A single source row, much taller than the editor, with the error next to its end.
    marker="</article>"
    assert authored.count("</main>")==1
    long_text="A small morning detour. "*105
    broken=authored.replace("</main>","<p>"+long_text+marker+"</main>")
    field.fill(broken)
    get('project-test').click()
    expect(get('release-build')).to_be_disabled()
    get('project-repair-html').click()
    expect(field).to_be_focused()
    expect(field).to_have_value(broken)
    measurement=field.evaluate("""el=>({
        selection:el.value.slice(el.selectionStart,el.selectionEnd),
        bottom:el.scrollHeight-el.scrollTop-el.clientHeight,
        extra:el.scrollWidth-el.clientWidth,
        scroll:el.scrollTop,line:parseFloat(getComputedStyle(el).lineHeight),
        inset:parseFloat(getComputedStyle(el).paddingTop)
    })""")
    offset=(measurement['scroll']-measurement['inset'])%measurement['line']
    assert min(offset,measurement['line']-offset)<=2,measurement
    assert measurement['selection']==marker and measurement['extra']<=1,measurement
    message=page.frame_locator('[data-testid="project-preview"]').get_by_role('status')
    expect(message).to_be_in_viewport(ratio=.98)
    expect(message).to_contain_text('index.html')
    expect(message).to_contain_text('</article>')
    expect(message.get_by_role('heading')).to_have_text({
        'ko':'미리보기를 잠시 멈췄어요','en':'Preview paused','ja':'プレビューを一時停止中','zh':'预览已暂停'
    }[lang])
    assert measurement['scroll']>measurement['line']*8 and measurement['bottom']<measurement['line']*2,measurement
    page.screenshot(path=str(out/f'{lang}-wrapped-project-error.png'),animations='disabled')
    page.keyboard.insert_text('</p>')
    expect(field).to_have_value(broken.replace(marker,'</p>'))
    expect(message).to_have_count(0)
    expect(page.frame_locator('[data-testid="project-preview"]').get_by_role('heading',name='Night routes',exact=True)).to_be_visible()
    # An in-page link may scroll the sandbox while leaving its destination
    # behind the bottom of the jobs window. Test both scroll containers.
    jump='<a href="#afterword">Last stop</a>'
    note='<section id="afterword"><h2>Last stop</h2><details><summary>Time?</summary><p>21:30</p></details></section>'
    linked=authored.replace('</h1>','</h1>'+jump).replace('</main>','<p>'+long_text+'</p>'+note+'</main>')
    field.fill(linked)
    preview=page.frame_locator('[data-testid="project-preview"]')
    preview.get_by_role('link',name='Last stop',exact=True).click()
    target=preview.locator('#afterword')
    try:
        expect(target).to_be_in_viewport(ratio=.95)
        assert target.evaluate("e=>location.hash==='#afterword' && scrollY>0")
    except AssertionError:
        # Capture the two scroll positions without slowing down the first click.
        detail=preview.locator('body').evaluate("""e=>({
            hash:location.hash,top:scrollY,focus:document.activeElement?.localName,
            link:e.querySelector('a')?.getBoundingClientRect().toJSON(),
            destination:e.querySelector('#afterword')?.getBoundingClientRect().toJSON()
        })""")
        detail.update(frame=frame.bounding_box(),editor=field.bounding_box(),
                      jobs=page.locator('.career-main').evaluate('e=>e.scrollTop'))
        (out/f'{lang}-jump-failure.json').write_text(json.dumps(detail),encoding='utf-8')
        raise
    target.locator('summary').focus()
    page.keyboard.press('Enter')
    answer=target.locator('details p')
    expect(answer).to_have_text('21:30')
    expect(answer).to_be_in_viewport(ratio=.95)
    expect(field).to_have_value(linked)

    # A locator click can auto-scroll a hidden link into view. Also exercise
    # keyboard replacement separately, with no click to move the outer window.
    field.fill(broken)
    field.press('Control+Enter')
    get('project-repair-html').click()
    expect(field).to_be_focused()
    expect(field).to_be_in_viewport(ratio=.98)
    expect(get('project-file-index.html')).to_be_in_viewport(ratio=.98)
    jobs=page.locator('.career-main')
    top=jobs.evaluate('e=>e.scrollTop')
    page.keyboard.press('Control+a')
    page.keyboard.insert_text(linked)
    expect(field).to_have_value(linked)
    expect(preview.get_by_role('link',name='Last stop',exact=True)).to_be_in_viewport(ratio=.98)
    expect(field).to_be_in_viewport(ratio=.98)
    expect(get('project-file-index.html')).to_be_in_viewport(ratio=.98)
    assert abs(jobs.evaluate('e=>e.scrollTop')-top)<=1
    field.fill(before)
    print(lang,'preview, wrapped repair and jump link',measurement,flush=True)


def check_return_to_code(page, field):
    """Keep both panes usable after closing an enlarged preview, including below the list tools."""
    get=page.get_by_test_id
    original_size=page.viewport_size
    # The narrow desktop puts the quest above the window. At 1024 it sits alongside it.
    for name,width,height in [('project.json',1024,600),('style.css',1024,720),('index.html',960,640)]:
        page.set_viewport_size({'width':width,'height':height})
        if name=='project.json':
            expect(get('project-list-tools')).to_be_visible()
        else:
            get('project-file-'+name).click()
        expect(get('project-file-'+name)).to_have_attribute('aria-pressed','true')
        source=field.input_value()
        get('project-open-preview').click()
        expect(field).to_be_hidden()
        expect(get('project-expand')).to_be_focused()
        get('project-expand').click()
        expect(field).to_be_focused()
        expect(field).to_have_value(source)
        # Measure before any action can scroll a clipped element back into view.
        expect(field).to_be_in_viewport(ratio=.995)
        expect(get('project-open-preview')).to_be_in_viewport(ratio=.98)
        if name!='project.json':
            expect(get('project-file-'+name)).to_be_in_viewport(ratio=.98)
        frame=get('project-preview')
        expect(frame).to_be_in_viewport(ratio=.995)
        code,view=field.bounding_box(),frame.bounding_box()
        assert view['x']>=code['x']+code['width']-1 and abs(view['width']-360)<1, (code,view)
        assert view['height']>=340 and code['height']>=320, (code,view)
    page.set_viewport_size(original_size)


def exercise_list_tools(browser, seed, lang, kind):
    """Fork the actual pre-release save. The normal custom website run remains untouched."""
    size={'width':1024 if lang in ('ja','zh') else 1280,'height':720}
    copy=browser.new_context(viewport=size,locale=locales[lang][0])
    page=copy.new_page()
    page.set_default_timeout(16000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    get=page.get_by_test_id
    try:
        assert len(seed['gameplay']['career']['completed'])==18
        assert not seed['gameplay']['career']['release']['started']
        page.goto(base,wait_until='networkidle',timeout=60000)
        page.evaluate("""({seed,lang})=>{
            localStorage.setItem('codeshift-intro-demo-v1',JSON.stringify(seed));
            localStorage.setItem('codeshift-language',lang);
        }""",{'seed':seed,'lang':lang})
        page.reload(wait_until='networkidle',timeout=60000)
        get('title-continue').click()
        page.locator('.pc-shortcuts').get_by_role('button',name=locales[lang][1],exact=True).click()
        # A resumed campaign with all districts cleared opens the project chooser directly.
        expect(get('project-choice-website')).to_be_visible()
        get('project-choice-'+kind).click()
        get('project-starter-delivered').check()
        get('portfolio-toggle').click()
        def district_checks(district):
            return get('portfolio-district-'+str(district)).locator('input:checked').count()
        assert [district_checks(i) for i in [1,2,3]]==[4,4,4]
        expect(get('portfolio-job-festival-report')).to_be_disabled()
        get('portfolio-clear').click()
        expect(get('release-start')).to_be_disabled()
        expect(get('portfolio-count')).to_have_text('0 / 12')
        get('portfolio-reset').click()
        expect(get('release-start')).to_be_enabled()
        get('portfolio-job-bakery-price').uncheck()
        get('portfolio-job-festival-report').check()
        assert [district_checks(i) for i in [1,2,3]]==[3,4,5]
        festival=get('portfolio-title-festival-report').inner_text()
        bakery=get('portfolio-title-bakery-price').inner_text()
        picker=get('project-starter-preview')
        assert picker.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        get('portfolio-job-festival-report').scroll_into_view_if_needed()
        page.screenshot(path=str(out/f'{lang}-{kind}-picked.png'),animations='disabled')
        get('portfolio-toggle').click()
        get('release-start').click()
        field=get('project-editor').locator('textarea')
        get('project-test').click()
        expect(get('release-build')).to_be_disabled()
        # Neither the delivered template nor a list preset is sufficient to ship.
        get('project-file-project.json').click()
        get('project-list-toggle').click()
        get('list-last').select_option('2')
        get('list-sort').select_option('name')
        expect(get('list-unique')).to_be_disabled()
        expect(get('list-result')).to_contain_text('2 / 12')
        tools=get('project-list-tools')
        assert tools.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
        tools.scroll_into_view_if_needed()
        page.screenshot(path=str(out/f'{lang}-{kind}-list-tools.png'),animations='disabled')
        original=field.input_value()
        titles=[item['name'] for item in json.loads(original)['items']]
        assert len(titles)==12 and titles[-1]==festival and bakery not in titles
        get('project-list-apply').click()
        expect(field).to_have_value(re.compile('listRules'))
        chosen=field.input_value()
        assert json.loads(chosen)['listRules']=={'last':2,'sortBy':'name'}
        assert json.loads(original)['items']==json.loads(chosen)['items']
        field.press('Control+z')
        expect(field).to_have_value(original)
        field.press('Control+Shift+z')
        expect(field).to_have_value(chosen)
        get('project-test').click()
        expect(get('release-build')).to_be_disabled()
        get('project-file-index.html').click()
        names={'ko':'내 프로젝트','en':'My project','ja':'私のプロジェクト','zh':'我的项目'}
        authored=field.input_value().replace(names[lang],'Night routes')
        assert 'Night routes' in authored
        # The selected results should be usable before the introduction is written.
        # They never replace the player's own title or introduction.
        if kind=='webapp':
            get('project-open-preview').click()
            shelf=page.frame_locator('[data-testid="project-preview"]')
            draft_rows=shelf.locator('[data-app="items"] li')
            expect(draft_rows).to_have_count(2)
            draft_search=shelf.get_by_role('searchbox')
            draft_search.fill(festival)
            expect(draft_rows).to_have_count(1)
            expect(draft_rows.first.locator('p')).to_contain_text('18,000 ₩')
            draft_search.clear()
            expect(draft_rows).to_have_count(2)
            get('project-expand').click()
            expect(field).to_be_focused()
            expect(get('release-build')).to_be_disabled()
        # A name alone cannot ship a pre-filled portfolio. The repair control
        # must land inside the empty paragraph or the empty JSON value.
        field.fill(authored)
        get('project-test').click()
        expect(get('release-build')).to_be_disabled()
        get('project-repair-title').click()
        name='index.html' if kind=='website' else 'project.json'
        expect(get('project-file-'+name)).to_have_attribute('aria-pressed','true')
        expect(field).to_be_focused()
        insertion=field.evaluate('el=>[el.value.slice(0,el.selectionStart),el.value.slice(el.selectionEnd),el.selectionStart===el.selectionEnd]')
        assert insertion[2] and insertion[0].endswith('<p>' if kind=='website' else '"description": "')
        note={'en':'A list for our late-night regulars.','ja':'夜も働く常連さんのための一覧です。',
              'zh':'给夜归的老顾客准备的一份清单。','ko':'늦게 귀가하는 단골을 위한 목록입니다.'}[lang]
        page.keyboard.insert_text(note)
        expect(field).to_have_value(insertion[0]+note+insertion[1])
        if kind=='webapp':
            assert json.loads(field.input_value())['items']==json.loads(original)['items']
            get('project-file-index.html').click()
            expect(field).to_have_value(authored)
        authored=field.input_value()
        if kind=='website':
            check_project_workspace(page,field,lang,authored)
        watch_preview(page)
        # Go back to a previous draft and then forward again in rapid succession.
        for text in ['Night','Night ro','Night rout','Night ro','Night rout']:
            field.fill(authored.replace('Night routes',text))
        field.fill(authored)
        preview=page.frame_locator('[data-testid="project-preview"]')
        # A finished edit can have the same row count as the old document.
        # Check the new revision before using it.
        caret=authored.index('Night routes')
        field.evaluate('(el,at)=>el.setSelectionRange(at,at+5)',caret)
        get('project-open-preview').click()
        expect(get('project-expand')).to_be_focused()
        expect(field).to_be_hidden()
        get('project-preview').scroll_into_view_if_needed()
        expect(preview.get_by_role('heading',name='Night routes',exact=True)).to_be_visible()
        expect(preview.get_by_text(note,exact=True)).to_be_visible()
        expect(get('project-expand')).to_be_in_viewport(ratio=0.98)
        expect(page.locator('.authored-preview > p')).to_be_in_viewport(ratio=0.98)
        expect(get('project-preview')).to_be_in_viewport(ratio=0.98)
        assert preview.locator('html').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        page.screenshot(path=str(out/f'{lang}-{kind}-own-intro.png'),animations='disabled')
        if kind=='website':
            rows=preview.locator('[data-app="catalog"] details')
            expect(rows).to_have_count(2)
            expect(rows.first.locator('summary')).to_be_in_viewport(ratio=0.95)
            rows.first.locator('summary').click()
            expect(rows.first.locator('p')).to_be_visible()
            expect(rows.first).to_have_js_property('open',True)
            assert '→' in rows.first.locator('p').inner_text()
        else:
            rows=preview.locator('[data-app="items"] li')
            expect(rows).to_have_count(2)
            search=preview.get_by_role('searchbox')
            search.fill('unmatched title 123456')
            expect(rows).to_have_count(0)
            search.clear()
            expect(rows).to_have_count(2)
        get('project-expand').click()
        expect(field).to_be_focused()
        assert field.evaluate('el=>el.value.slice(el.selectionStart,el.selectionEnd)')=='Night'
        expect(field).to_have_value(authored)
        get('project-test').click()
        wait_saved(page,'release.proof.passed',True)
        expect(get('release-build')).to_be_enabled()
        expect(get('project-check-status')).to_be_in_viewport(ratio=0.99)
        expect(get('release-build')).to_be_in_viewport(ratio=0.99)
        get('project-file-project.json').click()
        get('project-list-toggle').click()
        get('project-list-clear').click()
        get('project-list-apply').click()
        expect(get('release-build')).to_be_disabled()
        expect(rows).to_have_count(12)
        expect(preview.get_by_role('heading',name='Night routes',exact=True)).to_be_visible()
        expect(page.locator('.authored-preview-viewport')).to_have_attribute('aria-busy','false')
        assert get('project-preview').evaluate("el=>el.contentDocument===null && !el.srcdoc.includes('Night routes')")
        problems=page.evaluate('window.previewProblems')
        assert not problems,problems
        expect(page.locator('.authored-preview-viewport iframe')).to_have_count(1)
        check_return_to_code(page,field)
        assert state(page)['credits']==seed['credits']
        assert not errors,errors
        print(lang,kind,'list rules, undo, preview, retest passed',flush=True)
    except Exception:
        page.screenshot(path=str(out/f'{lang}-{kind}-list-failure.png'),animations='disabled')
        (out/f'{lang}-{kind}-list-failure.txt').write_text(page.locator('body').inner_text(),encoding='utf-8')
        raise
    finally:
        copy.close()


def publish(p,w,lang):
    get=w.get_by_test_id
    get('career-final-project').click()
    get('project-choice-website').click()
    get('release-start').click()
    html=f"""<!doctype html>
<html lang="{lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Side Streets</title><link rel="stylesheet" href="style.css"></head>
<body><main class="walks"><H1>Side Streets</H1><p>Places to wander after our last order.</p>
<h2>Mono Cafe</h2><p>Coffee and a seat on the corner.</p>
<h2>Workshop</h2><p>Make something with a neighbor.</p></main></body></html>"""
    css='body { margin: 0; font-family: system-ui; } .walks { width: 100%; max-width: 960px; padding: 20px; box-sizing: border-box; }'
    # Two independent errors. The second rule, not the earlier valid width, needs attention.
    bad_html=html.replace('corner.</p>', 'corner.</article>')
    bad_css=css+'\n/* ☕ */\n@media (max-width: 520px) {\n  p { colro: teal; }\n}'
    for file,content in [('index.html',bad_html),('style.css',bad_css)]:
        get('project-file-'+file).click()
        get('project-editor').locator('textarea').fill(content)
    get('project-test').click()
    wait_saved(p,'release.proof.passed',False)
    expect(get('release-build')).to_be_disabled()
    expect(get('project-repair-width')).to_contain_text('style.css')
    expect(get('project-repair-width')).to_contain_text('4')
    matched_tags=get('project-repair-html').locator('..').locator(':scope > span')
    expect(matched_tags).to_contain_text('<p>')
    expect(matched_tags).to_contain_text('</article>')
    expect(matched_tags).to_contain_text({'ja':'閉じる前','ko':'열려','en':'still open','zh':'尚未闭合'}[lang])
    expect(get('authored-release')).to_contain_text({
        'ja':'CSS プロパティ','ko':'CSS 속성','en':'Unsupported CSS property','zh':'CSS 属性'
    }[lang])
    p.screenshot(path=str(out/f'{lang}-project-two-errors.png'),animations='disabled')
    for issue,file,wrong,right,original in [
        ('html','index.html','</article>','</p>',bad_html),
        ('width','style.css','colro','color',bad_css),
    ]:
        get('project-repair-'+issue).click()
        expect(get('project-file-'+file)).to_have_attribute('aria-pressed','true')
        field=get('project-editor').locator('textarea')
        expect(field).to_be_focused()
        assert field.evaluate('el=>el.value.slice(el.selectionStart,el.selectionEnd)')==wrong
        assert field.input_value()==original
        p.keyboard.insert_text(right)
        expect(field).to_have_value(original.replace(wrong,right))
        expect(get('release-build')).to_be_disabled()
        if issue=='html':
            get('project-test').click()
            expect(get('project-repair-html')).to_have_count(0)
            expect(get('project-repair-width')).to_be_visible()
    get('project-test').click()
    wait_saved(p,'release.proof.passed',True)
    expect(get('release-build')).to_be_in_viewport(ratio=0.99)
    expect(get('project-check-status')).to_be_in_viewport(ratio=0.99)
    get('release-build').click()
    expect(get('release-publish')).to_be_in_viewport(ratio=0.99)
    get('release-publish').click()
    wait_saved(p,'release.published.version','1.0.0')
    wait_saved(p,'ending','balanced')
    expect(p.get_by_test_id('ending-story')).to_be_visible()
    p.screenshot(path=str(out/f'{lang}-learned-release-ending.png'),animations='disabled')
    p.keyboard.press('Escape')
    p.get_by_test_id('credits-desktop').click()
    # With all 18 clients helped, the next invitation should be a playable shift.
    # Opening it must not grant a stamp, replay the ending or edit the release.
    before=state(p)
    p.locator('.pc-shortcuts').get_by_role('button',name=locales[lang][1],exact=True).click()
    last=get('career-job-festival-report')
    if not last.is_visible():
        w.locator('.career-list-toggle').click()
    last.click()
    follow=get('career-free-play')
    expect(follow).to_have_attribute('data-destination','rush')
    if lang!='ko':
        assert not re.search('[가-힣]',follow.inner_text())
    follow.click()
    expect(get('cafe-rush')).to_be_visible()
    expect(get('rush-shift-bus')).to_have_attribute('aria-pressed','true')
    expect(p.get_by_test_id('ending-story')).to_have_count(0)
    after=state(p)
    assert after['credits']==before['credits'] and after['xp']==before['xp']
    assert after['gameplay']['career']==before['gameplay']['career']
    get('rush-back').click()
    expect(get('neighborhood-map')).to_be_visible()


with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    reports=[]
    try:
        for lang in locales:
            c=b.new_context(viewport={'width':1366,'height':768},locale=locales[lang][0])
            p=c.new_page()
            p.set_default_timeout(12000)
            p.set_default_navigation_timeout(45000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            p.add_locator_handler(p.get_by_test_id('level-up-overlay'),lambda panel:panel.get_by_role('button').last.click())
            w=open_contracts(p,lang)
            expect(w.get_by_test_id('career-job-bakery-price')).to_be_attached()
            assert w.locator('[data-testid^=career-job-]').count()==len(values)==18
            cases=0
            for index,name in enumerate(values):
                print(lang,index+1,name,flush=True)
                before=inspect(p,w,lang,name,index)
                if name in programs:
                    try_program(p,w,lang,name)
                cases+=edit(p,w,lang,name,index)
                assert state(p)['credits']==before['credits']
                w.get_by_test_id('career-reply-'+('care' if index%2==0 else 'craft')).check()
                w.get_by_test_id('career-deliver').click()
                wait_saved(p,'completed.length',index+1)
                assert state(p)['credits']>before['credits']
                # Story stamps stop at four, even if all six clients get help.
                district=index//6+1
                earned=min(4,index%6+1)
                expect(w.get_by_test_id('career-meter-'+str(district))).to_have_text(f'{earned} / 4')
                receipt=w.get_by_test_id('career-payoff')
                response=receipt.get_by_test_id('career-client-response')
                expect(response).to_be_in_viewport(ratio=0.98)
                assert response.locator('p').inner_text().strip()
                if lang!='ko':
                    assert not re.search(r'[가-힣]',response.inner_text())
                expect(receipt.get_by_test_id('career-earned')).to_have_text(f'{earned} / 4')
                extra=index%6+1-earned
                if extra:
                    expect(receipt.get_by_test_id('career-extra')).to_contain_text(str(extra))
                else:
                    expect(receipt.get_by_test_id('career-extra')).to_have_count(0)
                action=receipt.get_by_test_id('career-final-project' if index>=15 else 'career-delivery-map')
                expect(action).to_be_in_viewport(ratio=0.98)
                visit=receipt.get_by_test_id('career-cafe-return')
                if name in ('bakery-price','library-loans'):
                    expect(visit).to_be_in_viewport(ratio=0.98)
                    expect(visit).to_be_enabled()
                else:
                    expect(visit).to_have_count(0)
                if earned==4 and district<3:
                    expect(action).to_contain_text(str(district+1))
                stamps=p.get_by_test_id('quest-district')
                if index>=15:
                    expect(stamps).to_have_count(0)
                else:
                    target=district+int(earned==4)
                    expect(stamps).to_have_attribute('data-district',str(target))
                    expect(stamps.locator('[data-filled=true]')).to_have_count(earned if earned<4 else 0)
                if index in (0,2,3,5,15):
                    p.screenshot(path=str(out/f'{lang}-district-after-{index+1}.png'),animations='disabled')
                # The map offers new kinds of problems, even on a linear test route.
                lead={3:'museum-layout', 5:'museum-layout', 9:'transit-logs'}.get(index)
                if lead:
                    saved=state(p)['gameplay']['career']
                    action.click()
                    expect(w.get_by_test_id('map-pin-'+lead)).to_have_attribute('aria-pressed','true')
                    expect(w.get_by_test_id('map-open-request')).to_be_enabled()
                    assert state(p)['gameplay']['career']==saved
                if name in ('bakery-price','florist-stock'):
                    try_follow_up(p,w,lang,name)
                if name in ('bakery-price','library-loans'):
                    visit_repair(p,w,lang,name)
                if index in (0,1):
                    expect(w.get_by_test_id('map-pin-florist-stock')).to_have_attribute('aria-pressed','true')
            first_pins=check_first_choice(b,lang)
            before_release=state(p)
            (out/f'{lang}-before-release.json').write_text(json.dumps(before_release,ensure_ascii=False),encoding='utf-8')
            publish(p,w,lang)
            for kind in ('website','webapp'):
                exercise_list_tools(b,before_release,lang,kind)
            assert not errors,errors
            reports.append(dict(language=lang,jobs=18,typedLearningPathWithManualHelp=True,firstJobPins=first_pins,
                distinctStepClues=sum(map(len,values.values())),liveClueResults=True,
                savedCounterRules=['bakery-price','library-loans'],regularAndSpecial=True,
                realClientScenarios=18,alternatePrograms=list(programs),correctedCaseRuns=cases,simulationPaysNoRewards=True,
                unmarkedCaseChoices=17,workingControlCompared=True,keyboardFeedback=True,
                galleryPreviewKeepsCase=True,galleryBeforeAfterWidths=[360,899,900,901,1200],
                noBlindInspect=True,freeTrialPinned=True,firstJobDisclosure=True,staleResultsCleared=True,
                districtGoalSeparatesOptionalWork=True,variedMapSuggestions=True,postStoryRushWithoutRewards=True,visibleCustomerReplyAndNextStep=True,clientWorkspaceWithoutAutoAccept=True,cafeVisitUsesSelectedJob=True,pairingAndCssErrorRecovery=True,
                inlineProjectPreview=True,wrappedLineRepair=True,localizedDraftNotice=True,projectRecordRoundTrip=True,
                stableOpaqueProjectPreview=True,previewJumpAndAnswerVisible=True,
                portfolioIntroRepair=['website','webapp'],listRulesPreviewAndUndo=['website','webapp'],uppercaseHeadingRecovery=True,firstRelease='1.0.0',newEnding='balanced',errors=errors))
            if lang=='ko':
                (out/'completed-learning-save.json').write_text(json.dumps(state(p),ensure_ascii=False),encoding='utf-8')
            c.close()
        (out/'learning-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps(reports,ensure_ascii=False))
    except Exception:
        p.screenshot(path=str(out/'learning-failure.png'),animations='disabled')
        (out/'learning-failure.txt').write_text(p.locator('body').inner_text(),encoding='utf-8')
        raise
    finally:
        b.close()
