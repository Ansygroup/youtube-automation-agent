#!/bin/bash
# Daily YouTube Automation Agent health report.
# Usage: bash scripts/daily-report.sh
cd /c/Users/ansy0/youtube-automation-agent

echo "=== YOUTUBE AGENT DAILY REPORT — $(date +'%Y-%m-%d %H:%M') ==="
echo

# 1. OAuth server alive on :8080
CODE=$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/ 2>/dev/null)
[ -z "$CODE" ] && CODE=000
echo "[OAUTH]  server(localhost:8080)=$CODE"

# 2. YouTube tokens present?
if [ -f config/tokens.json ]; then echo "[AUTH]   YouTube tokens: PRESENT"; else echo "[AUTH]   YouTube tokens: MISSING (user must log in)"; fi

# 3. OPENAI key set?
if grep -q "your-openai-api-key-here" .env 2>/dev/null; then echo "[OPENAI] key: MISSING (placeholder)"; else echo "[OPENAI] key: SET"; fi

# 4. Database
if [ -f data/youtube_automation.db ]; then echo "[DB]     youtube_automation.db: present"; else echo "[DB]     youtube_automation.db: MISSING (run npm run db:init)"; fi

# 5. Staged / produced content awaiting publish
STAGED=$(ls data/production 2>/dev/null | wc -l)
echo "[CONTENT] staged productions: $STAGED"

# 6. Last git activity
SHA=$(git log --oneline -1 2>/dev/null | cut -d' ' -f1 || echo none)
echo "[GIT]    last commit: $SHA"

echo
echo "=== DONE ==="
