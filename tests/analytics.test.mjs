import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/Analytics.astro', import.meta.url), 'utf8');
const bootstrap = source.match(/<script is:inline>([\s\S]*?)<\/script>/)[1];
const client = ts.transpileModule(source.match(/<script>([\s\S]*?)<\/script>/)[1], {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const helper = ts.transpileModule(readFileSync(new URL('../src/lib/analytics.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function browser({ host = 'aicookcode.com', search = '', storage = new Map(), brokenStorage = false, article = true } = {}) {
  const scripts = [];
  const documentListeners = new Map();
  const windowListeners = new Map();
  let now = 0;
  let interval;
  let focused = true;
  let top = 2000;
  class Element {
    constructor(href, options = {}) {
      this.href = href;
      this.textContent = options.textContent ?? '';
      this.dataset = options.dataset ?? {};
      this._ancestors = options.ancestors ?? {};
      this._rect = options.rect;
    }
    closest(selector) {
      if (selector && selector !== 'a[href]') return this._ancestors[selector] ?? null;
      return this;
    }
    getBoundingClientRect() {
      return this._rect ?? { top: 0, height: 0 };
    }
  }
  const content = { dataset: { articleId: 'agent-loop-guide' }, getBoundingClientRect: () => ({ top, height: 4000 }) };
  const document = {
    visibilityState: 'visible',
    hasFocus: () => focused,
    head: { append: (script) => scripts.push(script) },
    createElement: () => ({}),
    querySelector: () => article ? content : null,
    addEventListener: (name, callback) => documentListeners.set(name, callback),
    removeEventListener: (name) => documentListeners.delete(name),
  };
  const context = createContext({
    URL, URLSearchParams, Element, document, innerHeight: 800,
    location: { hostname: host, origin: `https://${host}`, pathname: '/articles/agent-loop-guide/', search },
    localStorage: {
      getItem: (key) => { if (brokenStorage) throw Error('storage blocked'); return storage.get(key) ?? null; },
      setItem: (key, value) => { if (brokenStorage) throw Error('storage blocked'); storage.set(key, value); },
      removeItem: (key) => { if (brokenStorage) throw Error('storage blocked'); storage.delete(key); },
    },
    performance: { now: () => now },
    setInterval: (callback) => { interval = callback; return 1; },
    clearInterval: () => { interval = undefined; },
    addEventListener: (name, callback) => windowListeners.set(name, callback),
    removeEventListener: (name) => windowListeners.delete(name),
    exports: {},
  });
  context.window = context;
  runInContext(bootstrap, context);
  runInContext(helper, context);
  const trackEvent = context.exports.trackEvent;
  context.exports = {};
  context.require = () => ({ trackEvent });
  runInContext(client, context);
  return {
    context, scripts, storage,
    events: () => Array.from(context.dataLayer ?? [], (item) => Array.from(item)).filter((item) => item[0] === 'event'),
    tick: (seconds) => { for (let i = 0; i < seconds; i++) { now += 1000; interval?.(); } },
    reach: () => { top = -2300; windowListeners.get('scroll')?.(); },
    hide: () => { document.visibilityState = 'hidden'; documentListeners.get('visibilitychange')?.(); },
    show: () => { document.visibilityState = 'visible'; documentListeners.get('visibilitychange')?.(); },
    blur: () => { focused = false; windowListeners.get('blur')?.(); },
    focus: () => { focused = true; windowListeners.get('focus')?.(); },
    click: (href, options) => documentListeners.get('click')?.({ target: new Element(href, options) }),
  };
}

test('GA4 starts by default on the production host and remains disabled on local and preview hosts', () => {
  const production = browser();
  assert.equal(production.scripts.length, 1);
  runInContext(bootstrap, production.context);
  assert.equal(production.scripts.length, 1);
  const configs = Array.from(production.context.dataLayer).filter((item) => item[0] === 'config');
  assert.equal(configs.length, 1);
  assert.equal(configs[0][1], 'G-DPEF8K5DH3');
  assert.notEqual(configs[0][2]?.send_page_view, false);
  for (const host of ['localhost', '127.0.0.1', 'preview.aicookcode.pages.dev']) {
    const preview = browser({ host, search: '?analytics=on' });
    preview.click(`https://${host}/rss.xml`);
    preview.reach(); preview.tick(65);
    assert.equal(preview.scripts.length, 0, host);
    assert.equal(preview.events().length, 0, host);
  }
});

test('opting out takes effect immediately and persists until analytics is restored', () => {
  const disabled = browser({ search: '?analytics=off', storage: new Map([['analytics-consent', 'true']]) });
  disabled.click('https://aicookcode.com/rss.xml');
  assert.equal(disabled.scripts.length, 0);
  assert.equal(disabled.events().length, 0);
  assert.equal(browser({ storage: disabled.storage }).scripts.length, 0);
  assert.equal(browser({ storage: disabled.storage, search: '?analytics=on' }).scripts.length, 1);
  assert.equal(browser({ storage: disabled.storage }).scripts.length, 1);
});

test('a page opened with analytics=off stays disabled if browser storage is blocked', () => {
  assert.equal(browser({ brokenStorage: true }).scripts.length, 1);
  assert.equal(browser({ search: '?analytics=off', brokenStorage: true }).scripts.length, 0);
});

test('effective reading requires both 60 active seconds and 75 percent of the actual article, once per load', () => {
  const earlyScroll = browser();
  earlyScroll.reach(); earlyScroll.tick(59);
  assert.equal(earlyScroll.events().length, 0);
  earlyScroll.tick(1);
  assert.equal(earlyScroll.events().length, 1);
  assert.equal(earlyScroll.events()[0][1], 'article_read');
  assert.equal(earlyScroll.events()[0][2].article_id, 'agent-loop-guide');
  earlyScroll.tick(90); earlyScroll.reach();
  assert.equal(earlyScroll.events().length, 1);
  const stayedAtTop = browser();
  stayedAtTop.tick(70);
  assert.equal(stayedAtTop.events().length, 0);
  stayedAtTop.reach();
  assert.equal(stayedAtTop.events().length, 1);
});

test('hidden or unfocused tabs do not accrue reading time; non-article pages do not report reads', () => {
  const reader = browser();
  reader.reach(); reader.tick(20);
  reader.hide(); reader.tick(100); reader.show();
  reader.blur(); reader.tick(100); reader.focus(); reader.tick(39);
  assert.equal(reader.events().length, 0);
  reader.tick(1);
  assert.equal(reader.events().length, 1);
  const listing = browser({ article: false });
  listing.tick(100);
  assert.equal(listing.events().length, 0);
});

test('intent events distinguish RSS, contact and repositories without sending email addresses or query strings', () => {
  const visitor = browser();
  for (const href of [
    'https://aicookcode.com/rss.xml',
    'mailto:private@example.com?subject=private',
    'https://x.com/aicookcode',
    'https://t.me/aicookcode',
    'https://github.com/HKUDS/DeepTutor?secret=private',
    'https://github.com/aicookcode',
    'https://aicookcode.com/articles/',
  ]) visitor.click(href);
  assert.deepEqual(visitor.events().map((event) => event[1]), ['rss_subscribe_click', 'contact_click', 'contact_click', 'contact_click', 'project_visit', 'outbound_click']);
  const data = JSON.stringify(visitor.events());
  assert.doesNotMatch(data, /private|secret/);
  assert.equal(visitor.events().at(-2)[2].project_path, '/HKUDS/DeepTutor');
});

test('outbound and asset click events avoid personal paths and distinguish download intent', () => {
  const visitor = browser();
  visitor.click('https://example.com/private-path?email=private#secret');
  visitor.click('https://aicookcode.com/media/demo.mp4?token=private');
  visitor.click('https://example.com/private-report.PDF?token=private');
  visitor.click('javascript:void(0)');
  assert.deepEqual(visitor.events().map((event) => event[1]), ['outbound_click', 'asset_download_click', 'asset_download_click']);
  assert.equal(visitor.events()[0][2].link_domain, 'example.com');
  assert.equal(visitor.events()[1][2].file_extension, 'mp4');
  assert.equal(visitor.events()[2][2].file_extension, 'pdf');
  assert.doesNotMatch(JSON.stringify(visitor.events()), /private|secret|token/);
});

test('affiliate /go/* clicks emit affiliate_click with slug, path, position and beacon transport, and respect opt-out', () => {
  const visitor = browser();
  const articleBox = { getBoundingClientRect: () => ({ top: 100, height: 1000 }) };
  visitor.click('https://aicookcode.com/go/firecrawl', {
    textContent: '  Firecrawl API  ',
    ancestors: { '[data-article-content]': articleBox },
    rect: { top: 200, height: 20 },
  });
  visitor.click('https://aicookcode.com/go/railway', {
    textContent: 'Railway',
    dataset: { pos: 'cta' },
  });
  visitor.click('https://aicookcode.com/go/aliyun', {
    textContent: '阿里云',
    ancestors: { table: {} },
  });
  assert.deepEqual(visitor.events().map((event) => event[1]), ['affiliate_click', 'affiliate_click', 'affiliate_click']);
  assert.deepEqual({ ...visitor.events()[0][2] }, {
    page_path: '/articles/agent-loop-guide/',
    affiliate_slug: 'firecrawl',
    article_path: '/articles/agent-loop-guide/',
    link_text: 'Firecrawl API',
    link_position: 'top',
    transport_type: 'beacon',
  });
  assert.equal(visitor.events()[1][2].link_position, 'cta');
  assert.equal(visitor.events()[2][2].link_position, 'table');

  const disabled = browser({ search: '?analytics=off' });
  disabled.click('https://aicookcode.com/go/firecrawl', { textContent: 'Firecrawl' });
  assert.equal(disabled.events().length, 0);
});
