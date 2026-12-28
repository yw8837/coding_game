"""Use a real delivered repair. Only an explicit keep action may change the save."""
import json
import re
from playwright.sync_api import expect


def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'))")


def active_contrast(button):
    return button.evaluate("""el => {
        const luminance = rgb => rgb.match(/[0-9.]+/g).slice(0,3).map(x => {
            const n=Number(x)/255;
            return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;
        }).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
        const style=getComputedStyle(el);
        const a=luminance(style.color),b=luminance(style.backgroundColor);
        return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    }""")


def compact_counter(page, view, extra, demo):
    viewport = page.viewport_size
    desk = view.get_by_test_id('counter-desk')
    get = desk.get_by_test_id
    rule = get('counter-rule')
    try:
        for width, height in [(960, 540), (390, 844), (320, 568), (844, 390)]:
            page.set_viewport_size({'width':width, 'height':height})
            page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
            if not demo:
                expect(page.locator('.pc-compact-quest')).not_to_be_visible()
                area = page.locator('.career-main').bounding_box()
                assert area['height'] >= min(200, height * .49), (width, height, area)
            for panel in [desk, view]:
                assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (width, height)
            expect(rule).to_have_value(extra)
            assert rule.evaluate('el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1'), (width, height)
            rule.click()
            expect(rule).to_be_in_viewport(ratio=.98)
            rule.press('Enter')
            expect(get('counter-result')).to_have_attribute('data-status', 'passed')
            expect(get('counter-result')).to_be_in_viewport(ratio=.98)
            expect(get('counter-save')).to_be_in_viewport(ratio=.98)
    finally:
        page.set_viewport_size(viewport)


def field_position(rule):
    """Compare the field with both the viewport and its desk. A resizing dialog can move either."""
    return rule.evaluate("""el => {
        const {top, left, width} = el.getBoundingClientRect()
        const desk = el.closest("article").getBoundingClientRect()
        return [top, top - desk.top, left, width]
    }""")


def correct_visible_order(page, get, bakery):
    """The first edit must preserve the failed customer without validating the whole queue."""
    viewport = page.viewport_size
    rule = get('counter-rule')
    values = get('counter-values')
    preview = get('counter-preview')
    try:
        page.set_viewport_size({'width':448, 'height':1000})
        rule.fill('total < budget' if bakery else 'party + taken < 3')
        rule.press('Enter')
        expect(get('counter-result')).to_have_attribute('data-status', 'retry')
        expect(values).to_contain_text('#01')
        expect(preview).to_have_attribute('data-decision', 'decline')
        rule.scroll_into_view_if_needed()
        label = values.inner_text()
        position = field_position(rule)
        rule.press('Home')
        for _ in range(rule.input_value().index('<')+1):
            rule.press('ArrowRight')
        page.keyboard.insert_text('=')
        expect(rule).to_be_focused()
        expect(rule).to_have_value('total <= budget' if bakery else 'party + taken <= 3')
        expect(preview).to_have_attribute('data-decision', 'accept')
        expect(get('counter-result')).to_have_attribute('data-status', 'ready')
        assert values.inner_text() == label
        expect(get('counter-ticket').first).to_have_attribute('data-status', 'preview')
        expect(get('counter-recheck')).to_contain_text('₩13,600' if bakery else '2 + 1 = 3')
        after = field_position(rule)
        assert max(abs(a-b) for a,b in zip(position, after))<1, (label, position, after)
        expect(get('counter-save')).to_have_count(0)
        rule.fill('badName')
        expect(preview).to_have_attribute('data-decision', 'pending')
        expect(values).to_contain_text('#01')
        get('counter-batch-4').click()
        expect(values).not_to_contain_text('#01')
        expect(preview).to_have_count(0)
        expect(get('counter-recheck')).to_have_count(0)
        get('counter-batch-1').click()
    finally:
        page.set_viewport_size(viewport)


