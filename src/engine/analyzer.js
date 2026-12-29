import { AXIS_META } from '../data/tests.js';
import { getActiveTests } from './contentSync.js';

/**
 * 1回の診断回答から結果と5軸スコア・迷い分析レポートを算出する
 * @param {object} test - PSYCH_TESTS の要素
 * @param {Array<{questionId: string, optionIndex: number, elapsedMs: number}>} answers
 */
export function analyzeTestSession(test, answers) {
  const typeScores = {};
  Object.keys(test.results).forEach((key) => {
    typeScores[key] = 0;
  });

  const axisTotals = {
    logic: 0,
    instinct: 0,
    guard: 0,
    desire: 0,
    empathy: 0,
  };

  let totalTimeMs = 0;
  let longestAnswer = null;
  let fastestAnswer = null;

  answers.forEach((ans, idx) => {
    const q = test.questions[idx];
    if (!q) return;
    const opt = q.options[ans.optionIndex];
    if (!opt) return;

    Object.entries(opt.scores || {}).forEach(([typeKey, pts]) => {
      if (typeScores[typeKey] !== undefined) {
        typeScores[typeKey] += pts;
      }
    });

    Object.entries(opt.axes || {}).forEach(([axisKey, val]) => {
      if (axisTotals[axisKey] !== undefined) {
        axisTotals[axisKey] += val;
      }
    });

    const clampedMs = Math.max(300, Math.min(ans.elapsedMs || 2500, 60000));
    totalTimeMs += clampedMs;

    if (!longestAnswer || clampedMs > longestAnswer.elapsedMs) {
      longestAnswer = {
        questionNumber: idx + 1,
        question: q,
        elapsedMs: clampedMs,
      };
    }
    if (!fastestAnswer || clampedMs < fastestAnswer.elapsedMs) {
      fastestAnswer = {
        questionNumber: idx + 1,
        question: q,
        elapsedMs: clampedMs,
      };
    }
  });

  // 最高スコアのタイプを決定（同点時は後半の深層質問の傾向を優先）
  let bestTypeKey = Object.keys(test.results)[0];
  let bestScore = -1;
  Object.entries(typeScores).forEach(([key, score]) => {
    if (score > bestScore) {
      bestScore = score;
      bestTypeKey = key;
    }
  });

  // 5軸を 28〜98 の見栄えのよいスコアに正規化
  const maxPossibleAxis = test.questions.length * 25;
  const axes = {};
  AXIS_META.forEach(({ key }) => {
    const rawRatio = axisTotals[key] / maxPossibleAxis;
    axes[key] = Math.round(Math.min(98, Math.max(24, 22 + rawRatio * 82)));
  });

  // 迷い時間（ためらい）解析
  const avgSec = totalTimeMs / Math.max(1, answers.length) / 1000;
  const longestSec = longestAnswer ? longestAnswer.elapsedMs / 1000 : avgSec;
  const hesitationRatio = longestSec / Math.max(0.8, avgSec);

  let decisionStyle = '直感スナイパー型';
  let decisionSummary =
    '迷わず即断する回答リズム。普段から直感を信じている一方で、深く考える前に防衛反応が出やすい傾向があります。';

  if (avgSec >= 6.0) {
    decisionStyle = '慎重深層ダイバー型';
    decisionSummary =
      '一問一問を丁寧に吟味する回答リズム。自分の本音と建前の間で、わずかな違和感も逃さない誠実さと警戒心が表れています。';
  } else if (avgSec >= 3.2) {
    decisionStyle = 'バランス観測型';
    decisionSummary =
      '直感と理性のバランスが取れた回答ペース。普段は冷静に振る舞いつつ、核心に触れる質問ではわずかに心が揺れるタイプです。';
  }

  // 最も迷った質問に対する「見透かし」コメント
  const hesitationMessage =
    longestAnswer && hesitationRatio >= 1.25
      ? `第${longestAnswer.questionNumber}問の回答に ${longestSec.toFixed(1)} 秒（最長）かかっています。${longestAnswer.question.hesitationInsight}`
      : `全体を通して平均 ${avgSec.toFixed(1)} 秒と淀みない回答でした。その中でも第${longestAnswer ? longestAnswer.questionNumber : 1}問に最も意識が向いており、${longestAnswer ? longestAnswer.question.hesitationInsight : '無意識の防衛反応がわずかに記録されています。'}`;

  // シンクロ率（タイプへの集中度 + 回答の一貫性から算出: 81〜98%）
  const totalTypePoints = Object.values(typeScores).reduce((a, b) => a + b, 0) || 1;
  const dominance = bestScore / totalTypePoints;
  const syncRate = Math.min(98, Math.max(81, Math.round(74 + dominance * 36)));

  // 裏の二面性指数（防衛 + 渇望 の高さから算出）
  const gapIndex = Math.min(99, Math.max(42, Math.round(axes.guard * 0.55 + axes.desire * 0.45)));

  const resultMeta = test.results[bestTypeKey];

  return {
    id: `${test.id}-${Date.now()}`,
    timestamp: Date.now(),
    testId: test.id,
    testCode: test.code,
    testTitle: test.title,
    resultKey: bestTypeKey,
    result: resultMeta,
    axes,
    syncRate,
    gapIndex,
    timing: {
      avgSec: Number(avgSec.toFixed(1)),
      longestSec: Number(longestSec.toFixed(1)),
      longestQuestionNumber: longestAnswer ? longestAnswer.questionNumber : 1,
      fastestQuestionNumber: fastestAnswer ? fastestAnswer.questionNumber : 1,
      decisionStyle,
      decisionSummary,
      hesitationMessage,
    },
  };
}

