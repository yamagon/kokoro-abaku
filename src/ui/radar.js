import { AXIS_META } from '../data/tests.js';

/**
 * 5軸レーダーチャートのSVGマークアップを生成する
 * @param {Record<string, number>} axes
 * @param {string} accentColor
 * @param {number} size
 */
export function renderRadarChartSVG(axes, accentColor = '#00f0ff', size = 280) {
  const cx = size / 2;
  const cy = size / 2 + 4;
  const radius = size * 0.32;
  const count = AXIS_META.length;
  const uid = `radar-${Math.random().toString(36).slice(2, 8)}`;

  const pointAt = (index, ratio) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  // 同心五角形グリッド
  const rings = [0.25, 0.5, 0.75, 1].map((level) => {
    const pts = AXIS_META.map((_, i) => {
      const p = pointAt(i, level);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,${level === 1 ? '0.18' : '0.08'})" stroke-width="1" />`;
  });

  // 放射軸ライン
  const spokes = AXIS_META.map((_, i) => {
    const p = pointAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />`;
  });

  // データポリゴン
  const dataPoints = AXIS_META.map((axis, i) => {
    const val = Math.max(15, Math.min(100, axes[axis.key] || 50));
    return pointAt(i, val / 100);
  });
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // 頂点ドット
  const dots = dataPoints
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="${accentColor}" stroke="#06050d" stroke-width="1.8" />`
    )
    .join('');

  // 軸ラベル＋スコア
  const labels = AXIS_META.map((axis, i) => {
    const p = pointAt(i, 1.32);
    const val = Math.round(axes[axis.key] || 50);
    let anchor = 'middle';
    if (p.x < cx - 22) anchor = 'end';
    else if (p.x > cx + 22) anchor = 'start';

    const yAdjust = i === 0 ? -4 : p.y > cy + 20 ? 6 : 2;
    return `
      <text x="${p.x.toFixed(1)}" y="${(p.y + yAdjust).toFixed(1)}" text-anchor="${anchor}" fill="#cbd5e1" font-size="11" font-weight="600">${axis.short}</text>
      <text x="${p.x.toFixed(1)}" y="${(p.y + yAdjust + 13).toFixed(1)}" text-anchor="${anchor}" fill="${accentColor}" font-size="10.5" font-family="Orbitron, monospace" font-weight="700">${val}</text>
    `;
  }).join('');

  return `
    <svg class="radar-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="深層心理5軸レーダーチャート">
      <defs>
        <radialGradient id="${uid}-fill" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.48" />
          <stop offset="100%" stop-color="${accentColor}" stop-opacity="0.14" />
        </radialGradient>
        <filter id="${uid}-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      ${rings.join('')}
      ${spokes.join('')}
      <polygon
        class="radar-area"
        points="${polygonStr}"
        fill="url(#${uid}-fill)"
        stroke="${accentColor}"
        stroke-width="2.2"
        filter="url(#${uid}-glow)"
      />
      ${dots}
      ${labels}
    </svg>
  `;
}
