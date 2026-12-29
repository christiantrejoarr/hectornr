const urls = [
  'https://deploy-preview-7--hectornr.netlify.app/',
  'https://cta-feature-presentationcards--hectornr.netlify.app/',
];

for (const u of urls) {
  try {
    const r = await fetch(u);
    const t = await r.text();
    const scripts = [...t.matchAll(/src="([^"]+\.js)"/g)].map((m) => m[1]);
    let api = 'unknown';
    for (const s of scripts.slice(0, 12)) {
      const abs = s.startsWith('http') ? s : new URL(s, u).href;
      const js = await fetch(abs)
        .then((x) => x.text())
        .catch(() => '');
      if (js.includes('linkcard-publish')) {
        api = 'worker';
        break;
      }
      if (js.includes('/api/invitations/publish') || js.includes('apiBaseUrl')) {
        api = 'relative-or-env';
      }
    }
    console.log(JSON.stringify({ u, status: r.status, api }));
  } catch (e) {
    console.log(JSON.stringify({ u, err: String(e.message || e) }));
  }
}
