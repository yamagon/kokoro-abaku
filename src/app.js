import { analyzeTestSession, buildMasterProfile } from './engine/analyzer.js';
import { sound } from './engine/audio.js';
import {
  clearNewThemeBadge,
  getActiveTestById,
  getActiveTests,
  getContentMeta,
  initContentStore,
  resetContentCache,
  syncRemoteContent,
} from './engine/contentSync.js';
import {
  clearHistory,
  deleteHistoryItem,
  loadHistory,
  loadSettings,
  saveResult,
  saveSettings,
} from './engine/storage.js';
import { initParticleBackground } from './ui/particles.js';
import { renderRadarChartSVG } from './ui/radar.js';
import { exportResultCardImage } from './ui/shareCard.js';

// アプリ状態
const state = {
  route: 'home', // 'home' | 'quiz' | 'scanning' | 'result' | 'profile' | 'history'
  history: loadHistory(),
  settings: loadSettings(),
  activeTest: null,
  questionIndex: 0,
  answers: [],
  questionShownAt: 0,
  currentRecord: null,
  deferredInstallPrompt: null,
  isTransitioning: false,
  updateBanner: null,
};

// DOM参照
const mainView = document.getElementById('main-view');
const bottomNav = document.getElementById('bottom-nav');
const profileBadge = document.getElementById('profile-badge');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const soundIcon = document.getElementById('sound-icon');
const infoBtn = document.getElementById('info-btn');
const brandHomeBtn = document.getElementById('brand-home-btn');
const splashScreen = document.getElementById('splash-screen');
const toastEl = document.getElementById('toast');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');

let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2400);
}

function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function syncSoundUI() {
  sound.setEnabled(state.settings.soundEnabled);
  soundIcon.textContent = state.settings.soundEnabled ? '🔊' : '🔇';
  soundToggleBtn.classList.toggle('active', state.settings.soundEnabled);
}

function syncNavUI() {
  const hideNav = state.route === 'quiz' || state.route === 'scanning';
  bottomNav.classList.toggle('hidden', hideNav);

  const navTarget = state.route === 'result' ? 'home' : state.route;
  bottomNav.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === navTarget);
  });

  const master = buildMasterProfile(state.history);
  if (master.completedCount > 0) {
    profileBadge.hidden = false;
    profileBadge.textContent = `${master.completedCount}/${master.totalCount}`;
  } else {
    profileBadge.hidden = true;
  }
}

function navigate(route, options = {}) {
  state.route = route;
  if (options.record) {
    state.currentRecord = options.record;
  }
  syncNavUI();
  render();
  mainView.scrollTo({ top: 0, behavior: 'instant' });
}

function startTest(testId) {
  const test = getActiveTestById(testId);
  if (!test) return;
  sound.playTap();
  clearNewThemeBadge(testId);
  state.activeTest = test;
  state.questionIndex = 0;
  state.answers = [];
  state.questionShownAt = performance.now();
  state.isTransitioning = false;
  navigate('quiz');
}

function render() {
  switch (state.route) {
    case 'home':
      renderHome();
      break;
    case 'quiz':
      renderQuiz();
      break;
    case 'scanning':
      renderScanning();
      break;
    case 'result':
      renderResult();
      break;
    case 'profile':
      renderProfile();
      break;
    case 'history':
      renderHistory();
      break;
    default:
      renderHome();
  }
}

