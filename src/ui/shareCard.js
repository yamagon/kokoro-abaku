import { AXIS_META } from '../data/tests.js';

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const chars = Array.from(text);
  let line = '';
  let lineCount = 0;
  let currentY = y;

  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line.slice(0, -1)}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = chars[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 診断結果をSNSシェア用の高解像度PNG画像として生成・ダウンロードする
 * @param {object} record
 */
export async function exportResultCardImage(record) {
  const W = 900;
  const H = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const accent = record.result.accent || '#00f0ff';

  // 背景グラデーション
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090716');
  bg.addColorStop(0.5, '#120b24');
  bg.addColorStop(1, '#05040b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // ネオンオーブ装飾
  const orb1 = ctx.createRadialGradient(170, 210, 10, 170, 210, 320);
  orb1.addColorStop(0, `${accent}44`);
  orb1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  const orb2 = ctx.createRadialGradient(740, 1020, 10, 740, 1020, 340);
  orb2.addColorStop(0, 'rgba(168,85,247,0.28)');
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);

  // 微細グリッド
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 45) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 45) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // 外枠
  roundRect(ctx, 38, 38, W - 76, H - 76, 36);
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // ヘッダーラベル
  ctx.fillStyle = accent;
  ctx.font = '700 22px "Orbitron", sans-serif';
  ctx.fillText(`DEEP PSYCHE SCAN // ${record.result.code}`, 76, 106);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "Noto Sans JP", sans-serif';
  ctx.fillText(record.testTitle, 76, 146);

  // シンクロ率バッジ
  roundRect(ctx, W - 266, 76, 190, 72, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "Noto Sans JP", sans-serif';
  ctx.fillText('深層シンクロ率', W - 236, 102);
  ctx.fillStyle = accent;
  ctx.font = '900 30px "Orbitron", sans-serif';
  ctx.fillText(`${record.syncRate}%`, W - 224, 136);

  // 称号タイトル
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 50px "Noto Sans JP", sans-serif';
  const titleNextY = wrapText(ctx, record.result.title, 76, 232, W - 152, 62, 2);

  ctx.fillStyle = accent;
  ctx.font = '700 20px "Orbitron", sans-serif';
  ctx.fillText(record.result.subtitle, 76, titleNextY + 6);

  // 表と裏の顔ボックス
  const faceTop = titleNextY + 42;
  roundRect(ctx, 72, faceTop, W - 144, 152, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 18px "Noto Sans JP", sans-serif';
  ctx.fillText('表の仮面（周囲からの印象）', 100, faceTop + 38);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 22px "Noto Sans JP", sans-serif';
  wrapText(ctx, record.result.frontFace, 100, faceTop + 74, W - 200, 32, 2);

  const backTop = faceTop + 174;
  roundRect(ctx, 72, backTop, W - 144, 166, 24);
  ctx.fillStyle = `${accent}16`;
  ctx.fill();
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '700 18px "Noto Sans JP", sans-serif';
  ctx.fillText('裏の本性（あばかれた深層）', 100, backTop + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 23px "Noto Sans JP", sans-serif';
  wrapText(ctx, record.result.backFace, 100, backTop + 76, W - 200, 34, 2);

  // 5軸バー
  const barStartY = backTop + 216;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 20px "Noto Sans JP", sans-serif';
  ctx.fillText('深層パラメータ解析', 76, barStartY);

  AXIS_META.forEach((axis, i) => {
    const y = barStartY + 46 + i * 54;
    const val = record.axes[axis.key] || 50;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 20px "Noto Sans JP", sans-serif';
    ctx.fillText(axis.label, 76, y);

    ctx.fillStyle = accent;
    ctx.font = '700 20px "Orbitron", sans-serif';
    ctx.fillText(`${val}`, W - 122, y);

    roundRect(ctx, 232, y - 16, W - 380, 16, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();

    roundRect(ctx, 232, y - 16, ((W - 380) * val) / 100, 16, 8);
    const barGrad = ctx.createLinearGradient(232, 0, W - 148, 0);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(1, '#a855f7');
    ctx.fillStyle = barGrad;
    ctx.fill();
  });

  // 隠された本音
  const quoteY = barStartY + 340;
  roundRect(ctx, 72, quoteY, W - 144, 154, 22);
  ctx.fillStyle = 'rgba(15, 10, 30, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 46, 136, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#ff2e88';
  ctx.font = '700 18px "Noto Sans JP", sans-serif';
  ctx.fillText('口にできない本当の本音', 100, quoteY + 38);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 22px "Noto Sans JP", sans-serif';
  wrapText(ctx, `「${record.result.hiddenDesire}」`, 100, quoteY + 78, W - 200, 34, 2);

  // フッター
  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px "Noto Sans JP", sans-serif';
  ctx.fillText('あなたの心をあばく — DEEP PSYCHE SCAN', 76, H - 72);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "Orbitron", sans-serif';
  ctx.fillText(`GAP INDEX: ${record.gapIndex}`, W - 266, H - 72);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG generation failed');

  const filename = `kokoro-abaku-${record.result.code.toLowerCase()}.png`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
