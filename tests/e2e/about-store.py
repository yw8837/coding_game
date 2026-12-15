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
reports = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    try:
        for lang, locale in locales.items():
            path = '/about' if lang == 'ko' else '/about/' + lang
            page = browser.new_page(viewport={'width': 1366, 'height': 768})
            errors, store_requests = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('request', lambda request: store_requests.append(request.url)
                    if urlsplit(request.url).hostname == 'store.steampowered.com' else None)
            response = page.goto(base + path, wait_until='domcontentloaded', timeout=90000)
            assert response and response.ok, path
            link = page.get_by_test_id('about-steam')
            expect(link).to_be_visible()
            target = urlsplit(link.get_attribute('href'))
            assert (target.scheme, target.netloc, target.path) == (
                'https', 'store.steampowered.com', '/app/5441360/Localhost_Hero/')
            assert parse_qs(target.query) == {
                'l': [locale], 'utm_source': ['web_demo'], 'utm_campaign': ['about']}
            assert link.get_attribute('target') == '_blank'
            assert 'noopener' in link.get_attribute('rel').split()
            demo = page.locator('main a[href="/"]')
            expect(demo).to_be_visible()
            text = page.locator('main').inner_text()
            assert 'Windows' in text and 'Steam' in page.locator('#questions').inner_text()
            for obsolete in ['미등록', 'not registered', '未登録', '8,800', '11,000', '20%']:
                assert obsolete not in text, (lang, obsolete)
            for width, height in [(1366, 768), (390, 844), (320, 640)]:
                page.set_viewport_size({'width': width, 'height': height})
                expect(demo).to_be_in_viewport(ratio=0.99)
                expect(link).to_be_in_viewport(ratio=0.99)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (lang, width)
                assert link.evaluate('el => el.scrollWidth <= el.clientWidth + 1 && el.clientHeight >= 44')
                page.screenshot(path=str(out / f'{lang}-{width}.png'), animations='disabled')
            demo.focus()
            page.keyboard.press('Tab')
            expect(link).to_be_focused()
            assert not errors and not store_requests, (errors, store_requests)
            reports.append({'path': path, 'label': link.inner_text(), 'storeLocale': locale,
                            'widths': [1366, 390, 320], 'autoVisits': len(store_requests)})
            page.close()
    finally:
        browser.close()
(out / 'report.json').write_text(json.dumps(reports, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(reports, ensure_ascii=False))
