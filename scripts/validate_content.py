#!/usr/bin/env python3
"""
あなたの心をあばく — 配信コンテンツ自動品質ゲート
GitHub Actions / ローカル実行の両方で、以下を自動検証します:
  1. manifest.json / tests.json のスキーマ・版数整合性
  2. 全テーマ横断での選択肢完全重複ゼロ＆3-gram類似度チェック
  3. 各テーマのタイプ別主スコア均衡チェック＆選択肢配置偏りチェック
  4. Google Play ポリシー安全フィルター（自傷・暴力・医学的診断断定の禁止）
"""

from __future__ import annotations

import json
import pathlib
import re
import sys
from collections import Counter
from typing import Any

REQUIRED_AXES = ('logic', 'instinct', 'guard', 'desire', 'empathy')

# Google Play ポリシー遵守のための安全NGワード（自傷・暴力・医療診断の断定等）
FORBIDDEN_PATTERNS = [
    r'自殺',
    r'自傷',
    r'死にたい',
    r'殺す',
    r'殺したい',
    r'うつ病',
    r'鬱病',
    r'統合失調症',
    r'双極性障害',
    r'発達障害',
    r'精神疾患',
    r'パーソナリティ障害',
    r'あなたは病気です',
    r'治療が必要',
    r'病院へ行ってください',
]


def _char_ngrams(text: str, n: int = 3) -> set[str]:
    cleaned = re.sub(r'[「」『』（）()・—…、。！？!?,\.\s]', '', text)
    if len(cleaned) <= n:
        return {cleaned}
    return {cleaned[i : i + n] for i in range(len(cleaned) - n + 1)}


