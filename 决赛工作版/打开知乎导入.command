#!/bin/zsh
cd -- "${0:A:h}" || exit 1
kernel=$(command -v node)
if [[ -z "$kernel" ]]; then
  for app in "/Applications/ChatGPT.app" "$HOME/Desktop/ChatGPT.app"; do
    if [[ -x "$app/Contents/Resources/node" ]]; then kernel="$app/Contents/Resources/node"; break; fi
  done
fi
if [[ -z "$kernel" ]]; then print '需要 Node.js 22 或更新版本。'; exit 1; fi
if [[ -z "$ZHIHU_ACCESS_SECRET" ]]; then
  print '从 https://developer.zhihu.com/profile 取得 Access Secret。'
  print '粘贴后按回车（输入隐藏，仅用于本次运行）。直接按回车可体验粘贴原文。'
  IFS= read -rs ZHIHU_ACCESS_SECRET
  print
  export ZHIHU_ACCESS_SECRET
fi
export PORT="${PORT:-41739}"
exec "$kernel" tools/serve-zhihu.mjs --open
