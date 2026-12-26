'use strict';

const crypto = require('crypto');
const https = require('https');

let tokenCache = { key: '', token: '', expiresAt: 0 };
let httpClient = defaultHttpClient;

function hash(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex');
}

function hmacHex(secret, text) {
  return crypto.createHmac('sha256', Buffer.from(String(secret), 'utf8'))
    .update(String(text), 'utf8').digest('hex');
}

function defaultHttpClient(options) {
  return new Promise(function (resolve, reject) {
    const target = new URL(options.url);
    const body = options.body === undefined || options.body === null ? '' : String(options.body);
    const req = https.request({
      method: options.method || 'GET',
      hostname: target.hostname,
      port: target.port || 443,
      path: target.pathname + target.search,
      headers: Object.assign({
        'Content-Length': Buffer.byteLength(body),
      }, options.headers || {}),
      timeout: 10000,
    }, function (res) {
      const chunks = [];
      res.on('data', function (chunk) { chunks.push(Buffer.from(chunk)); });
      res.on('end', function () {
        resolve({
          statusCode: Number(res.statusCode) || 0,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('timeout', function () { req.destroy(new Error('HTTP_TIMEOUT')); });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function parseJson(response) {
  if (!response || response.statusCode < 200 || response.statusCode >= 300) {
    throw new Error('UPSTREAM_HTTP_FAILED');
  }
  try {
    return JSON.parse(String(response.body || ''));
  } catch (_) {
    throw new Error('UPSTREAM_JSON_INVALID');
  }
}

async function code2Session(input) {
  if (!input || !input.appid || !input.appSecret || !input.loginCode) throw new Error('LOGIN_CONFIG_MISSING');
  const query = 'appid=' + encodeURIComponent(input.appid) +
    '&secret=' + encodeURIComponent(input.appSecret) +
    '&js_code=' + encodeURIComponent(input.loginCode) +
    '&grant_type=authorization_code';
  const response = parseJson(await httpClient({
    method: 'GET',
    url: 'https://api.weixin.qq.com/sns/jscode2session?' + query,
    headers: { Accept: 'application/json' },
  }));
  if (Number(response.errcode) || !response.openid || !response.session_key) {
    const err = new Error('CODE2SESSION_FAILED');
    err.upstreamCode = Number(response.errcode) || 0;
    throw err;
  }
  return { openid: String(response.openid), sessionKey: String(response.session_key) };
}

async function accessToken(input) {
  const cacheKey = hash(String(input.appid) + '\0' + String(input.appSecret));
  if (tokenCache.key === cacheKey && tokenCache.expiresAt > Date.now() + 60000) return tokenCache.token;
  const query = 'grant_type=client_credential&appid=' + encodeURIComponent(input.appid) +
    '&secret=' + encodeURIComponent(input.appSecret);
  const response = parseJson(await httpClient({
    method: 'GET',
    url: 'https://api.weixin.qq.com/cgi-bin/token?' + query,
    headers: { Accept: 'application/json' },
  }));
  if (!response.access_token) {
    const err = new Error('ACCESS_TOKEN_FAILED');
    err.upstreamCode = Number(response.errcode) || 0;
    throw err;
  }
  tokenCache = {
    key: cacheKey,
    token: String(response.access_token),
    expiresAt: Date.now() + Math.max(60, Number(response.expires_in) || 7200) * 1000,
  };
  return tokenCache.token;
}

async function queryOrder(input) {
  if (!input || !input.appid || !input.appSecret || !input.appKey || !input.openid || !input.outTradeNo) {
    throw new Error('QUERY_CONFIG_MISSING');
  }
  const env = Number(input.env);
  if (env !== 0 && env !== 1) throw new Error('QUERY_ENV_INVALID');
  const body = JSON.stringify({
    openid: String(input.openid),
    env: env,
    order_id: String(input.outTradeNo),
  });
  const signature = hmacHex(input.appKey, '/xpay/query_order&' + body);
  const token = await accessToken(input);
  const url = 'https://api.weixin.qq.com/xpay/query_order?access_token=' +
    encodeURIComponent(token) + '&pay_sig=' + encodeURIComponent(signature);
  const response = parseJson(await httpClient({
    method: 'POST',
    url: url,
    body: body,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  }));
  if (Number(response.errcode)) {
    if ([40001, 40014, 42001].includes(Number(response.errcode))) tokenCache = { key: '', token: '', expiresAt: 0 };
    const err = new Error('QUERY_ORDER_FAILED');
    err.upstreamCode = Number(response.errcode);
    throw err;
  }
  const order = response.order || {};
  // null、空串和布尔值不能被转换成“初始化失败”或普通支付。
  const integer = value => {
    const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
  };
  const status = integer(order.status);
  if (!Number.isSafeInteger(status)) throw new Error('QUERY_ORDER_INVALID_STATUS');
  return {
    orderId: String(order.order_id || ''),
    wxOrderId: typeof order.wx_order_id === 'string' ? order.wx_order_id.trim() : '',
    status,
    orderFee: integer(order.order_fee),
    paidFee: integer(order.paid_fee),
    paidTime: Number(order.paid_time) || 0,
    orderType: integer(order.order_type),
    rawStatus: status,
  };
}

function setHttpClient(fn) {
  httpClient = typeof fn === 'function' ? fn : defaultHttpClient;
}

function resetCache() {
  tokenCache = { key: '', token: '', expiresAt: 0 };
}

module.exports = {
  code2Session: code2Session,
  accessToken: accessToken,
  queryOrder: queryOrder,
  hmacHex: hmacHex,
  setHttpClient: setHttpClient,
  resetCache: resetCache,
};
