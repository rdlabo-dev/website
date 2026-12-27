import { access, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import fm from 'front-matter';
import markdownToHtml from 'zenn-markdown-html';
import { JSDOM } from 'jsdom';
import { format as formatWithPrettier } from 'prettier';
import {
  documentationSources,
  type Locale,
  localize,
  projectCategoryDefinitions,
  projectDefinitions,
  type ProjectDefinition,
  type ProjectPageDefinition,
} from './project-manifest';
import { localizedPublicPath } from '../projects/docs/src/app/locale-path';
import { playgroundUrl } from '../projects/docs/src/app/docs/agent-inside-playground';
import { SITE_CONFIG } from '../projects/docs/src/app/site-config';
import { enforceGeneratedHtmlPolicy } from './html-policy';
import { compactDocsHtml } from './compact-docs-html';
import {
  addHeadingAliases,
  restoreFragmentAnchors,
  normalizeImportedReadmeHeadings,
  resolveGeneratedHeadingId,
} from './markdown-headings';
import { docgenApiAnchors, normalizeDocgenAnchors, splitDocgenReadme } from './docgen-readme';
import { prepareDocgenMarkdown, restoreDocgenInlineCode } from './docgen-inline-code';
import {
  fetchEnglishProjectMarkdown,
  fetchEnglishProjectReadme,
  repositorySourceLabel,
  repositoryRawUrl,
} from './package-repository';
import {
  apiAnchorFragments,
  expandApiPlaceholders,
  extractPackageReadmeParts,
  extractRdlaboDocsPick,
  normalizePackageMarkdown,
  rewritePackageDocLinks,
  rewriteRelativeDocLinks,
  rewriteRepositoryResourceLinks,
  stripLeadingH1,
  stripRdlaboDocsOmit,
} from './package-markdown';
import { assertValidContentUpdatedAt, formatSitemapLastmod } from './seo-dates';
import { groupRelatedArticlesByLibrary, type RelatedArticle } from './article-relations';
import { ARTICLE_SUMMARIES } from '../projects/web-site/src/app/generated/article-catalog.generated';
import { apiMarkdown } from './docgen-api';
import {
  docsLocalePrefix,
  PUBLISHED_DOCS_LOCALES,
  requiresDocsTranslationReview,
} from '../shared/docs-locales';
import { validateDocsLocaleConfiguration } from './docs-locale-config';
import { assertReviewedDocsTranslation, translateApiText } from './docs-translation-review';
import { preserveSourceHeadingLinks } from './localized-heading-anchors';

const root = resolve(process.cwd());
const docsRepositoryUrl = 'https://github.com/rdlabo-dev/website';
function rewriteAgentMarkdownLinks(
  markdown: string,
  project: ProjectDefinition,
  locale: Locale,
): string {
  const localePrefix = docsLocalePrefix(locale);
  let rewritten = markdown.replaceAll(
    '](https://docs.rdlabo.dev/projects/',
    `](${localePrefix}/projects/`,
  );
  rewritten = rewritten.replaceAll('](/docs/', `](${localePrefix}/projects/${project.slug}/docs/`);
  for (const target of projectDefinitions) {
    rewritten = rewritten.replaceAll(
      `](/${target.id}/docs/`,
      `](${localePrefix}/projects/${target.slug}/docs/`,
    );
    rewritten = rewritten.replaceAll(
      `](/${target.id})`,
      `](${localePrefix}/projects/${target.slug})`,
    );
    rewritten = rewritten.replaceAll(
      `](/${target.id}/`,
      `](${localePrefix}/projects/${target.slug}/`,
    );
  }
  return rewritten;
}

async function renderCode(markdown: string): Promise<{ file: string; lines: string[] }> {
  const parsed = fm<{ title?: string; file?: string }>(markdown);
  const dom = new JSDOM(await markdownToHtml(parsed.body));
  const code = dom.window.document.querySelector('pre code');
  return {
    file:
      dom.window.document.querySelector('.code-block-filename')?.textContent?.trim() ||
      parsed.attributes.file ||
      parsed.attributes.title ||
      'example.ts',
    lines: Array.from(code?.querySelectorAll(':scope > .line') ?? []).map((line, index) =>
      enforceGeneratedHtmlPolicy(line.innerHTML, `code example line ${index + 1}`),
    ),
  };
}

function formatApiEntries(document: Document): void {
  const body = document.body;
  for (const heading of Array.from(body.children)) {
    if (heading.tagName !== 'H4' || heading.parentElement !== body) continue;
    const kind = heading.querySelector(':scope > code')?.textContent?.trim();
    if (
      !kind ||
      ![
        'method',
        'interface',
        'type alias',
        'enum',
        'class',
        'component',
        'directive',
        'function',
        'module',
        'command',
        'stylesheet',
        'rule',
      ].includes(kind)
    )
      continue;

    const section = document.createElement('section');
    section.className = 'api-entry';
    body.insertBefore(section, heading);

    let sibling: Element | null = heading;
    while (sibling && (sibling === heading || !/^H[234]$/.test(sibling.tagName))) {
      const next = sibling.nextElementSibling;
      section.appendChild(sibling);
      sibling = next;
    }

    for (const paragraph of Array.from(section.querySelectorAll(':scope > p'))) {
      const children = Array.from(paragraph.children);
      const hasOnlyOneCodeElement =
        children.length === 1 &&
        children[0].tagName === 'CODE' &&
        Array.from(paragraph.childNodes).every(
          (node) => node === children[0] || !node.textContent?.trim(),
        );
      if (hasOnlyOneCodeElement) paragraph.classList.add('api-signature');
    }
  }
}

function annotateDocgenApiEntries(document: Document): void {
  const categoryKinds = new Map([
    ['Interfaces', 'interface'],
    ['インターフェース', 'interface'],
    ['Schnittstellen', 'interface'],
    ['接口', 'interface'],
    ['Type Aliases', 'type alias'],
    ['型エイリアス', 'type alias'],
    ['Alias de type', 'type alias'],
    ['Alias de types', 'type alias'],
    ['Typaliase', 'type alias'],
    ['Alias de tipos', 'type alias'],
    ['类型别名', 'type alias'],
    ['Enums', 'enum'],
    ['列挙型', 'enum'],
    ['Énumérations', 'enum'],
    ['Aufzählungen', 'enum'],
    ['Enumeraciones', 'enum'],
    ['枚举', 'enum'],
  ]);
  let categoryKind: string | undefined;

  for (const heading of Array.from(document.body.children)) {
    if (heading.tagName === 'H3') {
      const headingText = heading.textContent?.trim() ?? '';
      categoryKind = categoryKinds.get(headingText);
      if (categoryKind) continue;

      const methodHeading = document.createElement('h4');
      for (const attribute of Array.from(heading.attributes)) {
        methodHeading.setAttribute(attribute.name, attribute.value);
      }
      const kind = document.createElement('code');
      kind.textContent = 'method';
      methodHeading.append(kind, document.createTextNode(` ${headingText}`));
      heading.replaceWith(methodHeading);
      continue;
    }

    if (heading.tagName !== 'H4' || !categoryKind) continue;
    const kind = document.createElement('code');
    kind.textContent = categoryKind;
    heading.prepend(kind, document.createTextNode(' '));
  }
}

function formatApiReference(document: Document): void {
  const body = document.body;
  const root = document.createElement('div');
  root.className = 'api-reference';
  while (body.firstChild) root.appendChild(body.firstChild);
  body.appendChild(root);
}

function localizeProject(project: ProjectDefinition, locale: Locale, version: string) {
  if (project.entryGuideSlugs) {
    const slugs = project.entryGuideSlugs;
    if (
      slugs.length > 3 ||
      new Set(slugs).size !== slugs.length ||
      slugs.some(
        (slug) =>
          slug === project.pages[0]?.slug ||
          slug === 'api' ||
          !project.pages.some((page) => page.slug === slug),
      )
    ) {
      throw new Error(
        `${project.id}: entryGuideSlugs must select up to three distinct guide pages`,
      );
    }
  }
  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    shortName: project.localizedShortName
      ? localize(project.localizedShortName, locale)
      : project.shortName,
    packageName: project.packageName,
    repositoryUrl: project.repositoryUrl,
    ...(project.repositoryBrowseUrl ? { repositoryBrowseUrl: project.repositoryBrowseUrl } : {}),
    demoUrl: project.demoUrl,
    ...(project.releaseNotesUrl ? { releaseNotesUrl: project.releaseNotesUrl } : {}),
    ...(project.entryGuideSlugs ? { entryGuideSlugs: project.entryGuideSlugs } : {}),
    hostedUrl:
      project.hostedUrl?.startsWith('https://webview-native-ui.com/') &&
      ['ja', 'fr', 'de'].includes(locale)
        ? project.hostedUrl.replace(
            'https://webview-native-ui.com/',
            `https://webview-native-ui.com${docsLocalePrefix(locale)}/`,
          )
        : project.hostedUrl,
    category: project.category,
    icon: project.icon,
    version,
    ...(project.id === 'agent-inside' && project.englishDocsRef
      ? { docsRevision: 'main · ' + project.englishDocsRef.slice(0, 7) }
      : {}),
    ...(project.seoTitle ? { seoTitle: localize(project.seoTitle, locale) } : {}),
    description: localize(project.description, locale),
    headline: localize(project.headline, locale),
    overview: localize(project.overview, locale),
    featuresHeading: localize(project.featuresHeading, locale),
    features: project.features.map((feature) => ({
      ...(feature.icon ? { icon: feature.icon } : {}),
      title: localize(feature.title, locale),
      description: localize(feature.description, locale),
    })),
  };
}

