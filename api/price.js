// The planned price for the visitor's country, as JSON.
// Vercel sets the x-vercel-ip-country header on every request. A static page cannot know the country, so this stays a function.
//
// PLACEHOLDER PRICES: only India and the US are planned so far. Every other country falls back to the US price.
// To add a country, add one line to PRICES.
const PRICES = {
  IN: { currency: 'INR', amount: 99, display: '₹99' },
  US: { currency: 'USD', amount: 4.99, display: '$4.99' },
};
const FALLBACK = 'US';

function readCountry(req) {
  const header = req.headers && req.headers['x-vercel-ip-country'];
  const value = Array.isArray(header) ? header[0] : header;
  return typeof value === 'string' && /^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : null;
}

export default function handler(req, res) {
  // one country's price must never be cached and shown to another
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }
  const country = readCountry(req);
  const price = PRICES[country] || PRICES[FALLBACK];
  res.statusCode = 200;
  res.end(JSON.stringify({ country, ...price }));
}