// =========================================================================
// 1. ホーム画面
// =========================================================================
function renderHome() {
  const activeTests = getActiveTests();
  const master = buildMasterProfile(state.history, activeTests);
  const meta = getContentMeta();

  const updateBannerHtml = state.updateBanner
    ? `<div class="update-banner" role="status">
         <div class="update-banner-text">
           <strong>✨ 最新データ v${escapeHTML(state.updateBanner.version)} に自動更新されました</strong>
           <span>${escapeHTML(state.updateBanner.changelog)}</span>
         </div>
         <button type="button" class="update-banner-close" id="dismiss-update-banner" aria-label="閉じる">✕</button>
       </div>`
    : '';

  const cardsHtml = activeTests.map((test) => {
    const prev = master.latestByTest[test.id];
    const isFresh = meta.newThemeIds.includes(test.id);
    const dangerDots = Array.from({ length: 5 }, (_, i) =>
      `<span class="danger-dot ${i < test.dangerLevel ? 'on' : ''}"></span>`
    ).join('');

    return `
      <button
        type="button"
        class="test-card"
        data-start-test="${test.id}"
        style="--card-accent: ${test.accent}"
      >
        <div class="test-card-top">
          <div>
            <div class="test-code-row">
              <span class="test-code">${test.code} // ${escapeHTML(test.category)}</span>
              ${isFresh ? '<span class="test-status-pill fresh">NEW</span>' : ''}
              <span class="test-status-pill ${prev ? 'done' : 'new'}">
                ${prev ? '解析済み' : '未解析'}
              </span>
            </div>
            <h3 class="test-title">${escapeHTML(test.title)}</h3>
          </div>
          <div class="test-emoji" aria-hidden="true">${test.icon}</div>
        </div>
        <p class="test-subtitle">${escapeHTML(test.subtitle)}</p>
        <div class="test-meta-row">
          <span>全${test.questionCount}問 ・ ${test.duration}</span>
          <span>深層危険度 <span class="danger-dots" aria-label="危険度${test.dangerLevel}/5">${dangerDots}</span></span>
        </div>
        ${
          prev
            ? `<div class="test-prev-result">
                 <span>前回の判定：<strong>${escapeHTML(prev.result.title)}</strong></span>
                 <span>シンクロ ${prev.syncRate}%</span>
               </div>`
            : ''
        }
      </button>
    `;
  }).join('');

  mainView.innerHTML = `
    <div class="view-fade">
      ${updateBannerHtml}
      <section class="hero-card">
        <div class="hero-badge">
          <span class="live-dot"></span>
          <span>PSYCHOLOGICAL SCAN READY // v${escapeHTML(meta.contentVersion)}</span>
        </div>
        <h1 class="hero-title">言葉の奥の「本性」を、<br />今ここで暴く。</h1>
        <p class="hero-desc">
          選択の内容だけでなく、あなたが答えを選ぶまでの<strong>わずかな「迷い」</strong>まで密かに計測。${activeTests.length}つのテーマから、隠された裏の顔をスキャンします。
        </p>
        <div class="hero-meter-row">
          <div class="hero-meter-info">
            <div class="hero-meter-label">
              <span>総合心理カルテ解除率</span>
              <strong>${master.unlockPercent}% (${master.completedCount}/${master.totalCount})</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${master.unlockPercent}%"></div>
            </div>
          </div>
        </div>
      </section>

      <div class="section-heading">
        <h2>スキャンテーマを選択</h2>
        <span>${activeTests.length} PROTOCOLS</span>
      </div>

      <div class="test-list">
        ${cardsHtml}
      </div>
    </div>
  `;

  const dismissBannerBtn = document.getElementById('dismiss-update-banner');
  if (dismissBannerBtn) {
    dismissBannerBtn.addEventListener('click', () => {
      state.updateBanner = null;
      renderHome();
    });
  }

  mainView.querySelectorAll('[data-start-test]').forEach((btn) => {
    btn.addEventListener('click', () => startTest(btn.dataset.startTest));
  });
}

