import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'parse5';

const root = new URL('../dist/', import.meta.url);
const site = 'https://aicookcode.com';
const files = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html'));
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const routeFor = (file) => `/${file.replaceAll('\\', '/').replace(/index\.html$/, '')}`;
const pages = files.filter((file) => file !== '404.html').map((file) => ({
  path: routeFor(file), html: read(file.replaceAll('\\', '/')),
}));
assert.ok(pages.length > 0, 'Run npm run build before npm test');
const page = (path) => pages.find((page) => page.path === path)?.html ?? '';

test('public pages have a single self canonical and allow indexing; 404 remains noindex', () => {
  for (const { path, html } of pages) {
    const canonicals = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g)];
    assert.equal(canonicals.length, 1, path);
    assert.equal(canonicals[0][1], site + path, path);
    assert.match(html, /name="robots" content="index,follow/, path);
  }
  assert.match(read('404.html'), /name="robots" content="noindex,follow"/);
});

test('every rendered internal anchor resolves to an actual page or public file', () => {
  const goRedirects = new Set(
    read('_redirects')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => line.split(/\s+/))
      .filter(([from, , status]) => from?.startsWith('/go/') && status === '302')
      .map(([from]) => from),
  );
  for (const { path, html } of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      const url = new URL(href.replaceAll('&amp;', '&'), site + path);
      if (url.origin !== site || !['http:', 'https:'].includes(url.protocol)) continue;
      if (url.pathname.startsWith('/go/')) {
        assert.ok(goRedirects.has(url.pathname), `${path} -> missing /go/* 302 rule for ${href}`);
        continue;
      }
      const target = decodeURIComponent(url.pathname).slice(1);
      assert.ok(existsSync(new URL(target, root)) || existsSync(new URL(join(target, 'index.html').replaceAll('\\', '/'), root)), `${path} -> ${href}`);
      assert.ok(!url.pathname.startsWith('/tags/'), `${path} links to retired tag ${href}`);
    }
  }
});

test('sitemap contains exactly the canonical public HTML pages and truthful priority article dates', () => {
  const xml = read('sitemap-0.xml');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(new Set(urls).size, urls.length);
  assert.deepEqual(new Set(urls), new Set(pages.map(({ path }) => site + path)));
  for (const slug of ['agent-loop-guide']) {
    const entry = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].find((match) => match[1].includes(`/articles/${slug}/`))?.[1];
    assert.match(entry ?? '', /<lastmod>2026-10-27(?:T00:00:00\.000Z)?<\/lastmod>/);
    const html = page(`/articles/${slug}/`);
    assert.match(html, /"dateModified":"2026-10-27T00:00:00\.000Z"/);
    assert.match(html, /<meta property="article:modified_time" content="2026-10-27T00:00:00\.000Z"/);
    assert.doesNotMatch(html, /内容更新：/);
  }
  for (const tag of ['Nginx', '微信小程序', '后端', '阿里云', 'Vibe Coding', '小程序发布']) {
    assert.ok(!existsSync(new URL(`tags/${tag}/index.html`, root)));
  }
});

