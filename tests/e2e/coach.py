"""Cafe source-editing playthrough with real checks, all four supported locales.
Functional QA only, not a study of novice learning or enjoyment.
"""
from playwright.sync_api import sync_playwright, expect
from counter_desk import exercise_counter
from pathlib import Path
import json, os, re

out = Path(os.environ.get('CODESHIFT_QA_DIR', 'output/0.10-qa'))
out.mkdir(parents=True, exist_ok=True)
demo = os.environ.get('CODESHIFT_EDITION') == 'demo'
base = os.environ.get('CODESHIFT_QA_URL', 'http://127.0.0.1:5173/')


def state(p):
    return p.evaluate("JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'))")


def click(p, id):
    p.get_by_test_id(id).click()


def source(p):
    return p.get_by_test_id('coach-source-input').locator('textarea')


def check_stacked_result(p, lang, stage):
    """At 150%, a preview visit should never save, test, or select a new edit."""
    get = p.get_by_test_id
    editor = source(p)
    jump, back = get('coach-view-result'), get('coach-back-to-code')
    expect(get('cafe-coach')).to_have_attribute('data-stage', stage)
    expect(jump).to_be_hidden()
    expect(back).to_be_hidden()
    caret = '(e) => [e.selectionStart, e.selectionEnd, e.selectionDirection]'
    before = (editor.input_value(), editor.evaluate(caret), state(p))
    zoom = p.add_style_tag(content='html{zoom:1.5}')
    try:
        get('coach-source-editor').scroll_into_view_if_needed()
        expect(jump).to_be_in_viewport(ratio=.98)
        if lang in ('ja', 'zh'):
            jump.press('Enter')
        else:
            jump.click()
        expect(back).to_be_focused()
        expect(back).to_be_in_viewport(ratio=.98)
        if stage == 'sign':
            result = p.frame_locator('[data-testid="coach-saved-preview"]').locator('h1')
        else:
            result = get({'size': 'coach-phone-fit', 'rule': 'counter-trial-charged',
                          'route': 'kitchen-get', 'keep': 'kitchen-count'}[stage])
        expect(result).to_be_in_viewport(ratio=.96)
        p.screenshot(path=str(out / f'{lang}-{stage}-result-150pct.png'), animations='disabled')
        if lang in ('ja', 'zh'):
            p.keyboard.press('Space')
        else:
            back.click()
        expect(editor).to_be_focused()
        expect(jump).to_be_in_viewport(ratio=.98)
        expect(editor).to_be_in_viewport(ratio=.92)
        assert before == (editor.input_value(), editor.evaluate(caret), state(p))
    finally:
        zoom.evaluate('(el)=>el.remove()')
    expect(jump).to_be_hidden()


def compare_cafe_previews(p, lang, *, heading=None):
    """Saving, delivering and changing which file is visible are separate actions."""
    get = p.get_by_test_id
    saved, draft = get('phone-show-saved'), get('phone-show-draft')
    frame = get('coach-saved-preview')
    code, progress = source(p).input_value(), state(p)
    expect(get('client-brief-state')).to_have_text({
        'ko': '저장하면 갱신', 'en': 'Save to update', 'ja': '保存後に更新', 'zh': '保存后更新'
    }[lang])
    expect(p.locator('.coach-code-link')).to_have_text({
        'ko': '저장본 열기', 'en': 'Open saved file', 'ja': '保存版を開く', 'zh': '打开已保存文件'
    }[lang])
    expect(draft).to_have_attribute('aria-pressed', 'true')
    expect(frame).to_have_attribute('data-draft', 'true')
    draft_page = frame.get_attribute('srcdoc')
    saved.press('Enter')
    expect(saved).to_be_focused()
    expect(saved).to_have_attribute('aria-pressed', 'true')
    expect(frame).to_have_attribute('data-draft', 'false')
    assert frame.get_attribute('srcdoc') != draft_page
    expect(get('coach-source-test')).to_be_disabled()
    expect(get('coach-apply')).to_be_enabled()
    expect(source(p)).to_have_value(code)
    if heading:
        expect(p.frame_locator('[data-testid="coach-saved-preview"]').locator('h1')).to_have_text('달빛 빵집')
    else:
        expect(get('coach-overflow-edge')).to_be_visible()
        expect(get('coach-phone-fit')).to_have_attribute('data-ok', 'false')
        expect(get('menu-fit')).to_have_attribute('data-version', 'comparison')
        expect(get('menu-fit-space')).to_have_text('360 − 24 − 24 = 312px')
        click(p, 'phone-width-320')
        expect(saved).to_have_attribute('aria-pressed', 'true')
        expect(get('menu-fit-phone')).to_contain_text('320px')
        expect(get('coach-phone-fit')).to_have_attribute('data-ok', 'false')
        click(p, 'phone-width-360')
    draft.click()
    expect(draft).to_have_attribute('aria-pressed', 'true')
    expect(frame).to_have_attribute('data-draft', 'true')
    assert frame.get_attribute('srcdoc') == draft_page
    if heading:
        expect(p.frame_locator('[data-testid="coach-saved-preview"]').locator('h1')).to_have_text(heading)
    else:
        expect(get('coach-phone-fit')).to_have_attribute('data-ok', 'true')
        expect(get('menu-fit-ready')).to_have_attribute('data-draft', 'true')
        expect(get('coach-overflow-edge')).to_have_count(0)
    assert source(p).input_value() == code and state(p) == progress


def check_example(p, stage, lang, opened=False):
    """Experiments should demonstrate a rule, never solve or save the café job."""
    def progress():
        saved = state(p)
        return {k: saved[k] for k in ('mission', 'completed', 'xp', 'credits', 'machines',
                                        'tests', 'orders', 'apiEvidence', 'gameplay')}
    draft, before = source(p).input_value(), progress()
    if not opened:
        click(p, 'coach-hint-toggle')
        click(p, 'coach-hint-code')
    example = p.get_by_test_id('cinema-example')
    expect(example).to_have_attribute('data-experiment', stage)
    expect(example.locator('small')).to_have_text({
        'ko': '동네 극장 예시', 'ja': '映画館の例', 'en': 'Cinema example', 'zh': '影院示例'
    }[lang])
    result = example.locator('output')
    change = example.get_by_test_id('cinema-change')
    first = result.inner_text()
    assert first and not re.search(r'Mono Cafe|モノカフェ|모노 카페|莫诺咖啡馆|100%|price \* quantity|/api/menu|SAVE_ORDERS', example.inner_text())
    expected = {'size': ('300px → 150px', '600px → 300px'),
                'rule': ('2 × 4 = 8', '3 × 4 = 12'),
                'route': ('GET /shows → 404', 'GET /shows → 200')}
    if stage in expected:
        assert first == expected[stage][0]
    if stage == 'rule':
        seats = example.get_by_test_id('cinema-seats')
        expect(seats.locator('i')).to_have_count(8)
        expect(seats).to_be_in_viewport(ratio=0.98)
    if stage == 'size':
        frame = example.get_by_test_id('cinema-frame')
        expect(frame).to_be_in_viewport(ratio=0.98)
        initial = frame.bounding_box()['width']
        assert initial > 0 and abs(frame.locator('i').bounding_box()['width'] * 2 - initial) < 1
    change.click()
    expect(result).not_to_have_text(first)
    if stage in expected:
        expect(result).to_have_text(expected[stage][1])
    if stage == 'rule':
        expect(seats.locator('i')).to_have_count(12)
        assert seats.evaluate("""root => {
            const boxes = [...root.children].map(el => el.getBoundingClientRect());
            return new Set(boxes.map(r => r.x)).size === 4 && new Set(boxes.map(r => r.y)).size === 3
                && boxes.every(r => r.width > 0 && r.height > 0);
        }""")
    if stage == 'size':
        assert abs(frame.bounding_box()['width'] - initial * 2) < 1
        assert abs(frame.locator('i').bounding_box()['width'] - initial) < 1
    assert example.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
    expect(change).to_be_in_viewport(ratio=0.98)
    expect(p.locator('.coach-code-lines [data-target=true]')).to_be_in_viewport(ratio=0.95)
    assert progress() == before and source(p).input_value() == draft
    p.screenshot(path=str(out / f'{lang}-cinema-{stage}.png'), animations='disabled')
    change.press('Enter')
    expect(result).to_have_text(first)
    if stage == 'rule':
        expect(seats.locator('i')).to_have_count(8)
    if stage == 'size':
        assert frame.bounding_box()['width'] == initial
    click(p, 'coach-hint-toggle')
    expect(p.get_by_test_id('coach-hint')).to_have_count(0)
    assert progress() == before and source(p).input_value() == draft


def write(p, content, save=True):
    source(p).fill(content)
    if save:
        click(p, 'coach-apply')


def assert_phone_viewport(p, test_id, scaled=False):
    selector = f'[data-testid="{test_id}"]'
    phone = p.get_by_test_id(test_id)
    expect(phone).to_be_visible()
    expect(p.frame_locator(selector).locator('body')).to_be_visible()
    p.wait_for_function("""({selector,scaled}) => {
        const frame = document.querySelector(selector);
        if (!frame || frame.clientWidth !== 360) return false;
        const screen = frame.parentElement;
        const width = frame.getBoundingClientRect().width;
        return width <= screen.getBoundingClientRect().width + 1 && (!scaled || width < 350);
    }""", arg={'selector': selector, 'scaled': scaled})
    assert p.frame_locator(selector).locator('html').evaluate('() => window.innerWidth') == 360


def assert_inspect_targets(p):
    """Each marker must land on real content, including at the game's compact scale."""
    for key in ['coach-inspect', 'coach-inspect-menu', 'phone-investigate-sign', 'phone-investigate-menu']:
        expect(p.get_by_test_id(key)).to_be_in_viewport(ratio=0.98)
    frame = p.get_by_test_id('coach-saved-preview').element_handle().content_frame()
    for id, selector in [('sign', 'h1'), ('menu', '.menu-card h2')]:
        box = frame.evaluate("""selector=>{
            const r=document.querySelector(selector).getBoundingClientRect()
            return {y:r.top+r.height/2}
        }""", selector)
        aligned = p.get_by_test_id('phone-investigate-'+id).evaluate("""(spot,inner)=>{
            const frame = document.querySelector('[data-testid="coach-saved-preview"]')
            const r = frame.getBoundingClientRect(), area = spot.getBoundingClientRect()
            const y = r.top + inner.y * r.width / frame.clientWidth
            const x = area.left + area.width / 2
            return y >= area.top && y < area.bottom && spot.contains(document.elementFromPoint(x,y))
        }""", box)
        assert aligned, (id, box)
    before = state(p)
    for marker in ['sign', 'menu']:
        p.get_by_test_id('phone-investigate-'+marker).hover()
    assert state(p) == before and before['gameplay']['inspected'] == [] and not before['completed']


def phone_control(p, frame, selector):
    """Measure inside the phone without installing a pointer listener in its script-free sandbox."""
    item = frame.evaluate("""selector => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {x:r.left, y:r.top, w:r.width, h:r.height, text:el.innerText};
    }""", selector)
    assert item and item['w'] > 0 and item['h'] > 0, selector
    # A nested locator's unscaled bounding box does not represent the painted position.
    hit = p.get_by_test_id('coach-saved-preview').evaluate("""(iframe,{x,y,w,h}) => {
        const r=iframe.getBoundingClientRect(),scale=r.width/iframe.clientWidth;
        const rect={x:r.left+x*scale,y:r.top+y*scale,w:w*scale,h:h*scale};
        const box=iframe.parentElement.getBoundingClientRect();
        const inside=rect.x>=box.left-1&&rect.x+rect.w<=box.right+1&&rect.y>=box.top-1&&rect.y+rect.h<=box.bottom+1;
        const center=[rect.x+rect.w/2,rect.y+rect.h/2];
        return inside&&document.elementFromPoint(...center)===iframe?center:null;
    }""", item)
    assert hit, ('Phone control clipped or covered', selector, item)
    return item['text'], hit


def try_drink(p, tab, index, lang):
    phone = p.get_by_test_id('coach-saved-preview').element_handle().content_frame()
    phone.wait_for_load_state()
    card = f'.menu-card:nth-of-type({index+1})'
    # A newly attached sandbox can load before its hit-test surface is on screen.
    # Wait for this drink to paint, then require the very first real click to work.
    p.evaluate("""() => new Promise(resolve => requestAnimationFrame(() =>
        requestAnimationFrame(() => resolve(true))))""")
    name, _ = phone_control(p, phone, card+' h2')
    assert name == tab.inner_text()
    button = card+' .order-button'
    _, add = phone_control(p, phone, button)
    opened = '[popover]:popover-open'
    count = lambda: phone.evaluate("() => document.querySelectorAll('[popover]:popover-open').length")
    assert count() == 0
    if index == 1:
        p.keyboard.press('Tab')
        assert phone.evaluate("(selector) => document.activeElement.matches(selector)", button)
        p.keyboard.press('Enter')
    else:
        p.mouse.move(*add)
        assert phone.evaluate("s => document.querySelector(s).matches(':hover')", button), (lang, index, 'add')
        p.mouse.click(*add)
    assert count() == 1, (lang, index)
    basket, _ = phone_control(p, phone, opened)
    assert '1 × ' + name in basket
    assert phone.evaluate("s => document.querySelector(s).innerText", card+' strong') in basket
    if index == 2:
        p.screenshot(path=str(out / f'{lang}-test-basket.png'), animations='disabled')
    if index == 1:
        p.keyboard.press('Escape')
    else:
        _, clear = phone_control(p, phone, opened+' button')
        p.mouse.move(*clear)
        assert phone.evaluate("s => document.querySelector(s).matches(':hover')", opened+' button'), (lang, index, 'clear')
        p.mouse.click(*clear)
    assert count() == 0


