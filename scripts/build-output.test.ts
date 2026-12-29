import assert from 'node:assert/strict';
import { access, readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { JSDOM } from 'jsdom';
import { DOCS_LOCALES, PUBLISHED_DOCS_LOCALES } from '../shared/docs-locales';
import { projectDefinitions } from './project-manifest';
import { parseSitemap } from './seo-audit';
import { PROJECTS_EN } from '../projects/docs/src/app/generated/project-catalog.generated';
import {
  CURRENT_SPONSORS,
  PAST_SPONSORS,
} from '../projects/docs/src/app/generated/sponsors.generated';

test('cf-workers-native publishes independent native guides and resolves localized links', async () => {
  const project = projectDefinitions.find((entry) => entry.id === 'cf-workers-native');
  assert.ok(project);
  const installed = JSON.parse(
    await readFile('node_modules/cf-workers-native/package.json', 'utf8'),
  );
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const base = `${subPath ? `/${subPath}` : ''}/projects/cf-workers-native`;
    const documents = new Map<string, Document>();
    for (const suffix of ['', ...project.pages.map((page) => `/docs/${page.slug}`)]) {
      const path = `${base}${suffix}`;
      const html = await readFile(`dist/docs/browser${path}/index.html`, 'utf8');
      documents.set(path, new JSDOM(html).window.document);
    }
    const landing = documents.get(base)!;
    assert.ok(landing.body.textContent?.includes(installed.version));
    assert.doesNotMatch(landing.body.textContent ?? '', /Preview/);
    assert.equal(project.category, 'developer-tools');
    for (const [path, document] of documents) {
      for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
        const href = link.getAttribute('href')!;
        const url = new URL(href, `https://docs.rdlabo.dev${path}/`);
        if (url.origin === 'https://docs.rdlabo.dev' && url.pathname.startsWith(`${base}/docs/`)) {
          const target = documents.get(url.pathname.replace(/\/$/, ''));
          assert.ok(target, `${path}: missing guide ${href}`);
          if (url.hash) {
            const id = url.hash.slice(1);
            assert.ok(
              target.getElementById(id) || target.getElementById(decodeURIComponent(id)),
              `${path}: missing heading ${href}`,
            );
          }
        }
        if (/github\.com\/rdlabo-dev\/cf-workers-native\/(blob|tree)\//.test(href)) {
          assert.ok(
            href.includes(`/v${installed.version}/`),
            `${path}: unpinned repository link ${href}`,
          );
        }
      }
    }
  }
});

test('Stripe Billing links its installation guide to the localized integration and API pages', async () => {
  const pkg = JSON.parse(
    await readFile('node_modules/@capacitor-community/stripe-billing/package.json', 'utf8'),
  );
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const base = `${subPath ? `/${subPath}` : ''}/projects/capacitor-stripe-billing/docs`;
    const [readme, guide, api] = await Promise.all(
      ['readme', 'integration', 'api'].map(async (slug) => {
        const html = await readFile(`dist/docs/browser${base}/${slug}/index.html`, 'utf8');
        return new JSDOM(html, { url: `https://docs.rdlabo.dev${base}/${slug}` }).window.document;
      }),
    );
    assert.ok(
      readme.body.textContent?.includes(
        `npm install --save-exact @capacitor-community/stripe-billing@${pkg.version}`,
      ),
    );
    assert.ok(readme.querySelector(`a[href="${base}/integration"]`));
    assert.ok(
      guide.querySelector(
        `a[href$="/blob/v${pkg.version}/demo/server/README.md#billing-demo-private-preview-test-mode-only"]`,
      ),
    );
    const reference = api.querySelector('.api-reference');
    assert.ok(reference);
    const index = reference.querySelector('ul');
    assert.ok(index);
    assert.ok(index.querySelector(`a[href="${base}/api#presentbuybutton"]`));
    for (const link of index.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      assert.equal(link.pathname, `${base}/api`);
      assert.ok(api.getElementById(decodeURIComponent(link.hash.slice(1))), link.href);
    }
  }
});

test('the AdMob docgen API has its own reviewed modification date in each locale', async () => {
  const project = projectDefinitions.find((entry) => entry.id === 'admob');
  assert.ok(project?.docgenApiUpdatedAt);
  const entries = parseSitemap(await readFile('dist/docs/browser/sitemap.xml', 'utf8'));
  for (const { code, subPath } of PUBLISHED_DOCS_LOCALES) {
    const path = `${subPath ? `/${subPath}` : ''}/projects/${project.slug}/docs/api`;
    const entry = entries.find(({ loc }) => loc === `https://docs.rdlabo.dev${path}`);
    assert.ok(entry, path);
    assert.equal(entry.lastmod, project.docgenApiUpdatedAt[code], path);
  }
});

