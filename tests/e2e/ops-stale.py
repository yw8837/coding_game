"""Earn Python and SQL deliveries from coach.py café saves using only the game controls.

The inputs below are independent implementations. The game does not reveal its
solution or report progress to the test through a private interface.
"""
from pathlib import Path
import json
import os
import re
import traceback
from playwright.sync_api import sync_playwright, expect

url = os.getenv('CODESHIFT_QA_URL', 'http://127.0.0.1:5173/')
out = Path(os.getenv('CODESHIFT_QA_DIR', 'output/coach-qa'))
out.mkdir(parents=True, exist_ok=True)
saves = Path(os.getenv('CODESHIFT_OPS_SAVES', str(out)))
key = 'codeshift-intro-demo-v1'
locales = {
    'en': ('en-US', 'Terminal', 'Needs a fix', 'Not checked', 'Passed'),
    'ko': ('ko-KR', '터미널', '다시 확인', '재검사 필요', '통과'),
    'ja': ('ja-JP', 'ターミナル', '要修正', '要再検査', '合格'),
    'zh': ('zh-CN', '终端', '需要修改', '需要重新检查', '通过'),
}

# ID, source file, input file, pay, XP, working program.
python_cases = [
    ('bakery-receipts', 'receipt.py', 'orders.csv', 220, 100, """import csv
bill = 0
with open('orders.csv', encoding='utf-8') as handle:
    for item in csv.DictReader(handle):
        units = int(item['qty'])
        cost = units * int(item['price'])
        print(f"{item['item']} x{units} = {cost:,}")
        bill = bill + cost
print(f"TOTAL {bill:,}")
"""),
    ('florist-restock', 'restock.py', 'stock.csv', 240, 110, """import csv
orders = []
with open('stock.csv', encoding='utf-8') as f:
    for flower in csv.DictReader(f):
        if int(flower['stock']) >= 5:
            continue
        orders.append(flower['name'])
        print(f"ORDER {flower['name']} ({flower['stock']} left)")
print(f"{len(orders)} flowers to order")
"""),
    ('club-contacts', 'contacts.py', 'signups.txt', 260, 120, """contacts = []
with open('signups.txt', encoding='utf-8') as invitations:
    for raw in invitations:
        address = raw.lower().strip()
        if address and address not in contacts:
            contacts.append(address)
print(f"{len(contacts)} members")
for address in contacts:
    print(address)
"""),
    ('festival-tally', 'tally.py', 'sales.csv', 300, 130, """import csv
income = {}
with open('sales.csv', encoding='utf-8') as f:
    for sale in csv.DictReader(f):
        name = sale['booth']
        if name not in income:
            income[name] = 0
        income[name] = income[name] + int(sale['amount'])
place = 0
for name, earned in sorted(income.items(), key=lambda pair: -pair[1]):
    place += 1
    print(f"{place}. {name} {earned:,}")
"""),
    ('library-overdue', 'overdue.py', 'loans.csv', 340, 150, """import csv
with open('loans.csv', encoding='utf-8') as f:
    for loan in csv.DictReader(f):
        late = int(loan['days_late'])
        if late < 1:
            continue
        cost = late * 100
        if late > 7:
            cost = late * 200 - 700
        if cost > 3000:
            cost = 3000
        print(f"NOTICE {loan['name']}: '{loan['title']}' is {late} days late. Fee {cost:,}")
"""),
]
sql_cases = [
    ('cafe-menu', 'query.sql', 'cafe.db', 240, 110,
     'SELECT name AS item, price AS cost FROM menu WHERE 1 = available ORDER BY name;'),
    ('market-deals', 'query.sql', 'market.db', 260, 120,
     'SELECT name, price FROM products WHERE on_sale = 1 AND stock >= 1 AND 3000 >= price ORDER BY price ASC;'),
    ('school-top', 'query.sql', 'academy.db', 280, 130,
     "SELECT student, score FROM scores WHERE 'math' = subject ORDER BY score DESC LIMIT 3;"),
    ('clinic-queue', 'query.sql', 'clinic.db', 320, 150,
     "SELECT name AS patient, dept AS department, priority AS urgency, arrived AS arrival FROM patients WHERE 'waiting' = status ORDER BY priority DESC, arrived ASC LIMIT 5;"),
    ('festival-sales', 'query.sql', 'festival.db', 360, 170,
     'SELECT booth, COUNT(*) AS tickets, SUM(amount) AS revenue FROM sales GROUP BY booth HAVING SUM(amount) >= 50000 ORDER BY revenue DESC;'),
]