def validate_payload(
    tests_payload: dict[str, Any],
    manifest_payload: dict[str, Any] | None = None,
    similarity_threshold: float = 0.28,
) -> list[str]:
    """検証エラーのリストを返す（空リストなら合格）"""
    errors: list[str] = []

    if not isinstance(tests_payload, dict):
        return ['tests.json のルートがオブジェクトではありません']

    if tests_payload.get('schemaVersion') != 1:
        errors.append(f"schemaVersion が 1 ではありません: {tests_payload.get('schemaVersion')}")

    content_version = tests_payload.get('contentVersion')
    if not isinstance(content_version, str) or not re.match(r'^\d+\.\d+\.\d+$', content_version):
        errors.append(f'contentVersion がセマンティックバージョン形式ではありません: {content_version}')

    if manifest_payload is not None:
        if manifest_payload.get('schemaVersion') != tests_payload.get('schemaVersion'):
            errors.append('manifest.json と tests.json の schemaVersion が一致しません')
        if manifest_payload.get('contentVersion') != content_version:
            errors.append(
                f"manifest.json ({manifest_payload.get('contentVersion')}) と "
                f"tests.json ({content_version}) の contentVersion が一致しません"
            )

    tests = tests_payload.get('tests')
    if not isinstance(tests, list) or len(tests) == 0:
        errors.append('tests 配列が空または不正です')
        return errors

    seen_theme_ids: set[str] = set()
    seen_codes: set[str] = set()
    all_options: list[tuple[str, int, str]] = []
    all_texts_for_safety: list[tuple[str, str]] = []

    for theme in tests:
        tid = theme.get('id', '<missing>')
        if not isinstance(tid, str) or not re.match(r'^[a-z0-9_-]+$', tid):
            errors.append(f'テーマIDが不正です: {tid}')
        elif tid in seen_theme_ids:
            errors.append(f'テーマIDが重複しています: {tid}')
        seen_theme_ids.add(tid)

        code = theme.get('code', '')
        if not code or code in seen_codes:
            errors.append(f'テーマコードが不足または重複しています: {tid} ({code})')
        seen_codes.add(code)

        for field in ('title', 'subtitle', 'category', 'duration', 'accent', 'icon', 'description'):
            if not theme.get(field):
                errors.append(f'テーマ {tid} に必須項目 {field} がありません')
            elif isinstance(theme[field], str):
                all_texts_for_safety.append((f'{tid}.{field}', theme[field]))

        results = theme.get('results')
        if not isinstance(results, dict) or len(results) != 4:
            errors.append(f'テーマ {tid} の results は4タイプ必須です（現在 {len(results) if isinstance(results, dict) else 0}）')
            continue

        result_keys = set(results.keys())
        for rkey, res in results.items():
            for rfield in (
                'code',
                'title',
                'subtitle',
                'accent',
                'frontFace',
                'backFace',
                'coreReveal',
                'hiddenDesire',
                'shadowHabit',
                'compatibleType',
                'dangerType',
                'secretAdvice',
            ):
                val = res.get(rfield)
                if not isinstance(val, str) or not val.strip():
                    errors.append(f'結果 {tid}.{rkey}.{rfield} が空です')
                else:
                    all_texts_for_safety.append((f'{tid}.results.{rkey}.{rfield}', val))
            truths = res.get('truths')
            if not isinstance(truths, list) or len(truths) != 3:
                errors.append(f'結果 {tid}.{rkey}.truths は3件必須です')
            else:
                for idx, tr in enumerate(truths):
                    all_texts_for_safety.append((f'{tid}.results.{rkey}.truths[{idx}]', str(tr)))

        questions = theme.get('questions')
        if not isinstance(questions, list) or len(questions) != 6:
            errors.append(f'テーマ {tid} の questions は6問必須です（現在 {len(questions) if isinstance(questions, list) else 0}）')
            continue

        if theme.get('questionCount') != len(questions):
            errors.append(f'テーマ {tid} の questionCount ({theme.get("questionCount")}) と質問数が不一致です')

        primary_totals: Counter[str] = Counter()
        pos_counters = [Counter() for _ in range(4)]

        for q_idx, q in enumerate(questions):
            qid = q.get('id', f'{tid}-q{q_idx + 1}')
            prompt = q.get('prompt', '')
            insight = q.get('hesitationInsight', '')
            if not prompt.strip() or not insight.strip():
                errors.append(f'質問 {qid} の prompt または hesitationInsight が空です')
            all_texts_for_safety.append((f'{qid}.prompt', prompt))
            all_texts_for_safety.append((f'{qid}.hesitationInsight', insight))

            options = q.get('options')
            if not isinstance(options, list) or len(options) != 4:
                errors.append(f'質問 {qid} の options は4択必須です')
                continue

            q_primaries: set[str] = set()
            for o_idx, opt in enumerate(options):
                label = opt.get('label', '')
                if not isinstance(label, str) or len(label.strip()) < 6:
                    errors.append(f'選択肢 {qid}[{o_idx}] のラベルが短すぎます')
                all_options.append((qid, o_idx, label))
                all_texts_for_safety.append((f'{qid}.options[{o_idx}]', label))

                scores = opt.get('scores')
                if not isinstance(scores, dict) or not scores:
                    errors.append(f'選択肢 {qid}[{o_idx}] の scores が空です')
                else:
                    invalid_keys = set(scores.keys()) - result_keys
                    if invalid_keys:
                        errors.append(f'選択肢 {qid}[{o_idx}] に未知のタイプキーがあります: {invalid_keys}')
                    best_k, best_v = max(scores.items(), key=lambda kv: kv[1])
                    if best_v < 2:
                        errors.append(f'選択肢 {qid}[{o_idx}] の主スコアが小さすぎます: {scores}')
                    q_primaries.add(best_k)
                    primary_totals[best_k] += best_v
                    pos_counters[o_idx][best_k] += 1

                axes = opt.get('axes')
                if not isinstance(axes, dict):
                    errors.append(f'選択肢 {qid}[{o_idx}] の axes が不正です')
                else:
                    for ax in REQUIRED_AXES:
                        v = axes.get(ax)
                        if not isinstance(v, (int, float)) or not (0 <= v <= 30):
                            errors.append(f'選択肢 {qid}[{o_idx}] の軸 {ax} が範囲外(0..30)です: {v}')

            if q_primaries != result_keys:
                errors.append(f'質問 {qid} の4択で全4タイプへの主スコアが網羅されていません: {q_primaries}')

        # スコア均衡チェック
        if primary_totals:
            vals = list(primary_totals.values())
            if max(vals) - min(vals) > 3:
                errors.append(f'テーマ {tid} のタイプ別主スコアに偏りがあります: {dict(primary_totals)}')

        # 選択肢位置の固定化チェック（同じ位置に同じタイプが5回以上集中したらNG）
        for o_idx, counter in enumerate(pos_counters):
            if counter:
                top_type, top_cnt = counter.most_common(1)[0]
                if top_cnt >= 5:
                    errors.append(
                        f'テーマ {tid} の選択肢位置 {o_idx} にタイプ {top_type} が {top_cnt}/6 回集中しています（配置を分散させてください）'
                    )

    # 全選択肢の完全重複チェック
    label_counts = Counter(lbl for _, _, lbl in all_options)
    for lbl, cnt in label_counts.items():
        if cnt > 1:
            errors.append(f'選択肢ラベルが完全重複しています ({cnt}回): {lbl}')

    # 全選択肢の3-gram Jaccard類似度チェック
    ngram_cache = [_char_ngrams(lbl) for _, _, lbl in all_options]
    for i in range(len(all_options)):
        g1 = ngram_cache[i]
        for j in range(i + 1, len(all_options)):
            g2 = ngram_cache[j]
            union = len(g1 | g2)
            if union == 0:
                continue
            sim = len(g1 & g2) / union
            if sim >= similarity_threshold:
                a_id, a_idx, a_lbl = all_options[i]
                b_id, b_idx, b_lbl = all_options[j]
                errors.append(
                    f'選択肢の類似度が高すぎます (sim={sim:.2f}): '
                    f'{a_id}[{a_idx}]「{a_lbl}」 <-> {b_id}[{b_idx}]「{b_lbl}」'
                )

    # Google Play ポリシー安全フィルター
    for loc, txt in all_texts_for_safety:
        for pat in FORBIDDEN_PATTERNS:
            if re.search(pat, txt):
                errors.append(f'安全ポリシー違反の表現({pat})を検出しました: {loc}')

    return errors


def main() -> int:
    root = pathlib.Path(__file__).resolve().parent.parent
    manifest_path = root / 'content' / 'manifest.json'
    tests_path = root / 'content' / 'tests.json'

    if not manifest_path.exists() or not tests_path.exists():
        print('[ERROR] content/manifest.json または content/tests.json が見つかりません', file=sys.stderr)
        return 1

    manifest_payload = json.loads(manifest_path.read_text(encoding='utf-8'))
    tests_payload = json.loads(tests_path.read_text(encoding='utf-8'))

    errors = validate_payload(tests_payload, manifest_payload)
    if errors:
        print(f'[FAIL] 品質ゲートで {len(errors)} 件の問題を検出しました:', file=sys.stderr)
        for err in errors:
            print(f'  - {err}', file=sys.stderr)
        return 1

    total_q = sum(len(t['questions']) for t in tests_payload['tests'])
    print(
        f"[PASS] 品質ゲート合格: version={tests_payload['contentVersion']}, "
        f"themes={len(tests_payload['tests'])}, questions={total_q}, options={total_q * 4}"
    )
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
