#!/usr/bin/env python3
"""
あなたの心をあばく — Android（Capacitor）パッケージ向け Web バンドル前処理スクリプト

役割:
  1. 配信に必要なWebファイル一式を `dist-web/` にクリーンコピー
  2. `content/manifest.json` の最新版数を `dist-web/src/config.js` の `bundledContentVersion` へ自動同期
  3. 環境変数 `REMOTE_MANIFEST_URL` が指定されていれば `dist-web/src/config.js` の `manifestUrl` を
     Google Play 本番配信用のHTTPS URLへ自動書き換え
"""

from __future__ import annotations

import json
import os
import pathlib
import re
import shutil
import sys

COPY_FILES = [
    'index.html',
    'styles.css',
    'manifest.webmanifest',
    'sw.js',
    'privacy-policy.html',
]

COPY_DIRS = [
    'assets',
    'src',
    'content',
]


def main() -> int:
    root = pathlib.Path(__file__).resolve().parent.parent
    dist = root / 'dist-web'

    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir(parents=True, exist_ok=True)

    for rel in COPY_FILES:
        src_path = root / rel
        if src_path.exists():
            shutil.copy2(src_path, dist / rel)

    for rel_dir in COPY_DIRS:
        src_dir = root / rel_dir
        if src_dir.exists():
            shutil.copytree(src_dir, dist / rel_dir)

    manifest_path = root / 'content' / 'manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    content_ver = manifest.get('contentVersion', '1.0.0')

    config_path = dist / 'src' / 'config.js'
    config_src = config_path.read_text(encoding='utf-8')

    # bundledContentVersion を最新 content/manifest.json と同期
    config_src = re.sub(
        r"bundledContentVersion:\s*'[^']*'",
        f"bundledContentVersion: '{content_ver}'",
        config_src,
    )

    remote_url = os.environ.get('REMOTE_MANIFEST_URL', '').strip()
    if remote_url:
        if not re.match(r'^https://', remote_url):
            print(f'[WARN] REMOTE_MANIFEST_URL は HTTPS を推奨します: {remote_url}', file=sys.stderr)
        config_src = re.sub(
            r"manifestUrl:\s*'[^']*'",
            f"manifestUrl: '{remote_url}'",
            config_src,
        )
        print(f'[INFO] manifestUrl を本番URLへ設定しました: {remote_url}')
    else:
        print('[INFO] REMOTE_MANIFEST_URL 未指定のためデフォルト manifestUrl を維持します')

    config_path.write_text(config_src, encoding='utf-8')

    # content/tests.json の最新版を dist-web/src/data/tests.js にも同期（初回オフライン起動の最新版保証）
    tests_json = json.loads((root / 'content' / 'tests.json').read_text(encoding='utf-8'))
    tests_js_out = (
        '// Auto-synced from content/tests.json during Android bundle build\n'
        f"export const AXIS_META = {json.dumps(tests_json['axesMeta'], ensure_ascii=False, indent=2)};\n\n"
        f"export const PSYCH_TESTS = {json.dumps(tests_json['tests'], ensure_ascii=False, indent=2)};\n\n"
        'export function getTestById(id) {\n'
        '  return PSYCH_TESTS.find((t) => t.id === id) || null;\n'
        '}\n'
    )
    (dist / 'src' / 'data' / 'tests.js').write_text(tests_js_out, encoding='utf-8')

    file_count = sum(1 for p in dist.rglob('*') if p.is_file())
    print(f'[PASS] dist-web/ を生成しました ({file_count} files, contentVersion=v{content_ver})')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
