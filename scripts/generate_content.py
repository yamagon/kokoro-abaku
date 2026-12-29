#!/usr/bin/env python3
"""
あなたの心をあばく — Gemini API による診断回答・テーマ自動更新スクリプト
最新の Google Gen AI SDK (`google-genai`) を使用して以下を実行します:
  - `--mode refresh-questions`: 既存テーマ1つの質問・選択肢を新鮮な切り口へ自動リフレッシュ
  - `--mode new-theme`: 既存テーマと重複しない新しい深層心理テーマ（6問・4タイプ）を自動生成

生成後は自動的に `validate_content.py` の品質ゲート（重複・類似度・スコア均衡・配置分散・安全NGワード）を通し、
不合格の場合はエラー内容をAIへフィードバックして最大2回まで自動リトライします。
"""

from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import os
import pathlib
import random
import re
import sys
import time
from typing import Any

from validate_content import validate_payload

JST = dt.timezone(dt.timedelta(hours=9))

NEW_THEME_IDEAS = [
    ('sns_shadow', 'SNS裏アカウント心理スキャン', 'デジタル上の承認と孤独'),
    ('money_instinct', '金銭と執着スキャン', 'お金の使い方に出る本性'),
    ('boundary_distance', '人間関係の境界線スキャン', '距離感と依存のバランス'),
    ('midnight_regret', '深夜の後悔と未練スキャン', '忘れられない記憶の正体'),
    ('trust_radar', '信頼と猜疑心スキャン', '人を信じる基準と警戒ライン'),
    ('hidden_talent', '眠れる裏才能スキャン', '無意識の武器と覚醒トリガー'),
]


def bump_version(ver: str, part: str = 'patch') -> str:
    major, minor, patch = [int(x) for x in ver.split('.')]
    if part == 'minor':
        return f'{major}.{minor + 1}.0'
    return f'{major}.{minor}.{patch + 1}'


def extract_json_text(raw: str) -> str:
    raw = raw.strip()
    fence = re.match(r'^```(?:json)?\s*([\s\S]*?)\s*```$', raw)
    if fence:
        return fence.group(1).strip()
    return raw


def build_refresh_prompt(
    theme: dict[str, Any],
    existing_option_samples: list[str],
    feedback_errors: list[str],
) -> str:
    type_summary = {
        k: {
            'title': v['title'],
            'frontFace': v['frontFace'],
            'backFace': v['backFace'],
        }
        for k, v in theme['results'].items()
    }
    feedback_block = ''
    if feedback_errors:
        feedback_block = (
            '\n【前回の生成で不合格になった項目（必ずすべて修正すること）】\n'
            + '\n'.join(f'- {e}' for e in feedback_errors)
            + '\n'
        )

    return f"""
あなたはダークネオン調の深層心理テストアプリ「あなたの心をあばく」の心理テスト監修者です。
対象テーマ「{theme['title']}（{theme['subtitle']}）」の質問6問と選択肢（各4択・計24選択肢）を、
既存の結果タイプ4種（キー名変更禁止）に適合する**完全に新しいシチュエーション・表現**へ刷新してください。

【維持すべき結果タイプ（キー名厳守）】
{json.dumps(type_summary, ensure_ascii=False, indent=2)}

【厳守ルール】
1. 質問はちょうど6問。IDは `{theme['id']}-q1` 〜 `{theme['id']}-q6` とする。
2. 各質問には必ず4択（options配列・長さ4）を用意し、4つのタイプそれぞれに主スコア `3` を割り当てる選択肢を1つずつ含める（必要なら副スコア `1` を1つまで可）。
3. 各質問でA/B/C/Dとタイプの対応順をシャッフルし、同じ位置に同じタイプが4回以上集中しないようにする。
4. 各選択肢の `axes` は `logic`, `instinct`, `guard`, `desire`, `empathy` の5キーすべてに 4〜25 の整数を入れる。
5. 各質問の `hesitationInsight` は「この質問で迷った人へのドキッとする見透かしコメント（40〜65文字程度）」にする。
6. 以下の既存選択肢と似た表現・モチーフ（特に同じ言い回し）を絶対に重複させないこと：
{json.dumps(existing_option_samples[:40], ensure_ascii=False)}
7. Google Play ポリシー遵守のため、自傷・自殺・暴力・差別・医学的診断名（「うつ病」「精神疾患」等）は一切使わない。
{feedback_block}
【出力形式】
必ず以下のJSONオブジェクトのみを出力すること（解説文やMarkdown記法は不要）:
{{
  "changelog": "〇〇スキャンの質問・選択肢を最新シナリオへ更新",
  "questions": [
    {{
      "id": "{theme['id']}-q1",
      "prompt": "...",
      "hesitationInsight": "...",
      "options": [
        {{
          "label": "...",
          "scores": {{ "<typeKey>": 3 }},
          "axes": {{ "logic": 15, "instinct": 12, "guard": 20, "desire": 14, "empathy": 10 }}
        }}
      ]
    }}
  ]
}}
""".strip()


