"""Kör det gemensamma provet i tests/run.js mot läsaren och en nyhämtad offlinefil."""
import os
from pathlib import Path
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def main():
    server = subprocess.Popen([sys.executable, '-B', str(ROOT / 'tests/serve.py')], cwd=ROOT,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        with sync_playwright() as p:
            chrome = os.environ.get('CHROME')
            browser = p.chromium.launch(**({'executable_path': chrome} if chrome else {'channel': 'chrome'}))
            page = browser.new_page(viewport={'width': 1440, 'height': 1000})
            time.sleep(1)
            page.goto('http://127.0.0.1:8272/tests/index.html')
            page.wait_for_function('/(^|\\n)(KLART|FEL )/.test(document.querySelector("#log").innerText)',
                                   timeout=1500000)
            log = page.inner_text('#log')
            browser.close()
    finally:
        server.terminate()
    print(log)
    if '\nKLART' not in log:
        sys.exit(1)


if __name__ == '__main__':
    main()
