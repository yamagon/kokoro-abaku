#!/usr/bin/env python3
"""
あなたの心をあばく — Gemini API による診断回答・テーマ自動更新スクリプト
最新の Google Gen AI SDK (`google-genai`) の `response_json_schema` を使い、
厳格なJSONスキーマ制約のもとで以下を実行します:
  - `--mode refresh-questions`: 既存テーマ1つの質問・選択肢を新鮮な切り口へ自動リフレッシュ
  - `--mode new-theme`: 既存テーマと重複しない新しい深層心理テーマ（6問・4タイプ）を自動生成

503/429 混雑時の自動リトライ・モデルフォールバック、選択肢配置の自動バランス調整、
および `validate_content.py` の品質ゲート検証をすべて自動で実施します。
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
    ('sns_shadow', 'SNS裏アカウント心理スキャン', 'デジタル上の承認と孤独', '📱', '#38bdf8', '#a855f7'),
    ('money_instinct', '金銭と執着スキャン', 'お金の使い方に出る本性', '💎', '#f59e0b', '#ff2e88'),
    ('boundary_distance', '人間関係の境界線スキャン', '距離感と依存のバランス', '🕸️', '#a855f7', '#00f0ff'),
    ('midnight_regret', '深夜の後悔と未練スキャン', '忘れられない記憶の正体', '🌙', '#818cf8', '#ff2e88'),
    ('trust_radar', '信頼と猜疑心スキャン', '人を信じる基準と警戒ライン', '🗝️', '#10b981', '#00f0ff'),
    ('hidden_talent', '眠れる裏才能スキャン', '無意識の武器と覚醒トリガー', '🔮', '#ec4899', '#38bdf8'),
]

FALLBACK_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
]

DEFAULT_RESULT_KEYS = ['alpha', 'beta', 'gamma', 'delta']
DEFAULT_TYPE_ACCENTS = ['#00f0ff', '#a855f7', '#ff2e88', '#38bdf8']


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


def _axes_schema() -> dict[str, Any]:
    return {
        'type': 'object',
        'properties': {
            'logic': {'type': 'integer'},
            'instinct': {'type': 'integer'},
            'guard': {'type': 'integer'},
            'desire': {'type': 'integer'},
            'empathy': {'type': 'integer'},
        },
        'required': ['logic', 'instinct', 'guard', 'desire', 'empathy'],
    }


def _questions_schema(type_keys: list[str]) -> dict[str, Any]:
    return {
        'type': 'array',
        'items': {
            'type': 'object',
            'properties': {
                'prompt': {'type': 'string'},
                'hesitationInsight': {'type': 'string'},
                'options': {
                    'type': 'array',
                    'items': {
                        'type': 'object',
                        'properties': {
                            'label': {'type': 'string'},
                            'primaryType': {'type': 'string', 'enum': type_keys},
                            'axes': _axes_schema(),
                        },
                        'required': ['label', 'primaryType', 'axes'],
                    },
                },
            },
            'required': ['prompt', 'hesitationInsight', 'options'],
        },
    }


def build_refresh_schema(type_keys: list[str]) -> dict[str, Any]:
    return {
        'type': 'object',
        'properties': {
            'changelog': {'type': 'string'},
            'questions': _questions_schema(type_keys),
        },
        'required': ['changelog', 'questions'],
    }


def build_new_theme_schema(type_keys: list[str]) -> dict[str, Any]:
    return {
        'type': 'object',
        'properties': {
            'changelog': {'type': 'string'},
            'title': {'type': 'string'},
            'subtitle': {'type': 'string'},
            'category': {'type': 'string'},
            'description': {'type': 'string'},
            'dangerLevel': {'type': 'integer'},
            'questions': _questions_schema(type_keys),
            'results': {
                'type': 'array',
                'items': {
                    'type': 'object',
                    'properties': {
                        'key': {'type': 'string', 'enum': type_keys},
                        'title': {'type': 'string'},
                        'subtitle': {'type': 'string'},
                        'accent': {'type': 'string'},
                        'frontFace': {'type': 'string'},
                        'backFace': {'type': 'string'},
                        'coreReveal': {'type': 'string'},
                        'truths': {
                            'type': 'array',
                            'items': {'type': 'string'},
                        },
                        'hiddenDesire': {'type': 'string'},
                        'shadowHabit': {'type': 'string'},
                        'compatibleType': {'type': 'string'},
                        'dangerType': {'type': 'string'},
                        'secretAdvice': {'type': 'string'},
                    },
                    'required': [
                        'key',
                        'title',
                        'subtitle',
                        'accent',
                        'frontFace',
                        'backFace',
                        'coreReveal',
                        'truths',
                        'hiddenDesire',
                        'shadowHabit',
                        'compatibleType',
                        'dangerType',
                        'secretAdvice',
                    ],
                },
            },
        },
        'required': [
            'changelog',
            'title',
            'subtitle',
            'category',
            'description',
            'dangerLevel',
            'questions',
            'results',
        ],
    }


def clamp_axis(val: Any) -> int:
    try:
        return max(4, min(25, int(round(float(val)))))
    except (TypeError, ValueError):
        return 12


def normalize_questions(
    theme_id: str,
    raw_questions: list[dict[str, Any]],
    type_keys: list[str],
) -> list[dict[str, Any]]:
    """
    AI出力の質問リストをアプリ標準フォーマットへ変換し、
    各質問の選択肢順を均等に回転・シャッフルして配置偏りを防ぐ
    """
    normalized: list[dict[str, Any]] = []
    # 6問で4位置が均等に回るローテーションパターン
    perm_patterns = [
        [0, 1, 2, 3],
        [2, 3, 0, 1],
        [1, 3, 2, 0],
        [3, 0, 1, 2],
        [1, 2, 3, 0],
        [3, 1, 0, 2],
    ]
    random.shuffle(perm_patterns)

    for idx, q in enumerate(raw_questions[:6]):
        raw_opts = list(q.get('options') or [])
        # primaryType ごとに整理（万一4タイプ重複があれば補完せず品質ゲートで検出させる）
        by_type = {opt.get('primaryType'): opt for opt in raw_opts}
        if len(raw_opts) == 4 and set(by_type.keys()) == set(type_keys):
            ordered_keys = [type_keys[p] for p in perm_patterns[idx % len(perm_patterns)]]
            arranged_opts = [by_type[k] for k in ordered_keys]
        else:
            arranged_opts = raw_opts

        clean_opts = []
        for opt in arranged_opts:
            ptype = opt.get('primaryType')
            raw_axes = opt.get('axes') or {}
            clean_opts.append(
                {
                    'label': str(opt.get('label', '')).strip(),
                    'scores': {ptype: 3} if ptype else {},
                    'axes': {
                        'logic': clamp_axis(raw_axes.get('logic', 12)),
                        'instinct': clamp_axis(raw_axes.get('instinct', 12)),
                        'guard': clamp_axis(raw_axes.get('guard', 12)),
                        'desire': clamp_axis(raw_axes.get('desire', 12)),
                        'empathy': clamp_axis(raw_axes.get('empathy', 12)),
                    },
                }
            )

        normalized.append(
            {
                'id': f'{theme_id}-q{idx + 1}',
                'prompt': str(q.get('prompt', '')).strip(),
                'hesitationInsight': str(q.get('hesitationInsight', '')).strip(),
                'options': clean_opts,
            }
        )
    return normalized


def build_refresh_prompt(
    theme: dict[str, Any],
    existing_option_samples: list[str],
    feedback_errors: list[str],
) -> str:
    type_keys = list(theme['results'].keys())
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
対象テーマ「{theme['title']}（{theme['subtitle']}）」の質問6問と選択肢（各4択）を、
既存の結果タイプ4種に適合する**完全に新しいシチュエーション・表現**へ刷新してください。

【対象タイプ4種（primaryTypeに使うキー名: {type_keys}）】
{json.dumps(type_summary, ensure_ascii=False, indent=2)}

【厳守ルール】
1. `questions` 配列はちょうど6問作成する。
2. 各質問の `options` 配列はちょうど4択にし、4つの `primaryType` ({type_keys}) を重複なく1回ずつ必ず含める。
3. 各選択肢の `label` は20〜42文字程度の具体的でドキッとする日本語表現にする。
4. 各質問の `hesitationInsight` は「この質問で迷った人への見透かしコメント（40〜65文字）」にする。
5. 各選択肢の `axes` (`logic`, `instinct`, `guard`, `desire`, `empathy`) はタイプ特性に合わせて 5〜25 の整数を入れる。
6. 以下の既存選択肢と表現やモチーフが重複しないようにすること：
{json.dumps(existing_option_samples[:36], ensure_ascii=False)}
7. Google Play ポリシー遵守のため、自傷・自殺・暴力・差別・医学的診断名（「うつ病」「精神疾患」等）は一切使わない。
{feedback_block}
""".strip()


