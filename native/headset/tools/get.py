#!/usr/bin/env python3
"""Fetch what the headset app is built from and does not keep in this repository, each at a pinned version:

  build/godot-cpp    Godot's C++ bindings, for the extension in jsengine/
  build/quickjs      QuickJS-ng, the JavaScript engine the web simulator's physics runs in
  app/addons/godotopenxrvendors
                     the Godot OpenXR Vendors plugin: Meta's and Khronos's OpenXR loaders for Android headsets

    python3 -I native/headset/tools/get.py

Needs git. A version is checked against the commit or checksum written here, so a moved tag is noticed.
"""
import hashlib, io, shutil, subprocess, sys, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = [
    ('godot-cpp', 'https://github.com/godotengine/godot-cpp.git', 'godot-4.5-stable', 'e83fd0904c13356ed1d4c3d09f8bb9132bdc6b77'),
    ('quickjs', 'https://github.com/quickjs-ng/quickjs.git', 'v0.19.0', '1be9d97be830a174ac53ff64fa3d819d264c62df'),
]
VENDORS = ('5.2.1-stable', 'https://github.com/GodotVR/godot_openxr_vendors/releases/download/5.2.1-stable/godotopenxrvendorsaddon.zip',
           'feeac18cae3274b007607ddd032bdf4aaf3f1f60cba13619b7d7e02019dee2f8')


def git(*args, cwd=None):
    return subprocess.run(['git', *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def main():
    build = ROOT / 'build'
    build.mkdir(exist_ok=True)
    for name, url, tag, commit in SOURCES:
        at = build / name
        if at.exists() and git('rev-parse', 'HEAD', cwd=at) == commit:
            print(f'{name}: {tag}, already here')
            continue
        if at.exists(): shutil.rmtree(at)
        git('clone', '--quiet', '--depth', '1', '--branch', tag, url, str(at))
        found = git('rev-parse', 'HEAD', cwd=at)
        if found != commit: sys.exit(f'error: get.py: {name} {tag} is commit {found}, not the {commit} this was written for')
        print(f'{name}: {tag}')
    version, url, digest = VENDORS
    addon = ROOT / 'app' / 'addons' / 'godotopenxrvendors'
    mark = addon / '.version'
    if mark.exists() and mark.read_text().strip() == version:
        print(f'godotopenxrvendors: {version}, already here')
        return
    data = urllib.request.urlopen(url).read()
    if hashlib.sha256(data).hexdigest() != digest: sys.exit(f'error: get.py: {url} is not the file this was written for')
    if addon.exists(): shutil.rmtree(addon)
    inside = 'asset/addons/godotopenxrvendors/'
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for item in z.infolist():
            if not item.filename.startswith(inside) or item.is_dir(): continue
            to = (addon / item.filename[len(inside):]).resolve()
            if addon.resolve() not in to.parents: sys.exit(f'error: get.py: {item.filename} would be written outside the addon')
            to.parent.mkdir(parents=True, exist_ok=True)
            to.write_bytes(z.read(item))
    mark.write_text(version + '\n')
    print(f'godotopenxrvendors: {version}')


if __name__ == '__main__':
    main()
