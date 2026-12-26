"""Direct Work from a tested menu to OPEN, using visible UI on the built renderer.

The caller already started a new save in the selected locale. No fixture writes,
injected test results, clicks through obscured controls, or player storage.
"""
import json
import re

from playwright.sync_api import expect


DRINK = {'ja': 'アメリカーノ', 'en': 'Americano', 'ko': '아메리카노', 'zh': '美式咖啡'}
SIZES = [(960, 640), (1280, 720), (1366, 768)]
SAVE = "JSON.parse(localStorage.getItem('codeshift-intro-demo-v1'))"


class DirectCafe:
    def __init__(self, page, lang, out, read_state, acknowledge_reward):
        self.p = page
        self.lang = lang
        self.out = out
        self.read_state = read_state
        self.acknowledge_reward = acknowledge_reward
        self.work = page.locator('.pc-window[data-active=true]')
        self.review = self.work.get_by_test_id('cafe-review')
        self.request = self.review.locator('.pr-heading button.primary-button')
        self.merge = self.review.locator('.pr-actions .outline-button')
        self.deploy = self.review.locator('.pr-actions button.primary-button')

    def state(self):
        return self.read_state(self.p)

    def follow(self):
        action = self.p.locator('#mission-sidebar').get_by_test_id('quest-task-action')
        if action.is_visible():
            action.click()

    def snap(self, tag):
        filename = self.out / f'{self.lang}-direct-{tag}.png'
        self.p.screenshot(path=str(filename), animations='disabled')

    def localized(self, text):
        if self.lang != 'ko':
            assert not re.search('[가-힣]', text), (self.lang, text[:700])

    def run(self, command):
        self.follow()
        field = self.work.locator('.terminal-form input')
        expect(field).to_be_visible()
        field.fill(command)
        field.press('Enter')
        self.p.wait_for_function(f"cmd => {SAVE}.history.at(-1).command === cmd", arg=command)
        result = self.state()['history'][-1]
        assert not result['error'], (self.lang, result)

    @staticmethod
    def message(chapter):
        # Pick a word the UI dictionary would normally translate.
        return '메뉴' if chapter == 2 else f'Cafe chapter {chapter}'

    def push(self, chapter):
        self.run('git add .')
        self.run(f'git commit -m "{self.message(chapter)}"')
        self.run('git push')
        repo = self.state()['repo']
        assert repo['remote']['id'] == repo['commits'][-1]['id']
        assert repo['remote']['message'] == self.message(chapter)

    def stage(self, name, chapter):
        expect(self.review).to_have_attribute('data-stage', name)
        assert self.review.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
        text = self.review.inner_text()
        if chapter == 2 and name not in ('changes-requested', 'waiting'):
            expect(self.review.locator('.pr-commit strong')).to_have_text(self.message(chapter))
            text = text.replace(self.message(chapter), '', 1)
        self.localized(text)
        if name != 'waiting':
            response = self.review.get_by_test_id('review-feedback')
            expect(response).to_be_visible()
            assert len(response.inner_text()) > 10
            return response.inner_text()

    def review_unpushed_files(self):
        self.p.locator('.pc-start-button').click()
        self.p.locator('.pc-start-apps button').filter(has_text='Ghrom').click()
        self.work.locator('.bookmark-bar button').filter(has_text='CatHub').click()
        self.work.get_by_role('tab', name=re.compile('Pull requests')).click()
        self.stage('waiting', 2)
        expect(self.review).to_have_attribute('data-local-pass', 'true')
        expect(self.review.get_by_test_id('review-local')).to_contain_text('app.js')
        expect(self.review.locator('.pr-empty code')).to_contain_text('Correct café totals')
        self.request.click()
        self.stage('changes-requested', 2)
        expect(self.review).to_have_attribute('data-local-pass', 'true')
        expect(self.review.get_by_test_id('review-local')).to_contain_text('app.js')
        expect(self.merge).to_be_disabled()
        expect(self.deploy).to_be_disabled()
        saved = self.state()
        assert saved['completed'] == [0] and saved['credits'] == 470
        self.snap('review-declined')

    def handoff(self, chapter):
        self.follow()
        self.stage('outdated' if chapter == 2 else 'ready', chapter)
        expect(self.review.get_by_test_id('review-local')).to_have_count(0)
        expect(self.request).to_be_enabled()
        self.request.click()
        accepted = self.stage('approved', chapter)
        expect(self.request).to_be_disabled()
        expect(self.deploy).to_be_disabled()
        expect(self.merge).to_be_in_viewport(ratio=0.99)
        self.merge.click()
        assert self.stage('merged', chapter) != accepted
        expect(self.merge).to_be_disabled()
        expect(self.deploy).to_be_enabled()
        expect(self.deploy).to_be_in_viewport(ratio=0.99)
        if chapter == 2:
            for width, height in SIZES:
                self.p.set_viewport_size(dict(width=width, height=height))
                expect(self.deploy).to_be_in_viewport(ratio=0.99)
                expect(self.review.get_by_test_id('review-feedback')).to_be_in_viewport(ratio=0.99)
                assert self.review.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
                self.snap(f'review-{width}')
        self.snap(f'review-chapter-{chapter}')
        self.deploy.click()
        self.p.wait_for_function(f"n => {SAVE}.completed.length === n", arg=chapter)
        self.acknowledge_reward(self.p)
        if chapter < 3:
            self.follow()
            button = self.work.locator('.message-body>.primary-button')
            if button.is_visible():
                button.click()
            self.p.wait_for_function(
                f"n => {{ const s = {SAVE}; return s.mission === n && s.accepted }}",
                arg=chapter)

    def edit(self, name, token, replacement):
        self.follow()
        app = self.work.locator('.editor-app')
        app.locator('.file-explorer button').filter(has=self.p.get_by_text(name, exact=True)).click()
        area = app.locator('textarea')
        button = app.locator('.token-help button.primary-button')
        expect(button).to_be_visible()
        button.click()
        expect(area).to_be_focused()
        assert area.evaluate('el => el.value.slice(el.selectionStart, el.selectionEnd)') == token
        if name == 'app.js':
            area.fill(area.input_value().replace('price + quantity', replacement))
        else:
            self.p.keyboard.insert_text(replacement)
        area.press('Control+s')
        expect(area).to_have_value(re.compile(re.escape(replacement)))

    def check(self):
        self.follow()
        self.work.locator('.editor-actions button.primary-button').click()
        self.p.wait_for_function(
            f"() => {{ const s = {SAVE}; return s.tests?.mission === s.mission && s.tests.checks.every(c => c.passed) }}")

    def checkout(self):
        self.follow()
        plus = self.work.locator('.quantity button').last
        for _ in range(3):
            plus.click()
        self.work.locator('.preview-investigation .primary-button').click()
        repo = self.state()['repo']
        assert repo['remote']['id'] != repo['deployed']['id']
        assert 'price + quantity' in repo['remote']['files']['app.js']
        assert 'price * quantity' in repo['deployed']['files']['app.js']
        rule = 'price * quantity' if self.lang in ('ja', 'en') else 'quantity * price'
        self.edit('app.js', '+', rule)
        self.check()
        self.review_unpushed_files()

    def start_server(self):
        self.follow()
        install = self.p.get_by_test_id('server-install')
        expect(install).to_be_visible()
        self.localized(self.work.locator('.server-app').inner_text())
        self.snap('server-intro')
        expect(install).to_be_in_viewport(ratio=0.99)
        install.click()
        expect(self.p.get_by_test_id('server-connect')).to_be_visible()
        self.localized(self.work.locator('.server-app').inner_text())
        self.snap('server')
        for command in [
            'ssh dev@mono-server', 'sudo apt update', 'sudo apt install git python3 python3-pip',
            'git clone https://cathub.dev/mono/menu-site.git', 'cd menu-site',
            'pip install -r requirements.txt', 'python3 server.py',
        ]:
            self.run(command)
        assert self.state()['machines']['server']['processes']['backend']

    def check_orders(self):
        self.follow()
        get = self.p.get_by_test_id
        lab = self.work.locator('.api-app')
        send = get('api-send')
        address = get('api-address')
        body = get('api-body')
        response = get('api-response')
        outcome = get('api-outcome')

        def status(code, kind, custom=False):
            expect(response).to_have_attribute('data-status', str(code))
            expect(response).to_have_attribute('data-previous', 'false')
            expect(outcome).to_have_attribute('data-kind', kind)
            expect(outcome).to_be_in_viewport(ratio=0.99)
            assert lab.evaluate('el => el.scrollWidth <= el.clientWidth + 1')
            assert lab.locator('.api-main').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
            if not custom:
                self.localized(lab.inner_text())

        menu = DRINK[self.lang]
        expect(lab).to_be_visible()
        before = self.state()
        assert not any(before['apiEvidence'].values())
        for url, code in [('http://localhost:8000/api/menu', 0), ('/api/drinks', 404), ('/api/orders', 405)]:
            address.fill(url)
            send.click()
            status(code, 'error')
            assert not any(self.state()['apiEvidence'].values())

        get('api-choose-get').click()
        send.click()
        status(200, 'menu')
        expect(response.locator('pre')).to_contain_text(menu)
        self.snap('menu')
        get('api-choose-post').click()
        expect(response).to_have_attribute('data-previous', 'true')
        expect(response.locator('pre')).to_contain_text(menu)
        original = body.input_value()
        assert json.loads(original) == dict(item=menu, quantity=2)
        body.fill(original[:-1])
        send.click()
        status(400, 'error')
        invalid = [('item', dict(item='  ', quantity=2)), ('quantity', dict(item=menu, quantity='2'))]
        for field, order in invalid:
            body.fill(json.dumps(order, ensure_ascii=False, indent=2))
            send.click()
            status(422, 'error')
            expect(outcome).to_contain_text(field)
            saved = self.state()
            assert not saved['orders'] and saved['apiEvidence'] == dict(menu=True, order=False)
        self.snap('invalid-quantity')

        for width, height in SIZES:
            self.p.set_viewport_size(dict(width=width, height=height))
            send.click()
            status(422, 'error')
            self.snap(f'invalid-{width}')

        # Sending from the orders tab must bring the new response into view.
        body.fill(original.replace(': 2', ': 3'))
        expect(response).to_have_attribute('data-previous', 'true')
        get('api-orders-tab').click()
        rows = get('api-orders').locator('tbody tr')
        expect(rows).to_have_count(0)
        send.click()
        status(201, 'stored')
        expect(get('api-ticket')).to_contain_text(menu)
        expect(get('api-ticket')).to_contain_text('× 3')
        expect(response.locator('pre')).to_contain_text('"stored": true')
        self.snap('ticket')
        get('api-orders-tab').click()
        expect(rows).to_have_count(1)
        expect(rows.first.locator('td').nth(1)).to_have_text(menu)
        assert self.state()['orders'] == [dict(id=1, item=menu, quantity=3)]
        self.snap('orders')

        # Never translate or discard a custom drink name.
        body.fill(json.dumps(dict(item='메뉴', quantity=7), ensure_ascii=False, indent=2))
        send.click()
        status(201, 'stored', custom=True)
        expect(get('api-ticket').locator('bdi')).to_have_text('메뉴')
        get('api-orders-tab').click()
        expect(rows).to_have_count(2)
        expect(rows.first.locator('td').nth(1)).to_have_text('메뉴')
        saved = self.state()
        assert saved['completed'] == [0, 1] and saved['credits'] == before['credits']

    def open_and_resume(self):
        expect(self.p.locator('.opening-ending')).to_be_visible()
        self.p.get_by_test_id('cafe-open-sign').click()
        expect(self.p.get_by_test_id('opening-first-client')).to_be_visible()
        saved = self.state()
        assert saved['completed'] == [0, 1, 2] and saved['gameplay']['openingCelebrated']
        assert saved['credits'] == 1720
        assert saved['orders'][-1] == dict(id=2, item='메뉴', quantity=7)
        # The paying customer places a different order from the test ticket.
        receipt = self.p.get_by_test_id('opening-receipt')
        expect(receipt).to_contain_text(DRINK[self.lang] + ' × 2')
        expect(receipt).to_contain_text('₩9,000')
        self.snap('open')
        self.p.reload(wait_until='networkidle')
        self.p.get_by_test_id('title-continue').click()
        resumed = self.state()
        assert resumed['orders'] == saved['orders']
        assert resumed['completed'] == saved['completed'] and resumed['credits'] == saved['credits']

    def finish(self):
        self.push(1)
        self.handoff(1)
        self.checkout()
        self.push(2)
        self.handoff(2)
        self.edit('server.py', '/menu', '/api/menu')
        self.edit('server.py', 'False', 'True')
        self.push(3)
        self.start_server()
        self.check_orders()
        self.check()
        self.handoff(3)
        self.open_and_resume()
        print(self.lang, 'Direct campaign passed', flush=True)