def quest_cue(p, lang, completed=None):
    """An actionable next step and real progress should survive closing the details."""
    side = p.locator('#mission-sidebar')
    cue = side.get_by_test_id('quest-cue')
    expect(cue).to_be_in_viewport(ratio=0.98)
    text = cue.inner_text().strip()
    assert text and not re.search(r'width:\s*100%|price\s*\*\s*quantity|SAVE_ORDERS\s*=', text)
    if lang != 'ko':
        assert not re.search('[가-힣]', text), (lang, text)
    expect(p.locator('.pc-compact-quest').get_by_test_id('quest-cue')).to_have_text(text)
    assert not side.locator('.quest-trail').evaluate('e=>e.open')
    progress = side.get_by_role('progressbar')
    expect(progress).to_be_in_viewport(ratio=0.98)
    if completed is not None:
        expect(progress).to_have_attribute('aria-valuenow', str(completed))
    expect(side.get_by_test_id('quest-campaign-goal')).to_be_visible()
    return text


def assert_repair_target(p, filename):
    expect(p.get_by_test_id('coach-source-editor').locator('header strong')).to_have_text(filename)
    heading = p.locator('.coach-heading h1').inner_text()
    expect(p.locator('#mission-sidebar .quest-next>strong')).to_have_text(heading)
    expect(p.locator('#mission-sidebar .quest-target code')).to_have_text(filename)
    expect(p.locator('.pc-compact-quest .quest-target code')).to_have_text(filename)


def locate_repair(p):
    before = source(p).input_value()
    click(p, 'coach-locate')
    expect(source(p)).to_be_focused()
    expect(p.locator('.coach-code-lines [data-target="true"]')).to_be_in_viewport(ratio=0.98)
    assert source(p).evaluate('(el)=>el.selectionEnd > el.selectionStart')
    assert source(p).input_value() == before


def replace_after_deletion(p, old, new):
    """A second Locate must return to the same blank without selecting nearby code."""
    field = source(p)
    locate_repair(p)
    start, selected, before, after = field.evaluate('''el => [
        el.selectionStart, el.value.slice(el.selectionStart, el.selectionEnd),
        el.value.slice(0, el.selectionStart), el.value.slice(el.selectionEnd)
    ]''')
    assert selected == old
    p.keyboard.press('Backspace')
    field.press('Control+End')
    click(p, 'coach-locate')
    expect(field).to_be_focused()
    assert field.evaluate('el => [el.selectionStart, el.selectionEnd]') == [start, start]
    expect(field).to_have_value(before + after)
    p.keyboard.insert_text(new)
    expect(field).to_have_value(before + new + after)


def assert_counter_order(p, price, cups, charged, status):
    click(p, f'counter-trial-price-{price}')
    click(p, f'counter-trial-cups-{cups}')
    expect(p.get_by_test_id(f'counter-trial-price-{price}')).to_have_attribute('aria-pressed', 'true')
    expect(p.get_by_test_id(f'counter-trial-cups-{cups}')).to_have_attribute('aria-pressed', 'true')
    expect(p.get_by_test_id('counter-trial-receipt')).to_have_attribute('data-status', status)
    expect(p.get_by_test_id('counter-trial-charged')).to_have_text(f'{charged:,} ₩')
    expect(p.get_by_test_id('counter-trial-correct')).to_have_text(f'{price*cups:,} ₩')


def acknowledge_reward(p):
    ticket = p.get_by_test_id('cafe-handoff')
    saved = state(p)
    chapter = len(saved['completed'])
    expect(ticket).to_have_attribute('data-chapter', str(chapter))
    assert p.get_by_test_id('progress-moment').count() == 0, 'stale check banner over the reward'
    stale_prompts = ('손님 확인을 마쳤어요.', 'The guests finished checking.', 'お客さんの確認が終わりました。', '顾客试用完毕')
    notices = p.locator('[data-sonner-toast]').all_text_contents()
    assert not any(prompt in note for note in notices for prompt in stale_prompts), notices
    if chapter == 1:
        expect(ticket.get_by_test_id('handoff-cups')).to_have_text('₩4,500 × 3')
        expect(ticket.get_by_test_id('handoff-total')).to_have_text('₩4,503')
        expect(ticket).not_to_contain_text('13,500')
        assert not saved['orders']
    elif chapter == 2:
        expect(ticket.get_by_test_id('handoff-previous')).to_have_text('₩4,503')
        expect(ticket.get_by_test_id('handoff-total')).to_have_text('₩13,500')
    elif chapter == 3:
        last = saved['orders'][-1]
        expect(ticket.get_by_test_id('handoff-order-id')).to_have_text('#' + str(last['id']))
        expect(ticket.get_by_test_id('handoff-order-count')).to_have_text('× ' + str(last['quantity']))
        expect(ticket.get_by_test_id('handoff-total')).to_have_count(0)
    expect(ticket).to_be_in_viewport(ratio=0.99)
    assert ticket.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    expect(p.locator('.reward-dialog .primary-button')).to_be_in_viewport(ratio=0.99)
    p.locator('[role=dialog] .primary-button').click()
    # Level-up is a real second modal, not an automatic timed notification.
    p.wait_for_timeout(350)
    overlay = p.get_by_test_id('level-up-overlay')
    if overlay.is_visible():
        overlay.get_by_role('button').last.click()


def finish(p):
    click(p, 'coach-test')
    assert_delivery_visible(p)
    click(p, 'coach-deliver')
    acknowledge_reward(p)

def assert_delivery_visible(p):
    button = p.get_by_test_id('coach-deliver')
    expect(button).to_be_in_viewport(ratio=0.99)
    expect(p.locator('.coach-discovery')).to_have_count(0)


def check_demo_links(root, lang):
    # Validate only. The production store should not receive automated visits.
    locale = {'ko': 'koreana', 'en': 'english', 'ja': 'japanese', 'zh': 'schinese'}[lang]
    store = root.get_by_test_id('demo-steam')
    expect(store).to_be_visible()
    expect(store).to_have_attribute('href', (
        f'https://store.steampowered.com/app/5441360/Localhost_Hero/?l={locale}'
        '&utm_source=web_demo&utm_campaign=demo_complete'
    ))
    expect(store).to_have_attribute('target', '_blank')
    assert {'noopener', 'noreferrer'}.issubset(store.get_attribute('rel').split())
    about = root.locator('a[href^="/about"]')
    expect(about).to_have_attribute('href', '/about' if lang == 'ko' else f'/about/{lang}')
    expect(about).to_have_attribute('target', '_blank')


def check_demo_bakery(p, lang):
    """Play two shifts with real files. There is no library, paid progression or default order."""
    previous = state(p)
    trigger = p.get_by_test_id('demo-bakery-visit')
    trigger.click()
    view = p.get_by_test_id('demo-bakery-counter')
    expect(view).to_be_visible()
    get = view.get_by_test_id
    expect(get('cafe-return-library-loans')).to_have_count(0)
    expect(view.get_by_role('combobox')).to_have_count(1)
    expect(get('cafe-return-amount')).to_be_focused()
    for shift, answers in enumerate([[6, 7, 5], [8, 5, 4]]):
        expect(get('cafe-return-visit')).to_have_attribute('data-shift', str(shift))
        expect(get('cafe-return-score')).to_contain_text('0 / 3')
        for guest, amount in enumerate(answers):
            choice = get('cafe-return-amount')
            run = get('cafe-return-run')
            expect(choice).to_have_value('0')
            expect(choice).to_be_focused()
            expect(run).to_be_disabled()
            expect(get('cafe-return-next')).to_have_count(0)
            if guest == 0 and shift == 0:
                choice.select_option('7')
                run.click()
                expect(get('cafe-return-result')).to_have_attribute('data-decision', 'over')
                expect(run).to_be_disabled()
                expect(choice).to_be_focused()
                expect(get('cafe-return-next')).to_have_count(0)
            choice.select_option(str(amount))
            run.focus()
            p.keyboard.down('Enter')
            p.keyboard.down('Enter')
            p.keyboard.up('Enter')
            expect(get('cafe-return-result')).to_have_attribute('data-decision', 'served')
            expect(choice).to_be_disabled()
            expect(get('cafe-return-score').locator('b')).to_have_text(f'{guest + shift} / 3')
            if shift:
                expect(get('cafe-return-previous')).to_contain_text('2 / 3')
            else:
                expect(get('cafe-return-previous')).to_have_count(0)
            if guest == 2:
                expect(get('cafe-return-done')).to_be_visible()
                impact = get('cafe-return-impact')
                expect(impact).to_contain_text(str(sum(answers)))
                expect(impact).to_contain_text('₩800' if shift else '₩1,600')
                p.screenshot(path=str(out / f'{lang}-bakery-visit-{shift}.png'), animations='disabled')
            if lang != 'ko':
                assert not re.search('[가-힣]', view.inner_text())
            if guest < 2 or shift == 0:
                get('cafe-return-next').click()
    p.keyboard.press('Escape')
    expect(view).to_have_count(0)
    expect(trigger).to_be_focused()
    current = state(p)
    for field in ('xp', 'credits', 'completed', 'gameplay', 'machines'):
        assert current[field] == previous[field], field