// =========================================================================
// 2. 質問スキャン画面
// =========================================================================
function renderQuiz() {
  const test = state.activeTest;
  if (!test) {
    navigate('home');
    return;
  }

  const q = test.questions[state.questionIndex];
  const total = test.questions.length;
  const progress = Math.round(((state.questionIndex + 1) / total) * 100);
  const keys = ['A', 'B', 'C', 'D'];

  state.questionShownAt = performance.now();

  mainView.innerHTML = `
    <div class="view-fade">
      <div class="quiz-header">
        <button type="button" class="ghost-btn" id="quiz-back-btn">
          ${state.questionIndex === 0 ? '✕ 中断' : '← 前の質問'}
        </button>
        <span class="quiz-counter">Q.${state.questionIndex + 1} / ${total}</span>
      </div>

      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: ${progress}%"></div>
      </div>

      <section class="question-box">
        <div class="question-kicker">
          <span>${test.code} // ${escapeHTML(test.title)}</span>
          <span class="pulse-tag"><span class="live-dot"></span>SCANNING</span>
        </div>
        <h2 class="question-text">${escapeHTML(q.prompt)}</h2>
      </section>

      <div class="options-stack">
        ${q.options
          .map(
            (opt, idx) => `
              <button type="button" class="option-btn" data-option-idx="${idx}">
                <span class="option-key">${keys[idx]}</span>
                <span>${escapeHTML(opt.label)}</span>
              </button>
            `
          )
          .join('')}
      </div>

      <p class="quiz-hint">考えすぎず、最初に心が反応した選択肢をタップしてください。</p>
    </div>
  `;

  document.getElementById('quiz-back-btn').addEventListener('click', () => {
    if (state.isTransitioning) return;
    sound.playTap();
    if (state.questionIndex === 0) {
      state.activeTest = null;
      navigate('home');
    } else {
      state.questionIndex -= 1;
      state.answers.pop();
      renderQuiz();
    }
  });

  mainView.querySelectorAll('[data-option-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.isTransitioning) return;
      state.isTransitioning = true;
      const optionIndex = Number(btn.dataset.optionIdx);
      const elapsedMs = Math.round(performance.now() - state.questionShownAt);

      btn.classList.add('selected');
      sound.playSelect();

      state.answers.push({
        questionId: q.id,
        optionIndex,
        elapsedMs,
      });

      setTimeout(() => {
        state.isTransitioning = false;
        if (state.questionIndex + 1 < total) {
          state.questionIndex += 1;
          renderQuiz();
          mainView.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const record = analyzeTestSession(test, state.answers);
          state.currentRecord = record;
          state.history = saveResult(record);
          navigate('scanning');
        }
      }, 220);
    });
  });
}

// =========================================================================
// 3. 深層スキャン解析演出画面
// =========================================================================
function renderScanning() {
  const record = state.currentRecord;
  if (!record) {
    navigate('home');
    return;
  }

  mainView.innerHTML = `
    <div class="scanning-view view-fade">
      <div class="scanner-orb">
        <div class="scanner-ring r1"></div>
        <div class="scanner-ring r2"></div>
        <div class="scanner-ring r3"></div>
        <div class="scanner-percent" id="scan-percent">0%</div>
      </div>
      <p class="scan-stage-title">DEEP PSYCHE DECODING</p>
      <p class="scan-message" id="scan-message">回答パターンを抽出しています…</p>
      <div class="scan-terminal" id="scan-terminal"></div>
    </div>
  `;

  const percentEl = document.getElementById('scan-percent');
  const messageEl = document.getElementById('scan-message');
  const terminalEl = document.getElementById('scan-terminal');

  const steps = [
    {
      pct: 22,
      msg: '表層の建前フィルターを解除中…',
      log: `> [SYS] ${record.testCode} 回答マトリクスを受信 ... <span class="ok">OK</span>`,
    },
    {
      pct: 51,
      msg: `第${record.timing.longestQuestionNumber}問のわずかな「迷い」を検出…`,
      log: `> [TIMING] 反応遅延 ${record.timing.longestSec}s を第${record.timing.longestQuestionNumber}問で捕捉 ... <span class="ok">LOCKED</span>`,
    },
    {
      pct: 79,
      msg: '無意識の5軸パラメータを照合中…',
      log: `> [PSYCHE] 二面性ギャップ指数 ${record.gapIndex} / シンクロ率 ${record.syncRate}% ... <span class="ok">MATCH</span>`,
    },
    {
      pct: 100,
      msg: 'あなたの深層プロファイルが開示されます。',
      log: `> [DECODE] アーキタイプ [${record.result.code}] 特定完了 ... <span class="ok">REVEAL</span>`,
    },
  ];

  let currentPct = 0;
  let targetPct = 22;

  const pctInterval = setInterval(() => {
    if (state.route !== 'scanning') {
      clearInterval(pctInterval);
      return;
    }
    if (currentPct < targetPct) {
      currentPct = Math.min(targetPct, currentPct + 2);
      if (percentEl) percentEl.textContent = `${currentPct}%`;
    }
  }, 35);

  steps.forEach((step, i) => {
    setTimeout(() => {
      if (state.route !== 'scanning') return;
      targetPct = step.pct;
      if (messageEl) messageEl.textContent = step.msg;
      if (terminalEl) {
        const line = document.createElement('div');
        line.className = 'scan-log-line';
        line.innerHTML = step.log;
        terminalEl.appendChild(line);
      }
      sound.playScanTick(i);
    }, 180 + i * 540);
  });

  setTimeout(() => {
    clearInterval(pctInterval);
    if (state.route !== 'scanning') return;
    sound.playReveal();
    navigate('result', { record });
  }, 2450);
}

