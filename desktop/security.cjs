'use strict';
const path = require('node:path');

const ORIGIN = 'codeshift://app';
const ENTRY = `${ORIGIN}/index.html`;
const authoredRuntime = require('./authored-runtime.json');
// Only the static preview shell runs inside the game. The standalone widget
// runtime is for exported files, opened outside Electron.
const CSP = [
  "default-src 'none'", `script-src 'self' 'sha256-${authoredRuntime.previewSha256}'`, "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self'", "media-src 'self' blob:",
  "connect-src 'none'", "worker-src 'none'", "frame-src 'self' about: blob:",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');

function isAppURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'codeshift:' && url.hostname === 'app' &&
      !url.port && !url.username && !url.password;
  } catch { return false; }
}

function resolveAsset(root, value) {
  if (!isAppURL(value)) throw new Error('Untrusted asset origin');
  const url = new URL(value);
  const decoded = decodeURIComponent(url.pathname);
  if (decoded.includes('\\') || decoded.includes('\0') ||
      decoded.split('/').some(segment => segment === '..' || segment === '.')) {
    throw new Error('Invalid asset path');
  }
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const resolved = path.resolve(root, relative);
  const boundary = path.resolve(root) + path.sep;
  if (!resolved.startsWith(boundary)) throw new Error('Asset path escapes renderer bundle');
  return resolved;
}

function isTrustedSender(event, webContents) {
  const frame = event.senderFrame;
  return event.sender === webContents && !!frame && frame === webContents.mainFrame &&
    frame.origin === ORIGIN && isAppURL(frame.url);
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.ogg': 'audio/ogg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};
// Chromium seeks to the final Ogg page to determine its duration and back to the
// first page to loop. Handle these byte ranges only for packaged, resolved tracks.
function audioResponse(content, range) {
  const total = content.length;
  const headers = {
    'Content-Type': MIME['.ogg'], 'Content-Length': String(total), 'Accept-Ranges': 'bytes',
    'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff',
  };
  if (!range) return new Response(content, {headers});
  const request = /^bytes=(\d*)-(\d*)$/i.exec(range);
  const reject = () => new Response(null, {
    status: 416, headers: {...headers, 'Content-Length': '0', 'Content-Range': 'bytes */' + total},
  });
  if (!request || !(request[1] || request[2])) return reject();
  const start = request[1] ? Number(request[1]) : Math.max(0, total - Number(request[2]));
  const end = request[1] && request[2] ? Math.min(total - 1, Number(request[2])) : total - 1;
  if (start > end || start >= total) return reject();
  headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + total;
  headers['Content-Length'] = String(end - start + 1);
  return new Response(content.subarray(start, end + 1), {status: 206, headers});
}
module.exports = {ORIGIN, ENTRY, CSP, MIME, audioResponse, isAppURL, resolveAsset, isTrustedSender};