def check_rush(p, lang):
    """Play real shifts from café OPEN. No new client or story XP is earned."""
    get = p.get_by_test_id
    before = state(p)

    def run(rule, passed):
        field = get('rush-rule')
        field.fill(rule)
        field.press('Enter')
        expect(field).to_have_attribute('aria-invalid', 'false')
        expect(get('rush-result')).to_have_attribute('data-passed', str(passed).lower())

    click(p, 'rush-open')
    expect(get('rush-shift-day')).to_be_disabled()
    expect(get('rush-switch')).to_have_count(0)
    for shift, rule in [('bus', 'cups'), ('rain', 'due - walk + 2 * cups'), ('festival', 'due - walk')]:
        expect(get('cafe-rush')).to_have_attribute('data-shift', shift)
        run('0', False)
        expect(get('rush-next')).to_have_count(0)
        if shift == 'bus':
            expect(get('rush-bus-scene')).to_have_attribute('data-caught', 'false')
            expect(get('rush-bus-scene')).to_contain_text('4 / 3')
            # Paper scheduling can rescue the bus locally, but never changes the actual shift.
            original = state(p)
            click(p, 'rush-try-order')
            expect(get('rush-earlier-bookshop')).to_have_attribute('aria-disabled','true')
            expect(get('rush-later-flowers')).to_have_attribute('aria-disabled','true')
            get('rush-earlier-bus').focus()
            p.keyboard.press('Enter')
            expect(get('rush-order-preview')).to_contain_text('3/3')
            expect(get('rush-order-preview')).to_contain_text('13 → 11')
            expect(get('rush-trial-bus')).to_contain_text('1 / 3')
            expect(get('rush-earlier-bus')).to_have_attribute('aria-disabled','true')
            expect(get('rush-result')).to_have_attribute('data-passed','false')
            expect(get('rush-bus-scene')).to_have_attribute('data-caught','false')
            expect(get('rush-next')).to_have_count(0)
            expect(get('rush-rule')).to_have_value('0')
            if lang!='ko':
                assert not re.search('[가-힣]',get('rush-pickup').inner_text())
            get('rush-order-preview').scroll_into_view_if_needed()
            p.screenshot(path=str(out / f'{lang}-rush-preview.png'),animations='disabled')
            click(p, 'rush-later-bus')
            expect(get('rush-order-preview')).to_contain_text('2/3')
            click(p, 'rush-earlier-bus')
            click(p, 'rush-order-write')
            expect(get('rush-rule')).to_be_focused()
            expect(get('rush-rule')).to_have_value('0')
            assert state(p)['gameplay']['career']==original['gameplay']['career']
        else:
            expect(get('rush-bus-scene')).to_have_count(0)
        run(rule, True)
        expect(get('rush-order-preview')).to_have_count(0)
        click(p, 'rush-next')

    day = 'due - walk - (cups === 1 ? 3 : 0)'
    run(day, True)
    click(p, 'rush-night-invite')
    expect(get('rush-shift-night')).to_be_disabled()
    expect(get('rush-wallpaper')).to_have_count(0)
    expect(get('rush-weekend')).to_have_count(0)
    run(day, False)
    expect(get('rush-route-time')).to_have_attribute('data-wait', '10')
    expect(get('rush-bus-scene')).to_contain_text('19 / 16')
    click(p, 'rush-try-order')
    click(p, 'rush-earlier-bus')
    click(p, 'rush-earlier-bus')
    expect(get('rush-trial-bus')).to_contain_text('2 / 16')
    expect(get('rush-bus-scene')).to_have_attribute('data-caught','false')
    click(p, 'rush-try-order')
    expect(get('rush-order-preview')).to_have_count(0)
    expect(get('rush-brew-bus')).to_contain_text('19 / 16')
    click(p, 'rush-ticket-clinic')
    expect(get('rush-trace')).to_have_attribute('data-stop', 'clinic')
    expect(get('rush-route-time')).to_have_attribute('data-wait', '0')
    run('walk', True)
    expect(get('rush-arrival')).to_contain_text(re.compile(r'19.*→.*2 / 16'))
    expect(get('rush-bus-scene')).to_have_attribute('data-caught', 'true')
    expect(get('rush-reply')).to_be_visible()
    click(p, 'rush-back')
    expect(get('rush-count')).to_have_text('1 / 4')
    expect(get('rush-open').locator('i[data-earned=true]')).to_have_count(1)
    click(p, 'rush-open')
    expect(get('cafe-rush')).to_have_attribute('data-shift', 'gallery')
    run('walk', False)
    run('cups + walk', True)
    click(p, 'rush-next')
    run('cups + due + walk', True)
    click(p, 'rush-next')
    expect(get('cafe-rush')).to_have_attribute('data-shift', 'night')
    run('walk', False)
    get('cafe-rush').locator('nav').last.get_by_role('button').first.click()
    expect(get('rush-pending')).to_have_attribute('data-missing', 'gallery')
    expect(get('rush-note')).to_have_count(0)
    expect(get('rush-wallpaper')).to_have_count(0)
    run('2 * cups + 2 * due + walk', True)
    expect(get('rush-note')).to_have_attribute('data-overall', '18')
    expect(get('rush-note')).to_have_attribute('data-local', '9')
    expect(get('rush-wallpaper')).to_be_enabled()
    best = 'due + cups + 2 * walk'
    run(best, True)
    expect(get('rush-record')).to_have_attribute('data-gain', '18')
    expect(get('rush-result')).to_have_attribute('data-perfect', 'true')
    expect(get('rush-note')).to_have_attribute('data-overall', '0')
    p.screenshot(path=str(out / f'{lang}-rush-best.png'), animations='disabled')
    run('0', False)
    click(p, 'rush-recall')
    expect(get('rush-rule')).to_have_value(best)
    run(best, True)
    expect(get('rush-record')).to_have_count(0)
    # One expression controls both performances. A late delivery and an over-budget
    # on-time week tell different stories, neither awards the weekend stamp.
    click(p, 'rush-weekend')
    expect(get('cafe-rush')).to_have_attribute('data-shift','weekend')
    expect(get('weekend-solo')).to_contain_text('solo = false')
    expect(get('weekend-solo')).to_contain_text('solo = true')
    expect(get('weekend-board').get_by_role('navigation').get_by_role('button')).to_have_count(4)
    run('cups', False)
    expect(get('rush-result')).to_contain_text('10 / 14')
    expect(get('weekend-sat-night')).to_have_attribute('aria-pressed', 'true')
    expect(get('rush-late')).to_be_visible()
    expect(get('weekend-over')).to_have_count(0)
    run('walk', False)
    expect(get('rush-result')).to_contain_text('14 / 14')
    expect(get('rush-result')).to_contain_text('129 / 124')
    expect(get('weekend-over')).to_have_attribute('data-extra','5')
    expect(get('rush-note')).to_have_count(0)
    expect(get('rush-record')).to_have_count(0)
    expect(get('rush-done')).to_have_count(0)
    click(p,'weekend-sat-day')
    click(p,'rush-ticket-flowers')
    expect(get('weekend-pair')).to_have_attribute('data-stop','flowers')
    expect(get('weekend-trace-sat-day')).to_contain_text('11 / 16')
    expect(get('weekend-trace-sat-night')).to_contain_text('16 / 16')
    click(p,'weekend-compare')
    expect(get('weekend-sat-night')).to_have_attribute('aria-pressed','true')
    expect(get('rush-trace')).to_have_attribute('data-stop','flowers')
    expect(get('rush-route-time')).to_have_attribute('data-wait','5')
    expect(get('rush-rule')).to_have_value('walk')
    assert not state(p)['gameplay']['career']['rush']['weekend'].get('best')
    if lang != 'ko':
        assert not re.search('[가-힣]', get('cafe-rush').inner_text())
    p.screenshot(path=str(out/f'{lang}-weekend-cost.png'), animations='disabled')
    run('solo ? due : cups', True)
    expect(get('rush-result')).to_have_attribute('data-perfect','false')
    expect(get('rush-note')).to_have_attribute('data-overall','3')
    expect(get('rush-record')).to_have_attribute('data-gain','0')
    run('solo ? walk : 2 * cups + walk', True)
    expect(get('rush-record')).to_have_attribute('data-gain','2')
    weekend_best = 'solo ? walk : cups'
    run(weekend_best, True)
    expect(get('rush-record')).to_have_attribute('data-gain','1')
    expect(get('rush-result')).to_have_attribute('data-perfect','true')
    expect(get('rush-result')).to_contain_text('121 / 124')
    click(p,'weekend-sat-day')
    click(p,'rush-ticket-flowers')
    expect(get('weekend-trace-sat-day')).to_contain_text('#1')
    expect(get('weekend-trace-sat-night')).to_contain_text('#3')
    get('rush-rule').focus()
    p.screenshot(path=str(out/f'{lang}-weekend-fastest.png'), animations='disabled')
    run('0', False)
    click(p, 'rush-recall')
    expect(get('rush-rule')).to_have_value(weekend_best)
    run(weekend_best, True)
    expect(get('rush-record')).to_have_count(0)
    click(p,'rush-switch')
    expect(get('cafe-rush')).to_have_attribute('data-shift','night')
    expect(get('rush-best')).to_contain_text('106')
    click(p, 'rush-back')
    after = state(p)
    assert after['gameplay']['career']['rush']['weekend']['best'] == weekend_best
    assert after['gameplay']['career']['rush']['night']['best'] == best
    assert after['gameplay']['career']['completed'] == before['gameplay']['career']['completed']
    assert after['xp'] == before['xp'] and after['credits'] == before['credits']


def check_map_cards(p, lang):
    if not p.get_by_test_id('career-map-button').is_visible():
        p.locator('.career-list-toggle').click()
    click(p, 'career-map-button')
    cards = p.locator('.map-job-card')
    expect(cards).to_have_count(6)
    cards.first.scroll_into_view_if_needed()
    # Missing card styles used to run the title, concept and language tags together.
    assert cards.evaluate_all("""cards => cards.every(card => {
        const fields = Array.from(card.children, node => node.getBoundingClientRect());
        return card.scrollWidth <= card.clientWidth + 1 &&
            fields.every((rect, i) => i === 0 || rect.top >= fields[i - 1].bottom);
    })"""), lang
    p.screenshot(path=str(out / f'{lang}-map-cards.png'), animations='disabled')
    # A look ahead at the last district is free. It names the nearest
    # reachable unlock, and returns without accepting a random job.
    p.locator('.map-chapters button').last.click()
    expect(p.get_by_test_id('map-open-request')).to_be_disabled()
    expect(p.get_by_test_id('district-goal')).to_contain_text('2')
    expect(p.get_by_test_id('map-return-district')).to_contain_text('1')
    p.get_by_test_id('map-return-district').press('Enter')
    expect(p.locator('.map-chapters button').first).to_have_attribute('aria-pressed','true')
    expect(p.get_by_test_id('map-open-request')).to_be_enabled()
    assert not state(p)['gameplay']['career']['accepted']
    # Selecting a card used to clip the client name and hide adjacent map pins.
    for chapter in range(3):
        p.locator('.map-chapters button').nth(chapter).click()
        for index in range(6):
            card = cards.nth(index)
            card.press('Enter')
            expect(card).to_have_attribute('aria-pressed', 'true')
            expect(p.locator('.map-pin').nth(index)).to_have_attribute('aria-pressed', 'true')
            expect(p.locator('.map-location b')).to_have_text(card.locator('small').inner_text())
            assert p.locator('.map-viewport').evaluate("""frame => {
                const canvas = frame.querySelector('.map-canvas');
                const scroll = frame.querySelector('.map-scroll');
                const area = scroll.getBoundingClientRect();
                const pin = frame.querySelector('.map-pin[aria-pressed=true]').getBoundingClientRect();
                const names = frame.querySelector('.map-location');
                const label = names.getBoundingClientRect();
                const clear = Array.from(frame.querySelectorAll('.map-pin > span')).every(x => {
                    const rect = x.getBoundingClientRect();
                    return rect.bottom <= label.top || rect.top >= label.bottom ||
                           rect.right <= label.left || rect.left >= label.right;
                });
                return clear && label.left >= area.left && label.right <= area.right &&
                    label.top >= area.top && label.bottom <= area.bottom &&
                    pin.left >= area.left - 1 && pin.right <= area.right + 1 &&
                    names.scrollWidth <= names.clientWidth + 1 && scroll.scrollWidth <= canvas.clientWidth + 1;
            }"""), (lang, chapter, index)
            # A pinned brief can cover a visible marker after scrolling the narrow map.
            pin = p.locator('.map-pin').nth(index)
            pin.scroll_into_view_if_needed()
            assert pin.evaluate("""button => {
                const r = button.getBoundingClientRect();
                return button.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
            }"""), ('blocked marker', lang, chapter, index)
    p.locator('.map-chapters button').first.click()
    cards.nth(1).click()
    expect(cards.nth(1)).to_have_attribute('aria-pressed', 'true')
    expect(p.locator('.map-pin').nth(1)).to_have_attribute('aria-pressed', 'true')


def fresh_game(browser, locale):
    c = browser.new_context(viewport={'width': 1366, 'height': 768}, locale=locale)
    p = c.new_page()
    p.set_default_timeout(12000)
    p.set_default_navigation_timeout(45000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(f'{m.text} ({m.location.get("url", "unknown source")})') if m.type == 'error' and not (os.environ.get('CODESHIFT_STATIC_QA') == '1' and any(x in m.location.get('url', '') for x in ['/api/locale', '/cdn-cgi/trace'])) else None)
    p.on('requestfailed', lambda req: print(f'[{locale}] {req.failure} {req.resource_type} {req.url[:220]}', flush=True))
    p.goto(base, wait_until='networkidle')
    return c, p, errors


def check_short_window(p, lang, *, laptop=False):
    """Check visibility before Playwright's click can scroll a missing action into view."""
    wide = lang in ('ja', 'en')
    p.set_viewport_size({'width':1024,'height':600} if laptop else
                        {'width':844 if wide else 320,'height':390 if wide else 568})
    get = p.get_by_test_id
    click(p, 'title-settings')
    p.get_by_role('combobox', name='Language').select_option(lang)
    p.keyboard.press('Escape')
    p.locator('.pc-play').click()
    toast = p.locator('.pc-mail-toast')
    expect(toast).to_be_in_viewport(ratio=.98)
    toast.click()
    accept = p.locator('.message-body>.primary-button')
    expect(accept).to_be_in_viewport(ratio=.98)
    accept.click()

    def visible(key):
        expect(get(key)).to_be_in_viewport(ratio=.98)
        assert get('cafe-coach').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (lang, key)

    visible('coach-prepare')
    # A guided workspace is a real window. Restore it without losing the
    # draft, even if every pinned icon will not fit on the taskbar.
    repair_button = p.locator('[data-task-app="repair"]')
    expect(repair_button).to_have_attribute('aria-pressed','true')
    expect(repair_button).to_be_in_viewport(ratio=.98)
    repair_button.click()
    expect(get('cafe-coach')).to_be_hidden()
    expect(repair_button).to_have_attribute('aria-pressed','false')
    repair_button.click()
    visible('coach-prepare')
    click(p, 'coach-prepare')
    visible('coach-inspect')
    visible('coach-inspect-menu')
    click(p, 'coach-inspect-menu')
    target = p.locator('.coach-code-lines [data-target="true"]')
    expect(get('menu-fit')).to_have_attribute('aria-busy', 'false')
    expect(target).to_be_in_viewport(ratio=.98)
    visible('coach-hint-toggle')
    if laptop:
        # No scroll_into_view before measuring: the whole point is that the
        # phone, saved-file error and editable line appear together on arrival.
        expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=.98)
        visible('coach-goal')
        visible('coach-phone-fit')
        phone_width=get('phone-width-360')
        customer={'ko':'손님', 'en':'Client', 'ja':'お客様', 'zh':'顾客'}[lang]
        expect(phone_width).to_have_accessible_name(customer+' 360px')
        bar_top = get('coach-phone-fit').bounding_box()['y']
        expect(source(p)).to_be_focused()
        p.keyboard.insert_text('360px')
        expect(get('phone-show-draft')).to_have_attribute('aria-pressed','true')
        # Adding the comparison must not move the phone while the user is typing.
        for key in ('phone-show-saved','phone-show-draft','phone-width-320','phone-width-360','phone-width-414'):
            visible(key)
            assert abs(get(key).bounding_box()['y']-phone_width.bounding_box()['y'])<1,(lang,key)
        expect(get('coach-phone-fit')).to_have_attribute('data-ok','false')
        assert abs(get('coach-phone-fit').bounding_box()['y']-bar_top)<=1,lang
        draft = source(p).input_value()
        caret = source(p).evaluate('el=>[el.selectionStart,el.selectionEnd]')
        p.keyboard.press('F6')
        expect(repair_button).to_have_attribute('aria-pressed','false')
        p.keyboard.press('Shift+F6')
        expect(repair_button).to_have_attribute('aria-pressed','true')
        expect(source(p)).to_have_value(draft)
        expect(source(p)).to_be_focused()
        assert source(p).evaluate('el=>[el.selectionStart,el.selectionEnd]') == caret
        source(p).press('Control+s')
        click(p,'coach-source-test')
        feedback = get('coach-check-feedback')
        expect(feedback.locator('li').first).to_be_in_viewport(ratio=.98)
        expect(get('menu-fit-edge')).to_contain_text('24 + 360 = 384px')
        expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=.98)
        visible('coach-goal')
        visible('coach-phone-fit')
        visible('coach-revisit-1')
        expect(target).to_be_in_viewport(ratio=.98)
        click(p,'coach-revisit-1')
        expect(source(p)).to_be_focused()
        assert source(p).evaluate('el=>el.value.slice(el.selectionStart,el.selectionEnd)')=='360px'
        assert not state(p)['completed']
        return
    click(p, 'coach-hint-toggle')
    visible('coach-hint-toggle')
    expect(get('coach-hint')).to_be_visible()
    click(p, 'coach-hint-toggle')
    locate_repair(p)
    p.keyboard.insert_text('100%')
    source(p).press('Control+s')
    expect(get('coach-source-editor').locator('header strong')).to_have_text('index.html')
    expect(p.locator('.pc-compact-quest .quest-target code')).to_have_text('index.html')
    expect(target).to_be_in_viewport(ratio=.98)
    locate_repair(p)
    p.keyboard.insert_text({'ko':'모노 카페','en':'Mono Cafe','ja':'モノカフェ','zh':'莫诺咖啡馆'}[lang])
    source(p).press('Control+s')
    visible('coach-test')
    click(p, 'coach-test')
    visible('coach-deliver')
    assert state(p)['completed'] == []


