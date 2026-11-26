// Self-test for api/price.js. Run with: node --test api/
// Not deployed (see .vercelignore).
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from './price.js';

function call(headers, method = 'GET') {
  const res = {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(text) { this.body = text; },
  };
  handler({ method, headers }, res);
  return { status: res.statusCode, headers: res.headers, json: JSON.parse(res.body) };
}

test('India gets the rupee price', () => {
  const { status, json } = call({ 'x-vercel-ip-country': 'IN' });
  assert.equal(status, 200);
  assert.deepEqual(json, { country: 'IN', currency: 'INR', amount: 99, display: '₹99' });
});

test('the US gets the dollar price', () => {
  assert.deepEqual(call({ 'x-vercel-ip-country': 'US' }).json, { country: 'US', currency: 'USD', amount: 4.99, display: '$4.99' });
});

test('any other country falls back to the US price and keeps its own code', () => {
  assert.deepEqual(call({ 'x-vercel-ip-country': 'DE' }).json, { country: 'DE', currency: 'USD', amount: 4.99, display: '$4.99' });
});

test('a lower-case header is accepted', () => {
  assert.equal(call({ 'x-vercel-ip-country': 'in' }).json.display, '₹99');
});

test('a missing or odd header gives the fallback price and no country', () => {
  assert.deepEqual(call({}).json, { country: null, currency: 'USD', amount: 4.99, display: '$4.99' });
  assert.equal(call({ 'x-vercel-ip-country': '<script>' }).json.country, null);
  assert.equal(call({ 'x-vercel-ip-country': '__proto__' }).json.display, '$4.99');
});

test('the price is never cached', () => {
  assert.equal(call({ 'x-vercel-ip-country': 'IN' }).headers['cache-control'], 'private, no-store');
});

test('only GET and HEAD are allowed', () => {
  assert.equal(call({}, 'POST').status, 405);
});
