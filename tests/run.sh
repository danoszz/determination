#!/bin/sh
# Run all automated tests. From the project folder:  sh tests/run.sh
# The QR test runs in a browser: open http://127.0.0.1:8023/selftest.html while tools/serve.py runs.
set -e
cd "$(dirname "$0")/.."
node tests/engine.test.js
echo
.venv/bin/python -W ignore tests/parity_and_gif.py
