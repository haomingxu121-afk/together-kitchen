# 一起厨房

在电脑上下载或克隆本仓库，用浏览器打开 `决赛工作版/一起厨房-Step-3-离线版.html` 即可进入离线演示。

## 开发工作目录

`决赛工作版/src/` 存放当前模块，`决赛工作版/pages/` 存放构建好的网页。仓库包含重建所需的 Step 2C 基线文件和 v34 知乎客户端。在仓库根目录运行以下命令会重新生成工作版的离线 HTML、网页目录和 pages.zip。

```sh
python3 "决赛工作版/tools/rebuild.py"
```

## 取得完整原始文件夹

Release 标签 `archive-step3` 保存了原始 ZIP 的全部分卷。下载并解压仓库首页的 Code → Download ZIP 可取得恢复脚本。也可以用 Git 克隆仓库。请在包含 `restore.py` 的目录运行下列命令，按需选择恢复目录。

```sh
python3 -X utf8 restore.py --repo haomingxu121-afk/together-kitchen --output ../kitchen-restore
```

Windows 可使用 `py -3` 代替 `python3`。默认示例会在仓库旁创建 `kitchen-restore` 目录。请预留约 7 GB 空间。网络中断后可以重跑同一条命令，已下载且校验通过的分卷会复用。

脚本会校验每个分卷及完整 ZIP 的 SHA-256，保留 `kitchen-restore/一起厨房.zip`，并将原始项目展开至 `kitchen-restore/一起厨房/`。其中包括决赛工作版、最终版、历史版本、美术与音效及参赛资料。解压后的中文路径按 UTF-8 还原。原始 ZIP 内的 macOS 元数据也完整保留。

在新设备上，使用脚本输出的实际路径打开项目。项目文档中记录的旧 Mac 绝对路径应替换为新设备上的项目目录。