def build_new_theme_prompt(
    idea: tuple[str, str, str, str, str, str],
    next_code: str,
    existing_themes: list[dict[str, Any]],
    existing_option_samples: list[str],
    feedback_errors: list[str],
) -> str:
    tid, title_hint, cat_hint, _, _, _ = idea
    feedback_block = ''
    if feedback_errors:
        feedback_block = (
            '\n【前回の生成で不合格になった項目（必ずすべて修正すること）】\n'
            + '\n'.join(f'- {e}' for e in feedback_errors)
            + '\n'
        )

    return f"""
あなたはダークネオン調の深層心理テストアプリ「あなたの心をあばく」の心理テスト監修者です。
既存テーマ（{[t['title'] for t in existing_themes]}）と重複しない、新しい深層心理テストテーマを1つ作成してください。

【今回作成するテーマ】
- テーマID: {tid} / コード: {next_code}
- タイトル案: {title_hint}
- カテゴリ案: {cat_hint}
- 結果タイプ4種のキー名（固定）: {DEFAULT_RESULT_KEYS}

【厳守ルール】
1. `results` 配列はちょうど4件作成し、`key` に {DEFAULT_RESULT_KEYS} を重複なく1回ずつ割り当てる。
   - 各結果の `subtitle` は英語大文字のコードネーム（例: `THE DIGITAL PHANTOM`）
   - `accent` は鮮やかなネオンHEX色（例: `#00f0ff`, `#a855f7`, `#ff2e88`, `#38bdf8`）
   - `truths` 配列は必ずちょうど3件（ドキッとする具体的な真実）
   - `coreReveal` は140〜200文字の鋭い深層解説にする
2. `questions` 配列はちょうど6問作成する。
3. 各質問の `options` 配列はちょうど4択にし、4つの `primaryType` ({DEFAULT_RESULT_KEYS}) を重複なく1回ずつ必ず含める。
4. 各選択肢の `label` は20〜42文字程度の具体的で新鮮な日本語表現にし、質問同士や他テーマと表現を被らせない。
5. 各質問の `hesitationInsight` は「この質問で迷った人への見透かしコメント（40〜65文字）」にする。
6. `dangerLevel` は 3〜5 の整数。`axes` の各値は 5〜25 の整数。
7. 以下の既存選択肢と表現やモチーフが重複しないようにすること：
{json.dumps(existing_option_samples[:36], ensure_ascii=False)}
8. Google Play ポリシー遵守のため、自傷・自殺・暴力・差別・医学的診断名（「うつ病」「精神疾患」等）は一切使わない。
{feedback_block}
""".strip()


