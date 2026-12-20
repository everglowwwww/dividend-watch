#!/usr/bin/env bash
set -euo pipefail
python -m pip install --disable-pip-version-check -q -r requirements.txt
python scripts/collect.py
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add data/daily.json data/status.json
git diff --cached --quiet || git commit -m "Archive validated index data and refresh status"
git push origin HEAD:main
python -c 'import json; s=json.load(open("data/status.json")); raise SystemExit(0 if s["ok"] else 1)'
if [[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch ]]; then
  python scripts/test_publish.py
fi
