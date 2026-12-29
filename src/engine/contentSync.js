import { APP_CONFIG } from '../config.js';
import { AXIS_META, PSYCH_TESTS as BUNDLED_TESTS } from '../data/tests.js';

const CONTENT_CACHE_KEY = 'kokoro_abaku_content_cache_v1';
const LAST_CHECK_KEY = 'kokoro_abaku_last_check_v1';

const REQUIRED_AXES = AXIS_META.map((a) => a.key);

let activeTests = BUNDLED_TESTS;
let contentMeta = {
  contentVersion: APP_CONFIG.bundledContentVersion,
  updatedAt: null,
  changelog: 'アプリ内蔵データ',
  source: 'bundled', // 'bundled' | 'cached' | 'remote'
  lastCheckedAt: null,
  newThemeIds: [],
};

/**
 * セマンティックバージョン比較 (a > b なら 1, 同じ 0, a < b なら -1)
 */
export function compareSemver(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

/**
 * リモートから受け取った診断データJSONの厳格なスキーマ検証
 * 破損データでアプリがクラッシュしないための安全ゲート
 */
export function validateContentPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'ペイロードがオブジェクトではありません' };
  }
  if (payload.schemaVersion !== APP_CONFIG.schemaVersion) {
    return { valid: false, error: `非対応の schemaVersion: ${payload.schemaVersion}` };
  }
  if (!Array.isArray(payload.tests) || payload.tests.length === 0) {
    return { valid: false, error: 'tests 配列が空または不正です' };
  }

  const seenIds = new Set();
  for (const t of payload.tests) {
    if (!t || typeof t !== 'object') return { valid: false, error: 'テーマ形式が不正です' };
    if (!t.id || !t.code || !t.title || !t.subtitle) {
      return { valid: false, error: `テーマ必須項目が不足しています (${t.id || 'unknown'})` };
    }
    if (seenIds.has(t.id)) {
      return { valid: false, error: `テーマIDが重複しています: ${t.id}` };
    }
    seenIds.add(t.id);

    if (!Array.isArray(t.questions) || t.questions.length < 3) {
      return { valid: false, error: `質問数が不足しています: ${t.id}` };
    }
    if (!t.results || typeof t.results !== 'object' || Object.keys(t.results).length < 2) {
      return { valid: false, error: `結果タイプが不足しています: ${t.id}` };
    }

    const resultKeys = new Set(Object.keys(t.results));
    for (const [rKey, res] of Object.entries(t.results)) {
      if (!res || !res.code || !res.title || !res.frontFace || !res.backFace || !Array.isArray(res.truths)) {
        return { valid: false, error: `結果定義が不完全です: ${t.id}.${rKey}` };
      }
    }

    for (const q of t.questions) {
      if (!q || !q.id || !q.prompt || !Array.isArray(q.options) || q.options.length !== 4) {
        return { valid: false, error: `質問形式が不正です: ${t.id}/${q?.id}` };
      }
      for (const opt of q.options) {
        if (!opt || !opt.label || !opt.scores || !opt.axes) {
          return { valid: false, error: `選択肢形式が不正です: ${q.id}` };
        }
        const hasValidScore = Object.keys(opt.scores).some((k) => resultKeys.has(k));
        if (!hasValidScore) {
          return { valid: false, error: `選択肢のスコア先が結果定義と一致しません: ${q.id}` };
        }
        for (const axisKey of REQUIRED_AXES) {
          if (typeof opt.axes[axisKey] !== 'number') {
            return { valid: false, error: `5軸スコアが不足しています: ${q.id}/${axisKey}` };
          }
        }
      }
    }
  }

  return { valid: true };
}

/**
 * 公開期間（publishStart / publishEnd）を考慮して現在表示可能なテスト一覧を返す
 */
function filterPublishedTests(tests, nowMs = Date.now()) {
  const filtered = tests.filter((t) => {
    if (t.publishStart) {
      const start = Date.parse(t.publishStart);
      if (!Number.isNaN(start) && nowMs < start) return false;
    }
    if (t.publishEnd) {
      const end = Date.parse(t.publishEnd);
      if (!Number.isNaN(end) && nowMs > end) return false;
    }
    return true;
  });
  return filtered.length > 0 ? filtered : tests;
}

/**
 * 起動時初期化：キャッシュがあれば即座に復元（0ms起動・オフライン安全）
 */
export function initContentStore() {
  try {
    const lastCheckRaw = localStorage.getItem(LAST_CHECK_KEY);
    if (lastCheckRaw) {
      contentMeta.lastCheckedAt = Number(lastCheckRaw) || null;
    }

    const raw = localStorage.getItem(CONTENT_CACHE_KEY);
    if (!raw) return contentMeta;
    const cached = JSON.parse(raw);

    // 内蔵版の方が新しい場合は古いキャッシュを破棄して内蔵版を優先
    if (compareSemver(cached.contentVersion, APP_CONFIG.bundledContentVersion) < 0) {
      localStorage.removeItem(CONTENT_CACHE_KEY);
      return contentMeta;
    }

    const check = validateContentPayload(cached);
    if (!check.valid) {
      localStorage.removeItem(CONTENT_CACHE_KEY);
      return contentMeta;
    }

    activeTests = cached.tests;
    contentMeta = {
      ...contentMeta,
      contentVersion: cached.contentVersion || APP_CONFIG.bundledContentVersion,
      updatedAt: cached.updatedAt || null,
      changelog: cached.changelog || 'キャッシュ済み最新データ',
      source: 'cached',
      newThemeIds: Array.isArray(cached.newThemeIds) ? cached.newThemeIds : [],
    };
  } catch {
    activeTests = BUNDLED_TESTS;
  }
  return contentMeta;
}

