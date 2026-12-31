#!/usr/bin/env bash
# 打扩展的 zip（给桌面 / 中转服务器那份）。
#
#   scripts/pack-extension.sh            # -> .tmp/douban-ai-analyzer-<version>.zip
#   scripts/pack-extension.sh out.zip
#
# 只装 Chrome 真正需要读的产物，条目时间戳固定，所以同样输入永远同样字节，
# 方便比对"这次的包和上次装的是不是同一个东西"。
set -euo pipefail

cd "$(dirname "$0")/.."

# 有本地构建环境时先重新生成根目录产物，避免打到旧代码；没有 node_modules 时
# 退回仓库里已提交的根目录产物（CI 会检查它们与源码同步）。
if [ -x node_modules/.bin/esbuild ] && command -v npm >/dev/null 2>&1; then
    npm run build >/dev/null
fi

VERSION=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
OUT="${1:-.tmp/douban-ai-analyzer-v$VERSION.zip}"
mkdir -p "$(dirname "$OUT")"

python3 - "$OUT" <<'PY'
import sys, zipfile, hashlib, pathlib

out = pathlib.Path(sys.argv[1])
entries = [
    'manifest.json', 'background.js', 'content.js',
    'options.html', 'options.js', 'panel.css',
    'popup.html', 'popup.js',
    'icons/icon16.png', 'icons/icon48.png', 'icons/icon128.png',
]

with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name in entries:
        info = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        z.writestr(info, pathlib.Path(name).read_bytes())

print(out, out.stat().st_size, hashlib.sha256(out.read_bytes()).hexdigest())
PY
