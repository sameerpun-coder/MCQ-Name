const http = require('http');
const https = require('https');

const PROXY_PORT = 8085;
const TARGET_HOST = 'name.smarten.com.np';

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let bodyData = [];
  req.on('data', (chunk) => bodyData.push(chunk));
  req.on('end', () => {
    const payload = Buffer.concat(bodyData);

    const proxyHeaders = {
      'Content-Type': req.headers['content-type'] || 'application/json',
      'User-Agent': 'Dart/3.3 (dart:io)',
      'Accept': 'application/json',
      'X-Company-Id': req.headers['x-company-id'] || '1',
    };

    if (req.headers['authorization']) {
      proxyHeaders['Authorization'] = req.headers['authorization'];
    }

    if (payload.length > 0) {
      proxyHeaders['Content-Length'] = payload.length;
    }

    // Forward GET-only endpoints as raw HTTPS GET requests with payload body
    let targetMethod = req.method;
    if (
      req.url.includes('/user-test-history') ||
      req.url.includes('/retake-test-data') ||
      req.url.includes('/test-answers')
    ) {
      targetMethod = 'GET';
    }

    const options = {
      hostname: TARGET_HOST,
      port: 443,
      path: req.url,
      method: targetMethod,
      headers: proxyHeaders,
    };

    console.log(`[Local Proxy] ${req.method} ${req.url} -> ${targetMethod} https://${TARGET_HOST}${req.url} (${payload.length} bytes)`);

    const proxyReq = https.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('[Local Proxy Error]', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    });

    if (payload.length > 0) {
      proxyReq.write(payload);
    }
    proxyReq.end();
  });
});

server.listen(PROXY_PORT, '0.0.0.0', () => {
  console.log(`🚀 Client Local Proxy running on http://0.0.0.0:${PROXY_PORT}`);
});
