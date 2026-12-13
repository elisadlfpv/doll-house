#!/bin/zsh
# Double-click to start the dollhouse and open it in your browser.
cd "$(dirname "$0")"
if ! curl -s -o /dev/null http://localhost:5173; then nohup /usr/bin/ruby serve.rb >/dev/null 2>&1 & sleep 1.5; fi
open http://localhost:5173
