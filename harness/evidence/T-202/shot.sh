# usage: shot.sh <name> <query> <width> <height>; server on 5188 must run
D="D:/Games/Bullet-Dodge-Arena/.claude/worktrees/festive-wiles-c20464/harness/evidence/T-202"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --user-data-dir="$TEMP/chrome-t202" --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --virtual-time-budget=20000 --window-size=$3,$4 --screenshot="$D/$1.png" "http://localhost:5188/harness/evidence/T-202/sheet.html?$2" 2>&1 | grep -i "written\|error" | head -5