test('priority tutorials retain crawlable links without the removed task module', () => {
  for (const path of ['/', '/topics/', '/topics/ai/', '/topics/github/']) {
    const html = page(path);
    assert.doesNotMatch(html, /class="learning-path|从一个具体任务开始/, path);
  }
  for (const [path, slug] of [
    ['/', 'open-avatar-studio'], ['/', 'ui-assets-skill'], ['/', 'agent-loop-guide'],
    ['/topics/github/', 'ui-assets-skill'], ['/topics/ai/', 'agent-loop-guide'],
  ]) {
    assert.match(page(path), new RegExp(`href="/articles/${slug}/"`), path);
  }
  for (const slug of ['agent-loop-guide', 'ai-app-checklist']) {
    assert.match(page(`/articles/${slug}/`), /aria-label="推荐阅读顺序"/);
    assert.match(page(`/articles/${slug}/`), new RegExp(`data-article-id="${slug}"`));
  }
});

test('curated topic hubs and member articles link to each other in static HTML', () => {
  for (const [slug, articles] of [
    ['workbuddy', ['workbuddy-mini-program-development', 'workbuddy-mini-program-launch']],
    ['ai-avatar', ['ai-talking-avatar', 'local-voice-cloning', 'open-avatar-studio']],
  ]) {
    for (const listing of ['/topics/', '/topics/ai/']) {
      assert.ok(page(listing).includes(`href="/topics/${slug}/"`), listing);
    }
    for (const article of articles) {
      assert.ok(page(`/topics/${slug}/`).includes(`href="/articles/${article}/"`), `${slug} -> ${article}`);
      const html = parse(page(`/articles/${article}/`));
      const [guide] = elements(html, (node) => node.tagName === 'nav' && attr(node, 'aria-label') === '所属专题');
      const links = elements(guide, (node) => node.tagName === 'a' && attr(node, 'href') === `/topics/${slug}/`);
      assert.equal(links.length, 1, `${article} -> ${slug}`);
      for (const className of ['article-topic-name', 'article-topic-description']) {
        const [part] = elements(links[0], (node) => attr(node, 'class')?.split(/\s+/).includes(className));
        assert.ok(textContent(part).trim(), `${article}: ${className} must be inside the link`);
      }
    }
  }
});

test('technical articles keep their editorial titles and use separate search metadata', () => {
  const html = page('/articles/local-voice-cloning/');
  assert.match(html, /<title>Qwen3-TTS 与 ZipVoice 本地部署：Windows i5 纯 CPU 声音克隆实测 · AICookCode<\/title>/);
  const [heading] = elements(parse(html), (node) => node.tagName === 'h1');
  assert.equal(textContent(heading), '普通笔记本本地声音克隆：Qwen3-TTS 与 ZipVoice 实战指南');
  assert.match(html, /"@type":\["BlogPosting","TechArticle"\]/);
  const sequence = html.match(/<nav class="reading-path"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.match(sequence, /href="\/articles\/ai-talking-avatar\/"/);
  assert.match(sequence, /href="\/articles\/open-avatar-studio\/">下一步：/);
  assert.match(page('/projects/'), /href="https:\/\/github\.com\/aicookcode\/local-tts-lab"/);
});

test('three editorial tracks preserve category routes and lead to evidence-bearing tutorials', () => {
  for (const path of ['/', '/topics/']) {
    const html = page(path);
    for (const label of ['AI 工具真实实测', '独立建站上线复盘', '普通用户可复现工作流']) assert.ok(html.includes(label), `${path}: ${label}`);
    for (const slug of ['ai-talking-avatar', 'local-voice-cloning', 'ui-assets-skill', 'workbuddy-mini-program-development', 'astro-cloudflare']) {
      assert.ok(html.includes(`href="/articles/${slug}/"`), `${path}: ${slug}`);
    }
    for (const slug of ['ai', 'github', 'web', 'tools']) assert.ok(html.includes(`href="/topics/${slug}/"`), `${path}: retained ${slug}`);
  }
});

test('independent product entries appear in the about context without a global cross-link module', () => {
  for (const href of ['https://astroew.com/chart', 'https://validusaddr.aicook.de5.net/']) {
    assert.ok(page('/about/').includes(`href="${href}"`));
    for (const path of ['/', '/topics/', '/articles/ai-talking-avatar/']) assert.ok(!page(path).includes(`href="${href}"`), path);
  }
});

// Compare rendered surfaces instead of freezing the article count at fifteen.
const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
function elements(node, predicate) {
  return [...(predicate(node) ? [node] : []), ...(node.childNodes ?? []).flatMap((child) => elements(child, predicate))];
}
const textContent = (node) => node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(textContent).join('');
const cards = (node) => elements(node, (item) => attr(item, 'class')?.split(/\s+/).includes('post-card'))
  .map((item) => ({ id: attr(item, 'data-post-id'), category: attr(item, 'data-category') }));
const articleUrl = (id) => '/articles/' + id + '/';

test('homepage latest posts, archive and category listings share the same ordered published articles', () => {
  const archive = parse(page('/articles/'));
  const all = cards(archive);
  assert.ok(all.length > 0);
  assert.equal(new Set(all.map((post) => post.id)).size, all.length);
  const count = elements(archive, (node) => attr(node, 'data-post-count') !== undefined)[0];
  assert.equal(textContent(count).trim(), all.length + ' 篇文章');
  const homepage = parse(page('/'));
  const latest = elements(homepage, (node) => attr(node, 'data-latest-posts') !== undefined)[0];
  assert.deepEqual(cards(latest), all.slice(0, 6));
  const directory = parse(page('/topics/'));
  let sum = 0;
  for (const slug of ['ai', 'github', 'web', 'tools']) {
    const expected = all.filter((post) => post.category === slug);
    const counter = elements(directory, (node) => attr(node, 'data-category-count') === slug)[0];
    assert.equal(textContent(counter).trim(), expected.length + ' 篇笔记', slug);
    const topic = parse(page('/topics/' + slug + '/'));
    const header = elements(topic, (node) => attr(node, 'data-topic-post-count') !== undefined)[0];
    assert.equal(Number(attr(header, 'data-topic-post-count')), expected.length, slug);
    assert.deepEqual(cards(topic), expected, slug);
    sum += expected.length;
  }
  assert.equal(sum, all.length);
});

test('article routes, archive, search, RSS and sitemap contain the same published URLs and exclude retired articles', () => {
  const published = cards(parse(page('/articles/'))).map((post) => articleUrl(post.id));
  const retired = ["stanford-cs329z-ai-agents","datasource-api-collection","claude-feishu-integration","moneyprinterturbo","crawler-skills","social-reader-ai","voice-clone-local-tool","clipforge-ai-short-video","meeting-recorder-local","makefun-agent-bounty","workbuddy-5-settings","architecture-diagram-skill","ai-tutor-kids","ai-prompt-workflow","kaggle-gpu-talking-avatar","website-clone-ai"].map(articleUrl);
  assert.deepEqual(new Set(pages.map(({ path }) => path).filter((path) => path.startsWith('/articles/') && path !== '/articles/')), new Set(published));
  const search = JSON.parse(read('search-index.json'));
  assert.deepEqual(search.map((item) => item.url), published);
  const rss = read('rss.xml');
  const rssLinks = [...rss.matchAll(/<link>([^<]+)<\/link>/g)].map((match) => match[1]).filter((url) => url.startsWith(site + '/articles/'));
  assert.deepEqual(new Set(rssLinks), new Set(published.map((path) => site + path)));
  const sitemap = read('sitemap-0.xml');
  const sitemapLinks = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]).filter((url) => url.startsWith(site + '/articles/') && url !== site + '/articles/');
  assert.deepEqual(new Set(sitemapLinks), new Set(published.map((path) => site + path)));
  for (const path of retired) {
    assert.ok(!published.includes(path), path);
    assert.ok(!existsSync(new URL(path.slice(1) + 'index.html', root)), path);
  }
});

