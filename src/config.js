// 配信・自動更新に関する設定
// Google Play（Capacitor / TWA）でリモート配信する場合は、
// manifestUrl を公開サーバーのHTTPS URL（例: 'https://<user>.github.io/<repo>/content/manifest.json'）に変更してください。

export const APP_CONFIG = {
  schemaVersion: 1,
  bundledContentVersion: '1.0.0',
  manifestUrl: './content/manifest.json',
  // バックグラウンド自動チェックの最小間隔（6時間）
  autoCheckIntervalMs: 6 * 60 * 60 * 1000,
  // リモート取得タイムアウト（8秒）
  fetchTimeoutMs: 8000,
};