/**
 * 複数テーマの診断履歴から「総合心理カルテ」を生成する
 * @param {Array<object>} history
 */
export function buildMasterProfile(history, testsList = getActiveTests()) {
  const latestByTest = {};
  history.forEach((item) => {
    if (!latestByTest[item.testId]) {
      latestByTest[item.testId] = item;
    }
  });

  const activeIds = new Set(testsList.map((t) => t.id));
  const completedTests = Object.values(latestByTest);
  const completedActiveCount = completedTests.filter((entry) => activeIds.has(entry.testId)).length;
  const completedCount = completedTests.length;
  const totalCount = Math.max(1, testsList.length);
  const unlockPercent = Math.min(100, Math.round((completedActiveCount / totalCount) * 100));

  if (completedCount === 0) {
    return {
      completedCount: 0,
      totalCount,
      unlockPercent: 0,
      latestByTest,
      axes: { logic: 50, instinct: 50, guard: 50, desire: 50, empathy: 50 },
      archetype: null,
      avgSyncRate: 0,
      avgGapIndex: 0,
      dominantAxis: null,
      shadowAxis: null,
    };
  }

  const axes = { logic: 0, instinct: 0, guard: 0, desire: 0, empathy: 0 };
  let sumSync = 0;
  let sumGap = 0;

  completedTests.forEach((entry) => {
    AXIS_META.forEach(({ key }) => {
      axes[key] += entry.axes[key] || 50;
    });
    sumSync += entry.syncRate || 88;
    sumGap += entry.gapIndex || 65;
  });

  AXIS_META.forEach(({ key }) => {
    axes[key] = Math.round(axes[key] / completedCount);
  });

  const sortedAxes = [...AXIS_META].sort((a, b) => axes[b.key] - axes[a.key]);
  const dominantAxis = sortedAxes[0];
  const shadowAxis = sortedAxes[sortedAxes.length - 1];

  const archetypeMap = {
    logic: {
      code: 'CORE-α',
      name: '深淵の戦略観測者',
      accent: '#00f0ff',
      summary:
        '高い理性と観察眼で周囲の構造を見抜く知性派。感情に流されない強さの裏で、「計算抜きで信じられるもの」を誰よりも静かに求めています。',
    },
    instinct: {
      code: 'CORE-β',
      name: '覚醒する境界破壊者',
      accent: '#ff2e88',
      summary:
        '鋭い直感と抑えきれないエネルギーを秘めた開拓者。日常の退屈や建前を飛び越える力があり、本音でぶつかれる瞬間に最も美しく輝きます。',
    },
    guard: {
      code: 'CORE-γ',
      name: '鉄壁の仮面守護者',
      accent: '#a855f7',
      summary:
        '繊細な心を守るために、高度で美しい仮面を幾重にも纏う防衛の達人。本当に心を許した相手だけに見せる素顔は、誰よりも誠実で温かいものです。',
    },
    desire: {
      code: 'CORE-δ',
      name: '深紅の渇望シーカー',
      accent: '#f59e0b',
      summary:
        '心の奥に強い情熱と理想を燃やし続ける渇望の体現者。妥協を嫌い、「唯一無二の価値や愛」を追い求めるその熱量が、あなたの人生を劇的に動かします。',
    },
    empathy: {
      code: 'CORE-ε',
      name: '共鳴する硝子の聖域',
      accent: '#10b981',
      summary:
        '人の微細な感情の揺れまで感じ取る、並外れた共感力の持ち主。周囲を癒やす才能がある一方で、自分の心の境界線を守ることが人生の鍵になります。',
    },
  };

  return {
    completedCount: completedActiveCount,
    totalCount,
    unlockPercent,
    latestByTest,
    axes,
    archetype: archetypeMap[dominantAxis.key],
    avgSyncRate: Math.round(sumSync / completedCount),
    avgGapIndex: Math.round(sumGap / completedCount),
    dominantAxis,
    shadowAxis,
  };
}
