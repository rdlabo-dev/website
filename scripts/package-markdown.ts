import { posix } from 'node:path';
import { splitDocgenReadme } from './docgen-readme';

const LANDING_START =
  /^## (?:Overview|Vue d[’']ensemble|Überblick|Descripción general|概览)[ \t]*$/m;
const LANDING_END = /^## (?:Index|Sommaire|Inhaltsverzeichnis|Índice|索引)[ \t]*$/m;

function extractMarkedRegions(
  markdown: string,
  name: 'rdlabo-docs-omit' | 'rdlabo-docs-pick',
): { markdown: string; selected: string[] } {
  let output = '';
  const selected: string[] = [];
  let current: string | undefined;
  let fence: { marker: '`' | '~'; length: number } | undefined;
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const openMarker = new RegExp(`^\\s*<!--\\s*${escapedName}\\s*-->\\s*$`);
  const closeMarker = new RegExp(`^\\s*<!--\\s*\\/${escapedName}\\s*-->\\s*$`);

  for (const line of markdown.match(/[^\n]*(?:\n|$)/g)?.filter(Boolean) ?? []) {
    const content = line.replace(/\r?\n$/, '');
    const append = (): void => {
      if (current === undefined) output += line;
      else current += line;
    };

    if (fence) {
      append();
      const closing = content.match(/^ {0,3}(`+|~+)[ \t]*$/);
      if (closing && closing[1][0] === fence.marker && closing[1].length >= fence.length) {
        fence = undefined;
      }
      continue;
    }

    const openingFence = content.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (openingFence && !(openingFence[1][0] === '`' && openingFence[2].includes('`'))) {
      fence = {
        marker: openingFence[1][0] as '`' | '~',
        length: openingFence[1].length,
      };
      append();
      continue;
    }

    if (openMarker.test(content)) {
      if (current !== undefined) throw new Error(`nested ${name} block`);
      current = '';
      continue;
    }
    if (closeMarker.test(content)) {
      if (current === undefined) throw new Error(`${name} close marker without an open marker`);
      const selectedContent = current.trim();
      if (selectedContent) selected.push(selectedContent);
      current = undefined;
      continue;
    }
    // Collapse extra blank lines in prose only. Fenced code must retain its whitespace.
    if (
      name === 'rdlabo-docs-omit' &&
      current === undefined &&
      line === '\n' &&
      output.endsWith('\n\n')
    )
      continue;
    append();
  }

  if (current !== undefined) throw new Error(`unclosed ${name} block`);
  return { markdown: output, selected };
}

/**
 * Drops README regions wrapped in `<!-- rdlabo-docs-omit -->` … `<!-- /rdlabo-docs-omit -->`.
 * The markers are HTML comments, so GitHub still shows the content between them.
 * Markers inside fenced code blocks are ignored; omit regions may contain fences.
 */
export function stripRdlaboDocsOmit(markdown: string): string {
  return extractMarkedRegions(markdown, 'rdlabo-docs-omit')
    .markdown.replace(/^\s+/, '')
    .replace(/\s+$/, '\n');
}

/**
 * Extracts README regions that should be shown on the project Overview.
 * GitHub still renders the selected content at its original position because the
 * markers themselves are HTML comments. Markers inside fenced code are ignored.
 */
export function extractRdlaboDocsPick(markdown: string): {
  markdown: string;
  picked: string[];
} {
  const { markdown: withoutPick, selected } = extractMarkedRegions(markdown, 'rdlabo-docs-pick');
  return { markdown: withoutPick, picked: selected };
}

function landingFromOverview(markdown: string): string | undefined {
  const start = markdown.search(LANDING_START);
  if (start < 0) return undefined;
  const rest = markdown.slice(start);
  const end = rest.search(LANDING_END);
  return (end < 0 ? rest : rest.slice(0, end)).trim();
}

export function extractPackageReadmeParts(markdown: string): {
  readme: string;
  overview?: string;
  api?: string;
} {
  const withoutOmit = stripRdlaboDocsOmit(markdown);
  const { markdown: withoutPick, picked } = extractRdlaboDocsPick(withoutOmit);
  const stripped = stripLeadingH1(withoutPick);
  const selected = (landingFromOverview(stripped) ?? stripped).trim();
  const landing = selected.trim();
  if (!landing) {
    throw new Error('package README is empty after rdlabo-docs-omit');
  }
  const splitLanding = splitDocgenReadme(`${landing}\n`);
  const splitFull = splitDocgenReadme(markdown);
  return {
    readme: `${(splitLanding?.readme ?? landing).trim()}\n`,
    ...(picked.length ? { overview: picked.join('\n\n') } : {}),
    api: splitLanding?.api ?? splitFull?.api,
  };
}

export function extractPackageReadme(markdown: string): string {
  return extractPackageReadmeParts(markdown).readme;
}

export function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^# [^\n]+\r?\n+/, '');
}