def call_gemini_json(prompt: str, model: str, json_schema: dict[str, Any]) -> dict[str, Any]:
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        raise RuntimeError('環境変数 GEMINI_API_KEY が設定されていません。')

    from google import genai
    from google.genai import errors as genai_errors
    from google.genai import types

    client = genai.Client(api_key=api_key)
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
                        response_json_schema=json_schema,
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
            type_keys = list(target_theme['results'].keys())
            prompt = build_refresh_prompt(target_theme, other_options, feedback_errors)
            schema = build_refresh_schema(type_keys)
            generated = call_gemini_json(prompt, args.model, schema)

            clean_questions = normalize_questions(target_theme['id'], generated.get('questions', []), type_keys)
            next_payload = copy.deepcopy(tests_payload)
            next_payload['tests'][target_index]['questions'] = clean_questions
            next_payload['tests'][target_index]['questionCount'] = len(clean_questions)
            next_ver = bump_version(tests_payload['contentVersion'], 'patch')
            changelog = str(generated.get('changelog') or '').strip() or f"{target_theme['title']}の質問・選択肢を最新シナリオへ更新"
        else:
            existing_ids = {t['id'] for t in themes}
            candidates = [c for c in NEW_THEME_IDEAS if c[0] not in existing_ids]
            idea = (
                candidates[0]
                if candidates
                else (f'deep_scan_{len(themes) + 1}', '深層トリガースキャン', '無意識の行動パターン', '🔮', '#38bdf8', '#a855f7')
            )
            tid, title_hint, cat_hint, icon_hint, accent_hint, sec_hint = idea
            next_code = f'SCAN-{len(themes) + 1:02d}'
            prompt = build_new_theme_prompt(idea, next_code, themes, other_options, feedback_errors)
            schema = build_new_theme_schema(DEFAULT_RESULT_KEYS)
            generated = call_gemini_json(prompt, args.model, schema)

            clean_questions = normalize_questions(tid, generated.get('questions', []), DEFAULT_RESULT_KEYS)
            results_map: dict[str, Any] = {}
            code_prefix = tid.split('_')[0].upper()
            for r_idx, r_item in enumerate(generated.get('results', [])):
                rkey = r_item.get('key')
                if not rkey:
                    continue
                truths = [str(x).strip() for x in (r_item.get('truths') or []) if str(x).strip()][:3]
                accent_val = str(r_item.get('accent') or '').strip()
                if not re.match(r'^#[0-9a-fA-F]{6}$', accent_val):
                    accent_val = DEFAULT_TYPE_ACCENTS[r_idx % len(DEFAULT_TYPE_ACCENTS)]
                results_map[rkey] = {
                    'code': f'{code_prefix}-{r_idx + 1:02d}',
                    'title': str(r_item.get('title', '')).strip(),
                    'subtitle': str(r_item.get('subtitle', '')).strip().upper(),
                    'accent': accent_val,
                    'frontFace': str(r_item.get('frontFace', '')).strip(),
                    'backFace': str(r_item.get('backFace', '')).strip(),
                    'coreReveal': str(r_item.get('coreReveal', '')).strip(),
                    'truths': truths,
                    'hiddenDesire': str(r_item.get('hiddenDesire', '')).strip(),
                    'shadowHabit': str(r_item.get('shadowHabit', '')).strip(),
                    'compatibleType': str(r_item.get('compatibleType', '')).strip(),
                    'dangerType': str(r_item.get('dangerType', '')).strip(),
                    'secretAdvice': str(r_item.get('secretAdvice', '')).strip(),
                }

            danger = generated.get('dangerLevel', 4)
            try:
                danger = max(2, min(5, int(danger)))
            except (TypeError, ValueError):
                danger = 4

            new_theme = {
                'id': tid,
                'code': next_code,
                'title': str(generated.get('title') or title_hint).strip(),
                'subtitle': str(generated.get('subtitle') or '無意識の深層パターンをあばく').strip(),
                'category': str(generated.get('category') or cat_hint).strip(),
                'duration': '約2分',
                'questionCount': len(clean_questions),
                'dangerLevel': danger,
                'accent': accent_hint,
                'secondary': sec_hint,
                'icon': icon_hint,
                'description': str(generated.get('description') or '').strip(),
                'questions': clean_questions,
                'results': results_map,
            }

            next_payload = copy.deepcopy(tests_payload)
            next_payload['tests'].append(new_theme)
            next_ver = bump_version(tests_payload['contentVersion'], 'minor')
            changelog = str(generated.get('changelog') or '').strip() or f"新テーマ「{new_theme['title']}」を追加"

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
