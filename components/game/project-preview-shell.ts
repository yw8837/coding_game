import { AUTHORED_CSP, AUTHORED_NONCE, AUTHORED_RUNTIME } from '../../lib/game/release-authored.ts';
import runtime from '../../desktop/authored-runtime.json' with {type:'json'};

export const PREVIEW_CONNECT = 'localhost-hero:project-preview';
// The frame inherits the desktop policy. Pin the same single script here
// on the web, too. The desktop security test checks the exact script bytes.
const PREVIEW_CSP = AUTHORED_CSP.replace(`'nonce-${AUTHORED_NONCE}'`, `'sha256-${runtime.previewSha256}'`);

// Nothing authored goes in this bootstrap. The opaque frame accepts one port
// from its own parent, then only receives documents from buildAuthoredHtml.
// Never execute a script from the received document, even on a web app page.
export const PREVIEW_SHELL = `<!doctype html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title></title><style></style>
<script>
(() => {
  'use strict';
  function mountWidgets() {
    ${AUTHORED_RUNTIME}
  }

  function show(html) {
    const page = new DOMParser().parseFromString(html, 'text/html');
    const data = page.getElementById('authored-app-data');
    const widgets = data?.matches('script[type="application/json"]') ? data.textContent : null;
    for (const script of page.querySelectorAll('script')) script.remove();

    // Replace the complete body in one task. Old form handlers and temporary
    // messages leave with it. The window and the surface receiving clicks stay.
    document.documentElement.lang = page.documentElement.lang;
    document.title = page.title;
    document.head.querySelector('style').textContent = page.head.querySelector('style')?.textContent ?? '';
    document.body.replaceWith(page.body);
    if (widgets !== null) {
      const payload = document.createElement('script');
      payload.type = 'application/json';
      payload.id = 'authored-app-data';
      payload.textContent = widgets;
      document.body.append(payload);
      mountWidgets();
    }
    window.scrollTo(0, 0);
  }

  // Fragment navigation only scrolls the inner page. Its destination (or
  // the answer under a summary) can still be clipped by the jobs window.
  // Let the native action finish, then reveal just the missing part. Never
  // move the editor for a disclosure that arrived open while typing.
  document.addEventListener('click', event => {
    if (!event.isTrusted || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const trigger = event.target.closest?.('a[href^="about:srcdoc#"], summary');
    if (!trigger) return;
    const link = trigger.localName === 'a';
    const target = link ? document.getElementById(trigger.hash.slice(1)) : trigger.parentElement;
    if (!target) return;
    requestAnimationFrame(() => {
      if (event.defaultPrevented || !target.isConnected || (!link && !target.open)) return;
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    });
  });

  function connect(event) {
    if (event.source !== window.parent || event.data !== '${PREVIEW_CONNECT}' || event.ports.length !== 1) return;
    window.removeEventListener('message', connect);
    const port = event.ports[0];
    let applied = 0;
    port.onmessage = ({ data }) => {
      if (!Number.isSafeInteger(data?.id) || data.id <= applied || typeof data.html !== 'string') return;
      show(data.html);
      applied = data.id;
      port.postMessage(applied);
    };
    port.postMessage(0);
  }
  window.addEventListener('message', connect);
})();
</script></head><body></body></html>`;