// =========================================================================
// 4. 診断結果画面
// =========================================================================
function renderResult() {
  const record = state.currentRecord;
  if (!record) {
    navigate('home');
    return;
  }

  const res = record.result;
  const accent = res.accent || '#00f0ff';
  const nextTests = getActiveTests().filter((t) => t.id !== record.testId);
  const suggested = nextTests[0];

  mainView.innerHTML = `
    <div class="view-fade" style="--res-accent: ${accent}">
      <section class="result-hero">
        <div class="result-top-meta">
          <span class="result-code-chip">${escapeHTML(res.code)}</span>
          <span class="result-test-name">${escapeHTML(record.testTitle)}</span>
        </div>
        <h1 class="result-title">${escapeHTML(res.title)}</h1>
        <p class="result-subtitle">${escapeHTML(res.subtitle)}</p>

        <div class="metric-strip">
          <div class="metric-cell">
            <span class="m-label">深層シンクロ率</span>
            <span class="m-val">${record.syncRate}%</span>
          </div>
          <div class="metric-cell">
            <span class="m-label">裏の二面性</span>
            <span class="m-val">${record.gapIndex}</span>
          </div>
          <div class="metric-cell">
            <span class="m-label">平均回答</span>
            <span class="m-val">${record.timing.avgSec}s</span>
          </div>
        </div>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>表の仮面 vs 裏の本性</h2>
        <div class="duality-grid">
          <div class="face-box">
            <span class="face-label">SURFACE // 周囲に見せている顔</span>
            <p class="face-text">${escapeHTML(res.frontFace)}</p>
          </div>
          <div class="face-box back">
            <span class="face-label">SHADOW // あばかれた裏の顔</span>
            <p class="face-text">${escapeHTML(res.backFace)}</p>
          </div>
        </div>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>深層5軸パラメータ</h2>
        <div class="radar-wrap">
          ${renderRadarChartSVG(record.axes, accent, 274)}
        </div>
        <p class="body-copy">${escapeHTML(res.coreReveal)}</p>
      </section>

      <section class="panel-card highlight">
        <h2 class="panel-title"><span class="tag-dot"></span>ためらい検知レポート（行動解析）</h2>
        <span class="hesitation-badge">⚡ ${escapeHTML(record.timing.decisionStyle)}</span>
        <p class="body-copy" style="margin-bottom: 10px;">${escapeHTML(record.timing.hesitationMessage)}</p>
        <p class="body-copy" style="color: var(--text-muted); font-size: 12.5px;">${escapeHTML(record.timing.decisionSummary)}</p>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>あばかれた3つの真実</h2>
        <ul class="truth-list">
          ${res.truths
            .map(
              (t, i) => `
                <li>
                  <span class="truth-num">0${i + 1}</span>
                  <span>${escapeHTML(t)}</span>
                </li>
              `
            )
            .join('')}
        </ul>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>口にできない本当の本音</h2>
        <div class="quote-box">「${escapeHTML(res.hiddenDesire)}」</div>
        <div class="kv-pair">
          <h4>無意識にやりがちなクセ</h4>
          <p>${escapeHTML(res.shadowHabit)}</p>
        </div>
        <div class="kv-pair">
          <h4>心を預けられる相性タイプ</h4>
          <p>${escapeHTML(res.compatibleType)}</p>
        </div>
        <div class="kv-pair">
          <h4>あなたの心を削りやすい要注意タイプ</h4>
          <p>${escapeHTML(res.dangerType)}</p>
        </div>
        <div class="kv-pair">
          <h4>深層からの処方箋</h4>
          <p>${escapeHTML(res.secretAdvice)}</p>
        </div>
      </section>

      <div class="action-grid">
        <button type="button" class="btn btn-primary" id="save-card-btn">🖼️ 結果画像を保存</button>
        <button type="button" class="btn btn-secondary" id="share-text-btn">📤 結果をシェア</button>
        <button type="button" class="btn btn-secondary" id="retry-test-btn">↻ もう一度診断</button>
        <button type="button" class="btn btn-secondary" id="go-profile-btn">🧬 総合カルテを見る</button>
        ${
          suggested
            ? `<button type="button" class="btn btn-primary btn-full" id="next-test-btn">
                 次のスキャンへ：${escapeHTML(suggested.title)} →
               </button>`
            : ''
        }
      </div>
    </div>
  `;

  document.getElementById('save-card-btn').addEventListener('click', async () => {
    sound.playTap();
    try {
      await exportResultCardImage(record);
      showToast('診断結果カード（PNG）を保存しました！');
    } catch {
      showToast('画像保存に失敗しました');
    }
  });

  document.getElementById('share-text-btn').addEventListener('click', async () => {
    sound.playTap();
    const shareText = `【あなたの心をあばく】\n${record.testTitle}の結果は…\n『${res.title}』（シンクロ率 ${record.syncRate}% / 二面性指数 ${record.gapIndex}）\n\n裏の本性：${res.backFace}\n#あなたの心をあばく #深層心理スキャン`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'あなたの心をあばく — 診断結果',
          text: shareText,
        });
        return;
      } catch {
        // キャンセル時はフォールバックしない
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('シェア用テキストをコピーしました！');
    } catch {
      showToast('コピーに失敗しました');
    }
  });

  document.getElementById('retry-test-btn').addEventListener('click', () => {
    startTest(record.testId);
  });

  document.getElementById('go-profile-btn').addEventListener('click', () => {
    sound.playTap();
    navigate('profile');
  });

  const nextBtn = document.getElementById('next-test-btn');
  if (nextBtn && suggested) {
    nextBtn.addEventListener('click', () => startTest(suggested.id));
  }
}