test('retired articles only 301 to equivalent articles or dedicated product hubs, never broad categories', () => {
  const redirects = read('_redirects')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/));
  for (const [source, destination] of [
    ['/articles/kaggle-gpu-talking-avatar', '/articles/open-avatar-studio/'],
    ['/articles/kaggle-gpu-talking-avatar/', '/articles/open-avatar-studio/'],
    ['/topics/ui-assets', '/articles/ui-assets-skill/'],
    ['/topics/ui-assets/', '/articles/ui-assets-skill/'],
    ['/articles/workbuddy-5-settings', '/topics/workbuddy/'],
    ['/articles/workbuddy-5-settings/', '/topics/workbuddy/'],
  ]) {
    assert.deepEqual(redirects.filter(([from]) => from === source), [[source, destination, '301']]);
    assert.ok(page(destination), destination);
  }
  for (const slug of [
    'ai-tutor-kids',
    'ai-prompt-workflow',
    'architecture-diagram-skill',
    'claude-feishu-integration',
    'clipforge-ai-short-video',
    'stanford-cs329z-ai-agents',
  ]) {
    const url = articleUrl(slug);
    assert.deepEqual(redirects.filter(([source]) => source === url), [], `${url} should return 404 instead of redirecting to a broad category`);
  }
});

test('workbuddy-mini-program-launch uses CTR-focused seoTitle and TechArticle metadata', () => {
  const html = page('/articles/workbuddy-mini-program-launch/');
  assert.match(html, /<title>WorkBuddy 微信小程序上线发布流程：真机调试、体验版、备案与提审 · AICookCode<\/title>/);
  const [heading] = elements(parse(html), (node) => node.tagName === 'h1');
  assert.equal(textContent(heading), 'WorkBuddy 微信小程序上线指南：真机测试、体验版与审核发布');
  assert.match(html, /"@type":\["BlogPosting","TechArticle"\]/);
});

