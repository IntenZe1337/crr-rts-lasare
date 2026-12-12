"""Lokal testserver. Tar endast emot läsarens genererade offlinefil från samma ursprung."""
import http.server,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
class Test(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def do_POST(self):
        size=int(self.headers.get('Content-Length',0))
        if self.path!='/tests/isolated.html' or self.headers.get('Origin')!='http://127.0.0.1:8272' or not 1<size<80000000:return self.send_error(403)
        self.server.file=self.rfile.read(size)
        self.send_response(204)
        self.end_headers()
    def do_GET(self):
        if self.path=='/tests/isolated.html' and hasattr(self.server,'file'):
            b=self.server.file
            self.send_response(200)
            self.send_header('Content-type','text/html;charset=UTF-8')
            self.send_header('Content-Length',str(len(b)))
            self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'")
            self.end_headers()
            self.wfile.write(b)
        else:super().do_GET()
http.server.ThreadingHTTPServer(('127.0.0.1',8272),Test).serve_forever()
