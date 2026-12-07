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
const server = app.listen(port, '127.0.0.1', () => {
  const address = server.address();
  console.log(`Bingeo development server listening at http://127.0.0.1:${address.port}`);
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE' && !process.env.PORT) {
    const fallback = app.listen(0, '127.0.0.1', () => {
      const address = fallback.address();
      console.log(`Port ${port} is busy; Bingeo is listening at http://127.0.0.1:${address.port}`);
    });
    fallback.on('error', handleServerError);
    return;
  }
  handleServerError(error);
});

function handleServerError(error) {
  console.error(`Could not start Bingeo on port ${port}: ${error.message}`);
  if (error.code === 'EADDRINUSE') console.error('Choose another port with PORT=3001 npm start (PowerShell: $env:PORT=3001; npm start).');
  process.exitCode = 1;
}
