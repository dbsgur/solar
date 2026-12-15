const path = require('path');
const dotenv = require('dotenv');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { DefinePlugin } = require('webpack');
const resolve = require('./webpack.config.resolve');

// NOTE: .env -> process.env (이미 셸에 설정된 값이 우선)
dotenv.config({ path: path.resolve(__dirname, '.env') });

module.exports = (_env, argv = {}) => {
  const isProduction = argv.mode === 'production';
  // NOTE: 빈 값(API_HOST=)은 같은 origin(프록시 뒤)으로 요청한다는 뜻이라 기본값으로 바꾸지 않는다.
  const apiHost = process.env.API_HOST ?? 'http://localhost:4000';
  if (isProduction && process.env.API_HOST === undefined) {
    console.warn(
      '[webpack] API_HOST 가 설정되지 않아 production 번들이 http://localhost:4000 을 호출합니다.',
    );
  }
  return {
    resolve,
    entry: ['./src/global.css', './src/index.tsx'],
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: isProduction ? '[name].[contenthash].js' : '[name].js',
      publicPath: '/',
      clean: true,
    },
    performance: {
      // NOTE: React + MUI 기본 번들이 ~380KB 이므로 기본값(244KB) 대신 512KB 기준으로 경고한다.
      maxEntrypointSize: 512 * 1024,
      maxAssetSize: 512 * 1024,
    },
    // NOTE: production 은 .map 을 만들되 번들에서 참조하지 않는다. (배포하면 원본 소스가 공개됨 → 에러 리포팅 도구에만 업로드)
    devtool: isProduction ? 'hidden-source-map' : 'eval-cheap-module-source-map',
    module: {
      rules: [
        {
          test: /\.(ts|tsx)$/,
          exclude: /node_modules/,
          // NOTE: 타입 검사는 `yarn typecheck` (CI) 가 담당하므로 빌드는 트랜스파일만 한다.
          use: { loader: require.resolve('ts-loader'), options: { transpileOnly: true } },
        },
        {
          test: /\.css$/,
          use: ['style-loader', { loader: 'css-loader', options: { importLoaders: 1 } }],
        },
        {
          test: /\.(png|jpe?g|gif|svg|webp|ico)$/i,
          type: 'asset',
        },
      ],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: './src/index.html',
        favicon: './src/assets/favicon/example.ico',
      }),
      new DefinePlugin({
        __API_HOST__: JSON.stringify(apiHost),
        __COMMIT_HASH__: JSON.stringify(process.env.COMMIT_HASH || 'local'),
      }),
    ],
    devServer: {
      compress: true,
      port: Number(process.env.PORT) || 3000,
      // NOTE: webpack-dev-server 기본값으로 같은 네트워크에서도 접속된다. (Host 헤더 검사는 켜져 있음)
      //       이 PC 에서만 열려면 host: '127.0.0.1' 을 추가할 것.
      historyApiFallback: true,
    },
  };
};
