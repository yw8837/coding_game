"""Play client follow-ups. Even all hints together must leave the broken editor untouched."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
import os
import re

base = os.environ.get('CODESHIFT_QA_URL', 'http://127.0.0.1:5173/')
out = Path(os.environ.get('CODESHIFT_QA_DIR', 'output/coach-qa'))
out.mkdir(parents=True, exist_ok=True)

audit_inputs={
 'receipt':{'price':500,'quantity':0},'discount':{'total':10000},
 'stock':{'quantity':0,'stock':5},'fallback':{'fee':0},
 'sum':{'orders':[{'price':500,'quantity':2}]},'catalog':{'items':[{'name':'tea','stock':0}]},
 'dedupe':{'names':['A','a']},'report':{'orders':[{'paid':False,'total':500}]},
 'endpoint':{'path':'/other','method':'POST'},
 'retry':{'requests':[{'id':'a','amount':500},{'id':'b','amount':100},{'id':'a','amount':500}]},
 'atomic':{'stock':5,'quantities':[2,-1]},'cache':{'now':10,'ttl':5,'fresh':'new','cache':{'savedAt':5,'value':'old'}}
}

# Alternative player programs, independent of the in-game examples.
programs = {
    'receipt': 'return input.quantity * input.price;',
    'discount': 'return input.total < 10000 ? input.total : input.total - 1000;',
    'stock': 'return input.stock >= input.quantity && input.quantity >= 1;',
    'fallback': 'if (input.fee === null) return 3000; return input.fee;',
    'sum': 'return input.orders.reduce((cost, row) => cost + row.quantity * row.price, 0);',
    'catalog': 'const menu=[]; for (const row of input.items) { if (row.stock) menu.push(row.name); } return menu;',
    'dedupe': 'const list=[]; for (const raw of input.names) { const value=raw.toLowerCase().trim(); if (value && !list.includes(value)) list.push(value); } return list;',
    'report': 'const paid=input.orders.filter(row => row.paid); return {count:paid.length, total:paid.reduce((n,row)=>n+row.total, 0)};',
    'endpoint': 'if (input.path === "/api/menu") return input.method === "GET" ? 200 : 405; return 404;',
    'retry': 'let sum=0; const ids=[]; for (const r of input.requests) { if (!ids.includes(r.id)) { sum+=r.amount; ids.push(r.id); } } return sum;',
    'atomic': 'let left=input.stock; for (const n of input.quantities) { if (n < 1 || n > left) return input.stock; left-=n; } return left;',
    'cache': 'const c=input.cache; if (c === null || input.now < c.savedAt || input.now >= c.savedAt + input.ttl) return input.fresh; return c.value;'
}


def state(p):
    return p.evaluate("JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'))")


def wait_lab(p, name, expression):
    p.wait_for_function("""name => {
        const lab=JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).gameplay.lab;
        return """+expression+"; }", arg=name)


def acknowledge_level(p):
    overlay = p.get_by_test_id('level-up-overlay')
    if overlay.is_visible():
        overlay.get_by_role('button').last.click()
        expect(overlay).to_have_count(0)


def open_lab(p, lang, returning=False):
    label = {'ko':'연습 의뢰','en':'Practice jobs','ja':'練習の依頼','zh':'练习委托'}[lang]
    shortcut=p.locator('.pc-shortcuts').get_by_role('button', name=label, exact=True)
    expect(shortcut).to_have_count(1 if returning else 0)
    p.locator('.pc-start-button').click()
    p.locator('.pc-start-apps').get_by_role('button', name=label, exact=True).click()
    p.get_by_test_id('code-lab-tab').click()
    toggle = p.get_by_test_id('lab-expert-toggle')
    if toggle.get_attribute('aria-pressed') == 'true':
        toggle.click()
    expect(toggle).to_have_attribute('aria-pressed','false')


def select_job(p, name):
    button=p.get_by_test_id('lab-job-'+name)
    if not button.is_visible():
        p.locator('.lab-list-toggle').click()
    button.click()
    expect(button).to_have_attribute('aria-current','page')


def check_resizing(p, lang):
    panel=p.locator('#mission-sidebar')
    toggle=p.locator('.pc-topbar button[aria-expanded]')
    expect(panel).to_be_visible()
    p.set_viewport_size({'width':1000,'height':680})
    expect(panel).to_have_count(0)
    expect(p.locator('.pc-compact-quest')).to_be_visible()
    p.set_viewport_size({'width':390,'height':844})
    expect(toggle).to_have_attribute('aria-expanded','false')
    expect(p.locator('.pc-quest-backdrop')).to_have_count(0)
    assert not p.evaluate('document.documentElement.scrollWidth>innerWidth')
    p.screenshot(path=str(out/f'{lang}-lab-mobile.png'), animations='disabled')
    toggle.click()
    expect(panel).to_be_visible()
    p.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    expect(toggle).to_be_focused()
    p.set_viewport_size({'width':1440,'height':960})
    expect(panel).to_be_visible()
    toggle.click()
    p.set_viewport_size({'width':960,'height':640})
    expect(p.locator('.pc-compact-quest')).to_be_visible()
    toggle.click()
    expect(panel).to_be_visible()
    p.set_viewport_size({'width':1440,'height':960})
    expect(panel).to_have_count(0)
    toggle.click()
    expect(panel).to_be_visible()


def play_job(p, name, lang):
    get = p.get_by_test_id
    select_job(p, name)
    if lang!='ko':
        assert not re.search('[가-힣]',get('lab-client-story').inner_text())
    editor=get('lab-source').locator('textarea')
    before=editor.input_value()
    earned=state(p)['credits']
    get('lab-observe').click()
    if name in ('receipt','discount'):
        first, second = ('add','multiply') if name=='receipt' else ('greater','inclusive')
        get('lab-operator-'+first).click()
        first_result=get('lab-operator-result').inner_text()
        get('lab-operator-'+second).click()
        assert get('lab-operator-result').inner_text()!=first_result
        expect(editor).to_have_value(before)
    helpers=p.locator('.lab-help-buttons button')
    helpers.nth(0).click()
    helpers.nth(1).click()
    get('lab-example-toggle').click()
    expect(get('lab-example-apply')).to_have_count(0)
    first_result=get('lab-sample-output').inner_text()
    get('lab-switch-input').click()
    assert get('lab-sample-output').inner_text()!=first_result
    assert get('lab-experiment').locator('pre').inner_text() not in before
    if name=='receipt':
        p.screenshot(path=str(out/f'{lang}-lab-experiment.png'), animations='disabled')
    get('lab-return-source').click()
    expect(editor).to_be_focused()
    expect(editor).to_have_value(before)
    get('lab-run').click()
    wait_lab(p, name, 'lab.proofs[name]?.passed === false')
    assert name not in state(p)['gameplay']['lab']['completed']
    assert state(p)['credits']==earned
    source='function solve(input) {\n  '+programs[name]+'\n}'
    editor.fill(source)
    editor.press('Control+Enter')
    wait_lab(p, name, 'lab.proofs[name]?.passed === true')
    acknowledge_level(p)
    expect(get('lab-client-reply')).to_be_visible()
    if lang!='ko':
        assert not re.search('[가-힣]',get('lab-client-reply').inner_text())
    paid=state(p)['credits']
    assert paid>earned
    get('lab-run').click()
    assert state(p)['credits']==paid
    if name=='receipt':
        get('lab-feedback').evaluate('(el)=>el.scrollIntoView({block:"center"})')
        p.screenshot(path=str(out/f'{lang}-lab-first-success.png'), animations='disabled')
    get('lab-audit-now').click()
    field=get('lab-audit-input')
    expect(field).to_be_focused()
    get('lab-audit-run').click()
    assert state(p)['credits']==paid
    field.fill(json.dumps(audit_inputs[name]))
    get('lab-audit-run').click()
    wait_lab(p, name, 'lab.audited.includes(name)')
    acknowledge_level(p)
    assert state(p)['credits']==paid+30
    get('lab-audit-run').click()
    assert state(p)['credits']==paid+30
    get('lab-new-data').click()
    wait_lab(p, name, '!lab.proofs[name] && lab.seeds[name]===2')
    get('lab-run').click()
    wait_lab(p, name, 'lab.proofs[name]?.seed === 2 && lab.proofs[name].passed')
    assert state(p)['credits']==paid+30


with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome', headless=True)
    reports=[]
    try:
        for lang,locale in [('ko','ko-KR'),('en','en-US'),('ja','ja-JP'),('zh','zh-CN')]:
            c=b.new_context(viewport={'width':1440,'height':960}, locale=locale)
            p=c.new_page()
            p.set_default_timeout(12000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            p.goto(base, wait_until='networkidle')
            p.get_by_test_id('title-settings').click()
            p.get_by_role('combobox',name='Language').select_option(lang)
            p.keyboard.press('Escape')
            p.get_by_test_id('title-new').click()
            open_lab(p, lang)
            for name in audit_inputs:
                print(f'{lang} · {name}', flush=True)
                play_job(p,name,lang)
            saved=state(p)
            assert len(saved['gameplay']['lab']['completed'])==len(saved['gameplay']['lab']['audited'])==12
            assert saved['gameplay']['career']['completed']==[] and saved['completed']==[]
            check_resizing(p, lang)
            p.reload(wait_until='networkidle')
            p.get_by_test_id('title-continue').click()
            open_lab(p, lang, returning=True)
            assert state(p)['gameplay']['lab']['completed']==saved['gameplay']['lab']['completed']
            assert state(p)['credits']==saved['credits']
            select_job(p, 'receipt')
            editor=p.get_by_test_id('lab-source').locator('textarea')
            editor.fill('function solve(input) { while (true) {} }')
            editor.press('Control+Enter')
            wait_lab(p,'receipt',"lab.proofs[name]?.cases[0].error?.kind==='budget'")
            p.get_by_test_id('lab-restore').click()
            p.get_by_test_id('lab-operator-multiply').click()
            p.get_by_test_id('lab-run').click()
            wait_lab(p,'receipt',"lab.proofs[name]?.passed===false && !lab.proofs[name]?.cases[0].error")
            editor.fill('function solve(input) { '+programs['receipt']+' }')
            p.get_by_test_id('lab-run').click()
            wait_lab(p,'receipt','lab.proofs[name]?.passed===true')
            assert state(p)['credits']==saved['credits']
            assert not errors,errors
            reports.append(dict(language=lang,jobs=12,audits=12,alternativeSolutions=True,
                hintsDoNotWrite=True,unmodifiedStarterRejected=True,noDuplicateRewards=True,
                newDataAndReload=True,budgetRecovery=True,questPanelResizing=True,mobileDocumentOverflow=False,pageErrors=errors))
            c.close()
        (out/'code-lab-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps(reports,ensure_ascii=False))
    except Exception:
        p.screenshot(path=str(out/'code-lab-failure.png'),animations='disabled')
        (out/'code-lab-failure.txt').write_text(p.locator('body').inner_text(),encoding='utf-8')
        raise
    finally:
        b.close()