// =========================================================================
// 5. 総合心理カルテ画面
// =========================================================================
function renderProfile() {
  const activeTests = getActiveTests();
  const master = buildMasterProfile(state.history, activeTests);

  if (master.completedCount === 0) {
    mainView.innerHTML = `
      <div class="view-fade">
        <div class="empty-state">
          <div class="empty-icon">🧬</div>
          <h3>総合心理カルテは未開放です</h3>
          <p>
            まずは1つ以上の深層心理スキャンを完了してください。<br />
            複数テーマを解析するほど、あなたの統合アーキタイプと深層パラメータの精度が高まります。
          </p>
          <button type="button" class="btn btn-primary" id="empty-go-home">スキャンを始める</button>
        </div>
      </div>
    `;
    document.getElementById('empty-go-home').addEventListener('click', () => {
      sound.playTap();
      navigate('home');
    });
    return;
  }

  const arch = master.archetype;

  const tilesHtml = activeTests.map((test) => {
    const rec = master.latestByTest[test.id];
    return `
      <button
        type="button"
        class="collection-tile ${rec ? 'unlocked' : ''}"
        style="--tile-accent: ${test.accent}"
        data-tile-test="${test.id}"
      >
        <div class="tile-top">
          <span>${test.icon} ${test.code}</span>
          <span style="color: ${rec ? test.accent : 'var(--text-muted)'}">${rec ? '解除済' : '未解除'}</span>
        </div>
        <p class="tile-title">${rec ? escapeHTML(rec.result.title) : '？？？'}</p>
        <p class="tile-sub">${escapeHTML(test.title)}</p>
      </button>
    `;
  }).join('');

  mainView.innerHTML = `
    <div class="view-fade" style="--res-accent: ${arch.accent}">
      <section class="result-hero">
        <div class="result-top-meta">
          <span class="result-code-chip">MASTER FILE // ${arch.code}</span>
          <span class="result-test-name">解除率 ${master.unlockPercent}%</span>
        </div>
        <h1 class="result-title">${escapeHTML(arch.name)}</h1>
        <p class="result-subtitle">INTEGRATED PSYCHE ARCHETYPE</p>

        <div class="metric-strip">
          <div class="metric-cell">
            <span class="m-label">平均シンクロ</span>
            <span class="m-val">${master.avgSyncRate}%</span>
          </div>
          <div class="metric-cell">
            <span class="m-label">二面性指数</span>
            <span class="m-val">${master.avgGapIndex}</span>
          </div>
          <div class="metric-cell">
            <span class="m-label">解析テーマ</span>
            <span class="m-val">${master.completedCount}/${master.totalCount}</span>
          </div>
        </div>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>統合深層パラメータ</h2>
        <div class="radar-wrap">
          ${renderRadarChartSVG(master.axes, arch.accent, 274)}
        </div>
        <p class="body-copy">${escapeHTML(arch.summary)}</p>
        <div class="kv-pair">
          <h4>最も強く表れている深層特性</h4>
          <p>${escapeHTML(master.dominantAxis.label)}（スコア ${master.axes[master.dominantAxis.key]}）</p>
        </div>
        <div class="kv-pair">
          <h4>普段抑え込みやすい潜伏特性</h4>
          <p>${escapeHTML(master.shadowAxis.label)}（スコア ${master.axes[master.shadowAxis.key]}）</p>
        </div>
      </section>

      <section class="panel-card">
        <h2 class="panel-title"><span class="tag-dot"></span>スキャン解除コレクション</h2>
        <div class="collection-grid">
          ${tilesHtml}
        </div>
      </section>
    </div>
  `;

  mainView.querySelectorAll('[data-tile-test]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const testId = tile.dataset.tileTest;
      const existing = master.latestByTest[testId];
      sound.playTap();
      if (existing) {
        navigate('result', { record: existing });
      } else {
        startTest(testId);
      }
    });
  });
}