def state(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', key)


def payment(save):
    return save['credits'], save['xp']


def capture(page, name):
    page.screenshot(path=str(out / (name + '.png')), animations='disabled')


def open_app(page, lang, app):
    page.get_by_test_id('show-desktop').click()
    shortcuts = page.locator('.pc-shortcuts')
    if app == 'terminal':
        shortcuts.get_by_role('button', name=locales[lang][1], exact=True).click()
        expect(page.locator('.pc-window[data-active=true] .terminal-form input')).to_be_visible()
    else:
        shortcuts.get_by_text({'python':'Python','sql':'SQL'}[app], exact=True).click()
        expect(page.get_by_test_id('ops-lab-' + app)).to_be_visible()


def command(page, text, error=False, *, queued=False):
    terminal = page.locator('.pc-window[data-active=true]')
    field = terminal.locator('.terminal-form input')
    if queued:
        expect(field).to_have_value(text)
    else:
        field.fill(text)
    field.press('Enter')
    page.wait_for_function("([k,s]) => JSON.parse(localStorage.getItem(k)).history.at(-1)?.command === s",
                           arg=[key, text])
    result = state(page)['history'][-1]
    assert result['error'] == error, (text, result)
    if not text.startswith('code '):
        expect(field).to_have_value('')
    return result['output']


def open_job(page, lang, track, job):
    open_app(page, lang, track)
    lab = page.get_by_test_id('ops-lab-' + track)
    entry = lab.get_by_test_id('ops-job-' + job)
    if entry.get_attribute('aria-current') != 'true':
        entry.click()
    expect(entry).to_have_attribute('aria-current', 'true')
    return lab


def edit(page, folder, source, body):
    command(page, 'code ' + source)
    path = folder + '/' + source
    expect(page.get_by_test_id('virtual-file-path')).to_have_text(path)
    editor = page.get_by_test_id('virtual-file-source').locator('textarea')
    editor.fill(body)
    page.wait_for_function("([k,path,body]) => JSON.parse(localStorage.getItem(k)).machines.local.files[path] === body",
                           arg=[key,path,body])
    page.get_by_test_id('virtual-file-terminal').click()


def dismiss_level(page):
    overlay = page.get_by_test_id('level-up-overlay')
    if overlay.is_visible():
        page.keyboard.press('Escape')
        expect(overlay).to_have_count(0)


def check_badge(lab, name, delivered):
    expect(lab.locator('.ops-run .ops-badge')).to_have_text(name)
    expect(lab.locator('.ops-world.is-done')).to_have_count(int(delivered))
    expect(lab.locator('.ops-world-status.is-match')).to_have_count(int(delivered))
    if not delivered:
        expect(lab.locator('.ops-world-status')).not_to_contain_text('Delivered!')


def ensure_localized(text, lang):
    if lang != 'ko':
        assert not re.search('[가-힣]', text), (lang, text[:350])


def check_work_action(page, job):
    guide = page.locator('[data-testid=context-work-guide]:visible').first
    expect(guide).to_have_attribute('data-work-id',job)
    action = guide.get_by_test_id('work-task-action')
    expect(action).to_be_enabled()
    assert action.evaluate("""button => {
        const rect = button.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(button);
        return button.scrollWidth <= button.clientWidth + 1
          && [...range.getClientRects()].every(r => r.left >= rect.left - 1 && r.right <= rect.right + 1);
    }"""), (job, action.inner_text(), 'clipped work action')
    return action


def replay_examples(page, lab, job, lang):
    scene = lab.locator('.ops-stage')
    comparison = lab.locator('.ops-view button')
    examples = lab.locator('.ops-replay button')
    expect(examples).to_have_count(3)
    original = scene.inner_text()
    seen = set([original])
    before = state(page)
    for index in [1,2]:
        button = lab.get_by_test_id('ops-replay-'+str(index))
        button.click()
        expect(button).to_have_attribute('aria-pressed', 'true')
        fixed = scene.inner_text()
        assert fixed not in seen, (job, lang, index, fixed)
        seen.add(fixed)
        if job == 'bakery-receipts':
            expect(scene.locator('.ops-paper .is-total')).to_have_text('TOTAL '+('22,100' if index == 1 else '39,600'))
        if job == 'cafe-menu':
            shown = scene.locator('.ops-menu-item:not(.is-gone) span').all_inner_texts()
            assert sorted(shown) == (['₩3,200','₩5,800'] if index == 1 else ['₩4,000','₩5,000','₩6,500']), shown
        if job == 'clinic-queue':
            expect(scene.locator('.ops-called time')).to_have_count(3 if index == 1 else 5)
        if job == 'library-overdue' and index == 1:
            expect(scene).to_contain_text('Fee 700')
            expect(scene).to_contain_text('Fee 900')
        if index == 2 and job in ['bakery-receipts', 'cafe-menu', 'festival-sales']:
            lab.locator('.ops-world').scroll_into_view_if_needed()
            capture(page,f'{lang}-ops-{job}-replay')
        comparison.last.click()
        expect(lab.locator('.ops-world.is-before')).to_be_visible()
        expect(scene).not_to_have_text(fixed, use_inner_text=True)
        expect(scene.locator('.ops-stamp')).to_have_count(0)
        comparison.first.click()
        expect(lab.locator('.ops-world.is-done')).to_be_visible()
        expect(scene).to_have_text(fixed, use_inner_text=True)
    examples.first.click()
    expect(scene).to_have_text(original, use_inner_text=True)
    after = state(page)
    for k in ['history','gameplay','credits','xp','machines']:
        assert before[k] == after[k], (job, lang, k)


def check_missed_case(page, track, lang, folder, source, solution, run, prefix, before, fail):
    if track == 'python':
        partial = solution.replace("cost = units *", "cost = max(1, units) *")
        lost = ['Croissant x0 = 3,500', 'Croissant x0 = 0']
        checks = 2
    else:
        partial = solution.replace('WHERE 1 = available', 'WHERE 1 = available AND price >= 3500')
        lost = [{'en':'No output','ko':'출력 없음','ja':'出力なし','zh':'无输出'}[lang], 'Scone | 3200']
        checks = 1
    assert partial != solution
    open_app(page, lang, 'terminal')
    # Completion inserts one identifier, never the entire solution or a delivery.
    command(page,'code '+source)
    editor = page.get_by_test_id('virtual-file-source').locator('textarea')
    original = editor.input_value()
    fragment,token = ('csv.Di','csv.DictReader') if track=='python' else ('sel','SELECT')
    editor.fill(fragment)
    editor.press('Control+Space')
    choice = page.get_by_test_id('virtual-file-editor').locator('.editor-completions .selected')
    expect(choice).to_have_text(token)
    editor.press('Tab')
    expect(editor).to_have_value(token)
    editor.press('Control+z')
    expect(editor).to_have_value(fragment)
    editor.press('Control+z')
    expect(editor).to_have_value(original)
    assert payment(state(page)) == payment(before)
    page.get_by_test_id('virtual-file-terminal').click()
    edit(page,folder,source,partial)
    result = command(page,run,error=True)
    assert result.count('✔') == checks and '✘' in result, result
    job = folder.split('/')[-1]
    lab = open_job(page, lang, track, job)
    check_badge(lab, fail, False)
    feedback = lab.locator('.ops-missed')
    expect(feedback).to_be_in_viewport(ratio=.98)
    expect(feedback.locator('dd')).to_have_text(lost)
    ensure_localized(feedback.inner_text(), lang)
    expect(lab.locator('.ops-replay')).to_have_count(0)
    expect(lab.locator('.ops-complete')).to_have_count(0)
    assert state(page)['gameplay']['ops']['completed'] == before['gameplay']['ops']['completed']
    assert payment(state(page)) == payment(before)
    capture(page,prefix+'-missed')
    # The failing row opens the exact file with a reminder. The reminder is
    # about the previous run and must not award credit for an untested edit.
    expect(lab.get_by_test_id('ops-original-label')).to_be_visible()
    previous = state(page)
    feedback.get_by_test_id('ops-fix-source').click()
    expect(page.get_by_test_id('virtual-file-path')).to_have_text(folder+'/'+source)
    reminder = page.get_by_test_id('virtual-editor-last-check')
    expect(reminder).to_be_in_viewport(ratio=.98)
    expect(reminder.locator('code')).to_have_text(lost)
    ensure_localized(reminder.inner_text(),lang)
    editor = page.get_by_test_id('virtual-file-source').locator('textarea')
    expect(editor).to_have_value(partial)
    expect(editor).to_be_in_viewport(ratio=.35)
    capture(page,prefix+'-reminder')
    assert state(page)['history'] == previous['history']
    # Moving between windows or looking around is not a new job check.
    page.get_by_test_id('virtual-file-terminal').click()
    command(page, 'pwd')
    task = page.locator('[data-task-app="editor"]')
    task.click()
    expect(reminder.locator('code')).to_have_text(lost)
    # Re-running unchanged source is a new check, even with the same hash.
    page.get_by_test_id('virtual-file-terminal').click()
    rerun = command(page, run, error=True)
    assert rerun == result
    task.click()
    expect(editor).to_have_value(partial)
    expect(reminder).to_have_count(0)
    assert payment(state(page)) == payment(before)
    # Only an explicit repair link pins the new result again.
    lab = open_job(page, lang, track, job)
    lab.get_by_test_id('ops-fix-source').click()
    expect(reminder.locator('code')).to_have_text(lost)
    editor.fill(solution)
    page.wait_for_function("([k,path,body])=>JSON.parse(localStorage.getItem(k)).machines.local.files[path]===body",
                           arg=[key,folder+'/'+source,solution])
    expect(reminder.locator('code')).to_have_text(lost)
    lab = open_job(page, lang, track, job)
    expect(lab.locator('.ops-missed')).to_have_count(0)
    expect(lab.locator('.ops-replay')).to_have_count(0)
    assert payment(state(page)) == payment(before)
    open_app(page, lang, 'terminal')


def queue_from_editor(page, lang, track, job, index, source, data, run):
    """Use only visible controls. A draft survives an offer until the player explicitly replaces it."""
    terminal = page.locator('.pc-window[data-active=true] .terminal-form input')
    before = state(page)
    draft = 'ls -l ./unfinished'
    if index == 0:
        terminal.fill(draft)
    for attempt in range(2 if index == 0 else 1):
        lab = open_job(page, lang, track, job)
        lab.locator('.ops-files button').filter(has_text=source).click()
        editor = page.get_by_test_id('virtual-file-editor')
        expect(editor).to_be_visible()
        expect(editor.locator('.virtual-editor-test-note')).to_have_count(0)
        bar = editor.get_by_test_id('virtual-editor-command')
        button = bar.get_by_test_id('virtual-queue-command')
        expect(button.locator('code')).to_have_text(run)
        expect(button).to_be_in_viewport(ratio=.98)
        expect(editor.locator('textarea')).to_be_in_viewport(ratio=.35)
        ensure_localized(bar.inner_text(), lang)
        assert editor.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && [...e.querySelectorAll(".virtual-editor-command *")].every(x=>x.scrollWidth<=x.clientWidth+1 || !x.clientWidth)')
        if index == 0 and attempt == 0:
            capture(page, f'{lang}-ops-{job}-editor')
            editor.get_by_test_id('virtual-file-'+data).click()
            expect(bar).to_have_count(0)
            expect(editor.locator('textarea')).to_have_count(0)
            expect(editor.locator('pre')).to_be_visible()
            editor.get_by_test_id('virtual-file-'+source).click()
            expect(button.locator('code')).to_have_text(run)
        if (index+attempt) % 2 == 0:
            editor.locator('textarea').press('Control+Enter')
        else:
            button.click()
        if index == 0:
            offer = page.get_by_test_id('terminal-command-offer')
            expect(terminal).to_have_value(draft)
            output = page.locator('.pc-window[data-active=true] .terminal-output')
            expect(output.locator('.terminal-entry').last).to_be_in_viewport()
            opened = {'ko':'파일 열기 · ', 'en':'Opening ', 'ja':'ファイルを開きました · ', 'zh':'已打开文件 · '}[lang]
            last_code = next(h for h in reversed(before['history']) if h['command']=='code '+source)
            assert last_code['output'].startswith('Opening /')
            expect(output.locator('.terminal-entry pre').filter(has_text=opened+last_code['output'][8:]).last).to_have_count(1)
            assert output.evaluate('e=>e.scrollHeight-e.scrollTop-e.clientHeight<=2')
            expect(offer.locator('code')).to_have_text(run)
            ensure_localized(offer.inner_text(), lang)
            assert offer.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if attempt == 0:
                capture(page, f'{lang}-ops-{job}-draft')
                offer.get_by_test_id('terminal-keep-command').click()
                expect(offer).to_have_count(0)
                expect(terminal).to_have_value(draft)
                continue
            offer.get_by_test_id('terminal-replace-command').click()
            expect(offer).to_have_count(0)
        expect(terminal).to_have_value(run)
        expect(terminal).to_be_focused()
    after = state(page)
    for name in ['history','gameplay','credits','xp','machines']:
        assert before[name] == after[name], (lang,job,name)


def play_job(page, lang, track, index, entry):
    job, source, data, credits, xp, solution = entry
    folder = '/home/dev/' + ('automation/' if track == 'python' else 'database/') + job
    run = 'python3 ' + source if track == 'python' else f'sqlite3 {data} < {source}'
    _, _, fail, stale, passed = locales[lang]
    prefix = f'{lang}-ops-{job}'
    before = state(page)
    lab = open_job(page, lang, track, job)
    expect(lab.locator('.ops-jobs button')).to_have_count(5)
    expect(lab.locator('.ops-hint')).to_have_count(0)
    expect(lab.locator('.ops-run')).to_have_count(0)
    expect(lab.locator('.ops-replay')).to_have_count(0)
    if index == 0:
        capture(page, prefix+'-offer')
    expect(lab.locator('.ops-brief')).to_be_visible()
    ensure_localized(lab.inner_text(), lang)
    first_scene = lab.locator('.ops-stage').inner_text()
    lab.locator('.ops-view button').last.click()
    expect(lab.locator('.ops-view button').last).to_have_attribute('aria-pressed', 'true')
    expect(lab.locator('.ops-stage')).not_to_have_text(first_scene, use_inner_text=True)
    lab.locator('.ops-view button').first.click()
    expect(lab.locator('.ops-view button').first).to_have_attribute('aria-pressed', 'true')
    accept = lab.get_by_test_id('ops-accept')
    accept.click()
    expect(accept).to_have_count(0)
    expect(lab.locator('.ops-files')).to_contain_text(source)
    expect(lab.locator('.ops-files')).to_contain_text(data)
    after_click = state(page)
    assert after_click['gameplay']['ops']['accepted'].count(job) == 1
    assert after_click['gameplay']['ops']['completed'] == before['gameplay']['ops']['completed']
    assert payment(after_click) == payment(before)
    expect(lab.locator('.ops-stage .ops-teaser')).to_have_count(0)
    expect(lab.locator('.ops-teaser')).to_be_visible()
    assert lab.locator('.ops-stage').evaluate("""el=>{
        const a=el.getBoundingClientRect();
        const b=el.parentElement.querySelector('.ops-teaser').getBoundingClientRect();
        return a.bottom<=b.top && getComputedStyle(el.querySelector('.ops-scene')).filter==='none';
    }""")
    check_work_action(page, job)
    if index == 0:
        expect(lab.locator('.ops-view')).to_be_in_viewport(ratio=.98)
        lab.locator('.ops-stage').scroll_into_view_if_needed()
        capture(page, prefix+'-accepted')
        # The command shortcut only fills the terminal. It cannot execute a fix.
        lab.locator('.ops-steps .ops-cmd').first.click()
        expect(page.locator('.pc-window[data-active=true] .terminal-form input')).to_have_value(re.compile(r'^sudo apt (update|install .+)$'))
        assert state(page)['history'] == after_click['history']
    else:
        open_app(page, lang, 'terminal')
    tool = 'python3' if track == 'python' else 'sqlite3'
    machine = after_click['machines']['local']
    if tool not in machine['tools']:
        if not machine['updated']:
            command(page, 'sudo apt update')
        command(page, 'sudo apt install ' + tool)
    command(page, 'cd ~' + folder[len('/home/dev'):])
    assert state(page)['machines']['local']['cwd'] == folder
    inspection = 'cat ' + data if track == 'python' else f'sqlite3 {data} ".schema"'
    assert command(page, inspection).strip()
    if track == 'sql':
        # Even a correct ad-hoc SELECT is not a delivery from the requested file.
        command(page, f'sqlite3 {data} "{solution}"')
        assert job not in state(page)['gameplay']['ops']['completed']
    failed = command(page, run, error=True)
    assert '✘' in failed and payment(state(page)) == payment(before), (job, failed)
    failure_text = page.locator('.pc-window[data-active=true] .terminal-entry').last.inner_text()
    ensure_localized(failure_text, lang)
    check_work_action(page, job)
    if index == 0:
        capture(page, prefix+'-error')
    lab = open_job(page, lang, track, job)
    check_badge(lab, fail, False)
    expect(lab.locator('.ops-world .ops-hint-button')).to_be_in_viewport(ratio=.98)
    expect(lab.locator('.ops-replay')).to_have_count(0)
    if job != 'library-overdue':
        expect(lab.locator('.ops-difference dd')).to_have_count(2)
    if index == 0:
        lab.locator('.ops-difference').scroll_into_view_if_needed()
        capture(page, prefix+'-difference')
    expect(lab.locator('.ops-complete')).to_have_count(0)
    expect(lab.locator('.ops-hint')).to_have_count(0)
    expect(lab.locator('.ops-hint-button')).to_be_enabled()
    if index != 0:
        lab.locator('.ops-hint-button').click()
        expect(lab.locator('.ops-hint')).to_have_count(1)
        ensure_localized(lab.locator('.ops-hint').inner_text(), lang)
        if index == 1:
            files_before = state(page)['machines']['local']['files']
            for count in [2, 3]:
                lab.locator('.ops-hint-button').click()
                expect(lab.locator('.ops-hint')).to_have_count(count)
            lab.locator('.ops-hide-hint').click()
            expect(lab.locator('.ops-hint')).to_have_count(0)
            assert files_before == state(page)['machines']['local']['files']
            assert payment(state(page)) == payment(before)
    if index == 0:
        check_missed_case(page,track,lang,folder,source,solution,run,prefix,before,fail)
    else:
        open_app(page, lang, 'terminal')
        edit(page, folder, source, solution)
    queue_from_editor(page, lang, track, job, index, source, data, run)
    text = command(page, run, queued=True)
    assert text.count('✔') == 3, (job, text)
    expect(page.get_by_test_id('virtual-editor-last-check')).to_have_count(0)
    dismiss_level(page)
    delivered = state(page)
    assert payment(delivered) == (before['credits'] + credits, before['xp'] + xp)
    assert delivered['gameplay']['ops']['completed'] == before['gameplay']['ops']['completed'] + [job]
    assert delivered['gameplay']['ops']['runs'][job]['passed'] is True
    ensure_localized(page.locator('.pc-window[data-active=true] .terminal-entry').last.inner_text(), lang)
    check_work_action(page,job).click()
    lab = page.locator('.pc-window[data-active=true]').get_by_test_id('ops-lab-'+track)
    expect(lab.get_by_test_id('ops-job-'+job)).to_have_attribute('aria-current','true')
    expect(lab.locator('.ops-replay')).to_be_in_viewport(ratio=.98)
    check_badge(lab, passed, True)
    expect(lab.locator('.ops-missed')).to_have_count(0)
    expect(lab.locator('.ops-complete blockquote')).to_be_visible()
    ensure_localized(lab.inner_text(), lang)
    assert lab.locator('.ops-world').evaluate('el=>el.scrollWidth <= el.clientWidth+1')
    lab.locator('.ops-world').scroll_into_view_if_needed()
    capture(page, prefix+'-pass')
    replay_examples(page, lab, job, lang)
    open_app(page, lang, 'terminal')
    command(page, 'pwd')
    again = command(page, run)
    assert again.count('✔') == 3 and payment(state(page)) == payment(delivered)
    if index == 0:
        # Retain the historical completion but remove proof for the changed file.
        edit(page, folder, source, 'print(1 / 0)' if track=='python' else 'SELECT missing FROM nowhere;')
        lab = open_job(page, lang, track, job)
        check_badge(lab, stale, False)
        expect(lab.locator('.ops-replay')).to_have_count(0)
        expect(lab.locator('.ops-hint')).to_have_count(0)
        capture(page, prefix+'-changed')
        open_app(page, lang, 'terminal')
        command(page, run, error=True)
        lab = open_job(page, lang, track, job)
        check_badge(lab, fail, False)
        expect(lab.locator('.ops-hint')).to_have_count(0)
        lab.locator('.ops-hint-button').click()
        expect(lab.locator('.ops-hint')).to_have_count(1)
        open_app(page, lang, 'terminal')
        edit(page, folder, source, solution)
        command(page, run)
        lab = open_job(page, lang, track, job)
        check_badge(lab, passed, True)
        capture(page, prefix+'-rechecked')
    assert payment(state(page)) == payment(delivered)
    assert state(page)['gameplay']['ops'] == delivered['gameplay']['ops']
    return dict(job=job, lang=lang, datasets=3, replays=2, starterRejected=True, rewardOnce=True,
                editorQueued=True, draftPreserved=index == 0, readOnlyChecked=index == 0,
                mismatchToEditor=index == 0, completedAndUndone=index == 0,
                staleAndRechecked=index == 0, missedCaseSeen=index == 0, gain=[credits,xp], firstError=failure_text[-480:])


def play(browser, lang, report):
    seed = json.loads((saves / f'{lang}-cafe-save.json').read_text(encoding='utf8'))
    assert seed['completed'] == [0,1,2] and seed['gameplay']['openingCelebrated']
    assert not seed['gameplay']['ops']['accepted'] and not seed['gameplay']['ops']['completed']
    width,height = map(int, os.getenv('CODESHIFT_OPS_SIZE','1366x768').split('x'))
    context = browser.new_context(locale=locales[lang][0],viewport=dict(width=width,height=height))
    page = context.new_page()
    page.set_default_timeout(15000)
    page.on('pageerror', lambda e:report['errors'].append(str(e)))
    try:
        page.goto(url,wait_until='networkidle')
        page.evaluate('([k,s,l])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem("codeshift-language",l)}',
                      [key,seed,lang])
        page.reload(wait_until='networkidle')
        page.get_by_test_id('title-continue').click()
        sql_shortcut = page.locator('.pc-shortcuts').get_by_text('SQL', exact=True)
        expect(page.locator('.pc-shortcuts').get_by_text('Python', exact=True)).to_be_visible()
        expect(sql_shortcut).to_have_count(0)
        for track,cases in [('python',python_cases),('sql',sql_cases)]:
            for i,c in enumerate(cases):
                check = play_job(page, lang, track, i, c)
                report['checks'].append(check)
                print(lang, c[0], 'passed', flush=True)
                if track=='python' and i in [1,2]:
                    expect(sql_shortcut).to_have_count(0 if i==1 else 1)
                    if i==2:
                        open_app(page,lang,'sql')
                        expect(page.locator('.ops-locked')).to_have_count(0)
                        expect(page.get_by_test_id('ops-accept')).to_be_enabled()
            open_app(page, lang, track)
            expect(page.get_by_test_id('ops-lab-'+track).get_by_role('progressbar')).to_have_attribute('aria-valuenow','5')
        earned = state(page)
        assert len(earned['gameplay']['ops']['completed']) == 10
        page.reload(wait_until='networkidle')
        page.get_by_test_id('title-continue').click()
        for track,cases in [('python',python_cases),('sql',sql_cases)]:
            lab = open_job(page, lang, track, cases[-1][0])
            check_badge(lab,locales[lang][-1],True)
            expect(lab.locator('.ops-clear')).to_be_visible()
        assert earned['gameplay']['ops'] == state(page)['gameplay']['ops']
        assert payment(earned) == payment(state(page)) and not report['errors']
        report['reloads'].append(lang)
    except Exception as e:
        report['failure'] = str(e)
        capture(page, lang+'-ops-failure')
        (out/(lang+'-ops-failure.txt')).write_text(traceback.format_exc()+'\n'+page.locator('body').inner_text(), encoding='utf8')
        raise
    finally:
        context.close()


if __name__ == '__main__':
    result = {'checks':[], 'errors':[], 'reloads':[], 'fixture':'Café open saves from coach.py'}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome',headless=True)
        try:
            for language in os.getenv('CODESHIFT_OPS_LANGS','en ko ja zh').split():
                play(browser, language, result)
            result['passed'] = True
        finally:
            (out/'ops-report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
            browser.close()
    print('Passed',len(result['checks']),'deliveries, reloads',result['reloads'])
