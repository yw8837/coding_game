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
image_path = '/media/localhost-hero-receipt.png'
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


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    try:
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