// =========================================================================
// 6. 解析履歴画面
// =========================================================================
function renderHistory() {
  if (state.history.length === 0) {
    mainView.innerHTML = `
      <div class="view-fade">
        <div class="empty-state">
          <div class="empty-icon">🗂️</div>
          <h3>解析履歴はまだありません</h3>
          <p>診断を完了すると、この端末内に自動保存され、いつでも読み返したり結果カードを再出力できます。</p>
          <button type="button" class="btn btn-primary" id="hist-go-home">スキャン一覧へ</button>
        </div>
      </div>
    `;
    document.getElementById('hist-go-home').addEventListener('click', () => {
      sound.playTap();
      navigate('home');
    });
    return;
  }

  const itemsHtml = state.history
    .map(
      (item) => `
        <div class="history-item" data-open-history="${item.id}">
          <div class="history-left">
            <div class="history-meta">${formatDate(item.timestamp)} ・ ${escapeHTML(item.testTitle)}</div>
            <h3 class="history-title" style="color: ${item.result.accent || '#fff'}">${escapeHTML(item.result.title)}</h3>
            <p class="history-sub">シンクロ ${item.syncRate}% ・ 二面性 ${item.gapIndex} ・ 平均 ${item.timing.avgSec}s</p>
          </div>
          <button type="button" class="history-del" data-del-history="${item.id}" aria-label="この履歴を削除">✕</button>
        </div>
      `
    )
    .join('');

  mainView.innerHTML = `
    <div class="view-fade">
      <div class="section-heading" style="margin-top: 4px;">
        <h2>過去の解析ログ（${state.history.length}件）</h2>
        <span>LOCAL ARCHIVE</span>
      </div>
      <div class="history-list">
        ${itemsHtml}
      </div>
      <div class="action-grid" style="margin-top: 20px;">
        <button type="button" class="btn btn-danger btn-full" id="clear-all-history">すべての履歴を消去する</button>
      </div>
    </div>
  `;

  mainView.querySelectorAll('[data-open-history]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-del-history]')) return;
      const target = state.history.find((h) => h.id === el.dataset.openHistory);
      if (target) {
        sound.playTap();
        navigate('result', { record: target });
      }
    });
  });

  mainView.querySelectorAll('[data-del-history]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playTap();
      state.history = deleteHistoryItem(btn.dataset.delHistory);
      syncNavUI();
      renderHistory();
      showToast('履歴を1件削除しました');
    });
  });

  document.getElementById('clear-all-history').addEventListener('click', () => {
    if (!confirm('保存されているすべての診断履歴と総合カルテを消去しますか？')) return;
    sound.playTap();
    state.history = clearHistory();
    syncNavUI();
    renderHistory();
    showToast('すべての履歴を消去しました');
  });
}