const API_PLACEHOLDER = /^(?:<!--\s*)?!::([a-zA-Z0-9_.-]+)::(?:\s*-->)?[ \t]*$/gm;

export function expandApiPlaceholders(
  markdown: string,
  api: Map<string, string>,
  apiLinks: ReadonlyMap<string, string> = new Map(),
): { expanded: string; missing: string[] } {
  const missing: string[] = [];
  const expanded = markdown.replace(API_PLACEHOLDER, (_, id: string) => {
    const entry = api.get(id);
    if (!entry) missing.push(id);
    return (entry ?? '').replace(
      /(<a\b[^>]*\bhref=["'])#([^"']+)(["'])/g,
      (link, prefix: string, fragment: string, quote: string) => {
        const target = apiLinks.get(fragment.toLowerCase());
        return target ? `${prefix}${target}${quote}` : link;
      },
    );
  });
  return { expanded, missing };
}

export function apiAnchorFragments(api: Map<string, string>): Map<string, string> {
  const fragments = new Map<string, string>();
  for (const [name, markdown] of api) {
    const heading = markdown.match(/^#### `([^`]+)` (.+)$/m);
    if (!heading) continue;
    const kindSlug = heading[1].replaceAll(' ', '-');
    fragments.set(name.toLowerCase(), `${kindSlug}-${heading[2]}`.toLowerCase());
  }
  return fragments;
}

const LEGACY_GITHUB_OWNER = ['rdlabo', 'team'].join('-');

export function normalizePackageMarkdown(markdown: string): string {
  return markdown
    .replaceAll(`https://github.com/${LEGACY_GITHUB_OWNER}/`, 'https://github.com/rdlabo-dev/')
    .replaceAll(`${LEGACY_GITHUB_OWNER}/`, 'rdlabo-dev/')
    .replace(
      /((?:github\.com|raw\.githubusercontent\.com)\/)rdlabo-dev\/(ionic-theme-(?:ios27|md3|utils))(?=\/|[)#\s]|$)/g,
      '$1webview-native-ui/$2',
    );
}

const RELATIVE_DOC_FILE_PATTERN =
  /^(?:\.\.\/)*(?:\.\/)?(?:docs\/)?((?:[a-z0-9-]+\/)*[a-z0-9-]+)\.md$/i;

/** Keep links between the split theme and Native UI guides inside the portal. */
export function rewriteThemeWorkspaceLinks(markdown: string): string {
  return markdown.replace(
    /\]\((?:(?:\.\.\/)+(theme-ios27|capacitor-native-ui)\/|https:\/\/github\.com\/(?:rdlabo-dev|webview-native-ui)\/ionic-theme-ios27\/blob\/(?:main|ios27-v\d+\.\d+\.\d+(?:-[\w.-]+)?)\/packages\/(theme-ios27|capacitor-native-ui)\/)(?:docs\/([a-z0-9-]+)\.md|README\.md)(#[^)]*)?\)/g,
    (_, relative: string, absolute: string, slug: string | undefined, hash = '') => {
      const project =
        (relative ?? absolute) === 'theme-ios27' ? 'ionic-theme-ios27' : 'capacitor-native-ui';
      return `](/${project}/docs/${slug ?? 'readme'}${hash})`;
    },
  );
}

/** Resolves a relative `*.md` link against the containing page's directory into a page slug. */
export function resolveRelativeDocSlug(path: string, pageFile?: string): string | undefined {
  if (!RELATIVE_DOC_FILE_PATTERN.test(path)) return undefined;
  const pageDirectory = pageFile ? posix.dirname(pageFile) : '.';
  const resolved = posix.normalize(posix.join(pageDirectory, path));
  return resolved
    .replace(/^(?:\.\.\/)+/, '')
    .replace(/^docs\//, '')
    .replace(/\.md$/i, '');
}

export function rewriteRelativeDocLinks(
  markdown: string,
  pageFile: string,
  pageSlugs: ReadonlyMap<string, string> = new Map(),
): string {
  return rewriteThemeWorkspaceLinks(markdown).replace(
    /\]\((?!https?:|mailto:)([^)]+)\)/g,
    (match, target: string) => {
      if (target.startsWith('/')) return match;
      const hashIndex = target.indexOf('#');
      const path = hashIndex < 0 ? target : target.slice(0, hashIndex);
      const hash = hashIndex < 0 ? '' : target.slice(hashIndex);
      const slug = resolveRelativeDocSlug(path, pageFile);
      return slug ? `](/docs/${pageSlugs.get(slug) ?? slug}${hash})` : match;
    },
  );
}

/** Keep repository examples and contribution files outside the portal's guide routes. */
export function rewriteRepositoryResourceLinks(
  markdown: string,
  repositoryUrl: string,
  ref: string,
): string {
  // Earlier guide normalization may already have changed demo/*.md to /docs/demo/*.
  // Leave code examples untouched, including prompt text containing Markdown links.
  return markdown
    .split(
      /(^ {0,3}```[^\n]*\n[\s\S]*?^ {0,3}```[^\n]*(?:\n|$)|^ {0,3}~~~[^\n]*\n[\s\S]*?^ {0,3}~~~[^\n]*(?:\n|$))/m,
    )
    .map((part, index) => {
      if (index % 2) return part;
      return part.replace(/\]\(([^)]+)\)/g, (match, target: string) => {
        const normalized = target.startsWith('/docs/');
        const relative = target.replace(/^(?:\/docs\/|(?:\.\.\/)*(?:\.\/)?)/, '');
        if (relative === target && /^(?:[a-z]+:|\/|#)/i.test(target)) return match;
        const hashIndex = relative.indexOf('#');
        let path = hashIndex < 0 ? relative : relative.slice(0, hashIndex);
        const hash = hashIndex < 0 ? '' : relative.slice(hashIndex);
        if (normalized && path === 'README') {
          path = 'docs/README.md';
        } else if (/^test-execution-time(?:\.md)?$/.test(path)) {
          path = 'docs/test-execution-time.md';
        } else {
          // Source READMEs are documentation resources; other source links may be package-relative.
          if (
            !/^(?:demo\/|scripts\/|src\/(?:.*\/)?README(?:\.md)?$|CONTRIBUTING(?:\.md)?$|LICENSE(?:\.md)?$)/.test(
              path,
            )
          )
            return match;
          if (normalized) path += '.md';
        }
        const kind = /\.[^/]+$/.test(path) || /^LICENSE$/.test(path) ? 'blob' : 'tree';
        return `](${repositoryUrl}/${kind}/${ref}/${path}${hash})`;
      });
    })
    .join('');
}

export function rewritePackageDocLinks(
  markdown: string,
  apiAnchors: Map<string, string>,
  landingSlug = 'readme',
  pageFile?: string,
  pageSlugs: ReadonlyMap<string, string> = new Map(),
  upstreamDocs?: { base: string; aliases: Readonly<Record<string, string>> },
): string {
  return rewriteThemeWorkspaceLinks(markdown).replace(
    /\]\((?!https?:|mailto:)([^)]+)\)/g,
    (match, target: string) => {
      const hashIndex = target.indexOf('#');
      const path = hashIndex < 0 ? target : target.slice(0, hashIndex);
      const hash = hashIndex < 0 ? '' : target.slice(hashIndex);
      const hashId = hash.slice(1).toLowerCase();

      // Resolve links inside the docs tree before considering repository resources.
      // A repository README outside docs/ must not shadow the developer guide.
      if (upstreamDocs && pageFile && path && !/^(?:[a-z]+:|\/)/i.test(path)) {
        const sourcePath = posix.join(posix.dirname(pageFile), path);
        const alias = upstreamDocs.aliases[sourcePath + hash];
        if (alias) return `](${alias})`;
        const localSlug = pageSlugs.get(sourcePath.replace(/\.md$/i, ''));
        if (localSlug) return `](/docs/${localSlug}${hash})`;
        const url = new URL(target, upstreamDocs.base + pageFile);
        if (path.endsWith('/')) url.pathname = url.pathname.replace('/blob/', '/tree/');
        return `](${url.href})`;
      }

      // A published docs index is distinct from the package landing README.
      // Resolve declared source files before applying legacy README/API aliases.
      const declaredSlug = path && resolveRelativeDocSlug(path, pageFile);
      const publishedSlug = declaredSlug && pageSlugs.get(declaredSlug);
      if (publishedSlug && publishedSlug !== landingSlug) {
        return `](/docs/${publishedSlug}${hash})`;
      }

      // A guide's fragment belongs to that guide, even when its name also occurs
      // in the README's extracted API. Only landing-page fragments are relocated.
      if (!path && pageFile && !['readme.md', 'getting-started.md'].includes(pageFile)) {
        return match;
      }

      if (
        !path ||
        path === '../README.md' ||
        path === './README.md' ||
        path === `/docs/${landingSlug}`
      ) {
        if (hashId === 'api') return '](/docs/api)';
        const apiFragment = hashId ? apiAnchors.get(hashId) : undefined;
        if (apiFragment) return `](/docs/api#${apiFragment})`;
        return `](/docs/${landingSlug}${hash})`;
      }

      const slug = resolveRelativeDocSlug(path, pageFile);
      if (slug) return `](/docs/${slug}${hash})`;
      return match;
    },
  );
}