def guest_reports(page, view, job, lang, out, source):
    """Reproduce real differences in the two rules, without mutating a save."""
    before = saved(page)
    bakery = job == 'bakery-price'
    open_reports = view.get_by_test_id('counter-reports-open')
    expect(open_reports).to_be_in_viewport(ratio=.98)
    open_reports.click()
    reports = view.get_by_test_id('counter-reports')
    get = reports.get_by_test_id
    amount = get('report-amount')
    compare = get('report-compare')
    proof = get('report-proof')
    following = get('report-next')
    expect(reports.locator('code').last).to_have_text(source)
    expect(amount).to_be_focused()
    # Inspect every ticket and reveal the hint. No attempt, score or next step.
    for ticket in reports.locator('[data-testid^="report-ticket-"]').all():
        ticket.click()
        assert active_contrast(ticket) >= 4.5
    get('report-hint').click()
    expect(amount).to_have_value('')
    expect(compare).to_be_disabled()
    expect(following).to_have_count(0)
    for bad in ('0', '9' if bakery else '5', '1.1', '-2', 'x'):
        amount.fill(bad)
        amount.press('Enter')
        expect(compare).to_be_disabled()
        expect(proof).to_have_attribute('data-status','ready')
    get('report-hint').click()
    get('report-ticket-2' if bakery else 'report-ticket-1').click()
    amount.fill('1')
    amount.press('Enter')
    expect(proof).to_have_attribute('data-status','same')
    expect(amount).to_be_focused()
    expect(following).to_have_count(0)
    expect(compare).to_be_disabled()
    viewport = page.viewport_size
    try:
        tickets = ([(2,6), (6,2), (1,4), (12,8), (4,1), (10,6)] if bakery else
                   [(1,2), (4,3), (7,2), (4,1), (10,2), (8,3)])
        for index, (ticket, number) in enumerate(tickets):
            if index == 1:
                page.set_viewport_size({'width':390,'height':844})
            elif index == 2:
                page.set_viewport_size({'width':320,'height':568})
            elif index == 3:
                page.set_viewport_size({'width':844,'height':390})
            elif index == 4:
                page.set_viewport_size(viewport)
            assert reports.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            get(f'report-ticket-{ticket}').click()
            expect(amount).to_be_focused()
            amount.fill(str(number))
            expect(proof).to_have_attribute('data-status','ready')
            expect(following).to_have_count(0)
            amount.press('Enter')
            expect(proof).to_have_attribute('data-status','found')
            expect(following).to_be_focused()
            expect(following).to_be_in_viewport(ratio=.98)
            expect(amount).to_be_disabled()
            if index == 0:
                assert proof.locator('code').all_inner_texts() == (
                    ['10000 + 500 < 10500', '10500 - 500 >= 10000'] if bakery else
                    ['2 + 0 + 1 < 3', '0 + 1 + 2 <= 3'])
            assert reports.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            assert not re.search('[가-힣]', reports.inner_text()) or lang == 'ko'
            if index in (0,2,5):
                page.screenshot(path=str(out / f'{lang}-{job}-report-{index+1}.png'),animations='disabled')
            if index in (2,5):
                expect(get('report-score')).to_contain_text('2 / 3' if index == 2 else '3 / 3')
            following.press('Enter')
            expect(amount).to_be_focused()
            expect(amount).to_have_value('')
            expect(compare).to_be_disabled()
            expect(following).to_have_count(0)
            expect(proof).to_have_attribute('data-status','ready')
        expect(reports).to_have_attribute('data-report','strict')
    finally:
        page.set_viewport_size(viewport)
    get('reports-back').click()
    expect(open_reports).to_be_focused()
    expect(view.get_by_test_id('counter-rule')).to_have_value(source)
    expect(view.get_by_test_id('counter-result')).to_have_attribute('data-status','passed')
    after = saved(page)
    for key in ['gameplay', 'credits', 'xp', 'machines']:
        assert before[key] == after[key], key