// =========================================================================
// モーダル（アプリ情報・PWAインストール）
// =========================================================================
function openInfoModal() {
  sound.playTap();
  const meta = getContentMeta();
  const sourceLabel =
    meta.source === 'remote'
      ? 'リモート最新データ'
      : meta.source === 'cached'
        ? '端末キャッシュ（自動同期済み）'
        : 'アプリ内蔵データ';

  modalTitle.textContent = 'あなたの心をあばく について';
  modalBody.innerHTML = `
    <p>
      <strong>「あなたの心をあばく — DEEP PSYCHE SCAN」</strong>は、選択式の投影心理テストと「回答までのわずかな迷い時間」を組み合わせて、普段隠している裏の顔や本音を浮かび上がらせるスマホ向けWebアプリ（PWA）です。
    </p>
    <h3>診断データの自動更新ステータス</h3>
    <div class="sync-status-box">
      <div class="sync-row"><span>データ版数</span><strong>v${escapeHTML(meta.contentVersion)}</strong></div>
      <div class="sync-row"><span>読み込み元</span><strong>${escapeHTML(sourceLabel)}</strong></div>
      <div class="sync-row"><span>最終確認</span><strong>${meta.lastCheckedAt ? formatDate(meta.lastCheckedAt) : '未確認'}</strong></div>
      <p class="sync-changelog">${escapeHTML(meta.changelog || '')}</p>
      <div class="sync-actions">
        <button type="button" class="btn btn-primary" id="manual-sync-btn" style="flex:1;">🔄 最新データを確認</button>
        ${meta.source !== 'bundled' ? '<button type="button" class="btn btn-secondary" id="reset-cache-btn">↩ 初期版へ</button>' : ''}
      </div>
    </div>
    <h3>プライバシーとデータ保存</h3>
    <p>
      すべての診断計算と履歴保存はお使いの端末内（ブラウザのLocalStorage）だけで完結し、外部サーバーへ回答内容が送信されることはありません。
      <a href="./privacy-policy.html" target="_blank" rel="noopener" style="color: var(--neon-cyan);">プライバシーポリシー全文を見る</a>
    </p>
    <h3>スマホにアプリとして追加（PWA）</h3>
    <p>
      スマートフォンのブラウザメニューから「ホーム画面に追加」を選ぶと、フルスクリーンのネイティブアプリのように起動できます。
    </p>
    ${
      state.deferredInstallPrompt
        ? `<div style="margin-top:16px;"><button type="button" class="btn btn-primary" style="width:100%;" id="pwa-install-btn">📲 ホーム画面にインストール</button></div>`
        : ''
    }
    <p style="margin-top:14px; font-size:11.5px; color: var(--text-muted);">
      ※本アプリはエンターテインメント・自己理解を目的とした心理診断コンテンツであり、医学的・臨床的な診断を行うものではありません。
    </p>
  `;
  modalBackdrop.hidden = false;

  const manualSyncBtn = document.getElementById('manual-sync-btn');
  if (manualSyncBtn) {
    manualSyncBtn.addEventListener('click', async () => {
      sound.playTap();
      manualSyncBtn.disabled = true;
      manualSyncBtn.textContent = '確認中…';
      const res = await syncRemoteContent({ force: true });
      if (res.updated) {
        state.updateBanner = {
          version: res.meta.contentVersion,
          changelog: res.meta.changelog,
        };
        syncNavUI();
        if (state.route === 'home' || state.route === 'profile') render();
        showToast(`最新データ v${res.meta.contentVersion} に更新しました！`);
      } else if (res.reason === 'up-to-date') {
        showToast('すでに最新の診断データです');
      } else if (res.reason === 'standalone-offline') {
        showToast('オフライン単一HTML版のため内蔵データを使用中です');
      } else {
        showToast('更新サーバーへ接続できませんでした（内蔵データで動作中）');
      }
      openInfoModal();
    });
  }

  const resetCacheBtn = document.getElementById('reset-cache-btn');
  if (resetCacheBtn) {
    resetCacheBtn.addEventListener('click', () => {
      sound.playTap();
      resetContentCache();
      state.updateBanner = null;
      syncNavUI();
      if (state.route === 'home' || state.route === 'profile') render();
      showToast('アプリ内蔵の初期データに戻しました');
      openInfoModal();
    });
  }

  const installBtn = document.getElementById('pwa-install-btn');
  if (installBtn && state.deferredInstallPrompt) {
    installBtn.addEventListener('click', async () => {
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      modalBackdrop.hidden = true;
    });
  }
}

