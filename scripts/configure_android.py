#!/usr/bin/env python3
"""
Android（Capacitor）ビルド前の設定反映スクリプト:
  - capacitor.config.json の appId 更新
  - android/app/build.gradle の versionCode / versionName 更新
  - 環境変数 ANDROID_KEYSTORE_BASE64 がある場合はリリース署名設定を自動適用
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import pathlib
import re


def update_capacitor_app_id(root: pathlib.Path, app_id: str) -> None:
    cfg_path = root / 'capacitor.config.json'
    cfg = json.loads(cfg_path.read_text(encoding='utf-8'))
    cfg['appId'] = app_id
    cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'[INFO] capacitor.config.json appId -> {app_id}')


def configure_gradle(root: pathlib.Path, version_name: str, version_code: str) -> None:
    gradle_path = root / 'android' / 'app' / 'build.gradle'
    text = gradle_path.read_text(encoding='utf-8')

    text = re.sub(r'versionCode\s+\d+', f'versionCode {int(version_code)}', text)
    text = re.sub(r'versionName\s+"[^"]+"', f'versionName "{version_name}"', text)

    ks_b64 = os.environ.get('ANDROID_KEYSTORE_BASE64', '').strip()
    if ks_b64:
        ks_path = root / 'android' / 'app' / 'release.jks'
        ks_path.write_bytes(base64.b64decode(ks_b64))
        signing_block = (
            "    signingConfigs {\n"
            "        release {\n"
            "            storeFile file('release.jks')\n"
            "            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')\n"
            "            keyAlias System.getenv('ANDROID_KEY_ALIAS')\n"
            "            keyPassword System.getenv('ANDROID_KEY_PASSWORD')\n"
            "        }\n"
            "    }\n"
            "    buildTypes {\n"
            "        release {\n"
            "            signingConfig signingConfigs.release"
        )
        if 'signingConfigs {' not in text:
            text = text.replace('    buildTypes {\n        release {', signing_block, 1)
        print('[INFO] リリース署名キー（release.jks）を適用しました。')
    else:
        print('[INFO] 署名シークレット未設定のため、未署名リリースAAB＋デバッグAPKとしてビルドします。')

    gradle_path.write_text(text, encoding='utf-8')
    print(f'[PASS] android/app/build.gradle を更新しました (versionName={version_name}, versionCode={version_code})')


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--step', choices=['appid', 'gradle'], required=True)
    parser.add_argument('--app-id', default='com.kokoroabaku.app')
    parser.add_argument('--version-name', default='1.0.0')
    parser.add_argument('--version-code', default='1')
    args = parser.parse_args()

    root = pathlib.Path(__file__).resolve().parent.parent
    if args.step == 'appid':
        update_capacitor_app_id(root, args.app_id)
    else:
        configure_gradle(root, args.version_name, args.version_code)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
