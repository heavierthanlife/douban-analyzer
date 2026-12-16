#!/usr/bin/env bash
# 从 build-apk 分支取最新 APK —— 私有仓库的 Actions artifact 下载要 token，
# 而 CI 每次都会把产物强推到单提交分支 build-apk，用现成的 SSH 就能拉。
#
#   scripts/fetch-apk.sh                    # 取含 AI 完整版到 .tmp_apk/app-debug.apk
#   scripts/fetch-apk.sh /tmp/x.apk         # 取含 AI 完整版到指定路径
#   scripts/fetch-apk.sh --reader           # 取纯豆瓣浏览器版到 .tmp_apk/app-reader.apk
#   scripts/fetch-apk.sh --reader /tmp/r.apk
set -euo pipefail

FLAVOR="full"
if [ "${1:-}" = "--reader" ]; then
  FLAVOR="reader"
  shift
fi

REPO="${DOUBAN_REPO:-git@github.com:heavierthanlife/douban-analyzer.git}"
BRANCH="${DOUBAN_APK_BRANCH:-build-apk}"
if [ "$FLAVOR" = "reader" ]; then
  OUT="${1:-.tmp_apk/app-reader.apk}"
  APK_NAME="douban-reader-release.apk"
  INFO_NAME="READER-INFO.txt"
else
  OUT="${1:-.tmp_apk/app-debug.apk}"
  APK_NAME="douban-group-ai-debug.apk"
  INFO_NAME="APK-INFO.txt"
fi
GIT="${GIT_SSH_COMMAND:-ssh -F /dev/null}"

cd "$(dirname "$0")/.."
mkdir -p "$(dirname "$OUT")"

export GIT_SSH_COMMAND="$GIT"
git fetch -q --force "$REPO" "refs/heads/$BRANCH:refs/remotes/ci-apk/$BRANCH"

git cat-file -p "refs/remotes/ci-apk/$BRANCH:$APK_NAME" > "$OUT"
git cat-file -p "refs/remotes/ci-apk/$BRANCH:$INFO_NAME" > "${OUT%.apk}.info.txt"

want=$(sed -n 's/^sha256=//p' "${OUT%.apk}.info.txt")
got=$(sha256sum "$OUT" | awk '{print $1}')
if [ "$want" != "$got" ]; then
  echo "sha256 不一致：期望 $want，实际 $got" >&2
  exit 1
fi

echo "$got  $OUT"
sed 's/^/  /' "${OUT%.apk}.info.txt"