export function getActiveTests() {
  return filterPublishedTests(activeTests);
}

export function getActiveTestById(id) {
  return (
    activeTests.find((t) => t.id === id) ||
    BUNDLED_TESTS.find((t) => t.id === id) ||
    null
  );
}

export function getContentMeta() {
  return { ...contentMeta };
}

export function clearNewThemeBadge(testId) {
  if (!contentMeta.newThemeIds.includes(testId)) return;
  contentMeta.newThemeIds = contentMeta.newThemeIds.filter((id) => id !== testId);
  try {
    const raw = localStorage.getItem(CONTENT_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      parsed.newThemeIds = contentMeta.newThemeIds;
      localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore
  }
}

export function resetContentCache() {
  try {
    localStorage.removeItem(CONTENT_CACHE_KEY);
    localStorage.removeItem(LAST_CHECK_KEY);
  } catch {
    // ignore
  }
  activeTests = BUNDLED_TESTS;
  contentMeta = {
    contentVersion: APP_CONFIG.bundledContentVersion,
    updatedAt: null,
    changelog: 'アプリ内蔵データ（初期状態）',
    source: 'bundled',
    lastCheckedAt: null,
    newThemeIds: [],
  };
  return getContentMeta();
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * リモートサーバーから最新の manifest.json / tests.json を確認・自動更新する
 */
export async function syncRemoteContent({ force = false } = {}) {
  const manifestUrl = APP_CONFIG.manifestUrl;
  const isFileProtocol = typeof location !== 'undefined' && location.protocol === 'file:';
  const isRemoteHttp = /^https?:\/\//i.test(manifestUrl);

  // file:// 直開きかつ相対パスの場合はfetch不可のため安全にスキップ
  if (isFileProtocol && !isRemoteHttp) {
    return { updated: false, reason: 'standalone-offline', meta: getContentMeta() };
  }

  const now = Date.now();
  if (!force && contentMeta.lastCheckedAt && now - contentMeta.lastCheckedAt < APP_CONFIG.autoCheckIntervalMs) {
    return { updated: false, reason: 'throttled', meta: getContentMeta() };
  }

  try {
    const manifest = await fetchJsonWithTimeout(manifestUrl, APP_CONFIG.fetchTimeoutMs);
    contentMeta.lastCheckedAt = now;
    try {
      localStorage.setItem(LAST_CHECK_KEY, String(now));
    } catch {
      // ignore
    }

    if (!manifest || manifest.schemaVersion !== APP_CONFIG.schemaVersion || !manifest.contentVersion) {
      return { updated: false, reason: 'invalid-manifest', meta: getContentMeta() };
    }

    const cmp = compareSemver(manifest.contentVersion, contentMeta.contentVersion);
    const shouldFetch = cmp > 0 || (force && manifest.updatedAt && manifest.updatedAt !== contentMeta.updatedAt);

    if (!shouldFetch) {
      return { updated: false, reason: 'up-to-date', meta: getContentMeta() };
    }

    const baseHref = isRemoteHttp ? manifestUrl : new URL(manifestUrl, location.href).href;
    const resolvedTestsUrl = new URL(manifest.testsUrl || './tests.json', baseHref).href;

    const payload = await fetchJsonWithTimeout(resolvedTestsUrl, APP_CONFIG.fetchTimeoutMs);
    const check = validateContentPayload(payload);
    if (!check.valid) {
      console.warn('[ContentSync] 取得データの検証に失敗したため既存データを維持します:', check.error);
      return { updated: false, reason: 'validation-failed', error: check.error, meta: getContentMeta() };
    }

    const prevIds = new Set(activeTests.map((t) => t.id));
    const addedIds = payload.tests.map((t) => t.id).filter((id) => !prevIds.has(id));

    activeTests = payload.tests;
    contentMeta = {
      contentVersion: manifest.contentVersion,
      updatedAt: manifest.updatedAt || payload.updatedAt || new Date(now).toISOString(),
      changelog: manifest.changelog || '最新の診断データに更新されました',
      source: 'remote',
      lastCheckedAt: now,
      newThemeIds: addedIds,
    };

    try {
      localStorage.setItem(
        CONTENT_CACHE_KEY,
        JSON.stringify({
          schemaVersion: payload.schemaVersion,
          contentVersion: contentMeta.contentVersion,
          updatedAt: contentMeta.updatedAt,
          changelog: contentMeta.changelog,
          newThemeIds: addedIds,
          tests: payload.tests,
        })
      );
    } catch {
      // ストレージ容量超過時はメモリ内データのみで継続動作
    }

    return { updated: true, reason: 'updated', addedIds, meta: getContentMeta() };
  } catch (err) {
    return {
      updated: false,
      reason: 'network-error',
      error: err?.message || '通信エラー',
      meta: getContentMeta(),
    };
  }
}
