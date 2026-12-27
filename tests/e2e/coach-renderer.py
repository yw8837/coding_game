"""Play the guided chapters in an isolated Chrome session against the built renderer.

The native suites cover Electron and IPC. This checks the same HTML with fresh
profiles in four languages, without a Steam process or a production server.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import runpy
import sys
import threading
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
root = here.parents[1]
renderer = root / 'desktop' / 'renderer'
if not (renderer / 'index.html').is_file():
    raise FileNotFoundError('Build the renderer before testing guided play')


class LocalRendererServer(ThreadingHTTPServer):
    # Fresh profiles request the JS, CSS, fonts and title art in bursts.
    # Use a real HTTP/1.1 connection pool, not a new socket for every asset.
    request_queue_size = 32


class Renderer(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript',
                      '.css': 'text/css', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg',
                      '.webp': 'image/webp', '.woff2': 'font/woff2'}

    def log_message(self, fmt, *args):
        if (args and str(args[0]).startswith('4')) or (len(args) > 1 and str(args[1]).startswith('4')):
            super().log_message(fmt, *args)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ('/api/locale', '/cdn-cgi/trace'):
            body = b'{}' if path == '/api/locale' else b''
            self.send_response(200)
            self.send_header('Content-Type', 'application/json' if body else 'text/plain')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == '/favicon.ico':
            self.path = '/favicon.svg'
        super().do_GET()


with LocalRendererServer(('127.0.0.1', 0), partial(Renderer, directory=str(renderer))) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    os.environ.update(CODESHIFT_QA_URL=f'http://127.0.0.1:{server.server_port}/',
                      CODESHIFT_QA_DIR=os.environ.get('CODESHIFT_QA_DIR', str(root / 'output' / 'coach-qa')),
                      CODESHIFT_EDITION='full')
    try:
        if '--ops-only' in sys.argv:
            runpy.run_path(str(here / 'ops-stale.py'), run_name='__main__')
        elif '--lab-only' in sys.argv:
            runpy.run_path(str(here / 'code-lab.py'), run_name='__main__')
        else:
            runpy.run_path(str(here / 'coach.py'), run_name='__main__')
            runpy.run_path(str(here / 'learning.py'), run_name='__main__')
            runpy.run_path(str(here / 'code-lab.py'), run_name='__main__')
    finally:
        server.shutdown()