// =========================================================================
// 初期化
// =========================================================================
function bootstrap() {
  initContentStore();
  initParticleBackground(document.getElementById('bg-canvas'));
  syncSoundUI();
  syncNavUI();
  render();

  // バックグラウンドで最新の診断データを自動確認（Stale-While-Revalidate）
  syncRemoteContent().then((res) => {
    if (!res.updated) return;
    state.updateBanner = {
      version: res.meta.contentVersion,
      changelog: res.meta.changelog,
    };
    syncNavUI();
    if (state.route === 'home' || state.route === 'profile') {
      render();
    }
    showToast(`新しい診断データ v${res.meta.contentVersion} を取得しました`);
  });

  // スプラッシュ終了
  const dismissSplash = () => splashScreen.classList.add('hide');
  setTimeout(dismissSplash, 1150);
  splashScreen.addEventListener('click', dismissSplash, { once: true });

  // ヘッダー・ナビゲーションイベント
  brandHomeBtn.addEventListener('click', () => {
    sound.playTap();
    navigate('home');
  });

  soundToggleBtn.addEventListener('click', () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveSettings(state.settings);
    syncSoundUI();
    if (state.settings.soundEnabled) {
      sound.playSelect();
      showToast('効果音を ON にしました');
    } else {
      showToast('効果音を OFF にしました');
    }
  });

  infoBtn.addEventListener('click', openInfoModal);
  modalClose.addEventListener('click', () => {
    sound.playTap();
    modalBackdrop.hidden = true;
  });
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) modalBackdrop.hidden = true;
  });

  bottomNav.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.route;
      if (!target || target === state.route) return;
      sound.playTap();
      navigate(target);
    });
  });

  // PWAインストールイベント捕捉
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
  });

  // Service Worker 登録
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

bootstrap();