test('removed Ionic Framework feedback pages stay out of published docs', async () => {
  const sitemap = await readFile('dist/docs/browser/sitemap.xml', 'utf8');
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const locale = subPath ? `${subPath}/` : '';
    for (const project of ['ionic-angular-kit']) {
      const route = `${locale}projects/${project}`;
      assert.ok(!sitemap.includes(`/${route}/docs/feedback`));
      await assert.rejects(() => access(`dist/docs/browser/${route}/docs/feedback/index.html`));
      for (const page of ['', '/docs/getting-started']) {
        const html = await readFile(`dist/docs/browser/${route}${page}/index.html`, 'utf8');
        assert.doesNotMatch(html, /\/docs\/feedback/);
        assert.doesNotMatch(
          html,
          /Ionic Frameworkへの機能要望|Feature requests for Ionic Framework/,
        );
      }
    }
  }
});

test('places locale-specific static 404 pages in the browser output', async () => {
  for (const locale of PUBLISHED_DOCS_LOCALES) {
    const root = join('dist/docs/browser', locale.subPath);
    const html = await readFile(join(root, '404.html'), 'utf8');
    assert.match(html, new RegExp(`<html lang="${locale.code}">`));
    for (const nested of DOCS_LOCALES.filter(({ subPath }) => subPath)) {
      if (locale.subPath || !nested.published) {
        await assert.rejects(access(join(root, nested.subPath)), { code: 'ENOENT' });
      }
    }
  }
});

test('legacy prerender output redirects to an absolute canonical route', async () => {
  const html = await readFile(
    new URL('../dist/docs/browser/stripe/docs/react/index.html', import.meta.url),
    'utf8',
  );
  assert.match(html, /\/projects\/capacitor-stripe\/docs\/react/);
  assert.doesNotMatch(html, /\/stripe\/docs\/projects\/capacitor-stripe/);
});

test('ships permanent edge redirects for canonical documentation paths', async () => {
  const redirects = await readFile(
    new URL('../dist/docs/browser/_redirects', import.meta.url),
    'utf8',
  );

  assert.match(
    redirects,
    /^\/docs\/\* https:\/\/docs\.rdlabo\.dev\/projects\/capacitor-stripe\/docs\/:splat 301$/m,
  );
  assert.match(
    redirects,
    /^\/docs\/identity https:\/\/docs\.rdlabo\.dev\/projects\/capacitor-stripe-identity\/docs\/identity-verification-sheet 301$/m,
  );
  assert.match(
    redirects,
    /^\/ja\/docs\/\* https:\/\/docs\.rdlabo\.dev\/ja\/projects\/capacitor-stripe\/docs\/:splat 301$/m,
  );
  assert.match(
    redirects,
    /^\/src\/rules\/ionic-attr-type-check\.ts https:\/\/docs\.rdlabo\.dev\/projects\/eslint-plugin-rules\/docs\/rules\/ionic-attr-type-check 301$/m,
  );
  assert.match(
    redirects,
    /^\/projects\/ionic-theme-ios27\/docs\/ios-adaptive https:\/\/webview-native-ui\.com\/projects\/ionic-theme-ios27\/docs\/readme 301$/m,
  );
  assert.match(
    redirects,
    /^\/ja\/projects\/ionic-theme-ios27\/docs\/ios-adaptive https:\/\/webview-native-ui\.com\/ja\/projects\/ionic-theme-ios27\/docs\/readme 301$/m,
  );
});

test('prerender output includes localized SEO metadata', async () => {
  const html = await readFile(
    new URL('../dist/docs/browser/ja/projects/capacitor-admob/index.html', import.meta.url),
    'utf8',
  );
  assert.match(html, /<html lang="ja"/);
  assert.match(
    html,
    /rel="canonical" href="https:\/\/docs\.rdlabo\.dev\/ja\/projects\/capacitor-admob"/,
  );
  assert.match(html, /hreflang="en"/);
  assert.match(html, /hreflang="ja"/);
  assert.match(
    html,
    /property="og:image" content="https:\/\/docs\.rdlabo\.dev\/assets\/brand\/og-card\.png"/,
  );
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /data-rdlabo-json-ld/);
  assert.match(html, /"@type":"BreadcrumbList"/);
});

test('prerenders intent-focused metadata for high-impression documentation pages', async () => {
  const cases = [
    {
      path: 'projects/capacitor-stripe/index.html',
      title: 'Capacitor Stripe Plugin Documentation | rdlabo',
      description:
        'Integrate Stripe PaymentSheet, Apple Pay, and Google Pay in Capacitor apps with @capacitor-community/stripe for iOS, Android, and web.',
    },
    {
      path: 'projects/capacitor-stripe/docs/configuration/index.html',
      title: 'Configure Capacitor Stripe for iOS, Android, and Web | rdlabo',
      description:
        'Configure @capacitor-community/stripe with a publishable key and platform settings before presenting PaymentSheet, Apple Pay, or Google Pay.',
    },
    {
      path: 'projects/eslint-plugin-rules/docs/rules/index.html',
      title: 'Angular, Ionic, and TypeScript ESLint Rules | rdlabo',
      description:
        'Browse every @rdlabo/eslint-plugin-rules rule for Angular Signals, Ionic components, component boundaries, forms, and safe asynchronous code.',
    },
    {
      path: 'projects/capacitor-admob/docs/interstitial/index.html',
      title: 'Capacitor AdMob Interstitial Ads Guide | rdlabo',
      description:
        'Prepare, show, and handle interstitial ad events in Capacitor apps with @capacitor-community/admob on iOS and Android.',
    },
  ] as const;

  for (const entry of cases) {
    const html = await readFile(
      new URL(`../dist/docs/browser/${entry.path}`, import.meta.url),
      'utf8',
    );
    assert.ok(html.includes(`<title>${entry.title}</title>`), entry.path);
    assert.ok(html.includes(`<meta name="description" content="${entry.description}"`), entry.path);
  }
});