function rewriteInternalLinks(html: string, project: ProjectDefinition, locale: Locale): string {
  const localePrefix = docsLocalePrefix(locale);
  let rewritten = html.replace(
    /<a\b[^>]*\bhref="https:\/\/docs\.rdlabo\.dev(\/projects\/[^" ]*)"[^>]*>/g,
    (tag, path: string) =>
      tag
        .replace(`https://docs.rdlabo.dev${path}`, `${localePrefix}${path}`)
        .replace(/ target="_blank"/g, '')
        .replace(/ rel="[^"]*"/g, ''),
  );
  rewritten = rewritten.replace(
    /href="\/docs\//g,
    `href="${localePrefix}/projects/${project.slug}/docs/`,
  );
  for (const target of projectDefinitions) {
    rewritten = rewritten.replaceAll(
      `href="/${target.id}/docs/`,
      `href="${localePrefix}/projects/${target.slug}/docs/`,
    );
    rewritten = rewritten.replaceAll(
      `href="/${target.id}"`,
      `href="${localePrefix}/projects/${target.slug}"`,
    );
    rewritten = rewritten.replaceAll(
      `href="/${target.id}/`,
      `href="${localePrefix}/projects/${target.slug}/`,
    );
  }
  return rewritten;
}

async function renderProjectOverview(
  markdown: string,
  project: ProjectDefinition,
  locale: Locale,
): Promise<string> {
  const context = `${project.id}/overview (${locale})`;
  const rendered = /^<p>\s*(?:<img\b[^>]*\/?>(?:\s*))+<\/p>$/.test(markdown.trim())
    ? markdown
    : await markdownToHtml(markdown);
  const html = rewriteInternalLinks(rendered, project, locale).replace(
    'loading="lazy"',
    'loading="eager" fetchpriority="high"',
  );
  const document = new JSDOM(html).window.document;
  return enforceGeneratedHtmlPolicy(document.body.innerHTML, context);
}

function pageEditUrl(
  fromPackage: boolean,
  repositoryUrl: string,
  version: string,
  file: string,
  sourcePath: string,
  repositoryPath?: string,
  editBranch = 'main',
): string {
  if (fromPackage && repositoryPath) {
    return `${repositoryUrl}/edit/${editBranch}/${repositoryPath}`;
  }
  if (fromPackage) {
    const packagePath = sourcePath.endsWith('README.md') ? 'README.md' : `docs/${file}`;
    return `${repositoryUrl}/blob/v${version}/${packagePath}`;
  }
  return `${docsRepositoryUrl}/edit/main/${relative(root, sourcePath)}`;
}