def exercise_counter(page, view, job, lang, out, *, demo=False):
    original = saved(page)
    bakery = job == 'bakery-price'
    wrong = 'total < budget' if bakery else 'party <= 3'
    standard = '!(total > budget)' if bakery else 'party <= 3 - taken'
    extra = 'budget - fee >= total' if bakery else 'taken + reserved + party <= 3'
    button = view.get_by_test_id('counter-open')
    button.click()
    desk = view.get_by_test_id('counter-desk')
    get = desk.get_by_test_id
    rule = get('counter-rule')
    result = get('counter-result')
    expect(rule).to_be_focused()
    assert active_contrast(get('counter-regular')) >= 4.5
    expect(rule).to_have_value('')
    expect(get('counter-run')).to_be_disabled()
    expect(get('counter-restore')).to_have_count(0)
    expect(get('counter-ticket')).to_have_count(3)
    expect(get('counter-reports-open')).to_have_count(0)
    # Every order is inspectable without running, filling in or saving a rule.
    get('counter-batch-4').click()
    expect(get('counter-ticket')).to_have_count(3 if bakery else 1)
    expect(get('counter-ticket').first).to_contain_text('₩1,799' if bakery else '3')
    expect(rule).to_have_value('')
    expect(get('counter-save')).to_have_count(0)
    get('counter-batch-1').click()
    get('counter-hint').click()
    expect(get('counter-example')).to_contain_text('height')
    assert 'total <=' not in desk.inner_text() and 'party <=' not in desk.inner_text()
    get('counter-hint').click()
    correct_visible_order(page, get, bakery)
    for bad in ('true', 'false', 'nothing', 'total' if bakery else 'party', wrong):
        rule.fill(bad)
        rule.press('Enter')
        expect(result).to_have_attribute('data-status', 'retry')
        expect(get('counter-save')).to_have_count(0)
    expect(result).to_contain_text('₩13,600' if bakery else '2 + 3 = 5')
    expect(result).to_be_in_viewport(ratio=.98)
    assert not re.search('[가-힣]', desk.inner_text()) or lang == 'ko'
    page.screenshot(path=str(out / f'{lang}-{job}-counter-retry.png'), animations='disabled')
    get('counter-back').click()
    expect(button).to_be_focused()
    button.click()
    expect(rule).to_have_value(wrong)
    # A solution that handles only the first three cannot be saved. Jump to
    # the actual customer who needs the one won, or to the already-full table.
    shortcut = 'total <= budget + 99' if bakery else 'taken === 0 ? party <= 3 : taken === 1 ? party <= 2 : party <= 1'
    rule.fill(shortcut)
    rule.press('Enter')
    expect(result).to_have_attribute('data-status', 'retry')
    expect(result).to_contain_text('#04')
    expect(result).to_contain_text('₩1,799' if bakery else '3 + 1 = 4')
    expect(get('counter-batch-1')).to_have_attribute('data-check', 'served')
    expect(get('counter-batch-4')).to_have_attribute('data-check', 'missed')
    expect(get('counter-batch-4')).to_have_attribute('aria-pressed', 'true')
    expect(get('counter-ticket').first).to_have_attribute('data-status', 'retry')
    expect(get('counter-save')).to_have_count(0)
    expect(rule).to_have_value(shortcut)
    expect(get('counter-values')).to_contain_text('#04')
    if bakery:
        expect(get('counter-values')).to_contain_text('₩1,799')
        get('counter-inspect-6').click()
        expect(result).to_contain_text('#06')
        expect(result).to_contain_text('₩3,599')
        expect(get('counter-values')).to_contain_text('₩3,600')
        expect(get('counter-inspect-6')).to_have_attribute('aria-pressed','true')
        get('counter-batch-10').click()
        expect(result).to_contain_text('#10')
        expect(get('counter-values')).to_contain_text('₩9,999')
        get('counter-batch-4').click()
        expect(result).to_contain_text('#04')
        expect(get('counter-save')).to_have_count(0)
        expect(rule).to_have_value(shortcut)
    page.screenshot(path=str(out / f'{lang}-{job}-counter-later.png'), animations='disabled')
    get('counter-batch-1').click()
    expect(get('counter-values')).not_to_contain_text('#04')
    expect(get('counter-ticket')).to_have_count(3)
    expect(desk.locator('[data-status="ok"]')).to_have_count(3)
    expect(get('counter-save')).to_have_count(0)
    jump = get('counter-return-to-error')
    expect(jump).to_contain_text('#04')
    jump.click()
    expect(rule).to_be_focused()
    expect(get('counter-batch-4')).to_have_attribute('aria-pressed','true')
    expect(get('counter-values')).to_contain_text('#04')
    expect(get('counter-inspect-4')).to_have_attribute('aria-pressed','true')
    expect(rule).to_have_value(shortcut)
    get('counter-batch-1').click()
    rule.fill(standard)
    get('counter-run').click()
    expect(result).to_have_attribute('data-status', 'passed')
    expect(result).to_contain_text('12 / 12' if bakery else '4 / 4')
    expect(jump).to_have_count(0)
    expect(get('counter-values')).not_to_contain_text('#')
    expect(desk.locator('[data-status="ok"]')).to_have_count(3)
    expect(get('counter-ticket').first).to_contain_text('8' if bakery else '+1')
    expect(get('counter-save')).to_be_in_viewport(ratio=.98)
    expect(get('counter-upgrade')).to_be_in_viewport(ratio=.98)
    assert saved(page)['gameplay']['career'] == original['gameplay']['career']
    get('counter-save').click()
    expect(get('counter-save')).to_be_disabled()
    get('counter-upgrade').click()
    assert active_contrast(get('counter-special')) >= 4.5
    expect(rule).to_have_value(standard)
    expect(get('counter-extra').nth(2 if bakery else 1)).to_contain_text('0')
    rule.press('Enter')
    expect(result).to_have_attribute('data-status', 'retry')
    expect(result).to_contain_text('₩500' if bakery else '0 + 1 + 3')
    preview = get('counter-preview')
    expect(preview).to_have_attribute('data-decision','accept')
    viewport = page.viewport_size
    try:
        page.set_viewport_size({'width':390, 'height':844})
        rule.focus()
        rule.scroll_into_view_if_needed()
        before = field_position(rule)
        rule.fill(extra)
        expect(preview).to_have_attribute('data-decision', 'decline')
        expect(get('counter-values')).to_contain_text('#01')
        expect(result).to_have_attribute('data-status', 'ready')
        expect(get('counter-save')).to_have_count(0)
        after = field_position(rule)
        assert max(abs(a-b) for a,b in zip(before, after)) < 1, (lang, job, before, after)
    finally:
        page.set_viewport_size(viewport)
    rule.fill('total + (fee ? 500 : 0) <= budget' if bakery else 'party + taken + (reserved ? 1 : 0) <= 3')
    rule.press('Enter')
    expect(result).to_have_attribute('data-status','retry')
    expect(result).to_contain_text('#04')
    expect(get('counter-extra').first).to_contain_text('700' if bakery else '2')
    expect(get('counter-values')).to_contain_text('700' if bakery else '2')
    expect(get('counter-save')).to_have_count(0)
    expect(get('counter-batch-4')).to_have_attribute('aria-pressed','true')
    get('counter-batch-1').press('Enter')
    rule.fill(extra)
    expect(result).to_have_attribute('data-status', 'ready')
    rule.press('Enter')
    expect(result).to_have_attribute('data-status', 'passed')
    expect(result).to_contain_text('12 / 12' if bakery else '10 / 10')
    expect(get('counter-ticket').last).to_contain_text('₩11,800' if bakery else
        {'ko':'만석','en':'Full','ja':'満席','zh':'满座'}[lang])
    get('counter-save').click()
    expect(get('counter-save')).to_be_disabled()
    get('counter-batch-10').click()
    expect(get('counter-ticket').first.locator('small').first).to_have_text('10')
    expect(get('counter-extra').first).to_contain_text('700' if bakery else '3')
    expect(get('counter-ticket').last.locator('small').first).to_have_text('12' if bakery else '10')
    expect(get('counter-save')).to_be_disabled()
    get('counter-batch-1').click()
    assert not re.search('[가-힣]', desk.inner_text()) or lang == 'ko'
    assert desk.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    page.screenshot(path=str(out / f'{lang}-{job}-counter-perfect.png'), animations='disabled')
    guest_reports(page, view, job, lang, out, extra)
    compact_counter(page, view, extra, demo)
    get('counter-regular').click()
    expect(rule).to_have_value(standard)
    rule.fill('false')
    rule.press('Enter')
    expect(result).to_have_attribute('data-status', 'retry')
    get('counter-restore').click()
    expect(rule).to_be_focused()
    expect(rule).to_have_value(standard)
    expect(result).to_have_attribute('data-status', 'ready')
    expect(get('counter-restore')).to_have_count(0)
    get('counter-special').click()
    expect(rule).to_have_value(extra)
    rule.fill('false')
    get('counter-restore').click()
    expect(rule).to_have_value(extra)
    rule.press('Enter')
    expect(result).to_have_attribute('data-status', 'passed')
    expect(get('counter-save')).to_be_disabled()
    get('counter-back').click()
    page.wait_for_function("""([job, standard, extra]) => {
        const c=JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).gameplay.career.counterRules?.[job];
        return c?.regular===standard && c.special===extra;
    }""", arg=[job, standard, extra])
    now = saved(page)
    assert now['credits']==original['credits'] and now['xp']==original['xp']
    assert now['completed']==original['completed'] and now['machines']==original['machines']
    expected = json.loads(json.dumps(original['gameplay']))
    expected['career'].setdefault('counterRules',{})[job]={'regular':standard, 'special':extra}
    assert now['gameplay'] == expected
    return expected
