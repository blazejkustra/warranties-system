const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

const PRODUCTION_CONVEX_URL = 'https://original-caribou-742.eu-west-1.convex.cloud';

const developmentConvexUrl = () => {
  if (fs.existsSync('.env.local')) process.loadEnvFile('.env.local');
  if (!process.env.VITE_CONVEX_URL) {
    throw new Error('Missing VITE_CONVEX_URL. Run "npx convex dev --once" to create .env.local');
  }
  return process.env.VITE_CONVEX_URL;
};

module.exports = (env) => {
  const isProduction = !!env.production;

  const cssLoaders = [
    MiniCssExtractPlugin.loader,
    { loader: 'css-loader', options: { url: false, sourceMap: true } }
  ];

  return {
    mode: isProduction ? 'production' : 'development',
    entry: './src/app.js',
    output: {
      path: path.join(__dirname, 'public', 'dist'),
      publicPath: '/dist/',
      filename: 'bundle.js'
    },
    module: {
      rules: [{
        loader: 'babel-loader',
        test: /\.js$/,
        exclude: /node_modules/
      }, {
        test: /\.css$/,
        use: cssLoaders
      }, {
        test: /\.scss$/,
        use: [...cssLoaders, { loader: 'sass-loader', options: { sourceMap: true } }]
      }]
    },
    plugins: [
      new MiniCssExtractPlugin({ filename: 'styles.css' }),
      new webpack.DefinePlugin({
        'process.env.CONVEX_URL': JSON.stringify(isProduction ? PRODUCTION_CONVEX_URL : developmentConvexUrl())
      })
    ],
    performance: { hints: false },
    devtool: isProduction ? 'source-map' : 'inline-source-map',
    devServer: {
      static: path.join(__dirname, 'public'),
      historyApiFallback: true
    }
  };
};
