"""
server.py
Zero-dependency local HTTP server so fetch('exercises.json') and ES modules work cleanly.
Run: python server.py
"""

import http.server
import socketserver
import webbrowser

PORT = 8000


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript",
        ".mjs": "application/javascript",
        ".json": "application/json",
        ".css": "text/css",
        ".py": "text/plain; charset=utf-8",
    }


if __name__ == "__main__":
    with socketserver.TCPServer(("", PORT), QuietHandler) as httpd:
        url = f"http://localhost:{PORT}/index.html"
        print(f"Serving Python Debugging Studio at {url}")
        webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")