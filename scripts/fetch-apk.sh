#!/usr/bin/env bash
# 从 build-apk 分支取最新 APK —— 私有仓库的 Actions artifact 下载要 token，
# 而 CI 每次都会把产物强推到单提交分支 build-apk，用现成的 SSH 就能拉。
#
#   scripts/fetch-apk.sh            # 取到 .tmp_apk/app-debug.apk
#   scripts/fetch-apk.sh /tmp/x.apk # 取到指定路径
set -euo pipefail

REPO="${DOUBAN_REPO:-git@github.com:heavierthanlife/douban-analyzer.git}"
BRANCH="${DOUBAN_APK_BRANCH:-build-apk}"
OUT="${1:-.tmp_apk/app-debug.apk}"
GIT="${GIT_SSH_COMMAND:-ssh -F /dev/null}"

cd "$(dirname "$0")/.."
mkdir -p "$(dirname "$OUT")"

export GIT_SSH_COMMAND="$GIT"
git fetch -q --force "$REPO" "refs/heads/$BRANCH:refs/remotes/ci-apk/$BRANCH"

git cat-file -p "refs/remotes/ci-apk/$BRANCH:douban-group-ai-debug.apk" > "$OUT"
git cat-file -p "refs/remotes/ci-apk/$BRANCH:APK-INFO.txt" > "${OUT%.apk}.info.txt"

want=$(sed -n 's/^sha256=//p' "${OUT%.apk}.info.txt")
got=$(sha256sum "$OUT" | awk '{print $1}')
if [ "$want" != "$got" ]; then
  echo "sha256 不一致：期望 $want，实际 $got" >&2
  exit 1
fi

echo "$got  $OUT"
sed 's/^/  /' "${OUT%.apk}.info.txt"