test('prerenders current and past public sponsors in both locales', async () => {
  const [english, japanese] = await Promise.all([
    readFile(new URL('../dist/docs/browser/support/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../dist/docs/browser/ja/support/index.html', import.meta.url), 'utf8'),
  ]);

  for (const html of [english, japanese]) {
    for (const sponsor of [...CURRENT_SPONSORS, ...PAST_SPONSORS]) {
      assert.match(html, new RegExp(`href="${sponsor.profileUrl}"`));
    }
    assert.match(html, /(?:Sponsor from \$5\/month|月5ドルから支援する)/);
    assert.doesNotMatch(html, /monthlyPriceInDollars/);
  }
  if (CURRENT_SPONSORS.length > 0) {
    assert.match(english, />Current sponsors</);
    assert.match(japanese, />現在のスポンサー</);
  }
  if (PAST_SPONSORS.length > 0) {
    assert.match(english, />Past sponsors</);
    assert.match(japanese, />過去のスポンサー</);
  }
});

test('Japanese home prerender uses slashless canonical SEO URLs and clear site navigation', async () => {
  const html = await readFile(
    new URL('../dist/docs/browser/ja/index.html', import.meta.url),
    'utf8',
  );
  assert.match(html, /rel="canonical" href="https:\/\/docs\.rdlabo\.dev\/ja"/);
  assert.match(html, /property="og:url" content="https:\/\/docs\.rdlabo\.dev\/ja"/);
  assert.match(html, /hreflang="ja" href="https:\/\/docs\.rdlabo\.dev\/ja"/);
  assert.doesNotMatch(html, /rel="canonical" href="https:\/\/docs\.rdlabo\.dev\/ja\/"/);
  assert.doesNotMatch(html, /property="og:url" content="https:\/\/docs\.rdlabo\.dev\/ja\/"/);
  assert.doesNotMatch(html, /hreflang="ja" href="https:\/\/docs\.rdlabo\.dev\/ja\/"/);
  assert.match(
    html,
    /<a(?=[^>]*\bclass="docs-brand[^"]*")(?=[^>]*\bhref="https:\/\/rdlabo\.dev\/")[^>]*>/,
  );
  assert.doesNotMatch(html, /<a[^>]*href="https:\/\/rdlabo\.dev\/"[^>]*target="_blank"[^>]*>/);
  assert.match(html, /class="docs-home-link[^"]*"[^>]*href="\/ja"/);
  assert.match(html, />docs</);
  assert.match(html, /(?:href="\/ja"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/ja")/);
  assert.match(html, /data-rdlabo-json-ld/);
  assert.match(html, /"url":"https:\/\/docs\.rdlabo\.dev\/ja"/);
  assert.match(html, /"inLanguage":"ja"/);
  assert.match(html, /"@type":"WebPage"/);
  assert.match(html, /"@id":"https:\/\/docs\.rdlabo\.dev\/#website"/);
});

test('prerendered docs mark current location and hide empty search hosts', async () => {
  const [home, support, landing, docPage, _japaneseLanding] = await Promise.all([
    readFile(new URL('../dist/docs/browser/index.html', import.meta.url), 'utf8'),
    readFile(new URL('../dist/docs/browser/support/index.html', import.meta.url), 'utf8'),
    readFile(
      new URL('../dist/docs/browser/projects/ionic-angular-kit/index.html', import.meta.url),
      'utf8',
    ),
    readFile(
      new URL(
        '../dist/docs/browser/projects/ionic-angular-kit/docs/forms/index.html',
        import.meta.url,
      ),
      'utf8',
    ),
    readFile(
      new URL('../dist/docs/browser/ja/projects/ionic-angular-kit/index.html', import.meta.url),
      'utf8',
    ),
  ]);

  assert.match(home, /(?:href="\/"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/")/);
  assert.match(
    support,
    /(?:href="\/support"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/support")/,
  );
  assert.match(
    landing,
    /(?:href="\/projects\/ionic-angular-kit"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/projects\/ionic-angular-kit")/,
  );
  assert.match(
    docPage,
    /(?:href="\/projects\/ionic-angular-kit\/docs\/forms"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/projects\/ionic-angular-kit\/docs\/forms")/,
  );
  assert.doesNotMatch(
    docPage,
    /href="\/projects\/ionic-angular-kit"(?![^>]*\/docs\/)[^>]*aria-current="page"|aria-current="page"[^>]*href="\/projects\/ionic-angular-kit"(?![^>]*\/docs\/)/,
  );
  const [docsStyles, siteStyles] = await Promise.all([
    readFile(new URL('../projects/docs/src/styles.css', import.meta.url), 'utf8'),
    readFile(new URL('../projects/web-site/src/styles.css', import.meta.url), 'utf8'),
  ]);
  assert.match(docsStyles, /pagefind-modal-trigger\.docs-search:empty\s*\{\s*display:\s*none;/);
  assert.match(siteStyles, /pagefind-modal-trigger\.site-search:empty\s*\{\s*display:\s*none;/);
});

test('prerendered docs shell stays layout-neutral before bootstrap', async () => {
  const html = await readFile(new URL('../dist/docs/browser/index.html', import.meta.url), 'utf8');
  assert.match(html, /data-rdlabo-json-ld/);
  assert.match(html, /"@type":"WebSite"/);
  assert.match(html, /"url":"https:\/\/docs\.rdlabo\.dev\/"/);
  const shell = html.match(/<div\b[^>]*\bclass="[^"]*\bdocs-shell\b[^"]*"[^>]*>/)?.[0];
  assert.ok(shell, 'docs-shell must be present in prerendered index.html');
  assert.doesNotMatch(shell, /\blayout-ready\b/);
  assert.match(shell, /lg:grid-cols-\[304px_minmax\(0,1fr\)\]/);

  const toggle = html.match(/<button\b[^>]*\baria-controls="docs-sidebar"[^>]*>/)?.[0];
  assert.ok(toggle, 'sidebar toggle must be present in prerendered index.html');
  assert.doesNotMatch(toggle, /\baria-expanded\b/);

  const sidebar = html.match(/<aside\b[^>]*\bid="docs-sidebar"[^>]*>/)?.[0];
  assert.ok(sidebar, 'docs-sidebar must be present in prerendered index.html');
  assert.match(sidebar, /lg:translate-x-0/);
  assert.doesNotMatch(sidebar, /\binert\b/);

  const css = await readFile(new URL('../projects/docs/src/app/app.css', import.meta.url), 'utf8');
  assert.match(
    css,
    /@media\s*\(\s*max-width:\s*1023px\s*\)[\s\S]*?\.docs-shell:not\(\.layout-ready\)\s+#docs-sidebar\s*\{[\s\S]*?visibility:\s*hidden;[\s\S]*?transform:\s*translateX\(-100%\);/,
  );
});

test('prerendered docs pages include breadcrumb JSON-LD with canonical HTTPS item URLs', async () => {
  const [docsPage, support] = await Promise.all([
    readFile(
      new URL(
        '../dist/docs/browser/projects/capacitor-admob/docs/readme/index.html',
        import.meta.url,
      ),
      'utf8',
    ),
    readFile(new URL('../dist/docs/browser/support/index.html', import.meta.url), 'utf8'),
  ]);

  assert.match(docsPage, /"@type":"BreadcrumbList"/);
  assert.match(docsPage, /"item":"https:\/\/docs\.rdlabo\.dev\/"/);
  assert.match(docsPage, /"item":"https:\/\/docs\.rdlabo\.dev\/projects\/capacitor-admob"/);
  assert.match(
    docsPage,
    /"item":"https:\/\/docs\.rdlabo\.dev\/projects\/capacitor-admob\/docs\/readme"/,
  );

  assert.match(support, /"@type":"BreadcrumbList"/);
  assert.match(support, /"item":"https:\/\/docs\.rdlabo\.dev\/support"/);
});

test('visible docs breadcrumbs use canonical locale home paths', async () => {
  const [english, japanese] = await Promise.all([
    readFile(
      new URL(
        '../dist/docs/browser/projects/ionic-angular-kit/docs/forms/index.html',
        import.meta.url,
      ),
      'utf8',
    ),
    readFile(
      new URL(
        '../dist/docs/browser/ja/projects/ionic-angular-kit/docs/forms/index.html',
        import.meta.url,
      ),
      'utf8',
    ),
  ]);
  const englishBreadcrumb = english.match(
    /<nav[^>]*aria-label="Breadcrumb"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  const japaneseBreadcrumb = japanese.match(
    /<nav[^>]*aria-label="パンくずリスト"[^>]*>[\s\S]*?<\/nav>/,
  )?.[0];
  assert.ok(englishBreadcrumb);
  assert.ok(japaneseBreadcrumb);
  assert.match(englishBreadcrumb, /href="\/"/);
  assert.match(japaneseBreadcrumb, /href="\/ja"/);
  assert.doesNotMatch(japaneseBreadcrumb, /href="\/ja\/"/);
});

test('prerendered locales include reusable hydration data', async () => {
  const route = '/projects/capacitor-stripe/docs/configuration';
  const nestedRoute = '/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal';
  const pages = await Promise.all(
    PUBLISHED_DOCS_LOCALES.flatMap(({ subPath }) => {
      const prefix = subPath ? `${subPath}/` : '';
      return [
        [`${prefix}index.html`, '/'],
        [`${prefix}${route.slice(1)}/index.html`, route],
        [`${prefix}${nestedRoute.slice(1)}/index.html`, nestedRoute],
      ];
    }).map(async ([path, initialUrl]) => ({
      html: await readFile(new URL(`../dist/docs/browser/${path}`, import.meta.url), 'utf8'),
      initialUrl,
    })),
  );

  for (const { html, initialUrl } of pages) {
    assert.doesNotMatch(html, /\bngskiphydration\b/);
    assert.match(html, /\bngh="/);

    const serializedState = html.match(
      /<script id="ng-state" type="application\/json">([^<]+)<\/script>/,
    )?.[1];
    assert.ok(serializedState, 'prerendered page must include Angular hydration state');
    const state = JSON.parse(serializedState) as {
      __nghData__?: unknown[];
      'rdlabo-docs-initial-url'?: string;
    };
    const hydrationData = state.__nghData__;
    assert.ok(hydrationData?.length, 'Angular hydration state must include reusable views');
    assert.equal(state['rdlabo-docs-initial-url'], initialUrl);
  }
});

test('builds bounded search indexes for every published language with the component UI', async () => {
  const searchDirectory = new URL('../dist/docs/browser/pagefind/', import.meta.url);
  const files = await readdir(searchDirectory, { recursive: true });
  assert.ok(files.includes('pagefind-component-ui.js'));
  assert.ok(files.includes('pagefind-component-ui.css'));
  const canonicalPages = PROJECTS_EN.filter((project) => !project.hostedUrl).reduce(
    (count, project) => count + 1 + project.pages.length,
    2, // Home and support pages.
  );
  for (const { code } of PUBLISHED_DOCS_LOCALES) {
    assert.ok(
      files.some((file) => new RegExp(`^pagefind\\.${code}_.+\\.pf_meta$`).test(file)),
      code,
    );
    assert.equal(
      files.filter((file) => new RegExp(`^fragment/${code}_.+\\.pf_fragment$`).test(file)).length,
      canonicalPages,
      `${code} search index must contain only canonical pages`,
    );
  }
  const indexedStripePages = new Map<
    string,
    { content: string; filters: Record<string, string[]>; meta?: { image?: string } }
  >();
  for (const file of files.filter(
    (file) => file.startsWith('fragment/') && file.endsWith('.pf_fragment'),
  )) {
    const json = gunzipSync(await readFile(join(searchDirectory.pathname, file)))
      .toString('utf8')
      .replace(/^pagefind_dcd/, '');
    const fragment = JSON.parse(json) as {
      url: string;
      content: string;
      filters: Record<string, string[]>;
    };
    if (/\/projects\/capacitor-stripe(?:\/docs\/configuration)?\/$/.test(fragment.url))
      indexedStripePages.set(fragment.url, fragment);
  }
  for (const { subPath, code } of PUBLISHED_DOCS_LOCALES) {
    for (const page of ['', '/docs/configuration']) {
      const prefix = subPath ? `${subPath}/` : '';
      const html = await readFile(
        `dist/docs/browser/${prefix}projects/capacitor-stripe${page}/index.html`,
        'utf8',
      );
      const dom = new JSDOM(html);
      const config = dom.window.document.querySelector('pagefind-config');
      const trigger = dom.window.document.querySelector('pagefind-modal-trigger');
      assert.equal(config?.getAttribute('lang'), code);
      assert.ok(trigger && config && !!(config.compareDocumentPosition(trigger) & 4));
      const indexed = indexedStripePages.get(`/${prefix}projects/capacitor-stripe${page}/`);
      assert.ok(indexed, `${prefix}${page}: indexed canonical page`);
      assert.deepEqual(indexed.filters['project'], ['stripe']);
      assert.deepEqual(indexed.filters['category'], ['capacitor-plugins']);
      const sponsorAvatars = Array.from(
        dom.window.document.querySelectorAll('app-footer-sponsors img'),
        (image) => image.getAttribute('src'),
      );
      assert.ok(
        !sponsorAvatars.includes(indexed.meta?.image ?? ''),
        `${prefix}${page}: sponsor avatars must not become document search thumbnails`,
      );
      assert.doesNotMatch(
        indexed.content,
        /capacitor-plugins/,
        `${prefix}${page}: filter metadata must not pollute searchable content or excerpts`,
      );
      if (page) {
        const editLabel = dom.window.document
          .querySelector('article a[href*="/edit/"]')
          ?.textContent.trim();
        assert.ok(editLabel);
        assert.ok(
          !indexed.content.replaceAll('\u200b', '').includes(editLabel),
          `${prefix}${page}: edit links must stay out of search results`,
        );
      }
      dom.window.close();
    }
  }
  const sizes = await Promise.all(
    files.map(async (file) => {
      const entry = await stat(join(searchDirectory.pathname, file));
      return entry.isFile() ? entry.size : 0;
    }),
  );
  assert.ok(
    // Aggregate budget for the complete Pagefind output across all published locales.
    sizes.reduce((total, size) => total + size, 0) < 9.25 * 1024 * 1024,
    'Search bundle must remain under 9.25 MiB across all published locales',
  );
});

test('Workers landing pages and guides expose distinct Cloudflare Workers metadata in all locales', async () => {
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const project of projectDefinitions.filter(
      (entry) => entry.id.startsWith('workers-') && entry.category === 'developer-tools',
    )) {
      for (const page of [undefined, ...project.pages]) {
        const path = `${subPath ? `/${subPath}` : ''}/projects/${project.slug}${page ? `/docs/${page.slug}` : ''}`;
        const html = await readFile(
          new URL(`../dist/docs/browser${path}/index.html`, import.meta.url),
          'utf8',
        );
        const document = new JSDOM(html).window.document;
        const title = document.title;
        const description =
          document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
        assert.match(title, /Cloudflare[ -]Workers/, path);
        assert.match(description, /Cloudflare[ -]Workers/, path);
        assert.ok(!titles.has(title), `duplicate title: ${path}`);
        assert.ok(!descriptions.has(description), `duplicate description: ${path}`);
        titles.add(title);
        descriptions.add(description);
        assert.equal(
          document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
          `https://docs.rdlabo.dev${path}`,
        );
        if (!page)
          assert.match(document.querySelector('h1')?.textContent ?? '', /Cloudflare Workers/, path);
      }
    }
    assert.equal(titles.size, 23);
  }
});

test('project entry pages link to localized onboarding, references, and support', async () => {
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const locale = subPath ? `${subPath}/` : '';
    for (const project of projectDefinitions.filter((project) => !project.hostedUrl)) {
      const html = await readFile(
        new URL(
          `../dist/docs/browser/${locale}projects/${project.slug}/index.html`,
          import.meta.url,
        ),
        'utf8',
      );
      const dom = new JSDOM(html);
      const document = dom.window.document;
      const landing = document.querySelector('.project-landing');
      assert.ok(landing, `${locale}${project.slug}: landing page`);
      assert.equal(landing.querySelectorAll('h1').length, 1);
      assert.equal(
        landing.querySelector('.project-support a')?.getAttribute('href'),
        `/${locale}support`,
      );
      const start = landing
        .querySelector('.project-actions a[href*="/docs/"]')
        ?.getAttribute('href');
      assert.ok(
        start?.startsWith(`/${locale}projects/${project.slug}/docs/`),
        `${project.slug}: onboarding`,
      );
      for (const link of landing.querySelectorAll('#documentation a')) {
        const href = link.getAttribute('href');
        if (project.id === 'agent-inside' && href) {
          const source = project.repositoryUrl + '/blob/' + project.englishDocsRef + '/';
          if (
            [
              'examples/typescript/booking.mts',
              'examples/python/booking.py',
              'examples/storage/README.md#redis-and-valkey',
              'examples/storage/README.md#cloudflare-durable-objects',
              'examples/typescript/serverless-nestjs/README.md',
            ].some((file) => href === source + file)
          )
            continue;
          if (
            href ===
              '/projects/agent-inside/playground?lang=' +
                (subPath || 'en') +
                '&from=getting-started' ||
            [
              '/projects/agent-inside/reference/current/python',
              '/projects/agent-inside/reference/current/typescript',
            ].includes(href)
          ) {
            await access(join('dist/docs/browser', href.split('?')[0], 'index.html'));
            continue;
          }
        }
        assert.ok(href?.startsWith(`/${locale}projects/${project.slug}/docs/`));
        await access(new URL(`../dist/docs/browser${href}/index.html`, import.meta.url));
      }
      dom.window.close();
    }
  }
});

test('ESLint companion guides are reachable from each project entry and introduction', async () => {
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const locale = subPath ? `${subPath}/` : '';
    for (const [slug, intro] of [
      ['workers-timezone', 'readme'],
      ['ionic-angular-kit', 'getting-started'],
    ]) {
      const path = `/${locale}projects/${slug}`;
      for (const entry of ['', `/docs/${intro}`]) {
        const html = await readFile(
          new URL(`../dist/docs/browser${path}${entry}/index.html`, import.meta.url),
          'utf8',
        );
        const dom = new JSDOM(html);
        const content = dom.window.document.querySelector(entry ? '.znc' : '.project-landing');
        assert.ok(
          content?.querySelector(`a[href="${path}/docs/eslint"]`),
          `${path}${entry}: direct ESLint guide link`,
        );
        dom.window.close();
      }
      const html = await readFile(
        new URL(`../dist/docs/browser${path}/docs/eslint/index.html`, import.meta.url),
        'utf8',
      );
      const dom = new JSDOM(html);
      assert.match(dom.window.document.querySelector('h1')?.textContent ?? '', /ESLint/);
      assert.ok(
        dom.window.document.querySelector('.znc')?.textContent?.includes('--max-warnings 0'),
      );
      dom.window.close();
    }
  }
});

test('Local LLM documents Chrome text support in both locales', async () => {
  const installedPackage = JSON.parse(
    await readFile(
      new URL('../node_modules/@rdlabo/capacitor-local-llm/package.json', import.meta.url),
      'utf8',
    ),
  ) as { version: string };
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const locale = subPath ? `${subPath}/` : '';
    const base = `/${locale}projects/capacitor-local-llm`;
    const landing = new JSDOM(
      await readFile(new URL(`../dist/docs/browser${base}/index.html`, import.meta.url), 'utf8'),
    );
    assert.match(
      landing.window.document.querySelector('.project-version')?.textContent ?? '',
      new RegExp(installedPackage.version.replaceAll('.', '\\.')),
    );
    assert.match(
      landing.window.document.querySelector('.project-summary')?.textContent ?? '',
      /Chrome/,
    );
    assert.ok(landing.window.document.querySelector(`#documentation a[href="${base}/docs/web"]`));
    landing.window.close();
    const web = new JSDOM(
      await readFile(
        new URL(`../dist/docs/browser${base}/docs/web/index.html`, import.meta.url),
        'utf8',
      ),
    );
    assert.match(web.window.document.querySelector('h1')?.textContent ?? '', /Chrome/);
    const content = web.window.document.querySelector('.znc')?.textContent ?? '';
    for (const term of [
      'Prompt API',
      'localhost',
      'LOCAL_LLM_INVALID_OPTIONS',
      'LOCAL_LLM_UNSUPPORTED',
    ]) {
      assert.ok(content.includes(term), `${locale}: ${term}`);
    }
    web.window.close();
    const intro = new JSDOM(
      await readFile(
        new URL(`../dist/docs/browser${base}/docs/readme/index.html`, import.meta.url),
        'utf8',
      ),
    );
    assert.ok(intro.window.document.querySelector(`.znc a[href="${base}/docs/web"]`));
    assert.doesNotMatch(
      intro.window.document.querySelector('.znc')?.textContent ?? '',
      /Web execution is unsupported|Web実行は非対応/,
    );
    intro.window.close();
  }
});

test('Agent Inside lists guides, examples and references in README order in every locale', async () => {
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    const base = join('dist/docs/browser', subPath, 'projects/agent-inside');
    const overview = new JSDOM(await readFile(join(base, 'index.html'), 'utf8'));
    const index = new JSDOM(await readFile(join(base, 'docs/getting-started/index.html'), 'utf8'));
    try {
      const links = (dom: JSDOM, selector: string) =>
        Array.from(dom.window.document.querySelectorAll(selector), (a) => a.getAttribute('href')!);
      const toc = links(overview, '#documentation li a[href]').slice(1);
      const project = projectDefinitions.find((p) => p.id === 'agent-inside')!;
      const prefix = (subPath ? '/' + subPath : '') + '/projects/agent-inside/docs/';
      assert.deepEqual(
        toc.filter((href) => href.startsWith(prefix)),
        project.pages.slice(1).map(({ slug }) => prefix + slug),
        base,
      );
      // The two SDK references, Playground and five repository examples accompany the guides.
      assert.equal(toc.filter((href) => !href.startsWith(prefix)).length, 8, base);
      const revision = project.englishDocsRef!;
      assert.equal(
        overview.window.document.querySelector('.project-version')?.textContent?.trim(),
        'main · ' + revision.slice(0, 7),
      );
      const article = index.window.document.querySelector('article [appHeadingLinks]')!;
      assert.ok(article.querySelector('table'));
      assert.ok(article.querySelector('pre code'));
      assert.ok(article.querySelector('img[src="/agent-inside/getting-started.svg"][alt]'));
      assert.ok(!article.textContent.includes('flowchart TD'));
      assert.ok(!article.textContent.includes('Shared guides'));
      if (!subPath) {
        assert.equal(
          overview.window.document.querySelector('.project-hero h1')?.textContent,
          'Your app already has what an AI agent needs.',
        );
        assert.ok(article.textContent.includes('Your app already has what an AI agent needs.'));
      }
      assert.deepEqual(links(index, '.project-navigation-pages a[href]').slice(2), toc, base);
    } finally {
      overview.window.close();
      index.window.close();
    }
  }
});

test('Agent Inside serves one static playground and preserves the source SDK and locale', async () => {
  const path = '/projects/agent-inside/playground';
  const index = await readFile(join('dist/docs/browser', path, 'index.html'), 'utf8');
  assert.ok(index.includes(`<base href="${path}/">`));
  for (const asset of [
    'index.html',
    'python/worker.js',
    'python/turn_bg.wasm',
    'pyodide/pyodide.asm.wasm',
    'agent_inside/__init__.py',
  ]) {
    assert.ok((await stat(join('dist/docs/browser', path, asset))).size > 0, asset);
  }
  for (const { code, subPath } of PUBLISHED_DOCS_LOCALES) {
    const base = 'dist/docs/browser/' + (subPath ? subPath + '/' : '') + 'projects/agent-inside';
    for (const [route, selector] of [
      ['', '.project-actions a'],
      ['/docs/typescript-agent', 'article a[href*="/playground?"]'],
      ['/docs/python-mcp', 'article a[href*="/playground?"]'],
      ['/docs/python-mcp-example', 'article a[href*="/playground?"]'],
      ['/docs/typescript-authorization', 'article a[href*="/playground?"]'],
      ['/docs/typescript', 'article a[href*="/playground?"]'],
      ['/docs/typescript-quickstart', 'article a[href*="/playground?"]'],
      ['/docs/python-quickstart', 'article a[href*="/playground?"]'],
      ['/docs/typescript-drafts', 'article a[href*="demo=walkthrough"]'],
    ]) {
      const dom = new JSDOM(await readFile(base + route + '/index.html', 'utf8'));
      const link = dom.window.document.querySelector(selector);
      assert.ok(link, base + route);
      const url = new URL(link.getAttribute('href')!, 'https://docs.rdlabo.dev');
      assert.equal(url.pathname, path);
      assert.equal(url.searchParams.get('lang'), code);
      assert.equal(url.searchParams.get('from'), route.split('/').pop() || 'getting-started');
      assert.equal(url.searchParams.get('sdk'), route.includes('python') ? 'py' : null);
      const demos: Record<string, string> = {
        '/docs/typescript-agent': 'inventory',
        '/docs/python-mcp': 'shared',
        '/docs/python-mcp-example': 'shared',
        '/docs/typescript-authorization': 'shared',
        '/docs/typescript-drafts': 'walkthrough',
      };
      assert.equal(url.searchParams.get('demo'), demos[route] ?? null);
      if (route.endsWith('-quickstart')) assert.equal(url.searchParams.has('scenario'), false);
      assert.equal(url.searchParams.get('view'), demos[route] === 'shared' ? 'mcp' : null);
      dom.window.close();
    }
  }
});

test('Agent Inside keeps archived API links usable and identifies the migration path', async () => {
  const project = '/projects/agent-inside';
  const root = 'dist/docs/browser';
  for (const [sdk, target] of [
    ['typescript', 'typescript'],
    ['typescript', 'typescript/core/agent-inside-core'],
    ['python', 'python'],
  ]) {
    const url = project + '/reference/' + target;
    const reference = new JSDOM(await readFile(root + url + '/index.html', 'utf8'));
    assert.ok(reference.window.document.querySelector('main h1')?.textContent);
    assert.ok(reference.window.document.querySelector('main code'));
    assert.ok(
      reference.window.document.querySelector(`a[href="${project}/docs/${sdk}-migration"]`),
    );
    assert.match(reference.window.document.title, /0.2 archive/);
    reference.window.close();
    for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
      await access(join(root, subPath, project, 'docs', sdk + '-migration', 'index.html'));
    }
  }
});

test('Agent Inside guides link to current SDK references and existing fragment IDs in every locale', async () => {
  const root = 'dist/docs/browser';
  const base = '/projects/agent-inside';
  for (const { subPath } of PUBLISHED_DOCS_LOCALES) {
    for (const [slug, target] of [
      ['', 'typescript'],
      ['', 'python'],
      ['typescript-tools-reference', 'typescript/core#tool'],
      ['typescript-tools-reference', 'typescript/core#toolservices'],
      ['python-inputs', 'python#attachment'],
      ['typescript-agent-reference', 'typescript/core#createagent'],
      ['typescript-mcp', 'typescript/mcp#createmcpserver'],
      ['python-tools-reference', 'python#tool'],
      ['python-agent-reference', 'python#agent'],
      ['python-mcp', 'python#create_mcp_server'],
    ]) {
      const href = base + '/reference/current/' + target;
      const file = join(root, subPath, base, slug ? 'docs' : '', slug, 'index.html');
      const html = await readFile(file, 'utf8');
      assert.ok(html.includes('href="' + href + '"'), file + ' -> ' + href);
      const [path, id] = href.split('#');
      const reference = await readFile(join(root, path, 'index.html'), 'utf8');
      assert.doesNotMatch(reference, /&lt;!-- Generated by npm run prebuild/);
      const sdk = target.split(/[/#]/)[0];
      assert.ok(reference.includes(base + '/docs/' + sdk + '-agent-reference'));
      if (id) assert.ok(reference.includes('id="' + id + '"'), href);
    }
  }
});
