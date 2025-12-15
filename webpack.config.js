const path = require('path');

module.exports = {
  // 'production'モードは、コードを最適化・圧縮してくれます
  mode: 'production',
  // Node.js環境で実行されるコードをバンドルすることを示します
  target: 'node',
  // バンドルのエントリーポイント（起点）
  entry: './index.js',
  // バンドル後の出力設定
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
  },
};