import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const publicDir = new URL('../public/', import.meta.url);
const pages = fs.readdirSync(publicDir).filter((name) => name.endsWith('.html')).sort();
assert.ok(pages.length >= 20, 'expected all official-site pages in public/');
const titles = new Set();

for (const page of pages) {
  const html = fs.readFileSync(new URL(page, publicDir), 'utf8');
  assert.match(html, /href="\/site-shell\.css"/, `${page} missing shared CSS`);
  assert.match(html, /src="\/site-shell\.js" defer/, `${page} missing shared JS`);
  assert.equal((html.match(/class="garfield-shell-header"/g)||[]).length,1,`${page} shared header count`);
  assert.equal((html.match(/class="garfield-shell-footer"/g)||[]).length,1,`${page} shared footer count`);
  assert.match(html,/aria-label="Primary"/,`${page} missing primary nav`);
  assert.match(html, /<meta name="description" content="[^"]+">/, `${page} missing description`);
  assert.match(html, /<link rel="canonical" href="https:\/\/ai-receptionist-saas-ivory\.vercel\.app\//, `${page} missing canonical`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title, `${page} missing title`);
  assert.ok(!titles.has(title), `${page} duplicates title: ${title}`);
  titles.add(title);

  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (/^(https?:|mailto:|tel:|#)/.test(href) || href.includes('${')) continue;
    const target = href.split(/[?#]/)[0].replace(/^\//, '') || 'index.html';
    assert.ok(fs.existsSync(path.join(publicDir.pathname, target)), `${page} broken internal link: ${href}`);
  }
}

for (const asset of ['site-shell.css', 'site-shell.js', 'favicon.svg', 'robots.txt', 'sitemap.xml']) {
  assert.ok(fs.existsSync(new URL(asset, publicDir)), `missing ${asset}`);
}
console.log(`Site consistency checks passed for ${pages.length} pages.`);
