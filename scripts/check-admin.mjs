import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const token = readFileSync(join(tmpdir(), 'hnr-admin-token.txt'), 'utf8').trim();
const base = 'https://linkcard-publish.hectornr.workers.dev';

async function probe(label, url, init) {
  const res = await fetch(url, init);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text.slice(0, 120);
  }
  return { label, status: res.status, body };
}

const results = [];
results.push(await probe('health', `${base}/health`));
results.push(await probe('login-bad', `${base}/api/admin/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ password: 'wrong' }),
}));
results.push(await probe('login-ok', `${base}/api/admin/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ password: token }),
}));
results.push(await probe('records-anon', `${base}/api/admin/records`));
results.push(
  await probe('records-auth', `${base}/api/admin/records`, {
    headers: { authorization: `Bearer ${token}` },
  }),
);

for (const row of results) {
  const summary =
    row.body && typeof row.body === 'object'
      ? {
          error: row.body.error,
          total: row.body.total,
          hasToken: Boolean(row.body.token),
          ok: row.body.ok,
        }
      : row.body;
  console.log(JSON.stringify({ label: row.label, status: row.status, summary }));
}
