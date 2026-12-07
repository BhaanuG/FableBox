const express = require('express');
const webpack = require('webpack');
const webpackDevMiddleware = require('webpack-dev-middleware');
const historyFallback = require('connect-history-api-fallback');
const config = require('./webpack.config');

const app = express();
const compiler = webpack({ ...config, mode: 'development' });
app.use(webpackDevMiddleware(compiler, { publicPath: config.output.publicPath, stats: 'minimal' }));
app.use(historyFallback());
app.use(express.static(__dirname));
const port = Number(process.env.PORT) || 3000;
app.listen(port, '127.0.0.1', () => console.log(`NOIR development server listening at http://127.0.0.1:${port}`));
