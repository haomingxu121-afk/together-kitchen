"""从 GitHub Release 恢复《一起厨房》的原始 ZIP 和项目目录。"""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import tempfile
import urllib.request
import zipfile


def fingerprint(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def unpack(archive, destination):
    project = destination / "一起厨房"
    if project.exists():
        raise SystemExit(f"目录已存在，请选择新的恢复位置：{project}")
    with tempfile.TemporaryDirectory(dir=destination) as scratch:
        with zipfile.ZipFile(archive) as z:
            for item in z.infolist():
                name = item.filename
                if not item.flag_bits & 0x800:
                    name = name.encode("cp437").decode("utf-8")
                rel = PurePosixPath(name)
                if rel.parts and rel.parts[0] == "__MACOSX":
                    continue
                if not rel.parts or rel.parts[0] != "一起厨房" or ".." in rel.parts or "\\" in name or ":" in name:
                    raise ValueError(f"不支持的归档路径：{name}")
                if stat.S_ISLNK(item.external_attr >> 16):
                    raise ValueError(f"不支持的符号链接：{name}")
                target = Path(scratch).joinpath(*rel.parts)
                if item.is_dir():
                    target.mkdir(parents=True, exist_ok=True)
                else:
                    target.parent.mkdir(parents=True, exist_ok=True)
                    with z.open(item) as src, target.open("wb") as dst:
                        shutil.copyfileobj(src, dst)
                    if os.name == "posix" and (item.external_attr >> 16) & 0o111:
                        target.chmod(0o755)
        (Path(scratch) / "一起厨房").rename(project)
    return project


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--repo", help="GitHub 的 账户名/仓库名")
    source.add_argument("--parts", type=Path, help="使用已经下载的分卷文件夹")
    parser.add_argument("--output", type=Path, default=Path("厨房恢复"))
    args = parser.parse_args()
    manifest = json.loads(Path(__file__).with_name("archive.json").read_text(encoding="utf-8"))
    if args.repo and not re.fullmatch(r"[\w.-]+/[\w.-]+", args.repo):
        parser.error("--repo 需要 账户名/仓库名")
    destination = args.output.resolve()
    destination.mkdir(parents=True, exist_ok=True)
    archive = destination / manifest["filename"]
    if (destination / "一起厨房").exists():
        parser.error("该位置已有“一起厨房”目录。请换一个恢复目录。")
    if not archive.exists():
        cache = args.parts or destination / ".kitchen-parts"
        if args.repo:
            cache.mkdir(exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=destination, delete=False) as tmp:
            temporary_archive = Path(tmp.name)
        try:
            with temporary_archive.open("wb") as out:
                for part in manifest["parts"]:
                    name = part["name"]
                    path = cache / name
                    print(f"读取 {name}", flush=True)
                    if args.repo and (not path.is_file() or fingerprint(path) != part["sha256"]):
                        url = f"https://github.com/{args.repo}/releases/download/{manifest['tag']}/{name}"
                        with urllib.request.urlopen(url, timeout=180) as src, path.open("wb") as dst:
                            shutil.copyfileobj(src, dst, length=1024 * 1024)
                    if path.stat().st_size != part["bytes"] or fingerprint(path) != part["sha256"]:
                        raise ValueError(f"分卷校验失败：{name}")
                    with path.open("rb") as src:
                        shutil.copyfileobj(src, out, length=1024 * 1024)
            if fingerprint(temporary_archive) != manifest["sha256"]:
                raise ValueError("完整 ZIP 的 SHA-256 校验失败")
            temporary_archive.rename(archive)
            if args.repo:
                for part in manifest["parts"]:
                    (cache / part["name"]).unlink()
        finally:
            if temporary_archive.exists():
                temporary_archive.unlink()
    elif fingerprint(archive) != manifest["sha256"]:
        parser.error(f"同名 ZIP 校验失败，请换一个恢复目录：{archive}")
    project = unpack(archive, destination)
    print(f"SHA-256  {manifest['sha256']}\n原始 ZIP  {archive}\n项目目录  {project}")
    print(f"离线入口  {project / '决赛工作版' / '一起厨房-Step-3-离线版.html'}")


if __name__ == "__main__":
    main()