def check_terminal_setup(p, lang):
    """A fresh Direct Work save chooses Terminal instead of This PC."""
    click(p, 'title-settings')
    p.get_by_role('combobox', name='Language').select_option(lang)
    p.keyboard.press('Escape')
    click(p, 'title-new')
    p.locator('.pc-tray-settings').click()
    mode = p.get_by_test_id('guided-mode-toggle')
    if mode.get_attribute('aria-pressed') == 'true':
        mode.click()
    expect(mode).to_have_attribute('aria-pressed', 'false')
    p.keyboard.press('Escape')
    p.locator('.pc-shortcuts button').filter(has=p.locator('svg.lucide-message-circle')).click()
    p.locator('.message-body>.primary-button').click()
    expect(p.locator('.cathub')).to_be_visible()
    p.locator('.pc-start-button').click()
    p.locator('.pc-start-apps button').filter(has=p.locator('svg.lucide-square-terminal,svg.lucide-terminal-square')).click()
    field = p.locator('.pc-window[data-active=true] .terminal-form input')
    side = p.locator('#mission-sidebar')
    advice = side.get_by_test_id('setup-example')
    intent = side.get_by_test_id('setup-intent')
    expect(field).to_be_visible()
    start = state(p)
    field.fill('cat welcome.txt')
    field.press('Enter')
    text = p.locator('.pc-window[data-active=true] .terminal-entry pre').last
    welcome = {'ko': '첫 의뢰', 'en': 'first request', 'ja': '最初の依頼', 'zh': '第一份委托'}[lang]
    expect(text).to_contain_text(welcome)
    expect(text).to_contain_text('Localhost Hero')
    if lang != 'ko':
        assert not re.search('[가-힣]', text.inner_text())
    assert state(p)['machines']['local']['files']['/home/dev/welcome.txt'].strip() == text.inner_text().strip()
    commands = ['git clone https://cathub.dev/mono/menu-site.git', 'cd menu-site', 'sudo apt update',
                'sudo apt install nodejs npm', 'npm install', 'npm run dev']
    goals, reasons = [], []
    for i, command in enumerate(commands):
        expect(advice).to_have_text(command)
        expect(advice).to_be_hidden()
        expect(intent).to_be_in_viewport(ratio=.98)
        expect(field).to_have_value('')
        expect(side.get_by_test_id('quest-task-action')).to_have_count(0)
        goal = side.locator('.quest-next>strong').inner_text()
        reason = intent.inner_text()
        assert reason.strip() and command not in goal + reason
        assert command not in side.inner_text()
        goals.append(goal)
        reasons.append(reason)
        if lang != 'ko':
            assert not re.search('[가-힣]', goal + reason), (goal, reason)
        if i == 1:
            assert 'cd' in reason and 'Tab' in reason
            assert command not in text.inner_text()
            field.fill('ls')
            field.press('Enter')
            expect(advice).to_have_text(command)
            p.screenshot(path=str(out / f'{lang}-direct-folder.png'))
            p.set_viewport_size({'width':390, 'height':844})
            compact = p.locator('.pc-compact-quest')
            expect(p.locator('[data-task-app="terminal"]')).to_be_in_viewport(ratio=.98)
            expect(compact.get_by_test_id('setup-intent')).to_have_text(reason)
            expect(compact.get_by_test_id('setup-intent')).to_be_in_viewport(ratio=.98)
            expect(compact.get_by_test_id('setup-example')).to_be_hidden()
            compact.locator('.quest-help summary').click()
            expect(compact.get_by_test_id('setup-example')).to_be_visible()
            expect(field).to_have_value('')
            p.screenshot(path=str(out / f'{lang}-direct-folder-compact.png'), animations='disabled')
            p.set_viewport_size({'width':1366, 'height':768})
            side.locator('.quest-help summary').click()
            expect(advice).to_be_visible()
            expect(field).to_have_value('')
            field.fill('cd me')
            field.press('Tab')
            expect(field).to_be_focused()
            assert field.input_value().rstrip('/') == command
            assert state(p)['history'][-1]['command'] == 'ls'
        field.fill(command)
        field.press('Enter')
        p.wait_for_function("cmd => JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).history.at(-1)?.command===cmd", arg=command)
        assert not state(p)['history'][-1]['error']
    assert len(set(goals)) == len(set(reasons)) == 6
    expect(advice).to_have_count(0)
    expect(intent).to_have_count(0)
    expect(side.get_by_test_id('quest-task-action')).to_be_visible()
    finish = state(p)
    assert finish['machines']['local']['processes']['frontend']
    assert finish['completed'] == start['completed'] == []
    assert finish['credits'] == start['credits']
    assert finish['gameplay']['inspected'] == []
    assert not finish.get('tests')


def assert_failed_edit_visible(field):
    # Scroll position alone doesn't ensure the painted code or the gutter followed.
    check = field.evaluate("""el => {
        const box = el.getBoundingClientRect(), editor = el.closest('.code-surface');
        const line = Array.from(editor.querySelectorAll('.code-line')).find(
            row => row.textContent.includes('width: 360px'));
        const value = line.querySelector('.syntax-number').getBoundingClientRect();
        const offsets = [el, editor.querySelector('pre'), editor.querySelector('.line-numbers')]
            .map(node => node.scrollTop);
        return {
            visible: value.top >= box.top - 1 && value.bottom <= box.bottom + 1 &&
                document.elementFromPoint(value.x + value.width / 2, value.y + value.height / 2) === el,
            aligned: Math.max(...offsets) - Math.min(...offsets) <= 1,
            offsets
        };
    }""")
    assert check['visible'] and check['aligned'], check


def assert_readable_check(detail):
    # In-viewport alone misses a toast over the line the player needs to read.
    expect(detail).to_be_in_viewport(ratio=0.95)
    exposed = detail.evaluate("""el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = Array.from(range.getClientRects()).filter(r => r.width && r.height);
        const panel = el.closest('.check-panel').getBoundingClientRect();
        return lines.length > 0 && lines.every(line =>
            line.top >= panel.top - 1 && line.bottom <= panel.bottom + 1 &&
            [.1, .5, .9].every(fraction => el.contains(document.elementFromPoint(
                line.left + line.width * fraction, line.top + line.height / 2))));
    }""")
    assert exposed, ('First failure is covered or clipped', detail.inner_text())


def check_direct_menu(p, lang):
    """Reproduce the 360px mistake in Direct Work, then fix it without accepting an answer."""
    initial = state(p)
    active = p.locator('.pc-window[data-active=true]')
    go = p.locator('#mission-sidebar').get_by_test_id('quest-task-action')
    go.click()
    preview = active.locator('.cafe-preview')
    expect(preview).to_be_visible()
    inspect = preview.locator('.preview-investigation button')
    expect(inspect).to_be_disabled()
    preview.get_by_role('button', name='360px', exact=True).click()
    expect(inspect).to_be_enabled()
    inspect.click()
    expect(inspect).to_have_count(0)
    assert state(p)['gameplay']['inspected'] == [0]
    go.click()
    app = active.locator('.editor-app')
    tabs = app.locator('.file-explorer button')
    field = app.locator('textarea')
    expect(field).to_be_visible()
    expect(app.locator('.editor-file-tab')).to_contain_text('index.html')
    heading = {'ko':'모노 카페', 'ja':'モノカフェ', 'zh':'莫诺咖啡馆', 'en':'Mono Cafe'}[lang]

    def save_replacement(text):
        handle = app.locator('.token-help button')
        expect(handle).to_be_visible()
        handle.click()
        expect(field).to_be_focused()
        prior = field.evaluate('el => el.value.slice(el.selectionStart, el.selectionEnd)')
        p.keyboard.insert_text(text)
        field.press('Control+s')
        return prior

    def check_labels():
        labels = app.locator('.file-explorer, .token-help, .editor-file-tab, .editor-actions, .check-panel')
        if lang != 'ko':
            for text in labels.all_inner_texts():
                assert not re.search('[가-힣]', text), (lang, text)
        expect(app.locator('.file-explorer header span')).to_contain_text('2')
        for node in [app.locator('.file-explorer header'), app.locator('.token-help')]:
            assert node.evaluate('el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1')

    start = {'ko':'우리 동네 카페', 'ja':'街のカフェ', 'zh':'街角咖啡馆', 'en':'Our neighborhood cafe'}[lang]
    def selected():
        expect(field).to_be_focused()
        return field.evaluate('el => el.value.slice(el.selectionStart, el.selectionEnd)')

    sign_label = tabs.filter(has_text='index.html').locator('span').first
    assert sign_label.evaluate('el => el.scrollWidth <= el.clientWidth + 1'), lang
    assert selected() == start
    p.keyboard.insert_text(heading[:1])
    expect(app.get_by_test_id('editor-menu-fit')).to_have_attribute('data-fit','repair')
    assert selected() == ''
    p.keyboard.insert_text(heading[1:])
    field.press('Control+s')
    expect(app.get_by_test_id('editor-menu-fit')).to_contain_text('style.css')
    go.click()
    expect(app.locator('.editor-file-tab')).to_contain_text('style.css')
    assert selected() == '960px'
    assert 'width: 960px' in field.input_value()
    panel = app.get_by_test_id('editor-menu-fit')
    expect(panel).to_contain_text('984px')
    top = field.bounding_box()['y']
    assert save_replacement('360px') == '960px'
    root = initial['repo']['root']
    p.wait_for_function("r => JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).machines.local.files[r+'/style.css'].includes('width: 360px')", arg=root)
    expect(panel).to_contain_text('312px')
    expect(panel).to_contain_text('384px')
    expect(panel).not_to_contain_text('984px')
    expect(app.locator('.editor-actions button.primary-button')).to_be_enabled()
    field.press('Control+Enter')
    p.wait_for_function("() => JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).tests?.checks.length >= 3")
    checks = state(p)['tests']['checks']
    assert checks[0]['passed'] and not checks[1]['passed'], checks
    expect(app.locator('.check-result')).to_have_count(len(checks))
    first = app.locator('.check-result').first
    expect(first).to_have_attribute('data-check-index', '1')
    expect(first.locator('small')).to_be_in_viewport(ratio=0.95)
    check_labels()
    p.screenshot(path=str(out / f'{lang}-direct-wrong.png'), animations='disabled')
    assert_readable_check(first.locator('small'))
    jump = app.get_by_test_id('editor-locate-failure')
    expect(jump).to_contain_text('style.css')
    expect(jump).to_be_in_viewport(ratio=.99)
    desktop_size = p.viewport_size
    p.set_viewport_size({'width':390, 'height':844})
    expect(p.locator('.pc-compact-quest')).to_be_visible()
    expect(jump).to_be_in_viewport(ratio=.99)
    assert_readable_check(first.locator('small'))
    p.screenshot(path=str(out / f'{lang}-direct-wrong-compact.png'), animations='disabled')
    assert_failed_edit_visible(field)
    assert sign_label.evaluate('el => el.scrollWidth <= el.clientWidth + 1'), lang
    p.set_viewport_size({'width':854, 'height':480})
    p.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))')
    assert_failed_edit_visible(field)
    assert_readable_check(first.locator('small'))
    p.set_viewport_size(desktop_size)
    expect(go).to_be_visible()
    assert state(p)['credits'] == initial['credits'] and not state(p)['completed']
    assert abs(field.bounding_box()['y'] - top) <= 1
    tabs.filter(has_text='index.html').click()
    expect(field).to_have_value(re.compile(heading))
    failed = state(p)['tests']
    go.click()
    expect(app.locator('.editor-file-tab')).to_contain_text('style.css')
    assert selected() == '360px'
    assert state(p)['tests'] == failed and not state(p)['completed']
    assert 'width: 360px' in field.input_value()
    # The inline route and the quest work independently and preserve the edit.
    tabs.filter(has_text='index.html').click()
    expect(field).to_have_value(re.compile(heading))
    jump.focus()
    jump.press('Enter')
    expect(app.locator('.editor-file-tab')).to_contain_text('style.css')
    assert selected() == '360px'
    assert state(p)['tests'] == failed and not state(p)['completed']
    assert save_replacement('min(100%, 1000px)') == '360px'
    expect(jump).to_have_count(0)
    expect(panel).not_to_contain_text('384px')
    expect(panel).to_have_attribute('data-fit', 'ready')
    # Our working CSS is different from the starter solution. Focus only, never auto-test.
    expect(go).to_have_text({'ko':'검사 버튼으로','ja':'検査ボタンへ','zh':'定位到检查按钮','en':'Go to Run checks'}[lang])
    previous = state(p)['tests']
    go.click()
    run = app.locator('.editor-actions button.primary-button')
    expect(run).to_be_focused()
    expect(app.locator('.editor-file-tab')).to_contain_text('style.css')
    assert state(p)['tests'] == previous and not state(p)['completed']
    run.press('Enter')
    p.wait_for_function("() => JSON.parse(localStorage.getItem('codeshift-intro-demo-v1')).tests?.checks.every(c => c.passed)")
    expect(app.locator('.check-result.passed')).to_have_count(len(checks))
    expect(jump).to_have_count(0)
    expect(panel).to_have_attribute('data-fit', 'passed')
    assert abs(field.bounding_box()['y'] - top) <= 1
    check_labels()
    p.screenshot(path=str(out / f'{lang}-direct-solved.png'), animations='disabled')
    assert state(p)['credits'] == initial['credits'] and not state(p)['completed']
    assert 'min(100%, 1000px)' in state(p)['machines']['local']['files'][root+'/style.css']


