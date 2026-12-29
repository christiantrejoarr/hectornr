const origin = 'https://hectornr.pages.dev/';
const pages = await fetch(origin);
const html = await pages.text();
const scripts = [...html.matchAll(/src="([^"]+\.js)"/g)].map((m) => m[1]);
console.log('script_count', scripts.length);
let hit = null;
for (const s of scripts) {
  const u = s.startsWith('http') ? s : new URL(s, origin).href;
  const js = await fetch(u)
    .then((x) => x.text())
    .catch(() => '');
  if (
    js.includes('linkcard-publish') ||
    js.includes('apiBaseUrl') ||
    js.includes('workers.dev')
  ) {
    hit = {
      u,
      linkcard: js.includes('linkcard-publish'),
      snippet: (js.match(/apiBaseUrl.{0,100}/) || js.match(/workers\.dev.{0,40}/) || [
        '',
      ])[0],
    };
    break;
  }
}
console.log(JSON.stringify({ status: pages.status, hit }, null, 2));