test('both avatar tutorials recommend local voice cloning in the related articles section', () => {
  const destination = articleUrl('local-voice-cloning');
  const isLink = (node) => node.tagName === 'a' && attr(node, 'href') === destination;
  for (const slug of ['ai-talking-avatar', 'open-avatar-studio']) {
    const html = parse(page(articleUrl(slug)));
    const [body] = elements(html, (node) => attr(node, 'data-article-id') === slug);
    const [related] = elements(html, (node) => node.tagName === 'section' && attr(node, 'class') === 'related-section');
    assert.equal(elements(body, isLink).length, 0, slug);
    assert.ok(cards(related).some((card) => card.id === 'local-voice-cloning'), slug);
    assert.ok(elements(related, isLink).some((link) => attr(link, 'aria-hidden') !== 'true'), slug);
  }
});

 test('verification remains available without advertising on non-content pages', () => {
  for (const { path, html } of pages) {
    assert.match(html, /name="google-adsense-account" content="ca-pub-7406570589396554"/, path);
    if (!path.startsWith('/articles/') || path === '/articles/') assert.doesNotMatch(html, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/, path);
  }
  assert.doesNotMatch(read('404.html'), /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/);
  assert.match(read('ads.txt'), /pub-7406570589396554, DIRECT, f08c47fec0942fa0/);
  assert.match(read('robots.txt'), /Sitemap: https:\/\/aicookcode\.com\/sitemap-index\.xml/);
  assert.match(page('/privacy/'), /analytics=on/);
  assert.match(page('/privacy/'), /analytics=off/);
  assert.ok(!page('/topics/ui-assets/'));
  assert.ok(read('_redirects').includes('/topics/ui-assets/ /articles/ui-assets-skill/ 301'));
  assert.ok(read('_redirects').includes('/articles/kaggle-gpu-talking-avatar/ /articles/open-avatar-studio/ 301'));
});

test('the built home and article pages include the analytics bootstrap in the head without a consent bar', () => {
  for (const path of ['/', '/articles/agent-loop-guide/']) {
    const html = page(path);
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
    assert.match(head, /www\.googletagmanager\.com\/gtag\/js\?id=G-DPEF8K5DH3/, path);
    assert.doesNotMatch(html, /data-analytics-(?:preference|choice)\b/, path);
  }
});

 test('projects page lists only maintained projects with links to their tutorials', () => {
  const html = page('/projects/');
  for (const slug of ['open-avatar-studio', 'local-voice-cloning', 'ui-assets-skill']) assert.ok(html.includes(`href="/articles/${slug}/"`), slug);
  for (const repo of ['withastro/astro', 'honojs/hono', 'Pagefind/pagefind', 'cli/cli']) assert.ok(!html.includes(`href="https://github.com/${repo}"`), repo);
  assert.equal(elements(parse(html), (node) => attr(node, 'class')?.split(/\s+/).includes('owned-project-card')).length, 3);
});

 test('Pages aliases are noindex without blocking the canonical host', () => {
  const headers = read('_headers').replaceAll('\r\n', '\n');
  assert.ok(headers.includes('https://:project.pages.dev/*\n  X-Robots-Tag: noindex'));
  assert.ok(headers.includes('https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex'));
  assert.doesNotMatch(headers, /https:\/\/aicookcode\.com\/\*\s+X-Robots-Tag:\s*noindex/);
});

test('affiliate /go/* links are backed by 21 active 302 rules, use nofollow sponsored, and preserve A-ADS and disclosure', () => {
  const goRules = read('_redirects')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/))
    .filter(([from]) => from?.startsWith('/go/'));
  assert.equal(goRules.length, 21);
  const goMap = new Map(goRules.map(([from, to, status]) => [from, { to, status }]));
  for (const [from, { to, status }] of goMap) {
    assert.equal(status, '302', from);
    assert.match(to, /^https:\/\//, from);
  }

  const articlePages = pages.filter(({ path }) => path.startsWith('/articles/') && path !== '/articles/');
  assert.ok(articlePages.length >= 15);
  for (const { path, html } of articlePages) {
    assert.match(html, /class="article-ad-slot"/, `${path} missing .article-ad-slot`);
    assert.match(html, /2465905/, `${path} missing A-ADS unit #2465905`);
    assert.match(html, /class="affiliate-disclosure"/, `${path} missing AffiliateDisclosure`);
    const tree = parse(html);
    const goLinks = elements(tree, (node) => node.tagName === 'a' && attr(node, 'href')?.startsWith('/go/'));
    assert.ok(goLinks.length > 0, `${path} should include at least one /go/* affiliate link`);
    for (const link of goLinks) {
      const href = attr(link, 'href');
      assert.ok(goMap.has(href), `${path} references unconfigured ${href}`);
      const relTokens = (attr(link, 'rel') ?? '').split(/\s+/).filter(Boolean);
      assert.ok(relTokens.includes('nofollow'), `${path} -> ${href} missing nofollow`);
      assert.ok(relTokens.includes('sponsored'), `${path} -> ${href} missing sponsored`);
      assert.equal(attr(link, 'target'), '_blank', `${path} -> ${href} missing target="_blank"`);
    }
  }
});