with sync_playwright() as pw:
    from direct_cafe import DirectCafe

    b = pw.chromium.launch(channel='chrome', headless=True)
    reports = []
    try:
        for lang, locale in [('ko', 'ko-KR'), ('en', 'en-US'), ('ja', 'ja-JP'), ('zh', 'zh-CN')]:
            c, p, errors = fresh_game(b, locale)
            check_short_window(p, lang)
            assert not errors, (lang, 'short window', errors)
            c.close()
            c, p, errors = fresh_game(b, locale)
            check_short_window(p, lang, laptop=True)
            assert not errors, (lang, 'small laptop', errors)
            c.close()
            c, p, errors = fresh_game(b, locale)
            check_terminal_setup(p, lang)
            check_direct_menu(p, lang)
            DirectCafe(p, lang, out, state, acknowledge_reward).finish()
            assert not errors, (lang, 'terminal', errors)
            c.close()
            c, p, errors = fresh_game(b, locale)
            click(p, 'title-settings')
            p.get_by_role('combobox', name='Language').select_option(lang)
            p.keyboard.press('Escape')
            p.locator('.pc-play').click()
            assert p.locator('.pc-window:visible').count() == 0
            legacy = p.add_style_tag(content='.game-desktop{display:grid;grid-template-columns:82px minmax(0,1fr) 302px;}')
            assert p.locator('.pc-shell').evaluate('(el)=>getComputedStyle(el).display') == 'flex'
            legacy.evaluate('(el)=>el.remove()')
            p.locator('.pc-shortcuts button').filter(has=p.locator('svg.lucide-message-circle')).click()
            p.locator('.message-body>.primary-button').click()
            assert_phone_viewport(p, 'customer-before-screen')
            expect(p.get_by_test_id('coach-prepare')).to_be_in_viewport(ratio=0.98)
            expect(p.get_by_test_id('coach-manual-setup')).to_be_in_viewport(ratio=0.98)
            prepare_cue = quest_cue(p, lang, 1)
            expect(p.get_by_test_id('coach-overflow-edge')).to_be_visible()
            expect(p.get_by_test_id('phone-investigate-sign')).to_have_count(0)
            phone_scale = p.add_style_tag(content='.cafe-coach .coach-phone{width:250px!important}')
            assert_phone_viewport(p, 'customer-before-screen', scaled=True)
            phone_scale.evaluate('(el)=>el.remove()')
            click(p, 'coach-prepare')
            assert_phone_viewport(p, 'coach-saved-preview')
            assert_inspect_targets(p)
            p.screenshot(path=str(out / f'{lang}-choose-repair.png'), animations='disabled')
            assert quest_cue(p, lang, 2) != prepare_cue
            if lang == 'ja':
                p.get_by_test_id('phone-investigate-menu').press('Enter')
            else:
                click(p, 'phone-investigate-menu' if lang in ('ko','zh') else 'coach-inspect-menu')
            assert_repair_target(p, 'style.css')
            expect(source(p)).to_be_focused()
            assert source(p).evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)') == '960px'
            assert state(p)['completed'] == [] and not state(p).get('tests')
            request = p.get_by_test_id('coach-request')
            first_request = request.inner_text()
            expect(p.get_by_test_id('client-brief-state')).to_have_attribute('data-evidence', 'saved')
            expect(request).to_be_in_viewport(ratio=0.98)
            expect(p.get_by_test_id('coach-overflow-edge')).to_be_visible()
            expect(p.get_by_test_id('coach-phone-fit')).to_have_attribute('data-ok', 'false')
            expect(p.get_by_test_id('coach-phone-fit')).to_be_in_viewport(ratio=0.98)
            p.screenshot(path=str(out / f'{lang}-menu-clipped.png'), animations='disabled')
            menu_original = source(p).input_value()
            for width in (320, 414, 360):
                click(p, f'phone-width-{width}')
                expect(p.get_by_test_id(f'phone-width-{width}')).to_have_attribute('aria-pressed', 'true')
                phone = p.frame_locator('[data-testid="coach-saved-preview"]').locator('html')
                assert phone.evaluate('() => window.innerWidth') == width
                expect(p.get_by_test_id('menu-fit-phone')).to_contain_text(f'{width}px')
                expect(p.get_by_test_id('menu-fit-desktop')).to_contain_text('1024px')
                if width != 360:
                    expect(p.get_by_test_id('phone-experiment')).to_contain_text('360px')
                    expect(p.get_by_test_id('phone-experiment')).to_be_in_viewport(ratio=0.98)
                else:
                    expect(p.get_by_test_id('phone-experiment')).to_have_count(0)
                assert source(p).input_value() == menu_original and not state(p)['completed']
            p.set_viewport_size({'width': 1280, 'height': 720})
            size_cue = quest_cue(p, lang, 3)
            p.set_viewport_size({'width': 960, 'height': 640})
            compact = p.locator('.pc-compact-quest')
            expect(compact.get_by_test_id('quest-cue')).to_have_text(size_cue)
            expect(compact.get_by_test_id('quest-cue')).to_be_in_viewport(ratio=0.98)
            assert compact.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            p.set_viewport_size({'width': 1280, 'height': 720})
            expect(p.get_by_test_id('menu-fit')).to_have_attribute('aria-busy', 'false')
            expect(p.locator('.coach-code-lines [data-target="true"]')).to_be_in_viewport(ratio=0.98)
            locate_repair(p)
            click(p, 'coach-source-test')
            report = p.get_by_test_id('coach-check-feedback')
            expect(report.locator('.coach-failure-file').first).to_have_text('style.css')
            expect(report.locator('details .coach-failure-file').filter(has_text='index.html')).to_have_count(1)
            # Jump directly from an unmet condition without changing any code or earning rewards.
            click(p, 'coach-revisit-1')
            expect(source(p)).to_be_focused()
            assert source(p).evaluate('(el)=>el.value.slice(el.selectionStart,el.selectionEnd)') == '960px'
            report.locator('details').filter(has_text='index.html').locator('summary').click()
            click(p, 'coach-revisit-0')
            assert_repair_target(p, 'index.html')
            expect(source(p)).to_be_focused()
            report.locator('details').filter(has=p.get_by_test_id('coach-revisit-1')).locator('summary').click()
            click(p, 'coach-revisit-1')
            assert_repair_target(p, 'style.css')
            expect(source(p)).to_be_focused()
            assert source(p).input_value() == menu_original
            write(p, menu_original.replace('960px;', '360px;'))
            # Both numbers from the customer's screenshot must have a visible origin.
            expect(p.get_by_test_id('menu-fit-edge')).to_contain_text('24 + 360 = 384px')
            expect(p.get_by_test_id('menu-fit-space')).to_have_text('360 − 24 − 24 = 312px')
            click(p, 'phone-width-320')
            expect(p.get_by_test_id('menu-fit-space')).to_have_text('320 − 24 − 24 = 272px')
            expect(p.get_by_test_id('menu-fit-edge')).to_contain_text('24 + 360 = 384px')
            expect(p.get_by_test_id('menu-fit-edge')).to_contain_text('320px')
            if lang in ('ko', 'zh'):
                p.set_viewport_size({'width': 1024, 'height': 768})
            click(p, 'coach-source-test')
            expect(p.get_by_test_id('phone-width-360')).to_have_attribute('aria-pressed', 'true')
            expect(p.get_by_test_id('client-brief-state')).to_have_attribute('data-evidence', 'checked')
            assert len(state(p)['tests']['checks']) == 3
            assert all(not row['passed'] for row in state(p)['tests']['checks'])
            if lang != 'ko':
                assert not re.search('[가-힣]', report.text_content())
            expect(p.get_by_test_id('menu-fit-space')).to_have_text('360 − 24 − 24 = 312px')
            expect(p.get_by_test_id('coach-phone-fit')).to_be_in_viewport(ratio=0.98)
            # Keep the explanation, the broken phone and the line it describes on screen together.
            expect(report.locator('li').first).to_be_in_viewport(ratio=0.98)
            expect(p.locator('.coach-code-lines [data-target="true"]')).to_be_in_viewport(ratio=0.98)
            p.screenshot(path=str(out / f'{lang}-parent-width.png'), animations='disabled')
            write(p, menu_original)

            assert state(p)['completed'] == [] and state(p)['credits'] == 120
            locate_repair(p)
            p.set_viewport_size({'width': 1366, 'height': 768})
            # Text inside a CSS comment must not mark the menu repaired or switch files.
            write(p, menu_original.replace('960px;', '960px; /* width: 100%; */'))
            assert_repair_target(p, 'style.css')
            expect(p.get_by_test_id('client-brief').locator('li').last).to_have_attribute('data-done', 'false')
            expect(p.get_by_test_id('coach-phone-fit')).to_have_attribute('data-ok', 'false')
            expect(request).to_have_text(first_request)
            write(p, menu_original)
            # Measure inside the browser so even a fast check records its pending frame.
            fit = p.get_by_test_id('menu-fit')
            expect(fit).to_have_attribute('aria-busy', 'false')
            samples = fit.evaluate_handle("""el => {
                const states = [];
                const record = () => states.push([el.ariaBusy, el.getBoundingClientRect().height]);
                const observer = new MutationObserver(record);
                observer.observe(el, {attributes: true, attributeFilter: ['aria-busy']});
                record();
                return () => { observer.disconnect(); return states; };
            }""")
            replace_after_deletion(p, '960px', '100%')
            expect(fit.get_by_test_id('menu-fit-ready')).to_be_visible()
            sizes = samples.evaluate('collect => collect()')
            samples.dispose()
            assert {busy for busy, _ in sizes} == {'false', 'true'}, sizes
            heights = [height for _, height in sizes]
            assert max(heights) - min(heights) <= 1, sizes
            expect(source(p)).to_be_focused()
            expect(p.locator('.coach-code-lines [data-target="true"]')).to_be_in_viewport(ratio=0.98)
            expect(request).to_have_text(first_request)
            expect(p.get_by_test_id('coach-saved-preview')).to_have_attribute('data-draft', 'true')
            expect(p.get_by_test_id('coach-phone-fit')).to_have_attribute('data-ok', 'true')
            expect(p.get_by_test_id('coach-overflow-edge')).to_have_count(0)
            click(p, 'phone-width-320')
            expect(p.get_by_test_id('menu-fit-phone')).to_contain_text('320px')
            expect(p.get_by_test_id('coach-phone-fit')).to_have_attribute('data-ok', 'true')
            click(p, 'phone-width-360')
            expect(p.get_by_test_id('coach-phone-fit')).to_have_attribute('data-ok', 'true')
            expect(p.locator('.coach-file-state')).to_have_attribute('data-dirty', 'true')
            expect(p.get_by_test_id('menu-fit-edge')).to_have_count(0)
            expect(p.get_by_test_id('menu-fit-ready')).to_have_attribute('data-draft', 'true')
            expect(p.get_by_test_id('client-brief-state')).to_have_attribute('data-evidence', 'saved')
            expect(p.get_by_test_id('client-brief').locator('[data-done=true]')).to_have_count(0)
            compare_cafe_previews(p, lang)
            # Visit actual drinks on the same unsaved draft without changing files or earning progress.
            before_browse = state(p)
            draft_before_browse = source(p).input_value()
            expect(p.get_by_test_id('coach-saved-preview')).to_have_attribute('sandbox', '')
            for card_index in (1, 2, 0):
                tab = p.get_by_test_id(f'phone-drink-{card_index}')
                if card_index == 1:
                    p.get_by_test_id('phone-drink-0').press('ArrowRight')
                else:
                    tab.click()
                expect(tab).to_have_attribute('aria-pressed', 'true')
                expect(tab).to_be_focused()
                if card_index == 2:
                    p.screenshot(path=str(out / f'{lang}-third-drink.png'), animations='disabled')
                try_drink(p, tab, card_index, lang)
            assert state(p) == before_browse
            assert source(p).input_value() == draft_before_browse
            p.screenshot(path=str(out / f'{lang}-menu-repaired.png'))
            # Full code opens the saved version of the same file and leaves the repair draft intact.
            draft = source(p).input_value()
            p.locator('.coach-code-link').click()
            editor = p.locator('.editor-app:visible')
            expect(editor.locator('.editor-file-tab')).to_contain_text('style.css')
            expect(editor.locator('textarea')).to_have_value(menu_original)
            p.keyboard.press('Escape')
            expect(editor).to_have_count(0)
            expect(source(p)).to_have_value(draft)
            phone_scale = p.add_style_tag(content='.cafe-coach .coach-phone{width:250px!important}')
            assert_phone_viewport(p, 'coach-saved-preview', scaled=True)
            # A narrow phone must keep all three localized names legible.
            drink_tabs = p.get_by_test_id('phone-drinks').locator('button')
            expect(drink_tabs).to_have_count(3)
            assert drink_tabs.evaluate_all('(tabs)=>tabs.every(t=>t.scrollWidth<=t.clientWidth+1 && t.scrollHeight<=t.clientHeight+1)')
            assert 'width: 960px' in state(p)['machines']['local']['files'][state(p)['repo']['root']+'/style.css']
            phone_scale.evaluate('(el)=>el.remove()')
            # Resume drops only the UI choice and unsaved draft; source and inspection persist.
            p.reload(wait_until='networkidle')
            click(p, 'title-continue')
            click(p, 'quest-task-action')
            assert_repair_target(p, 'index.html')
            assert 'width: 960px' in state(p)['machines']['local']['files'][state(p)['repo']['root']+'/style.css']
            assert quest_cue(p, lang, 3) != size_cue

            assert p.get_by_test_id('coach-hint').count() == 0
            assert p.get_by_test_id('coach-goal').is_visible()
            assert p.get_by_test_id('coach-apply').is_disabled()
            original = source(p).input_value()
            editor = p.get_by_test_id('coach-source-editor')
            undo, redo = editor.get_by_test_id('editor-undo'), editor.get_by_test_id('editor-redo')
            expect(undo).to_be_disabled()
            expect(redo).to_be_disabled()
            source(p).press('Shift+F10')
            history_menu = p.get_by_role('menuitem')
            expect(history_menu.nth(0)).to_have_attribute('aria-disabled', 'true')
            expect(history_menu.nth(1)).to_have_attribute('aria-disabled', 'true')
            p.keyboard.press('Escape')
            expect(source(p)).to_be_focused()
            # An edit can be safely explored and reversed before any save.
            source(p).press('Control+a')
            p.keyboard.insert_text('abcd')
            expect(undo).to_be_enabled()
            expect(redo).to_be_disabled()
            undo.click()
            expect(source(p)).to_have_value(original)
            expect(source(p)).to_be_focused()
            assert source(p).evaluate('(el)=>el.selectionStart===0 && el.selectionEnd===el.value.length')
            expect(undo).to_be_disabled()
            redo.click()
            expect(source(p)).to_have_value('abcd')
            expect(redo).to_be_disabled()
            # At the end of the file, the browser must still delete a word.
            source(p).press('Control+Backspace')
            expect(source(p)).to_have_value('')
            source(p).press('Backspace')
            source(p).press('Control+z')
            expect(source(p)).to_have_value('abcd')
            source(p).press('Control+z')
            expect(source(p)).to_have_value(original)
            expect(p.get_by_test_id('coach-apply')).to_be_disabled()
            locate_repair(p)
            click(p, 'coach-source-test')
            p.get_by_test_id('coach-check-feedback').wait_for()
            assert any(not check['passed'] for check in state(p)['tests']['checks'])
            assert state(p)['completed'] == [] and state(p)['credits'] == 120
            assert source(p).input_value() == original and p.get_by_test_id('coach-apply').is_disabled()
            click(p, 'coach-hint-toggle')
            expect(p.get_by_test_id('coach-hint')).to_be_visible()
            assert p.get_by_test_id('coach-hint-code').count() == 1
            assert source(p).input_value() == original
            p.screenshot(path=str(out / f'{lang}-hint-concept.png'))
            click(p, 'coach-hint-code')
            p.screenshot(path=str(out / f'{lang}-hint-code.png'))
            assert source(p).input_value() == original
            check_example(p, 'sign', lang, opened=True)

            wrong = re.sub(r'(<h1\b[^>]*>).*?(</h1>)', r'\1달빛 빵집\2', original)
            write(p, wrong)
            assert '달빛 빵집' in json.dumps(state(p)['machines']['local']['files'], ensure_ascii=False)
            assert p.get_by_test_id('coach-source-editor').locator('header strong').inner_text() == 'index.html'
            assert p.get_by_test_id('coach-hint').count() == 0
            name = {'ko': '모노 카페', 'en': 'Mono Cafe', 'ja': 'モノカフェ', 'zh': '莫诺咖啡馆'}[lang]
            expect(p.locator('.coach-retry')).to_be_in_viewport(ratio=0.98)
            replace_after_deletion(p, '달빛 빵집', name)
            expect(p.get_by_test_id('coach-saved-preview')).to_have_attribute('data-draft', 'true')
            expect(p.frame_locator('[data-testid="coach-saved-preview"]').locator('h1')).to_have_text(name)
            assert '달빛 빵집' in json.dumps(state(p)['machines']['local']['files'], ensure_ascii=False)
            phone_scale = p.add_style_tag(content='.cafe-coach .coach-phone{width:250px!important}')
            assert_phone_viewport(p, 'coach-saved-preview', scaled=True)
            phone_scale.evaluate('(el)=>el.remove()')
            compare_cafe_previews(p, lang, heading=name)
            tests_before_draft = state(p)['tests']
            source(p).press('Control+Enter')
            expect(p.get_by_test_id('coach-save-reminder')).to_be_visible()
            expect(p.get_by_test_id('coach-source-test')).to_be_disabled()
            assert state(p)['tests'] == tests_before_draft
            assert '달빛 빵집' in json.dumps(state(p)['machines']['local']['files'], ensure_ascii=False)
            click(p, 'restore-starter')
            expect(source(p)).to_have_value(original)
            source(p).press('Control+z')
            expect(source(p)).to_have_value(wrong.replace('달빛 빵집', name))
            expect(redo).to_be_enabled()
            source(p).press('Control+Shift+z')
            expect(source(p)).to_have_value(original)
            expect(redo).to_be_disabled()
            undo.click()
            expect(source(p)).to_have_value(wrong.replace('달빛 빵집', name))
            source(p).focus()
            source(p).press('End')
            source(p).press('Space')
            expect(redo).to_be_disabled()
            assert source(p).evaluate('(el)=>document.activeElement===el')
            p.screenshot(path=str(out / f'{lang}-source-edit-1366.png'))
            zoom_style = p.add_style_tag(content='html{zoom:1.5}')
            p.get_by_test_id('coach-source-editor').scroll_into_view_if_needed()
            p.screenshot(path=str(out / f'{lang}-source-edit-150pct.png'))
            assert p.locator('.cafe-coach').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
            assert_phone_viewport(p, 'coach-saved-preview')
            # Focusing a line at 150% must scroll the app, never the entire desktop.
            assert p.evaluate("""() => {
                const top=document.querySelector('.pc-topbar').getBoundingClientRect()
                const dock=document.querySelector('.pc-taskbar').getBoundingClientRect()
                return Math.abs(top.top)<1 && Math.abs(dock.bottom-innerHeight)<1
            }""")
            zoom_style.evaluate('(el)=>el.remove()')
            check_stacked_result(p, lang, 'sign')
            source(p).press('Control+s')
            expect(p.get_by_test_id('coach-save-reminder')).to_have_count(0)
            assert_repair_target(p, 'style.css')
            expect(p.get_by_test_id('phone-show-saved')).to_have_count(0)
            assert name in state(p)['machines']['local']['files'][state(p)['repo']['root']+'/index.html']
            assert quest_cue(p, lang, 4) == size_cue
            expect(request).not_to_have_text(first_request)
            expect(request).to_contain_text({'ko': '우리 간판', 'en': 'our name', 'ja': 'うちの店名', 'zh': '我们的店名'}[lang])
            expect(request).to_be_in_viewport(ratio=0.98)
            css = source(p).input_value()
            expect(undo).to_be_disabled()
            expect(redo).to_be_disabled()
            fit = p.get_by_test_id('menu-fit')
            expect(fit.locator('span').first).to_have_attribute('data-ok', 'false')
            write(p, css.replace('width: 960px', 'width: 100%'), save=False)
            expect(fit.locator('span[data-ok=true]')).to_have_count(2)
            check_stacked_result(p, lang, 'size')
            assert p.get_by_test_id('coach-hint').count() == 0
            check_example(p, 'size', lang)
            write(p, css.replace('width: 960px', 'width: 130%'))
            click(p, 'coach-source-test')
            p.get_by_test_id('coach-check-feedback').wait_for()
            assert any(not check['passed'] for check in state(p)['tests']['checks'])
            assert p.get_by_test_id('coach-source-editor').locator('header strong').inner_text() == 'style.css'
            assert p.get_by_test_id('coach-hint').count() == 0
            assert quest_cue(p, lang, 4) == size_cue
            write(p, source(p).input_value().replace('width: 130%', 'width: calc(100% - 0px)'))
            expect(p.get_by_test_id('menu-fit-ready')).to_have_attribute('data-draft', 'false')
            expect(p.get_by_test_id('client-brief-state')).to_have_attribute('data-evidence', 'saved')
            click(p, 'coach-source-test')
            assert_delivery_visible(p)
            assert all(check['passed'] for check in state(p)['tests']['checks'])
            assert quest_cue(p, lang, 6) != size_cue
            zoom = p.add_style_tag(content='html{zoom:1.5}')
            assert_delivery_visible(p)
            zoom.evaluate('(el)=>el.remove()')
            p.screenshot(path=str(out / f'{lang}-alternate-css.png'))
            click(p, 'coach-deliver')
            acknowledge_reward(p)

            p.locator('.message-body>.primary-button').click()
            click(p, 'coach-inspect')
            assert p.locator('.coach-retry').is_visible()
            for _ in range(3):
                click(p, 'coach-add-cup')
            assert p.get_by_test_id('coach-total').inner_text() == '4,503'
            click(p, 'coach-inspect')
            assert p.get_by_test_id('coach-apply').is_disabled()
            broken = source(p).input_value()
            assert 'price + quantity' in broken
            expect(p.get_by_test_id('counter-trial-charged')).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('compare-delta')).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('compare-expected')).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('restore-starter')).to_be_disabled()
            write(p, broken.replace('price + quantity', '7'), save=False)
            click(p, 'restore-starter')
            expect(source(p)).to_have_value(broken)
            expect(p.get_by_test_id('coach-apply')).to_be_disabled()
            expect(p.get_by_test_id('counter-trial-charged')).to_have_text('4,503 ₩')
            expect(p.get_by_test_id('compare-delta')).to_have_text('+1 ₩')
            expect(p.get_by_test_id('compare-expected')).to_have_text('+4,500 ₩')
            click(p, 'compare-price')
            expect(p.get_by_test_id('compare-order')).to_have_text('4,500 ₩ → 5,000 ₩')
            expect(p.get_by_test_id('compare-delta')).to_have_text('+500 ₩')
            expect(p.get_by_test_id('compare-expected')).to_have_text('+1,500 ₩')
            assert state(p)['completed'] == [0] and not state(p)['gameplay']['servedCustomers']
            click(p, 'compare-cups')
            assert_counter_order(p, 4500, 3, 4503, 'mismatch')
            assert_counter_order(p, 5000, 2, 5002, 'mismatch')
            assert_counter_order(p, 5500, 6, 5506, 'mismatch')
            expect(p.get_by_test_id('compare-delta')).to_have_text('−1 ₩')
            expect(p.get_by_test_id('compare-expected')).to_have_text('−5,500 ₩')
            assert_counter_order(p, 4500, 0, 4500, 'mismatch')
            write(p, broken.replace('price + quantity', 'price × quantity'), save=False)
            expect(p.get_by_test_id('counter-trial-error')).to_have_attribute('data-issue', 'multiply-sign')
            expect(p.get_by_test_id('counter-trial-error')).to_contain_text('*')
            expect(p.get_by_test_id('compare-invalid')).to_be_visible()
            expect(p.get_by_test_id('compare-delta')).to_have_count(0)
            write(p, broken.replace('price + quantity', 'pric + quantity'), save=False)
            expect(p.get_by_test_id('counter-trial-error')).to_have_attribute('data-issue', 'unknown-value')
            expect(p.get_by_test_id('counter-trial-error')).to_contain_text('pric')
            assert state(p)['machines']['local']['files'][state(p)['repo']['root']+'/app.js'] == broken
            click(p, 'counter-trial-cups-3')
            constant = broken.replace('price + quantity', '13500')
            assert constant != broken
            # Locate operates on the unsaved typo, while the file still contains "price".
            replace_after_deletion(p, 'pric + quantity', '13500')
            expect(source(p)).to_have_value(constant)
            assert_counter_order(p, 4500, 3, 13500, 'match')
            expect(p.get_by_test_id('compare-delta')).to_have_text('0 ₩')
            expect(p.get_by_test_id('compare-expected')).to_have_text('+4,500 ₩')
            expect(p.get_by_test_id('compare-expected')).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('counter-trial-receipt')).to_have_attribute('data-next-failed', 'true')
            expect(p.get_by_test_id('compare-total')).to_have_text('13,500 ₩ ≠ 18,000 ₩')
            expect(p.get_by_test_id('counter-save-check')).to_have_count(0)
            expect(p.get_by_test_id('compare-total')).to_have_attribute('data-ok', 'false')
            p.screenshot(path=str(out / f'{lang}-checkout-probe.png'), animations='disabled')
            check_stacked_result(p, lang, 'rule')
            assert_counter_order(p, 5000, 2, 13500, 'mismatch')
            assert state(p)['machines']['local']['files'][state(p)['repo']['root']+'/app.js'] == broken
            assert state(p)['completed'] == [0] and state(p)['gameplay']['servedCustomers'] == 0
            source(p).press('Control+Enter')
            expect(p.get_by_test_id('coach-save-reminder')).to_be_visible()
            source(p).press('Control+s')
            expect(p.get_by_test_id('coach-apply')).to_be_disabled()
            click(p, 'coach-source-test')
            p.get_by_test_id('coach-check-feedback').wait_for()
            assert any(not check['passed'] for check in state(p)['tests']['checks'])
            assert state(p)['completed'] == [0]
            assert p.get_by_test_id('coach-hint').count() == 0
            check_example(p, 'rule', lang)
            failure = p.get_by_test_id('coach-check-feedback').locator('li').first
            expect(failure).to_contain_text('1,800 × 4 = 7,200 ₩')
            expect(failure).to_contain_text({
                'ko': '실제 결과: 13,500원', 'en': 'Actual result: 13,500 KRW',
                'ja': '実際の結果：13,500ウォン', 'zh': '实际结果：13,500 韩元'
            }[lang])
            if lang != 'ko':
                assert not re.search('[가-힣]', failure.inner_text())
            before_replay = state(p)
            saved_checks = p.locator('#mission-sidebar').get_by_test_id('quest-saved-checks')
            saved_label = {'ko': '저장본 검사', 'en': 'Saved file checks',
                           'ja': '保存版の検査', 'zh': '已保存版本的检查结果'}[lang]
            expect(saved_checks).to_have_text(saved_label+' · 0 / 4')
            regular_request = request.inner_text()
            click(p, 'coach-revisit-0')
            expect(source(p)).to_be_focused()
            expect(request).not_to_have_text(regular_request)
            expect(p.get_by_test_id('counter-replay-order')).to_have_text('1,800 ₩ × 4')
            expect(p.get_by_test_id('counter-trial-receipt')).to_have_attribute('data-status', 'mismatch')
            expect(p.get_by_test_id('counter-trial-charged')).to_have_text('13,500 ₩')
            expect(p.get_by_test_id('counter-trial-correct')).to_have_text('7,200 ₩')
            expect(p.get_by_test_id('counter-replay-order')).to_be_in_viewport(ratio=0.98)
            pager = p.get_by_test_id('failed-order-position')
            expect(pager).to_have_text('1 / 4')
            order_ids = {'1,800 ₩ × 4'}
            for index in [2, 3, 4, 1]:
                click(p, 'next-failed-order')
                expect(pager).to_have_text(f'{index} / 4')
                order_ids.add(p.get_by_test_id('counter-replay-order').inner_text().strip())
                expect(p.get_by_test_id('next-failed-order')).to_be_focused()
            assert len(order_ids) == 4
            click(p, 'previous-failed-order')
            expect(pager).to_have_text('4 / 4')
            click(p, 'next-failed-order')
            expect(p.get_by_test_id('counter-replay-order')).to_have_text('1,800 ₩ × 4')
            expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=0.98)
            expect(p.locator('.coach-code-lines [data-target=true]')).to_be_in_viewport(ratio=0.98)
            for key in ('machines', 'tests', 'completed', 'credits', 'xp', 'gameplay'):
                assert state(p)[key] == before_replay[key], (lang, key)
            p.screenshot(path=str(out / f'{lang}-replay-failure.png'), animations='disabled')
            alternate = '// alternate authored program\nfunction calculateTotal(price, quantity) {\n  const cups = quantity\n  const amount = cups * price\n  return amount\n}\n'
            write(p, alternate, save=False)
            expect(p.get_by_test_id('counter-trial-receipt')).to_have_attribute('data-status', 'match')
            expect(p.get_by_test_id('counter-trial-charged')).to_have_text('7,200 ₩')
            expect(saved_checks).to_have_text(saved_label+' · 0 / 4')
            expect(p.get_by_test_id('compare-expected')).to_have_text('+1,800 ₩')
            click(p, 'compare-price')
            expect(p.get_by_test_id('compare-expected')).to_have_text('+10,800 ₩')
            p.screenshot(path=str(out / f'{lang}-replay-draft.png'), animations='disabled')
            click(p, 'compare-cups')
            click(p, 'counter-replay-return')
            expect(p.get_by_test_id('counter-replay')).to_have_count(0)
            expect(request).to_have_text(regular_request)
            expect(p.get_by_test_id('counter-save-check')).to_be_in_viewport(ratio=0.98)
            expect(p.get_by_test_id('counter-trial-price-5000')).to_have_attribute('aria-pressed', 'true')
            expect(p.get_by_test_id('counter-trial-cups-2')).to_have_attribute('aria-pressed', 'true')
            assert source(p).input_value() == alternate
            for key in ('machines', 'tests', 'completed', 'credits', 'xp', 'gameplay'):
                assert state(p)[key] == before_replay[key], (lang, key)
            for price, cups in [(4500, 0), (4500, 1), (4500, 6), (5000, 2), (5000, 5), (5500, 3), (5500, 4)]:
                assert_counter_order(p, price, cups, price*cups, 'match')
                expect(p.get_by_test_id('counter-trial-receipt')).to_have_attribute('data-next-failed', 'false')
                expect(p.get_by_test_id('compare-total')).to_have_attribute('data-ok', 'true')
                expect(p.get_by_test_id('compare-delta')).to_have_text(('−' if cups == 6 else '+')+f'{price:,} ₩')
            assert state(p)['machines']['local']['files'][state(p)['repo']['root']+'/app.js'] == constant
            assert state(p)['completed'] == [0] and state(p)['gameplay']['servedCustomers'] == 0
            expect(p.get_by_test_id('coach-source-test')).to_be_disabled()
            # One displayed match is not proof. Even two matches must run against all saved orders.
            quick_check = lang in ('ja', 'ko')
            click(p, 'counter-trial-cups-2')
            if quick_check:
                lucky = alternate.replace('return amount', 'return amount + (cups - 2) * (cups - 3)')
                write(p, lucky, save=False)
                fast = p.get_by_test_id('counter-save-check')
                expect(fast).to_be_visible()
                expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=0.98)
                before_quick = state(p)
                fast.click()
                expect(p.get_by_test_id('coach-check-feedback')).to_be_visible()
                expect(p.get_by_test_id('counter-save-check')).to_have_count(0)
                failed = state(p)
                assert failed['machines']['local']['files'][failed['repo']['root']+'/app.js'] == lucky
                assert any(not c['passed'] for c in failed['tests']['checks'])
                assert failed['tests']['hash'] != before_quick['tests']['hash']
                assert failed['gameplay']['servedCustomers'] == 0
                assert failed['completed'] == [0] and failed['credits'] == before_quick['credits']
                history = p.get_by_test_id('coach-check-feedback')
                expect(history).to_have_attribute('data-drafting', 'false')
                expect(history.locator('.coach-check-history')).to_be_visible()
                before_edit = source(p).bounding_box()
                write(p, alternate, save=False)
                expect(history).to_have_attribute('data-drafting', 'true')
                expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=0.98)
                expect(source(p)).to_be_focused()
                assert abs(source(p).bounding_box()['y'] - before_edit['y']) <= 1
                expect(fast).to_be_in_viewport(ratio=0.98)
                p.screenshot(path=str(out / f'{lang}-save-check.png'), animations='disabled')
                fast.press('Enter')
                expect(p.get_by_test_id('coach-serve')).to_be_visible()
                after_quick = state(p)
                assert after_quick['tests']['hash'] != failed['tests']['hash']
                assert len(after_quick['tests']['checks']) == 4
                assert all(c['passed'] for c in after_quick['tests']['checks'])
                expect(saved_checks).to_have_text(saved_label+' · 4 / 4')
                assert after_quick['gameplay']['servedCustomers'] == 0
                assert after_quick['completed'] == [0] and after_quick['credits'] == before_quick['credits']
            else:
                source(p).press('Control+s')
            assert state(p)['machines']['local']['files'][state(p)['repo']['root']+'/app.js'] == alternate
            serve_cue = quest_cue(p, lang)
            click(p, 'coach-serve')
            assert p.locator('.coach-retry').is_visible()
            assert '9,000' in p.get_by_test_id('coach-order-target').inner_text()
            for _ in range(2):
                click(p, 'coach-add-cup')
            click(p, 'coach-serve')
            assert state(p)['gameplay']['servedCustomers'] == 1
            expect(p.get_by_test_id('coach-customer-review')).to_be_visible()
            expect(p.get_by_test_id('coach-customers-continue')).to_be_in_viewport(ratio=0.99)
            review_cue = quest_cue(p, lang)
            assert review_cue != serve_cue
            expect(p.get_by_test_id('coach-serve')).to_have_count(0)
            expect(p.get_by_test_id('coach-add-cup')).to_have_count(0)
            assert p.get_by_test_id('coach-total').inner_text() == '9,000'
            for i, total in [(1, '15,000'), (2, '5,500')]:
                receipt = p.get_by_test_id(f'coach-customer-receipt-{i}')
                expect(receipt).to_have_attribute('data-passed', 'true')
                expect(receipt).to_contain_text(total)
            p.screenshot(path=str(out / f'{lang}-automatic-receipts.png'))
            p.reload(wait_until='networkidle')
            click(p, 'title-continue')
            click(p, 'quest-task-action')
            expect(p.get_by_test_id('coach-customer-review')).to_be_visible()
            assert state(p)['gameplay']['servedCustomers'] == 1
            assert quest_cue(p, lang) == review_cue
            expect(p.get_by_test_id('coach-customers-continue')).to_be_in_viewport(ratio=0.99)
            expect(p.locator('.coach-heading h1')).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('coach-total')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-resumed-receipts.png'), animations='disabled')
            credits_before = state(p)['credits']
            click(p, 'coach-customers-continue')
            assert state(p)['gameplay']['servedCustomers'] == 3
            assert state(p)['credits'] == credits_before
            assert state(p)['completed'] == [0]
            expect(p.get_by_test_id('coach-total')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-checkout.png'))
            if quick_check:
                assert_delivery_visible(p)
                expect(p.get_by_test_id('coach-test')).to_have_count(0)
                expect(p.get_by_test_id('cafe-coach')).to_have_attribute('data-stage', 'deliver')
                expect(p.get_by_test_id('coach-goal')).to_have_count(0)
                expect(p.get_by_test_id('coach-deliver')).to_be_enabled()
                click(p, 'coach-deliver')
                acknowledge_reward(p)
            else:
                expect(p.get_by_test_id('coach-test')).to_be_in_viewport(ratio=0.99)
                expect(p.get_by_test_id('cafe-coach')).to_have_attribute('data-stage', 'trial')
                expect(p.get_by_test_id('coach-goal')).to_contain_text({'en':'last cup','zh':'最后一杯'}[lang])
                finish(p)

            p.locator('.message-body>.primary-button').click()
            server = source(p).input_value()
            assert p.get_by_test_id('coach-apply').is_disabled()
            assert p.get_by_test_id('coach-storage').count() == 0
            assert 'MENU_PATH = "/menu"' in server
            kitchen = p.get_by_test_id('cafe-kitchen')
            expect(kitchen).to_have_attribute('data-mode', 'saved')
            expect(p.get_by_test_id('kitchen-get')).to_have_text('404')
            expect(p.get_by_test_id('kitchen-post')).to_have_text('201')
            expect(p.get_by_test_id('kitchen-count')).to_have_text('0')
            expect(p.get_by_test_id('kitchen-explanation')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-kitchen-missing.png'), animations='disabled')
            for key, code in [('reply', 'return jsonify(order), 201'), ('request', 'order = request.get_json()'),
                              ('store', 'if SAVE_ORDERS:'), ('reply', 'return jsonify(order), 201')]:
                click(p, 'kitchen-step-'+key)
                expect(p.get_by_test_id('kitchen-view-line')).to_contain_text(code)
                click(p, 'kitchen-view-line')
                expect(source(p)).to_be_focused()
                assert source(p).evaluate('el=>el.value.slice(el.selectionStart,el.selectionEnd)') == code
                assert source(p).input_value() == server
                assert not state(p)['orders'] and state(p)['apiEvidence'] == {'menu': False, 'order': False}
            click(p, 'kitchen-step-store')
            skipped = p.get_by_test_id('kitchen-explanation').inner_text()
            check_example(p, 'route', lang)
            replace_after_deletion(p, '"/menu"', '"/api/menu"')
            expect(kitchen).to_have_attribute('data-mode', 'draft')
            expect(p.get_by_test_id('kitchen-get')).to_have_text('200')
            expect(p.get_by_test_id('kitchen-count')).to_have_text('0')
            check_stacked_result(p, lang, 'route')
            click(p, 'coach-apply')
            assert p.get_by_test_id('coach-hint').count() == 0
            assert p.get_by_test_id('coach-apply').is_disabled()
            check_example(p, 'keep', lang)
            replace_after_deletion(p, 'False', 'True')
            expect(p.get_by_test_id('kitchen-ticket')).to_be_visible()
            click(p, 'kitchen-step-store')
            expect(p.get_by_test_id('kitchen-explanation')).not_to_have_text(skipped)
            click(p, 'kitchen-step-reply')
            expect(p.get_by_test_id('kitchen-explanation')).to_contain_text('201')
            expect(p.get_by_test_id('kitchen-count')).to_have_text('1')
            assert not state(p)['orders']
            assert state(p)['apiEvidence'] == {'menu': False, 'order': False}
            expect(p.get_by_test_id('kitchen-explanation')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-kitchen-draft.png'), animations='disabled')
            check_stacked_result(p, lang, 'keep')
            click(p, 'coach-apply')
            expect(kitchen).to_have_attribute('data-mode', 'connect')
            expect(p.get_by_test_id('kitchen-walk')).to_have_count(0)
            expect(p.get_by_test_id('kitchen-count')).to_have_text('0')
            click(p, 'coach-connect')
            expect(kitchen).to_have_attribute('data-mode', 'live')
            click(p, 'coach-menu')
            menu = p.get_by_test_id('coach-returned-menu')
            expect(menu).to_be_visible()
            assert menu.locator('li').count() == 1
            assert '4,500' in menu.inner_text() and '5,000' not in menu.inner_text()
            click(p, 'coach-order')
            assert len(state(p)['orders']) == 1
            assert state(p)['orders'][-1]['quantity'] == 3
            drink = {'ko': '아메리카노', 'en': 'Americano', 'ja': 'アメリカーノ', 'zh': '美式咖啡'}[lang]
            assert drink in menu.inner_text()
            assert state(p)['orders'][-1]['item'] == drink
            expect(p.get_by_test_id('kitchen-ticket')).to_contain_text(drink)
            expect(p.get_by_test_id('kitchen-count')).to_have_text('1')
            assert state(p)['apiEvidence'] == {'menu': True, 'order': True}
            expect(p.get_by_test_id('cafe-coach')).to_have_attribute('data-stage', 'trial')
            expect(p.get_by_test_id('coach-goal')).to_contain_text({
                'ko':'서버 기록', 'en':'server log', 'ja':'サーバーの記録', 'zh':'服务器记录'
            }[lang])
            expect(p.get_by_test_id('coach-deliver')).to_have_count(0)
            expect(p.get_by_test_id('coach-test')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-order.png'))
            finish(p)
            # The automation must not silently scroll to a hidden handoff.
            sign = p.get_by_test_id('cafe-open-sign')
            expect(sign).to_have_count(1)
            expect(sign).to_contain_text('OPEN')
            expect(p.get_by_test_id('quest-handoff')).to_contain_text('OPEN')
            expect(p.locator('#mission-sidebar .sidebar-reward')).to_have_count(0)
            expect(sign).to_be_in_viewport(ratio=0.99)
            expect(p.get_by_test_id('opening-first-client')).to_have_count(0)
            initial = state(p)['orders']
            for width, height in [(960, 640), (1280, 720), (1536, 864), (1366, 768)]:
                p.set_viewport_size({'width': width, 'height': height})
                expect(sign).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-cafe-opening.png'), animations='disabled')
            sign.click()
            expect(p.get_by_test_id('opening-first-client')).to_be_in_viewport(ratio=0.99)
            expect(sign).to_have_count(0)
            expect(p.get_by_test_id('opening-receipt')).to_contain_text(drink+' × 2')
            expect(p.get_by_test_id('opening-receipt')).to_contain_text('₩9,000')
            expect(p.get_by_test_id('opening-receipt')).to_be_in_viewport(ratio=0.99)
            # The in-window celebration contains everything we need. Keep the
            # transition clear for players switching back to a different app.
            notices = p.locator('[data-sonner-toast]').all_text_contents()
            duplicate = ('모노 카페, 정식 오픈!', 'Mono Cafe is open!', 'モノカフェオープン！', '莫诺咖啡馆开门啦！')
            assert not any(text in note for text in duplicate for note in notices), notices
            assert state(p)['orders'] == initial
            expect(p.locator('.opening-ending [data-testid=campaign-goal]')).to_have_count(0 if demo else 1)
            for width, height in [(960, 640), (1280, 720), (1536, 864), (1366, 768)]:
                p.set_viewport_size({'width': width, 'height': height})
                expect(p.get_by_test_id('opening-first-client')).to_be_in_viewport(ratio=0.99)
            p.screenshot(path=str(out / f'{lang}-cafe-opened.png'), animations='disabled')
            assert state(p)['gameplay']['openingCelebrated']
            assert state(p)['completed'] == [0, 1, 2]
            (out / f'{lang}-cafe-save.json').write_text(json.dumps(state(p), ensure_ascii=False), encoding='utf-8')
            if demo:
                # OPEN hands off a real independent job; completion waits for delivery.
                expect(p.get_by_test_id('demo-complete')).to_have_count(0)
                click(p, 'opening-first-client')
                expect(p.get_by_test_id('career-accept')).to_be_visible()
                assert p.get_by_test_id('career-release-button').count() == 0
                assert p.get_by_test_id('career-job-library-loans').count() == 0
                click(p, 'career-accept')
                expect(p.get_by_test_id('career-inspect')).to_be_disabled()
                click(p, 'career-scenario-run')
                expect(p.get_by_test_id('career-scenario-result')).to_have_class('career-scenario-ticket mismatched')
                assert not state(p)['gameplay']['career']['inspected']
                click(p, 'career-inspect')
                click(p, 'career-test')
                assert state(p)['gameplay']['career']['proofs']['bakery-price']['passed'] is False
                assert state(p)['gameplay']['career']['completed'] == []
                p.get_by_role('tab', name={'ko': '파일', 'en': 'Files', 'ja': 'ファイル', 'zh': '文件'}[lang], exact=True).click()
                editor = p.locator('.career-editor textarea')
                expect(editor).to_be_visible()
                draft = json.loads(editor.input_value())
                draft['packSize'] = 6
                draft['packPrice'] = 10000
                editor.fill(json.dumps(draft, ensure_ascii=False, indent=2))
                click(p, 'career-test')
                assert state(p)['gameplay']['career']['proofs']['bakery-price']['passed'] is True
                assert p.get_by_test_id('career-deliver').is_disabled()
                p.get_by_test_id('career-reply-care').check()
                credits_before = state(p)['credits']
                click(p, 'career-deliver')
                assert state(p)['gameplay']['career']['completed'] == ['bakery-price']
                assert state(p)['credits'] > credits_before
                expect(p.get_by_test_id('demo-complete')).to_be_visible()
                expect(p.get_by_test_id('demo-next-case')).to_be_visible()
                expect(p.get_by_test_id('demo-next-case')).to_contain_text({'ko':'정식판에서 고를','en':'you can choose','ja':'製品版で選べる','zh':'正式版可选'}[lang])
                check_demo_links(p.get_by_test_id('demo-complete'), lang)
                p.screenshot(path=str(out / f'{lang}-demo-complete.png'), animations='disabled')
                expect(p.get_by_test_id('progress-moment')).to_have_count(0)
                expect(p.get_by_test_id('demo-earned')).to_contain_text(f'+{state(p)["credits"] - credits_before} cr')
                start = p.get_by_test_id('demo-serve-now')
                expect(start).to_be_in_viewport(ratio=0.98)
                original_viewport = p.viewport_size
                for width, height in [(390, 844), (320, 568), (844, 390)]:
                    p.set_viewport_size({'width':width, 'height':height})
                    complete = p.get_by_test_id('demo-complete')
                    assert complete.evaluate('d => d.scrollWidth <= d.clientWidth + 1'), (lang, width, height)
                    expect(start).to_be_in_viewport(ratio=0.98)
                p.set_viewport_size(original_viewport)
                start.click()
                counter = p.get_by_test_id('demo-bakery-counter')
                expect(counter).to_be_visible()
                expect(p.get_by_test_id('demo-complete')).to_have_count(0)
                expect(counter.get_by_test_id('cafe-return-amount')).to_be_focused()
                counter.get_by_test_id('cafe-return-amount').select_option('6')
                counter.get_by_test_id('cafe-return-run').dblclick()
                expect(counter.get_by_test_id('cafe-return-result')).to_have_attribute('data-decision', 'served')
                expect(counter.get_by_test_id('cafe-return-score').locator('b')).to_have_text('1 / 3')
                expected_counter = exercise_counter(p, counter, 'bakery-price', lang, out, demo=True)
                expect(counter.get_by_test_id('cafe-return-score').locator('b')).to_have_text('1 / 3')
                counter.get_by_test_id('demo-bakery-finish').click()
                expect(p.get_by_test_id('demo-revisit-sample')).to_be_visible()
                check_demo_links(p.get_by_test_id('demo-summary'), lang)
                check_demo_bakery(p, lang)
                saved_credits = state(p)['credits']
                p.reload(wait_until='networkidle')
                p.locator('.pc-play').click()
                expect(p.get_by_test_id('demo-complete')).to_be_visible()
                expect(p.get_by_test_id('demo-earned')).to_have_count(0)
                assert state(p)['gameplay']['career']['counterRules'] == expected_counter['career']['counterRules']
                p.get_by_test_id('demo-workspace').click()
                expect(p.get_by_test_id('demo-bakery-visit')).to_be_visible()
                assert state(p)['gameplay']['career']['completed'] == ['bakery-price']
                assert state(p)['credits'] == saved_credits
                assert state(p)['completed'] == [0, 1, 2] and state(p)['gameplay']['openingCelebrated']
                (out / f'{lang}-complete-demo-save.json').write_text(json.dumps(state(p), ensure_ascii=False), encoding='utf-8')
            else:
                expect(p.get_by_test_id('demo-steam')).to_have_count(0)
                click(p, 'opening-first-client')
                expect(p.get_by_test_id('neighborhood-map')).to_be_visible()
                expect(p.locator('.neighborhood-view > header h2')).to_be_in_viewport(ratio=0.99)
                expect(p.get_by_test_id('map-open-request')).to_be_in_viewport(ratio=0.99)
                expect(p.get_by_test_id('map-client-count')).to_contain_text('0 / 18')
                for act in (1, 2, 3):
                    expect(p.get_by_test_id('district-meter-'+str(act))).to_have_text('0 / 4')
                    expect(p.get_by_test_id('career-meter-'+str(act))).to_have_text('0 / 4')
                expect(p.locator('.career-unlock-note')).to_have_count(2)
                expect(p.get_by_test_id('district-goal')).to_contain_text('6')
                expect(p.get_by_test_id('district-goal')).to_contain_text('4')
                stamps = p.get_by_test_id('quest-district')
                expect(stamps).to_have_attribute('data-district','1')
                expect(stamps.get_by_role('progressbar')).to_have_attribute('aria-valuemax','4')
                expect(stamps.locator('[data-filled=false]')).to_have_count(4)
                expect(p.get_by_test_id('career-map-button')).to_be_in_viewport(ratio=0.99)
                expect(p.get_by_test_id('career-tools-button')).to_be_in_viewport(ratio=0.99)
                p.locator('.map-canvas > img').evaluate('img => img.decode()')
                expect(p.locator('.map-pin')).to_have_count(6)
                for pin in p.locator('.map-pin').all():
                    expect(pin).to_be_in_viewport(ratio=0.99)
                    assert pin.evaluate("""el => {
                        const r = el.getBoundingClientRect();
                        return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
                    }"""), (lang, pin.get_attribute('data-testid'))
                p.screenshot(path=str(out / f'{lang}-first-map.png'), animations='disabled')
                expect(p.get_by_test_id('career-accept')).to_have_count(0)
                expect(p.locator('#mission-sidebar .sidebar-reward')).to_have_count(0)
                expect(p.locator('#mission-sidebar .quest-goal')).to_contain_text('4')
                practice={'ko':'연습 의뢰','en':'Practice jobs','ja':'練習の依頼','zh':'练习委托'}[lang]
                expect(p.locator('.pc-shortcuts').get_by_role('button',name=practice,exact=True)).to_have_count(1)
                check_rush(p, lang)
                check_map_cards(p, lang)
                # The selected client must be reachable without hunting above the card list.
                expect(p.get_by_test_id('map-open-request')).to_be_in_viewport(ratio=0.95)
                click(p,'map-open-request')
                expect(p.get_by_test_id('career-accept')).to_be_visible()
                expect(p.get_by_test_id('career-job-library-loans')).to_have_attribute('aria-current','page')
                assert not state(p)['gameplay']['career']['accepted']
                click(p,'career-job-bakery-price')
                expect(p.get_by_test_id('career-job-bakery-price')).to_have_attribute('aria-current','page')
                expect(p.get_by_test_id('career-accept')).to_be_visible()
            assert state(p)['gameplay']['career']['accepted'] == (['bakery-price'] if demo else [])
            assert state(p)['gameplay']['career']['completed'] == (['bakery-price'] if demo else [])
            assert not errors, (lang, 'guided', errors)
            reports.append({'language': lang, 'cafeChapters': 3, 'customersServed': 3,
                'actualApiEvidence': True, 'actualMenuResponse': True, 'fixedOrderTarget': True,
                'firstClientHandoff': True, 'demoBakeryCaseDelivered': demo, 'demoCompletionAndReload': demo, 'demoBakeryReplay': demo,
                'authoredFullSource': True, 'clickOnlyRepairBlocked': True, 'manualTerminalSetup': True, 'directMenuMeasurementsAndRecovery': True, 'alternateCssMeasured': True,
                'directCafeChapters': 3, 'unpushedCheckoutRejected': True, 'reviewAndApiAt960': True,
                'apiErrorRecovery': [0, 400, 404, 405, 422], 'customDrinkAndCommitPreserved': True,
                'directCafeResume': True,
                'alternateProgramPassed': True, 'semicolonFreeProgramPassed': True,
                'starterRetainsFault': True, 'counterOneVariableComparison': True,
                'kitchenTraceHasNoSideEffects': True, 'kitchenSingleLiveTicket': True,
                'counterDraftBrokenConstantAndCorrect': True, 'counterZeroCups': True, 'actionableCalculationErrors': True,
                'oneManualCustomerThenActualReceipts': True, 'noRewardsFromReceiptReview': True,
                'constantAnswerRejected': True, 'hintsManualOnly': True,
                'isolatedCinemaExamples': 5, 'failedReceiptDraftReplay': True, 'combinedSaveCheckTested': quick_check,
                'deviceExperiment320_360_414': True, 'inspectionDoesNotGrantProgress': True,
                'savedAndDraftPhoneComparison': True,
                'threeTestBaskets': True, 'testBasketKeyboardClear': True, 'noTestOrderWrites': True,
                'phoneViewport360AfterScaling': True, 'menuFirstTrackerAndResume': True, 'sourceSaveAndCheckShortcuts': True,
                'hintLevels': 2, 'sourceFocusPreserved': True, 'viewport1366And150pct': True,
                'stackedResultVisits': ['sign', 'size', 'rule', 'route', 'keep'],
                'contextCuesAndProgress': True, 'dayAndNightRush': not demo, 'paperOrderCannotGrantStamp': not demo,
                'overflowEdge': True, 'deliveryVisible': True, 'orderContinuity': True,
                'mapCardsAndSelection': not demo, 'errors': errors, 'functionalTestOnly': True})
            c.close()
        (out / 'coach-report.json').write_text(json.dumps(reports, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps(reports, ensure_ascii=False))
    except Exception:
        # A failed fresh navigation can leave the previous, closed page in p.
        # Preserve the original exception even when the renderer cannot take a screenshot.
        if 'p' in locals() and not p.is_closed():
            try:
                p.screenshot(path=str(out / 'coach-failure.png'))
                (out / 'coach-failure.txt').write_text(p.locator('body').inner_text(), encoding='utf-8')
            except Exception as capture_error:
                print('Could not capture failed page:', capture_error, flush=True)
        raise
    finally:
        b.close()
