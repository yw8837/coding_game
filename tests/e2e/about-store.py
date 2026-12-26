"""Check the browser demo's route to Steam without creating store visits."""
import json
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

base = os.environ.get('CODESHIFT_QA_URL', 'http://127.0.0.1:5173').rstrip('/')
out = Path(os.environ.get('CODESHIFT_QA_DIR', 'output/about-store'))
out.mkdir(parents=True, exist_ok=True)
locales = {'ko': 'koreana', 'en': 'english', 'ja': 'japanese', 'zh': 'schinese'}
new_game = {'ko': '새로 시작', 'en': 'New game', 'ja': 'はじめから', 'zh': '新游戏'}
image_path = '/media/localhost-hero-night.png'
share_image = 'https://code.yeolmaeapps.kr' + image_path
reports = []


def check_share_image(page, poster=False):
    assert page.locator('meta[property="og:image"]').get_attribute('content') == share_image
    assert page.locator('meta[name="twitter:image"]').get_attribute('content') == share_image
    assert page.locator('meta[property="og:image:width"]').get_attribute('content') == '1920'
    assert page.locator('meta[property="og:image:height"]').get_attribute('content') == '1080'
    if poster:
        assert page.locator('video').get_attribute('poster') == image_path
    image = page.evaluate('''async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return {width: image.naturalWidth, height: image.naturalHeight};
    }''', base + image_path)
    assert image == {'width': 1920, 'height': 1080}, image
    return image


