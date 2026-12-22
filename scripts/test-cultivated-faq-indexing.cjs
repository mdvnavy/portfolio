const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const test = require('node:test');

const origin = 'https://cultivatedco.ca';
const shop = origin + '/merch/cultivated/';
const urls = {'en-CA': shop + 'faq/', 'fr-CA': shop + 'faq/fr/'};
const files = {'en-CA': 'merch/cultivated/faq/index.html', 'fr-CA': 'merch/cultivated/faq/fr/index.html'};
const read = path => readFileSync(path, 'utf8');
const base = process.env.FAQ_INDEXING_AUDIT_BASE;
const old = path => execFileSync('git', ['show', base + ':' + path], {encoding:'utf8'});
const nl = text => text.replace(/\r\n/g, '\n');

for (const [locale, path] of Object.entries(files)) {
  test(locale + ' FAQ is indexable and has exact self/reciprocal canonical host links', () => {
    const doc = nl(read(path));
    const [, head] = /<head>([\s\S]*?)<\/head>/.exec(doc);
    assert.match(doc, new RegExp('<html lang="' + locale + '">'));
    assert.deepEqual([...head.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m=>m[1]), [urls[locale]]);
    assert.deepEqual(Object.fromEntries([...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(m=>m.slice(1))), urls);
    assert.equal([...head.matchAll(/hreflang=/g)].length, 2);
    assert.doesNotMatch(head, /<meta[^>]+(?:noindex|nofollow)/i);
    const withoutIndexMetadata = source => source.replace(/^(?:<link rel="(?:alternate|canonical)"|<meta name="robots")[^\n]*\n/gm, '');
    if (base) assert.equal(withoutIndexMetadata(doc), withoutIndexMetadata(nl(old(path))), 'Only canonical/alternate/robots metadata may change; all visible copy, links, styles and scripts must match');
  });
}
test('sitemap keeps the canonical public shop and both public FAQs', () => {
  const sitemap = nl(read('sitemap.xml'));
  const entries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const shopAndFaq = entries.filter(url => url === shop || url.startsWith(shop + 'faq/'));
  assert.deepEqual(shopAndFaq, [shop, ...Object.values(urls)]);
  if (base) assert.equal(sitemap.replace(/  <url>\n    <loc>https:\/\/cultivatedco\.ca\/merch\/cultivated\/faq\/(?:fr\/)?<\/loc>\n  <\/url>\n/g, ''), nl(old('sitemap.xml')), 'Only the two public FAQ locs may be added');
  assert.match(nl(read('robots.txt')), /^Sitemap: https:\/\/cultivatedco\.ca\/sitemap\.xml$/m);
  if (base) assert.equal(nl(read('robots.txt')), nl(old('robots.txt')));
});
test('non-FAQ routes and all commerce source are byte-for-byte unchanged', {skip: !base}, () => {
  const changed = execFileSync('git', ['diff', '--name-only', base], {encoding:'utf8'}).trim().split(/\r?\n/);
  const allowed = new Set([...Object.values(files), 'sitemap.xml', 'scripts/test-cultivated-faq-indexing.cjs']);
  assert.deepEqual(changed.filter(path=>!allowed.has(path)), []);
});