def build_new_theme_prompt(
    next_code: str,
    existing_themes: list[dict[str, Any]],
    existing_option_samples: list[str],
    feedback_errors: list[str],
) -> str:
    existing_ids = {t['id'] for t in existing_themes}
    candidates = [c for c in NEW_THEME_IDEAS if c[0] not in existing_ids]
    chosen = candidates[0] if candidates else (f'deep_scan_{len(existing_themes) + 1}', '深層トリガースキャン', '無意識の行動パターン')

    feedback_block = ''
    if feedback_errors:
        feedback_block = (
            '\n【前回の生成で不合格になった項目（必ずすべて修正すること）】\n'
            + '\n'.join(f'- {e}' for e in feedback_errors)
            + '\n'
        )

    return f"""
あなたはダークネオン調の深層心理テストアプリ「あなたの心をあばく」の心理テスト監修者です。
既存のテーマ（{[t['title'] for t in existing_themes]}）と重複しない、新しい深層心理テストテーマを1つ作成してください。

【今回のテーマ案】
- id: "{chosen[0]}"（英小文字・アンダースコアのみ）
- code: "{next_code}"
- title案: "{chosen[1]}"
- category案: "{chosen[2]}"

【厳守ルール】
1. 質問はちょうど6問（idは `{chosen[0]}-q1` 〜 `{chosen[0]}-q6`）、各4択。
2. 結果タイプ（results）はちょうど4タイプ（英小文字キー4つ）。各タイプに `code`（例: `{chosen[0].upper()}-01`）, `title`, `subtitle`（英語大文字）, `accent`（鮮やかなネオンHEX色）, `frontFace`, `backFace`, `coreReveal`, `truths`（ちょうど3件の配列）, `hiddenDesire`, `shadowHabit`, `compatibleType`, `dangerType`, `secretAdvice` をすべて埋める。
3. 各質問の4択は4タイプそれぞれを主スコア `3` で網羅し、選択肢の並び位置（0〜3）は質問ごとに分散させる。
4. 各選択肢の `axes` は `logic`, `instinct`, `guard`, `desire`, `empathy` の5キーすべてに 4〜25 の整数を入れる。
5. 以下の既存選択肢と表現・内容が重複しないようにすること：
{json.dumps(existing_option_samples[:40], ensure_ascii=False)}
6. Google Play ポリシー遵守のため、自傷・自殺・暴力・差別・医学的診断名（「うつ病」「精神疾患」等）は一切使わない。
{feedback_block}
【出力形式】
必ず以下のJSONオブジェクトのみを出力すること:
{{
  "changelog": "新テーマ「〇〇」を追加",
  "theme": {{
    "id": "{chosen[0]}",
    "code": "{next_code}",
    "title": "...",
    "subtitle": "...",
    "category": "...",
    "duration": "約2分",
    "questionCount": 6,
    "dangerLevel": 4,
    "accent": "#38bdf8",
    "secondary": "#a855f7",
    "icon": "🔮",
    "description": "...",
    "questions": [ ... ],
    "results": {{ ... }}
  }}
}}
""".strip()


FALLBACK_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
]


def call_gemini_json(prompt: str, model: str) -> dict[str, Any]:
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        raise RuntimeError('環境変数 GEMINI_API_KEY が設定されていません。')

    from google import genai
    from google.genai import errors as genai_errors
    from google.genai import types

    client = genai.Client(api_key=api_key)

    # 指定モデルを最優先し、503/429 時はフォールバックモデルも順に試す
    model_queue = [model] + [m for m in FALLBACK_MODELS if m != model]
    last_err: Exception | None = None

    for candidate_model in model_queue:
        for retry in range(1, 4):
            try:
                if candidate_model != model or retry > 1:
                    print(f'[INFO] モデル {candidate_model} で再試行中 ({retry}/3)...')
                response = client.models.generate_content(
                    model=candidate_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type='application/json',
                        temperature=0.85,
                    ),
                )
                if not response.text:
                    raise RuntimeError('Gemini API から空の応答が返されました。')
                return json.loads(extract_json_text(response.text))
            except (genai_errors.ServerError, genai_errors.ClientError) as err:
                last_err = err
                msg = str(err)
                is_transient = ('503' in msg) or ('429' in msg) or ('UNAVAILABLE' in msg) or ('RESOURCE_EXHAUSTED' in msg)
                is_not_found = ('404' in msg) or ('NOT_FOUND' in msg)
                if is_not_found:
                    print(f'[WARN] モデル {candidate_model} は利用不可のため次モデルへ切り替えます', file=sys.stderr)
                    break
                if is_transient and retry < 3:
                    wait_sec = 4 * retry
                    print(f'[WARN] {candidate_model} が一時混雑 ({retry}/3)。{wait_sec}秒待機して再試行します...', file=sys.stderr)
                    time.sleep(wait_sec)
                    continue
                if is_transient:
                    print(f'[WARN] {candidate_model} の混雑が続くためフォールバックモデルへ切り替えます', file=sys.stderr)
                    break
                raise

    if last_err is not None:
        raise last_err
    raise RuntimeError('すべてのモデル試行に失敗しました。')


