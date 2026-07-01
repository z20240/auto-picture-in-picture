#!/usr/bin/env bash
# 產生可上架 Chrome Web Store 的 zip。
# 只包含執行期真正需要的檔案：manifest.json、icons/、src/。
# 排除 .git、docs/、test/、spike/、scripts/、.DS_Store 等。
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION=$(node -e "process.stdout.write(require('./manifest.json').version)")
OUT="dist/auto-picture-in-picture-v${VERSION}.zip"

rm -rf dist
mkdir -p dist

# 用 zip 明確列出要收的路徑，避免夾帶開發檔案。
zip -r -q "$OUT" \
  manifest.json \
  icons \
  src \
  _locales \
  -x "*.DS_Store"

echo "已產生：$OUT"
unzip -l "$OUT"
