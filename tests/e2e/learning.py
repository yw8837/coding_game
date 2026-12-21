"""Continue the four actual café saves through inspection, repair, replies and 1.0."""
from pathlib import Path
import json
import os
import re
from playwright.sync_api import sync_playwright, expect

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


def inspect(p,w,lang,name,index):
    get=w.get_by_test_id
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
        expect(get('case-options').locator('[data-result=unknown]')).to_have_count(count)
        if lang!='ko':
            assert not re.search('[가-힣]',receipt.inner_text()+get('case-options').inner_text()),(lang,name,receipt.inner_text())
        if name=='library-loans':
            # Four books are declined as expected. Contrast this with the third book.
            p.keyboard.press('Tab')
            expect(options.nth(1)).to_be_focused()
            p.keyboard.press('Enter')
            expect(options.nth(1)).to_have_attribute('data-result','match')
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
        if name=='library-loans':
            expect(options.nth(1)).to_have_attribute('data-result','match')
            expect(get('loan-meter')).to_contain_text('2 + 1 = 3')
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
            expect(get('career-learning-clue')).to_be_visible()
            expect(field).to_have_value(draft)
            assert get('career-learning-apply').is_disabled()==(not draft.strip())
            step=w.locator('.career-learning-progress [aria-current=step]').get_attribute('data-testid')
            i=int(step.rsplit('-',1)[1])
            field.fill(values[name][i])
            field.press('Enter')
            expect(feedback).to_have_class(re.compile(r'\bdone\b'))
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
                expect(get('career-pinned')).to_have_attribute('data-ok','true')
        nxt=get('career-learning-next')
        if nxt.is_visible():
            nxt.click()
            expect(get('career-learning-input')).to_be_focused()
            expect(get('career-learning-input')).to_be_in_viewport(ratio=0.99)
    else:
        raise AssertionError('No bounded completion: '+name)
    wait_saved(p,'proofs.'+name+'.passed',True)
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
    get('career-scenario-toggle').click()
    if index in (0,6,12):
        w.get_by_role('tab').first.click()
        get('career-learning').scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-learning-act-{index//6+1}.png'),animations='disabled')
        p.set_viewport_size({'width':390,'height':844})
        expect(p.locator('#mission-sidebar')).to_have_count(0)
        assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
        get('career-learning').scroll_into_view_if_needed()
        p.screenshot(path=str(out/f'{lang}-learning-act-{index//6+1}-mobile.png'),animations='disabled')
        p.set_viewport_size({'width':1366,'height':768})
        expect(p.locator('#mission-sidebar')).to_be_visible()
    return len(options)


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
    for file,content in [('index.html',html),('style.css',css)]:
        get('project-file-'+file).click()
        get('project-editor').locator('textarea').fill(content)
    get('project-test').click()
    wait_saved(p,'release.proof.passed',True)
    get('release-build').click()
    get('release-publish').click()
    wait_saved(p,'release.published.version','1.0.0')
    wait_saved(p,'ending','balanced')
    expect(p.get_by_test_id('ending-story')).to_be_visible()
    p.screenshot(path=str(out/f'{lang}-learned-release-ending.png'),animations='disabled')
    p.keyboard.press('Escape')
    p.get_by_test_id('credits-desktop').click()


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
            publish(p,w,lang)
            assert not errors,errors
            reports.append(dict(language=lang,jobs=18,typedLearningPathWithManualHelp=True,
                realClientScenarios=18,alternatePrograms=list(programs),correctedCaseRuns=cases,simulationPaysNoRewards=True,
                unmarkedCaseChoices=17,workingControlCompared=True,keyboardFeedback=True,
                noBlindInspect=True,freeTrialPinned=True,firstJobDisclosure=True,staleResultsCleared=True,
                uppercaseHeadingRecovery=True,firstRelease='1.0.0',newEnding='balanced',errors=errors))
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