def main() -> int:
    parser = argparse.ArgumentParser(description='Gemini API で心理テスト回答を自動更新します')
    parser.add_argument(
        '--mode',
        choices=['refresh-questions', 'new-theme'],
        default='refresh-questions',
        help='更新モード（refresh-questions: 既存テーマ刷新 / new-theme: 新テーマ追加）',
    )
    parser.add_argument('--theme-id', default='', help='refresh-questions 時の対象テーマID（省略時は自動選択）')
    parser.add_argument('--max-themes', type=int, default=8, help='new-theme 時の最大テーマ数上限')
    parser.add_argument('--model', default=os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash-lite'), help='使用するGeminiモデル名')
    parser.add_argument('--max-retries', type=int, default=2, help='品質ゲート不合格時の自動リトライ回数')
    parser.add_argument('--dry-run', action='store_true', help='ファイルを書き換えずに生成と検証のみ行う')
    args = parser.parse_args()

    root = pathlib.Path(__file__).resolve().parent.parent
    manifest_path = root / 'content' / 'manifest.json'
    tests_path = root / 'content' / 'tests.json'

    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    tests_payload = json.loads(tests_path.read_text(encoding='utf-8'))
    themes: list[dict[str, Any]] = tests_payload['tests']

    mode = args.mode
    if mode == 'new-theme' and len(themes) >= args.max_themes:
        print(f'[INFO] テーマ数が上限 ({args.max_themes}) に達しているため refresh-questions モードへ自動切替します')
        mode = 'refresh-questions'

    target_index = 0
    if mode == 'refresh-questions':
        if args.theme_id:
            matches = [i for i, t in enumerate(themes) if t['id'] == args.theme_id]
            if not matches:
                print(f'[ERROR] 指定テーマIDが見つかりません: {args.theme_id}', file=sys.stderr)
                return 1
            target_index = matches[0]
        else:
            # 週番号ベースでローテーション選択（毎週均等にリフレッシュ）
            week_num = dt.datetime.now(JST).isocalendar()[1]
            target_index = week_num % len(themes)

    other_options = [
        opt['label']
        for i, t in enumerate(themes)
        if (mode == 'new-theme' or i != target_index)
        for q in t['questions']
        for opt in q['options']
    ]
    random.shuffle(other_options)

    feedback_errors: list[str] = []
    candidate_tests_payload: dict[str, Any] | None = None
    candidate_manifest: dict[str, Any] | None = None
    changelog = ''

    for attempt in range(1, args.max_retries + 2):
        print(f'[INFO] 生成試行 {attempt}/{args.max_retries + 1} (mode={mode}, model={args.model})...')
        if mode == 'refresh-questions':
            target_theme = themes[target_index]
            prompt = build_refresh_prompt(target_theme, other_options, feedback_errors)
            generated = call_gemini_json(prompt, args.model)

            next_payload = copy.deepcopy(tests_payload)
            next_payload['tests'][target_index]['questions'] = generated['questions']
            next_payload['tests'][target_index]['questionCount'] = len(generated['questions'])
            next_ver = bump_version(tests_payload['contentVersion'], 'patch')
            changelog = generated.get('changelog') or f"{target_theme['title']}の質問・選択肢を最新シナリオへ更新"
        else:
            next_code = f'SCAN-{len(themes) + 1:02d}'
            prompt = build_new_theme_prompt(next_code, themes, other_options, feedback_errors)
            generated = call_gemini_json(prompt, args.model)

            next_payload = copy.deepcopy(tests_payload)
            next_payload['tests'].append(generated['theme'])
            next_ver = bump_version(tests_payload['contentVersion'], 'minor')
            changelog = generated.get('changelog') or f"新テーマ「{generated['theme']['title']}」を追加"

        now_iso = dt.datetime.now(JST).isoformat(timespec='seconds')
        next_payload['contentVersion'] = next_ver
        next_payload['updatedAt'] = now_iso

        next_manifest = copy.deepcopy(manifest)
        next_manifest['contentVersion'] = next_ver
        next_manifest['updatedAt'] = now_iso
        next_manifest['changelog'] = changelog
        next_manifest['themeCount'] = len(next_payload['tests'])

        errors = validate_payload(next_payload, next_manifest)
        if not errors:
            candidate_tests_payload = next_payload
            candidate_manifest = next_manifest
            print(f'[PASS] 自動品質ゲートを通過しました (v{next_ver}: {changelog})')
            break

        print(f'[WARN] 品質ゲート不合格 ({len(errors)}件):', file=sys.stderr)
        for e in errors[:10]:
            print(f'  - {e}', file=sys.stderr)
        feedback_errors = errors[:12]

    if candidate_tests_payload is None or candidate_manifest is None:
        print('[ERROR] 最大リトライ回数内に品質ゲートを通過できませんでした。更新を中止します。', file=sys.stderr)
        return 1

    if args.dry_run:
        print('[DRY-RUN] 書き込みをスキップしました。')
        return 0

    tests_path.write_text(
        json.dumps(candidate_tests_payload, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    manifest_path.write_text(
        json.dumps(candidate_manifest, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'[DONE] content/tests.json と content/manifest.json を v{candidate_manifest["contentVersion"]} に更新しました。')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