const PACKAGE_LANDING_FILES = new Set(['readme.md', 'getting-started.md']);

function landingPageSlug(project: ProjectDefinition): string {
  return project.pages.find((page) => PACKAGE_LANDING_FILES.has(page.file))?.slug ?? 'readme';
}

function srcDocsPath(project: ProjectDefinition, locale: Locale, file: string): string {
  return join(
    root,
    'projects/docs/src',
    project.sourceDirectory,
    'docs',
    ...(locale === 'en' ? [] : [locale]),
    file,
  );
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

type ResolvedPageSource = {
  content: string;
  sourcePath: string;
  fromPackage: boolean;
  importedMarkdown?: boolean;
  repositoryUrl: string;
  repositoryPath?: string;
  repositoryRef?: string;
};

async function resolvePageSource(
  project: ProjectDefinition,
  locale: Locale,
  page: ProjectPageDefinition,
  repositoryCache: Map<string, string>,
): Promise<ResolvedPageSource> {
  const { file } = page;
  if (locale !== 'en' || page.localEnglishSource) {
    const srcPath = srcDocsPath(project, locale, file);
    const content = await readFile(srcPath, 'utf8');
    let importedMarkdown = false;
    let english: ResolvedPageSource | undefined;
    if (requiresDocsTranslationReview(locale)) {
      english = await resolvePageSource(project, 'en', page, repositoryCache);
      importedMarkdown = english.fromPackage;
      assertReviewedDocsTranslation(english.content, content, relative(root, srcPath), {
        api: page.slug === 'api',
      });
    } else if (locale !== 'en' && project.sourceHeadingAliases?.includes(locale)) {
      english = await resolvePageSource(project, 'en', page, repositoryCache);
      importedMarkdown = english.fromPackage;
    }
    return {
      content,
      sourcePath: srcPath,
      fromPackage: false,
      importedMarkdown,
      repositoryUrl: english?.repositoryUrl ?? project.repositoryUrl,
      repositoryPath: english?.repositoryPath,
      repositoryRef: english?.repositoryRef,
    };
  }

  const fetched = await fetchEnglishProjectMarkdown(project, file, repositoryCache);
  return {
    content: fetched.content,
    sourcePath: repositorySourceLabel(
      fetched.repositoryUrl,
      fetched.repositoryRef,
      fetched.repositoryPath,
    ),
    fromPackage: true,
    repositoryUrl: fetched.repositoryUrl,
    repositoryPath: fetched.repositoryPath,
    repositoryRef: fetched.repositoryRef,
  };
}

const capacitor9ReleaseNote: Record<Locale, string> = {
  en: 'Once the dependencies support Capacitor 9, we will integrate their updates and release this plugin under the `latest` tag.',
  ja: '依存パッケージの Capacitor 9 対応が完了次第、その更新を取り込み、このプラグインを `latest` としてリリースします。',
  fr: 'Dès que les dépendances prendront en charge Capacitor 9, nous intégrerons leurs mises à jour et publierons ce plugin sous le tag `latest`.',
  es: 'Cuando las dependencias sean compatibles con Capacitor 9, incorporaremos las actualizaciones y publicaremos este plugin con la etiqueta `latest`.',
  zh: '依赖包支持 Capacitor 9 后，我们会整合这些更新，并使用 `latest` 标签发布此插件。',
  de: 'Sobald die Abhängigkeiten Capacitor 9 unterstützen, übernehmen wir ihre Updates und veröffentlichen dieses Plugin unter dem Tag `latest`.',
};

// Keep the portal release note beside the install example while preserving the pinned upstream source.
function addCapacitor9ReleaseNote(markdown: string, version: string, locale: Locale): string {
  if (!version.startsWith('9.0.0-')) return markdown;
  return markdown.replace(
    /^npm (?:install|i) (?:--save-exact )?@capacitor-community\/(?:admob|stripe(?:-billing|-identity|-terminal)?)@(next|9\.0\.0-[\w.-]+)\n(?:npx cap sync[^\n]*\n)?```$/gm,
    (example, tag) =>
      tag === 'next' || tag === version
        ? `${example}\n\n:::message\n${capacitor9ReleaseNote[locale]}\n:::`
        : example,
  );
}

async function generateProject(
  project: ProjectDefinition,
  locale: Locale,
  relatedArticles: readonly RelatedArticle[] = [],
  repositoryCache = new Map<string, string>(),
): Promise<any> {
  const isHostedDocumentation = !!project.hostedUrl;
  const packageRoot = join(root, 'node_modules', project.packageName);
  const packageJson = isHostedDocumentation
    ? { version: '' }
    : JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
  const docsJsonPath = join(packageRoot, 'dist/docs.json');
  const apiTranslations: Record<string, string> =
    (locale === 'ja' || requiresDocsTranslationReview(locale)) && (await fileExists(docsJsonPath))
      ? JSON.parse(
          await readFile(join(root, `projects/docs/src/locale/api.${locale}.json`), 'utf8'),
        )
      : {};
  const translateApi = requiresDocsTranslationReview(locale)
    ? (text: string) => translateApiText(text, apiTranslations, `${project.id} (${locale})`)
    : (text: string) => text;
  const api =
    !isHostedDocumentation && (await fileExists(docsJsonPath))
      ? apiMarkdown(JSON.parse(await readFile(docsJsonPath, 'utf8')), translateApi)
      : new Map<string, string>();
  if (project.adapter !== 'markdown' && api.size === 0) {
    throw new Error(`${project.packageName} is missing dist/docs.json`);
  }
  const apiAnchors = apiAnchorFragments(api);
  const packageLandingSlug = landingPageSlug(project);
  const pageSlugs = new Map(
    project.pages.map((page) => [page.file.replace(/\.md$/i, ''), page.slug]),
  );
  const pages = [];
  const resourceSections: { name: string; links: { path: string; navTitle: string }[] }[] = [];
  type SourcePage = {
    page: ProjectPageDefinition;
    body: string;
    useFrontMatterTitle: boolean;
    parsed: ReturnType<typeof fm<any>>;
    sourcePath: string;
    fromPackage: boolean;
    importedMarkdown?: boolean;
    repositoryPath?: string;
    repositoryRef?: string;
    repositoryUrl: string;
    annotateDocgen: boolean;
  };
  const sourcePages: SourcePage[] = [];
  let overviewMarkdown: string | undefined;
  let docgenApiPage: SourcePage | undefined;
  const declaresApiPage = project.pages.some((entry) => entry.slug === 'api');
  if (!isHostedDocumentation && !declaresApiPage) {
    const readme = await fetchEnglishProjectReadme(project, repositoryCache);
    const docgenApi = readme && extractPackageReadmeParts(readme.content).api;
    if (docgenApi) {
      for (const [name, fragment] of docgenApiAnchors(docgenApi)) apiAnchors.set(name, fragment);
    }
  }
  for (const declaredPage of documentationSources(project)) {
    const { file } = declaredPage;
    const resolved = await resolvePageSource(project, locale, declaredPage, repositoryCache);
    const parsed = fm<any>(resolved.content);
    const importedMarkdown = resolved.fromPackage || resolved.importedMarkdown;
    const isPackageLanding = importedMarkdown && PACKAGE_LANDING_FILES.has(file);
    let preparedBody = parsed.body || resolved.content;
    if (!importedMarkdown) {
      preparedBody = rewriteRelativeDocLinks(preparedBody, file, pageSlugs);
    }
    if (!importedMarkdown && file === 'readme.md') {
      const extracted = extractRdlaboDocsPick(preparedBody);
      preparedBody = extracted.markdown;
      if (extracted.picked.length) overviewMarkdown = extracted.picked.join('\n\n');
    }
    let splitReadme =
      !importedMarkdown && file === 'readme.md' ? splitDocgenReadme(preparedBody) : undefined;
    if (importedMarkdown) {
      if (isPackageLanding) {
        const extracted = extractPackageReadmeParts(parsed.body || resolved.content);
        if (extracted.overview) {
          overviewMarkdown = normalizePackageMarkdown(
            rewritePackageDocLinks(
              extracted.overview,
              apiAnchors,
              packageLandingSlug,
              undefined,
              pageSlugs,
            ),
          );
        }
        preparedBody = normalizePackageMarkdown(
          rewritePackageDocLinks(
            extracted.readme,
            apiAnchors,
            packageLandingSlug,
            undefined,
            pageSlugs,
          ),
        );
        if (extracted.api && !declaresApiPage) {
          splitReadme = { readme: preparedBody, api: extracted.api };
        }
      } else {
        preparedBody = normalizePackageMarkdown(
          rewritePackageDocLinks(
            // `fm()` has already stripped YAML front matter when present.
            // For non-landing package pages we must use `parsed.body` (not `resolved.content`)
            // to avoid leaking front matter into generated HTML.
            stripLeadingH1(stripRdlaboDocsOmit(parsed.body || resolved.content)),
            apiAnchors,
            packageLandingSlug,
            file,
            pageSlugs,
            project.sourceLinkAliases && resolved.repositoryRef
              ? {
                  base: `${resolved.repositoryUrl}/blob/${resolved.repositoryRef}/docs/`,
                  aliases: project.sourceLinkAliases,
                }
              : undefined,
          ),
        );
      }
    }
    sourcePages.push({
      page: declaredPage,
      body: rewriteRepositoryResourceLinks(
        splitReadme ? splitReadme.readme : preparedBody,
        project.englishDocsRepositoryUrl ?? project.repositoryUrl,
        `${project.releaseTagPrefix ?? 'v'}${packageJson.version}`,
      ),
      useFrontMatterTitle: !resolved.fromPackage,
      parsed,
      sourcePath: resolved.sourcePath,
      fromPackage: resolved.fromPackage,
      importedMarkdown,
      repositoryPath: resolved.repositoryPath,
      repositoryRef: resolved.repositoryRef,
      repositoryUrl: resolved.repositoryUrl,
      annotateDocgen: false,
    });
    if (splitReadme) {
      docgenApiPage = {
        page: {
          title: { en: 'API', ja: 'API' },
          section: { en: 'Reference', ja: 'リファレンス' },
          slug: 'api',
          file,
        },
        body: rewritePackageDocLinks(splitReadme.api, apiAnchors, packageLandingSlug),
        useFrontMatterTitle: false,
        parsed,
        sourcePath: resolved.sourcePath,
        fromPackage: resolved.fromPackage,
        repositoryPath: resolved.repositoryPath,
        repositoryRef: resolved.repositoryRef,
        repositoryUrl: resolved.repositoryUrl,
        annotateDocgen: true,
      };
    }
  }
  if (!isHostedDocumentation && !docgenApiPage && !declaresApiPage) {
    const readme = await fetchEnglishProjectReadme(project, repositoryCache);
    if (readme) {
      const extracted = extractPackageReadmeParts(readme.content);
      if (extracted.api) {
        const reviewedLocale = requiresDocsTranslationReview(locale);
        const apiPath = srcDocsPath(project, locale, 'api.md');
        const apiSource = reviewedLocale ? await readFile(apiPath, 'utf8') : extracted.api;
        if (reviewedLocale)
          assertReviewedDocsTranslation(extracted.api, apiSource, relative(root, apiPath), {
            api: true,
          });
        docgenApiPage = {
          page: {
            title: { en: 'API', ja: 'API' },
            section: { en: 'Reference', ja: 'リファレンス' },
            slug: 'api',
            file: 'readme.md',
          },
          body: rewritePackageDocLinks(
            reviewedLocale ? fm(apiSource).body : extracted.api,
            apiAnchors,
            packageLandingSlug,
          ),
          useFrontMatterTitle: false,
          parsed: fm(''),
          sourcePath: reviewedLocale
            ? apiPath
            : repositorySourceLabel(
                readme.repositoryUrl,
                readme.repositoryRef,
                readme.repositoryPath,
              ),
          fromPackage: !reviewedLocale,
          repositoryPath: readme.repositoryPath,
          repositoryRef: readme.repositoryRef,
          repositoryUrl: readme.repositoryUrl,
          annotateDocgen: true,
        };
      }
    }
  }
  if (docgenApiPage) {
    docgenApiPage.page.updatedAt = project.docgenApiUpdatedAt;
    sourcePages.push(docgenApiPage);
  }

  const apiLinks = sourcePages.some(({ page }) => page.slug === 'api')
    ? new Map([...apiAnchors].map(([name, fragment]) => [name, `/docs/api#${fragment}`]))
    : new Map<string, string>();

  let agentInsideSupport = '';
  for (const {
    page,
    body,
    useFrontMatterTitle,
    parsed,
    sourcePath,
    fromPackage,
    importedMarkdown,
    repositoryPath,
    repositoryRef,
    repositoryUrl,
    annotateDocgen,
  } of sourcePages) {
    const { slug, file } = page;
    const context = fromPackage ? sourcePath : relative(root, sourcePath);
    const { expanded, missing: missingApiEntries } = expandApiPlaceholders(body, api, apiLinks);
    if (missingApiEntries.length) {
      throw new Error(`${context} references missing API entries: ${missingApiEntries.join(', ')}`);
    }
    const codes = [];
    for (const codePath of parsed.attributes.code ?? []) {
      const normalized = String(codePath).replace(/^\/docs\/stripe\//, '');
      codes.push(
        await renderCode(
          await readFile(
            join(root, 'projects/docs/src', project.sourceDirectory, 'docs', normalized),
            'utf8',
          ),
        ),
      );
    }
    if (page.demo && codes.length) {
      throw new Error(`${context} cannot combine an interactive demo with scroll-synced code`);
    }
    const preparedDocgen = prepareDocgenMarkdown(
      addCapacitor9ReleaseNote(expanded, packageJson.version, locale),
    );
    // The Playground is a standalone app with no locale-prefixed routes.
    if (project.id === 'agent-inside') {
      if (file === 'README.md') {
        const runtime = preparedDocgen.markdown
          .split(/(?=^## )/m)
          .find((section) => section.includes('CPython'));
        if (!runtime) throw new Error(context + ': missing runtime support');
        agentInsideSupport = runtime.trim();
      }
      // The upstream diagram still names the model review step removed in 0.8.
      if (file === 'concepts/tools.md') {
        preparedDocgen.markdown = preparedDocgen.markdown.replace(
          'H -->|Reviewed call| T',
          'H -->|Validated call| T',
        );
      }
      if (file === 'introduction.md') {
        // Put both runnable quickstarts before the comparison and integration snippets.
        const quickstarts: string[] = [];
        preparedDocgen.markdown = preparedDocgen.markdown.replace(
          /^\[[^\n]+?\]\(\/docs\/(?:typescript|python)-quickstart\)$/gm,
          (link) => {
            quickstarts.push(link);
            return '';
          },
        );
        if (quickstarts.length !== 2) throw new Error(context + ': missing SDK quickstarts');
        preparedDocgen.markdown =
          preparedDocgen.markdown
            .replace(
              '](https://docs.rdlabo.dev/projects/agent-inside/playground/)',
              (link) => link + ' · ' + quickstarts.join(' · '),
            )
            .trimEnd() +
          '\n\n' +
          agentInsideSupport;
      }
      const demo = playgroundUrl(locale, page.slug);
      const reapproval = playgroundUrl(locale, page.slug, 'reapproval');
      if (page.slug.endsWith('-migration')) {
        // Both SDKs now treat the old version_conflict return value as ordinary data.
        const label = {
          en: 'Report a stale revision before writing',
          ja: '書き込み前にリビジョンの競合を報告する',
          fr: 'Signaler une révision obsolète avant l’écriture',
          de: 'Eine veraltete Revision vor dem Schreiben melden',
          es: 'Indicar que una revisión está obsoleta antes de escribir',
          zh: '写入前报告修订版本已过期',
        }[locale];
        preparedDocgen.markdown = preparedDocgen.markdown.replace(
          /^## .*0\.7\.x.*$/m,
          (heading) =>
            `${heading}\n\n[${label}](/docs/migration#report-a-stale-revision-before-writing) · \`VersionConflictError\``,
        );
      }
      preparedDocgen.markdown = preparedDocgen.markdown
        .replaceAll('](https://docs.rdlabo.dev/projects/agent-inside/playground/)', `](${demo})`)
        .replace(
          /\]\(https:\/\/docs\.rdlabo\.dev\/projects\/agent-inside\/playground\/\?demo=restaurant&scenario=reapproval(?:&sdk=py)?\)/g,
          `](${reapproval})`,
        );
    }
    let renderedMarkdown = preparedDocgen.markdown;
    if (project.id === 'agent-inside') {
      // Keep Mermaid source in agent Markdown. The HTML shares one static SVG across locales.
      const diagram = /^```mermaid\n([\s\S]*?)^```$/m.exec(renderedMarkdown);
      if (diagram) {
        const asset = '/agent-inside/' + page.slug + '.svg';
        if (locale === 'en') {
          const { renderMermaidSVG } = await import('beautiful-mermaid');
          const svg = renderMermaidSVG(diagram[1], {
            font: 'system-ui',
            bg: '#ffffff',
            fg: '#263748',
            accent: '#c34a18',
          }).replace(/^\s*@import url\(.*\);$/m, '');
          await mkdir(join(root, 'projects/docs/public/agent-inside'), { recursive: true });
          await writeFile(join(root, 'projects/docs/public', asset), svg);
        }
        const label =
          renderedMarkdown
            .slice(0, diagram.index)
            .match(/^## .+$/gm)
            ?.at(-1)
            ?.slice(3) ?? localize(page.title, locale);
        renderedMarkdown = renderedMarkdown.replace(diagram[0], `![${label}](${asset})`);
      }
    }
    let html = rewriteInternalLinks(
      await markdownToHtml(renderedMarkdown),
      project,
      locale,
    ).replace('loading="lazy"', 'loading="eager" fetchpriority="high"');
    const htmlDocument = new JSDOM(html).window.document;
    if (project.id === 'agent-inside') restoreFragmentAnchors(htmlDocument, context);
    // The upstream index orders guides and links out to runnable examples and generated SDK references.
    if (project.id === 'agent-inside' && file === 'README.md') {
      const prefix = docsLocalePrefix(locale) + '/projects/agent-inside/docs/';
      // The index links to OAuth a second time under MCP, and to Errors by fragment.
      const linkedSlugs = [
        ...new Set(
          Array.from(htmlDocument.querySelectorAll('li a[href]'), (a) => a.getAttribute('href')!)
            .filter((href) => href.startsWith(prefix))
            .map((href) => href.slice(prefix.length).split('#')[0]),
        ),
      ];
      if (
        linkedSlugs.join('/') !==
        project.pages
          .slice(1)
          // These guides are linked from Tools and Migration, outside the upstream index.
          .filter(({ slug }) => !['testing', 'compatibility', 'dependencies'].includes(slug))
          .map(({ slug }) => slug)
          .join('/')
      ) {
        throw new Error(context + ': guide order must match docs/README.md');
      }
      for (const heading of htmlDocument.querySelectorAll('h2,h3')) {
        const list = heading.nextElementSibling;
        if (!list?.matches('ul')) continue;
        const links = Array.from(list.querySelectorAll('a[href]'), (a) => {
          const group = a.closest('ul')?.parentElement;
          const label = group?.matches('li') ? group.firstChild?.textContent?.trim() : '';
          return {
            path: a.getAttribute('href')!,
            navTitle: (label ? label + ' · ' : '') + a.textContent.trim(),
          };
        }).filter(({ path }) => !path.startsWith(prefix));
        if (links.length) resourceSections.push({ name: heading.textContent.trim(), links });
      }
      continue;
    }
    // Japanese API translations are incremental. Both docgen tables and expanded
    // signatures carry plain descriptions. Leave code and links untouched.
    if (locale === 'ja' && (slug === 'api' || expanded !== body)) {
      for (const element of htmlDocument.querySelectorAll('p, td')) {
        if (element.childElementCount) continue;
        const text = element.textContent.trim().replace(/\s+/g, ' ');
        if (Object.hasOwn(apiTranslations, text)) element.textContent = apiTranslations[text];
      }
    }
    if (repositoryPath && repositoryRef) {
      const sourceUrl = repositoryRawUrl(repositoryUrl, repositoryRef, repositoryPath);
      for (const image of htmlDocument.querySelectorAll('img[src]')) {
        const src = image.getAttribute('src')!;
        if (src && !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(src)) {
          image.setAttribute('src', new URL(src, sourceUrl).href);
        }
      }
    }
    if (
      fromPackage ||
      importedMarkdown ||
      (project.id === 'eslint-plugin-rules' && slug.startsWith('rules/')) ||
      slug === 'readme' ||
      file === 'using-ion-item-group.md'
    ) {
      normalizeImportedReadmeHeadings(htmlDocument);
    }
    if (project.id === 'agent-inside' && locale === 'en') {
      // GitHub strips punctuation from numbered steps, method names and versions.
      for (const heading of htmlDocument.querySelectorAll('h2[id], h3[id], h4[id]')) {
        const alias = heading.id.replace(/[.()]/g, '');
        if (alias !== heading.id && !htmlDocument.getElementById(alias))
          addHeadingAliases(htmlDocument, { [alias]: heading.id }, context);
      }
    }
    addHeadingAliases(
      htmlDocument,
      locale === 'en' && page.headingAliases
        ? { ...page.headingAliases, ...parsed.attributes.headingAliases }
        : parsed.attributes.headingAliases,
      context,
    );
    const headingIds = Array.from(htmlDocument.querySelectorAll<HTMLElement>('h1, h2, h3, h4')).map(
      (heading) => heading.id,
    );
    const scrollMap = (parsed.attributes.scrollActiveLine ?? []).map((entry: any) => {
      return entry.id ? { ...entry, id: resolveGeneratedHeadingId(headingIds, entry.id) } : entry;
    });
    const codeByFile = new Map(codes.map((code) => [code.file, code]));
    let previousHeadingIndex = -1;
    for (const entry of scrollMap) {
      if (entry.id) {
        const headingIndex = headingIds.indexOf(entry.id);
        if (headingIndex < 0) {
          throw new Error(`${context} references missing heading: ${entry.id}`);
        }
        if (headingIndex <= previousHeadingIndex) {
          throw new Error(`${context} has an out-of-order or duplicate heading: ${entry.id}`);
        }
        previousHeadingIndex = headingIndex;
      }
      for (const [codeFile, range] of Object.entries<number[]>(entry.activeLine ?? {})) {
        const code = codeByFile.get(codeFile);
        if (!code) {
          throw new Error(`${context} references missing code file: ${codeFile}`);
        }
        if (
          range.length !== 2 ||
          !range.every(Number.isInteger) ||
          range[0] < 0 ||
          range[1] < range[0] ||
          range[1] > code.lines.length + 1
        ) {
          throw new Error(`${context} has an invalid ${codeFile} line range: ${range.join(', ')}`);
        }
      }
    }
    restoreDocgenInlineCode(htmlDocument, preparedDocgen.inlineCodes);
    if (annotateDocgen || splitDocgenReadme(expanded)) {
      normalizeDocgenAnchors(htmlDocument);
    }
    if (annotateDocgen) {
      annotateDocgenApiEntries(htmlDocument);
    }
    formatApiEntries(htmlDocument);
    if (slug === 'api') formatApiReference(htmlDocument);
    compactDocsHtml(htmlDocument);
    html = enforceGeneratedHtmlPolicy(htmlDocument.body.innerHTML, context);
    const headings = Array.from(htmlDocument.querySelectorAll<HTMLElement>('h2, h3, h4')).map(
      (heading) => ({
        id: heading.id,
        text: heading.textContent?.trim() ?? '',
        level: Number(heading.tagName.slice(1)) as 2 | 3 | 4,
      }),
    );
    pages.push({
      title: (useFrontMatterTitle && parsed.attributes.title) || localize(page.title, locale),
      navTitle: localize(page.title, locale),
      ...(page.seoTitle ? { seoTitle: localize(page.seoTitle, locale) } : {}),
      ...(page.seoDescription ? { seoDescription: localize(page.seoDescription, locale) } : {}),
      ...(page.updatedAt?.[locale]
        ? {
            updatedAt: assertValidContentUpdatedAt(
              page.updatedAt[locale]!,
              `${project.id}/${slug} (${locale})`,
            ),
          }
        : {}),
      ...(page.demo
        ? {
            demo: {
              url: page.demo.url,
              title: localize(page.demo.title, locale),
            },
          }
        : {}),
      slug,
      file,
      section: localize(page.section, locale),
      path: `/projects/${project.slug}/docs/${slug}`,
      markdown: rewriteAgentMarkdownLinks(preparedDocgen.markdown, project, locale),
      html,
      headings,
      codes,
      scrollMap,
      editUrl: pageEditUrl(
        fromPackage,
        repositoryUrl === project.englishDocsRepositoryUrl ? project.repositoryUrl : repositoryUrl,
        packageJson.version,
        file,
        sourcePath,
        repositoryPath,
        project.englishDocsEditBranch,
      ),
    });
  }
  return {
    ...localizeProject(project, locale, packageJson.version),
    ...(resourceSections.length ? { resourceSections } : {}),
    ...(overviewMarkdown
      ? { overviewHtml: await renderProjectOverview(overviewMarkdown, project, locale) }
      : {}),
    path: `/projects/${project.slug}`,
    ...(relatedArticles.length ? { relatedArticles } : {}),
    pages,
  };
}

async function main(): Promise<void> {
  await validateDocsLocaleConfiguration(root);
  const generatedDirectory = join(root, 'projects/docs/src/app/generated');
  const projectsDirectory = join(generatedDirectory, 'projects');
  await mkdir(projectsDirectory, { recursive: true });
  const relatedArticlesByLibrary = groupRelatedArticlesByLibrary(ARTICLE_SUMMARIES);
  const locales = PUBLISHED_DOCS_LOCALES.map(({ code }) => code);
  const projectsByLocale = Object.fromEntries(locales.map((locale) => [locale, []])) as Record<
    Locale,
    any[]
  >;
  const expectedModules = new Set<string>();
  const loaders = new Map<string, string>();
  const agentMarkdownByPath: Record<string, string> = {};
  for (const project of projectDefinitions) {
    let englishProject: any;
    const repositoryCache = new Map<string, string>();
    for (const locale of locales) {
      const generated = await generateProject(
        project,
        locale,
        relatedArticlesByLibrary.get(project.id),
        repositoryCache,
      );
      if (locale === 'en') englishProject = generated;
      else if (
        requiresDocsTranslationReview(locale) ||
        project.sourceHeadingAliases?.includes(locale)
      ) {
        for (const page of generated.pages) {
          const sourcePage = englishProject.pages.find((source: any) => source.slug === page.slug);
          if (!sourcePage)
            throw new Error(`${project.id}/${page.slug}: missing English source page`);
          page.html = preserveSourceHeadingLinks(
            sourcePage.html,
            page.html,
            `${project.id}/${page.slug} (${locale})`,
          );
        }
      }
      const demoLabels =
        project.id === 'agent-inside'
          ? JSON.parse(
              await readFile(join(root, 'scripts/playground/locales', locale + '.json'), 'utf8'),
            )
          : undefined;
      const generatedForApp = {
        ...(demoLabels
          ? {
              lookup: {
                open: demoLabels['Try a lookup'],
                close: demoLabels['Close demo'],
                title: demoLabels['Availability'],
              },
            }
          : {}),
        ...generated,
        pages: generated.pages.map(({ markdown: _markdown, ...page }: any) => page),
      };
      if (!project.hostedUrl) {
        const localePrefix = docsLocalePrefix(locale);
        for (const page of generated.pages) {
          const markdown = `# ${page.title}\n\n${page.markdown.trim()}\n`;
          agentMarkdownByPath[`${localePrefix}${page.path}`] = markdown;
          if (page.slug === 'readme') {
            agentMarkdownByPath[`${localePrefix}${generated.path}`] = markdown;
          }
        }
      }
      projectsByLocale[locale].push(generatedForApp);
      if (!project.hostedUrl) {
        // Angular escapes non-ASCII code units in localized production chunks.
        // Keep page boundaries intact and load all parts of a project in parallel.
        const stem = `${project.id}.${locale}`;
        const imports: string[] = [];
        const { pages, ...metadata } = generatedForApp;
        const estimatedSize = (value: unknown) =>
          JSON.stringify(value).replace(/[^\x20-\x7e]/g, 'xxxxxx').length;
        let size = estimatedSize(metadata);
        let start = 0;
        async function writePart(end: number) {
          const name = imports.length ? `${stem}.part${imports.length}` : stem;
          const file = name + '.generated.ts';
          const data = { ...(imports.length ? {} : metadata), pages: pages.slice(start, end) };
          expectedModules.add(file);
          await writeFile(
            join(projectsDirectory, file),
            `// Generated by scripts/generate-docs.ts. Do not edit.\nexport const PROJECT = ${JSON.stringify(data, null, 2)} as const;\n`,
          );
          imports.push(`import('./projects/${name}.generated')`);
          start = end;
          size = 0;
        }
        for (let index = 0; index < pages.length; index++) {
          const bytes = estimatedSize(pages[index]);
          if (index > start && size + bytes > 520_000) await writePart(index);
          size += bytes;
        }
        await writePart(pages.length);
        loaders.set(
          stem,
          imports.length === 1
            ? `${imports[0]}.then((module) => module.PROJECT)`
            : `Promise.all([${imports.join(', ')}]).then((parts) => ({ ...parts[0].PROJECT, pages: [${imports.map((_, index) => `...parts[${index}].PROJECT.pages`).join(', ')}] }))`,
        );
      }
    }
  }

  const catalogs = Object.fromEntries(
    locales.map((locale) => [
      locale,
      projectsByLocale[locale].map(
        ({
          pages,
          name: _name,
          relatedArticles: _relatedArticles,
          headline: _headline,
          overview: _overview,
          overviewHtml: _overviewHtml,
          lookup: _lookup,
          featuresHeading: _featuresHeading,
          features: _features,
          seoTitle: _seoTitle,
          demoUrl: _demoUrl,
          releaseNotesUrl: _releaseNotesUrl,
          entryGuideSlugs: _entryGuideSlugs,
          ...project
        }) => ({
          ...project,
          pages: pages.map(
            ({
              html,
              headings,
              codes,
              scrollMap,
              editUrl,
              file,
              seoTitle,
              seoDescription,
              updatedAt,
              demo,
              ...page
            }: any) => page,
          ),
        }),
      ),
    ]),
  ) as Record<Locale, any[]>;
  const categories = Object.fromEntries(
    locales.map((locale) => [
      locale,
      projectCategoryDefinitions.map((category) => ({
        id: category.id,
        label: localize(category.label, locale),
        description: localize(category.description, locale),
        order: category.order,
      })),
    ]),
  ) as Record<Locale, any[]>;
  // All locales share project and page routes. Emit the structural catalog once so
  // adding a language does not duplicate routes and repository data in the initial bundle.
  const catalogModules = locales.map((locale) => {
    const suffix = locale.toUpperCase();
    const labels = Object.fromEntries(
      catalogs[locale].map((project) => [
        project.id,
        {
          shortName: project.shortName,
          description: project.description,
          hostedUrl: project.hostedUrl,
          resourceSections: project.resourceSections,
          pages: Object.fromEntries(
            project.pages.map((page: any) => [
              page.slug,
              {
                title: page.title,
                ...(page.navTitle !== page.title ? { navTitle: page.navTitle } : {}),
                section: page.section,
              },
            ]),
          ),
        },
      ]),
    );
    const projects =
      locale === 'en'
        ? `${JSON.stringify(catalogs.en, null, 2)} as const`
        : `localizeCatalog(PROJECTS_EN, ${JSON.stringify(labels, null, 2)})`;
    return `export const PROJECT_CATEGORIES_${suffix} = ${JSON.stringify(categories[locale], null, 2)} as const;\n\nexport const PROJECTS_${suffix} = ${projects};\n`;
  });
  await writeFile(
    join(generatedDirectory, 'project-catalog.generated.ts'),
    `// Generated by scripts/generate-docs.ts. Do not edit.\nimport { localizeCatalog } from '../docs/localize-catalog';\n\n${catalogModules.join('\n')}\nexport const PROJECT_CATEGORIES_BY_LOCALE = {\n${locales.map((locale) => `  ${locale}: PROJECT_CATEGORIES_${locale.toUpperCase()},`).join('\n')}\n} as const;\n\nexport const PROJECTS_BY_LOCALE = {\n${locales.map((locale) => `  ${locale}: PROJECTS_${locale.toUpperCase()},`).join('\n')}\n} as const;\n`,
  );
  const loaderEntries = projectDefinitions
    .filter((project) => !project.hostedUrl)
    .map(
      (project) =>
        `  ${JSON.stringify(project.id)}: {\n${locales.map((locale) => `    ${locale}: () => ${loaders.get(`${project.id}.${locale}`)},`).join('\n')}\n  },`,
    )
    .join('\n');
  await writeFile(
    join(generatedDirectory, 'project-loaders.generated.ts'),
    `// Generated by scripts/generate-docs.ts. Do not edit.\nexport const PROJECT_LOADERS = {\n${loaderEntries}\n} as const;\n`,
  );
  if (Object.keys(agentMarkdownByPath).length === 0) {
    throw new Error('No agent Markdown documentation was generated');
  }
  const agentMarkdownDirectory = join(root, 'workers/generated');
  await mkdir(agentMarkdownDirectory, { recursive: true });
  await writeFile(
    join(agentMarkdownDirectory, 'agent-markdown.generated.ts'),
    await formatWithPrettier(
      `// Generated by scripts/generate-docs.ts. Do not edit.\nexport const AGENT_MARKDOWN = ${JSON.stringify(agentMarkdownByPath, null, 2)} as const;\n`,
      { parser: 'typescript', printWidth: 100, singleQuote: true },
    ),
  );
  const canonicalPaths = [
    '/',
    '/support',
    ...catalogs.en
      .filter((project) => !project.hostedUrl)
      .flatMap((project) => [project.path, ...project.pages.map((page: any) => page.path)]),
  ];
  const updatedAtByPublicPath = new Map<string, string>();
  for (const locale of locales) {
    for (const project of projectsByLocale[locale]) {
      for (const page of project.pages) {
        if (page.updatedAt)
          updatedAtByPublicPath.set(localizedPublicPath(locale, page.path), page.updatedAt);
      }
    }
  }
  const sitemapEntries = canonicalPaths
    .flatMap((path) =>
      locales.map((locale) => {
        const publicPath = localizedPublicPath(locale, path);
        return `  <url>\n    <loc>${SITE_CONFIG.origin}${publicPath}</loc>${formatSitemapLastmod(updatedAtByPublicPath.get(publicPath))}\n  </url>`;
      }),
    )
    .join('\n');
  await writeFile(
    join(root, 'projects/docs/public/sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`,
  );
  await writeFile(
    join(root, 'projects/docs/public/robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${SITE_CONFIG.origin}/sitemap.xml\n`,
  );
  // Renamed or removed projects must not leave stale lazy modules in the output tree.
  for (const file of await readdir(projectsDirectory)) {
    if (file.endsWith('.generated.ts') && !expectedModules.has(file)) {
      await unlink(join(projectsDirectory, file));
    }
  }
  const pageCount = projectsByLocale.en.reduce((count, project) => count + project.pages.length, 0);
  console.log(
    `Generated ${pageCount * locales.length} localized documentation pages in ${projectDefinitions.filter((project) => !project.hostedUrl).length * locales.length} lazy project modules.`,
  );
}

void main();
