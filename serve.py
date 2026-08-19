#!/usr/bin/env python3
"""HTTPS static server for WebXR / Quest hand tracking."""

import http.server
import ssl
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CERT = ROOT / "certs" / "cert.pem"
KEY = ROOT / "certs" / "key.pem"
HOST = "0.0.0.0"
PORT = 8443


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    httpd = http.server.HTTPServer((HOST, PORT), Handler)
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certfile=str(CERT), keyfile=str(KEY))
    httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
    print("Lap Cat HTTPS server")
    print("  This Mac:  https://localhost:8443")
    print("  Quest:     https://192.168.1.76:8443")
    print("Accept the certificate warning the first time, then enter VR.")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