def check_demo_previews(browser):
    # Link previews must work before hydration, even on a device set to another language.
    page = browser.new_page(java_script_enabled=False, locale='en-US')
    expected = {'ko': ('ko_KR', '커피'), 'en': ('en_US', 'coffee'),
                'ja': ('ja_JP', 'コーヒー'), 'zh': ('zh_CN', '咖啡')}
    cases = [('?lang=' + lang, lang) for lang in locales]
    cases += [('?lang=zh&lang=ja', 'zh'), ('?utm_source=test&lang=en', 'en'),
              ('?lang=zh-CN', None), ('', None)]
    for query, hint in cases:
        response = page.goto(base + '/' + query, wait_until='domcontentloaded', timeout=90000)
        assert response and response.ok, query
        locale, word = expected[hint or 'ko']
        canonical = 'https://code.yeolmaeapps.kr' + ('/?lang=' + hint if hint else '/')
        description = page.locator('head meta[name="description"]').get_attribute('content')
        assert all(term in description for term in [word, '4,500', '4,503']), query
        assert page.locator('head meta[property="og:locale"]').get_attribute('content') == locale
        assert page.locator('head meta[property="og:description"]').get_attribute('content') == description
        assert page.locator('head meta[name="twitter:description"]').get_attribute('content') == description
        assert page.locator('head meta[property="og:image"]').get_attribute('content') == share_image
        assert page.locator('head meta[name="twitter:image"]').get_attribute('content') == share_image
        for selector, attr in [('meta[property="og:url"]', 'content'), ('link[rel="canonical"]', 'href')]:
            url = page.locator('head ' + selector).get_attribute(attr)
            assert url.rstrip('/') == canonical.rstrip('/'), (query, url)
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    try:
        check_demo_previews(browser)
        for lang, locale in locales.items():
            path = '/about' if lang == 'ko' else '/about/' + lang
            # The demo should follow the chosen About language even on a different device locale.
            device = 'ja-JP' if lang == 'en' else 'en-US'
            page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale=device)
            errors, store_requests = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('request', lambda request: store_requests.append(request.url)
                    if urlsplit(request.url).hostname == 'store.steampowered.com' else None)
            response = page.goto(base + path, wait_until='domcontentloaded', timeout=90000)
            assert response and response.ok, path
            image = check_share_image(page, poster=True)
            link = page.get_by_test_id('about-steam')
            expect(link).to_be_visible()
            target = urlsplit(link.get_attribute('href'))
            assert (target.scheme, target.netloc, target.path) == (
                'https', 'store.steampowered.com', '/app/5441360/Localhost_Hero/')
            assert parse_qs(target.query) == {
                'l': [locale], 'utm_source': ['web_demo'], 'utm_campaign': ['about']}
            assert link.get_attribute('target') == '_blank'
            assert 'noopener' in link.get_attribute('rel').split()
            demo = page.get_by_test_id('about-play')
            expect(demo).to_have_attribute('href', '/?lang=' + lang)
            expect(demo).to_have_attribute('hreflang', lang)
            expect(demo).to_be_visible()
            brand = page.locator('header a[aria-label="Localhost Hero"]')
            expect(brand).to_have_attribute('href', '/?lang=' + lang)
            expect(brand).to_have_attribute('hreflang', lang)
            intro = page.locator('section[aria-labelledby="game-heading"]').inner_text()
            assert all(word in intro for word in ['Steam', 'Windows', 'HTML'])
            text = page.locator('main').inner_text()
            assert 'Windows' in text and 'Steam' in page.locator('#questions').inner_text()
            cases = page.locator('#requests ol > li')
            expect(cases).to_have_count(4)
            for i, clue in enumerate(['style.css', 'calculateTotal', 'server.py', 'pricing.json']):
                expect(cases.nth(i).locator('code')).to_contain_text(clue)
            for answer in ['width: 100%', 'price * quantity', '/api/menu', 'packPrice', 'packSize']:
                assert answer not in page.locator('#requests').inner_text(), (lang, answer)
            for obsolete in ['미등록', 'not registered', '未登録', '8,800', '11,000', '20%']:
                assert obsolete not in text, (lang, obsolete)
            for width, height in [(1366, 768), (1280, 720), (1024, 600), (667, 375), (390, 844), (320, 640)]:
                page.set_viewport_size({'width': width, 'height': height})
                expect(demo).to_be_in_viewport(ratio=0.99)
                expect(link).to_be_in_viewport(ratio=0.99)
                if width >= 960 or height >= 844:
                    expect(page.locator('video')).to_be_in_viewport(ratio=0.99)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (lang, width)
                assert link.evaluate('el => el.scrollWidth <= el.clientWidth + 1 && el.clientHeight >= 44')
                assert cases.evaluate_all('(items) => items.every(e => e.scrollWidth <= e.clientWidth + 1)')
                page.screenshot(path=str(out / f'{lang}-{width}.png'), animations='disabled')
            demo.focus()
            page.keyboard.press('Tab')
            expect(link).to_be_focused()
            label = link.inner_text()
            faq = page.locator('#questions')
            answers = faq.locator('details')
            expect(answers).to_have_count(8)
            questions = answers.locator('summary').all_text_contents()
            assert len(set(questions)) == 8 and all(q.strip() for q in questions)
            expect(answers.nth(2).locator('summary')).to_contain_text({
                'ko': '빵집', 'en': 'bakery', 'ja': 'ベーカリー', 'zh': '面包店'
            }[lang])
            expect(answers.nth(2).locator('p')).to_contain_text({
                'ko': '예산', 'en': 'budget', 'ja': '予算', 'zh': '预算'
            }[lang])
            expect(answers.nth(7).locator('p')).to_contain_text({
                'ko': '백업', 'en': 'backup', 'ja': 'バックアップ', 'zh': '备份'
            }[lang])
            expect(answers.first.locator('p')).to_contain_text('index.html')
            expect(answers.first.locator('p')).to_be_visible()
            faq_demo = faq.get_by_test_id('about-faq-play')
            faq_link = faq.get_by_test_id('about-faq-steam')
            expect(faq_demo).to_have_attribute('href', '/?lang=' + lang)
            expect(faq_demo).to_have_attribute('hreflang', lang)
            expect(faq_link).to_have_attribute('href', target.geturl().replace('utm_campaign=about', 'utm_campaign=about_faq'))
            assert faq_link.get_attribute('target') == '_blank'
            assert {'noopener', 'noreferrer'}.issubset(faq_link.get_attribute('rel').split())
            for width, height in [(1366, 768), (390, 844), (320, 568), (568, 320)]:
                page.set_viewport_size({'width': width, 'height': height})
                # Wait for the new viewport's scroll anchoring before moving to the page end.
                page.evaluate('''() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => {
                    window.scrollTo({top: document.documentElement.scrollHeight, behavior: "instant"})
                    done(true)
                })))''')
                assert page.evaluate('Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY) <= 1'), (lang, width)
                for action in [faq_demo, faq_link]:
                    expect(action).to_be_in_viewport(ratio=0.99)
                    assert action.evaluate('el => el.clientHeight >= 44 && el.scrollWidth <= el.clientWidth + 1')
                assert faq.locator('summary').evaluate_all('(items) => items.every(el => el.clientHeight >= 44)')
            page.set_viewport_size({'width': 390, 'height': 844})
            steam_question = answers.filter(has_text='Steam').locator('summary').filter(has_text='Steam')
            steam_question.focus()
            page.keyboard.press('Enter')
            steam_answer = faq.locator('details[open]').filter(has=page.locator('summary').filter(has_text='Steam')).locator('p')
            expect(steam_answer).to_be_visible()
            page.keyboard.press('Space')
            expect(steam_answer).to_have_count(0)
            faq_demo.focus()
            page.keyboard.press('Tab')
            expect(faq_link).to_be_focused()
            page.set_viewport_size({'width': 1366, 'height': 768})
            demo.click()
            expect(page.get_by_test_id('title-new')).to_be_enabled(timeout=30000)
            expect(page.locator('html')).to_have_attribute('lang', lang)
            expect(page.get_by_test_id('title-new')).to_have_text(new_game[lang])
            assert page.evaluate("localStorage.getItem('codeshift-language')") is None
            trailer = page.get_by_test_id('title-trailer')
            title_store = page.get_by_test_id('title-steam')
            expect(trailer).to_have_attribute('href', path + '#trailer-title')
            expect(title_store).to_have_attribute('href', target.geturl().replace('utm_campaign=about', 'utm_campaign=demo_title'))
            assert title_store.get_attribute('target') == '_blank'
            assert {'noopener', 'noreferrer'}.issubset(title_store.get_attribute('rel').split())
            for width, height in [(1366, 768), (1024, 600), (390, 844), (320, 568), (844, 390), (568, 320)]:
                page.set_viewport_size({'width': width, 'height': height})
                room = page.locator('.title-scene-art').bounding_box()
                assert room['x'] <= 0 and room['x'] + room['width'] >= width - 1
                for item in [page.get_by_test_id('title-new'), trailer, title_store]:
                    expect(item).to_be_in_viewport(ratio=0.98)
                    assert item.evaluate('el => el.clientHeight >= 44 && el.scrollWidth <= el.clientWidth + 1')
            page.get_by_test_id('title-settings').focus()
            page.keyboard.press('Tab')
            expect(trailer).to_be_focused()
            page.keyboard.press('Tab')
            expect(title_store).to_be_focused()
            # Follow the actual title link on the smallest landscape screen, before any manual scrolling.
            trailer.click()
            expect(page).to_have_url(base + path + '#trailer-title')
            for item in [demo, link, page.locator('video'), page.locator('#trailer-scope')]:
                expect(item).to_be_in_viewport(ratio=0.99)
            for item in [demo, link]:
                assert item.evaluate('el => el.clientHeight >= 44 && el.scrollWidth <= el.clientWidth + 1')
            expect(link).to_have_attribute('href', target.geturl())
            expect(demo).to_have_attribute('href', '/?lang=' + lang)
            assert page.evaluate("localStorage.getItem('codeshift-intro-demo-v1')") is None
            assert not errors and not store_requests, (errors, store_requests)
            reports.append({'path': path, 'label': label, 'storeLocale': locale,
                            'device': device, 'demoLocale': lang,
                            'widths': [1366, 1280, 1024, 667, 390, 320], 'autoVisits': len(store_requests),
                            'poster': image_path, 'shareImage': share_image, 'image': image})
            page.close()
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        response = page.goto(base + '/', wait_until='domcontentloaded', timeout=90000)
        assert response and response.ok
        image = check_share_image(page)
        reports.append({'path': '/', 'shareImage': share_image, 'image': image})
        page.close()
    finally:
        browser.close()
(out / 'report.json').write_text(json.dumps(reports, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(reports, ensure_ascii=False))
