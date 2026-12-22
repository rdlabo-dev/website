import { access, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { rewritePackageDocLinks } from './package-markdown';

export interface RepositoryCoordinates {
  owner: string;
  repo: string;
}

export const CANONICAL_DOCS_PORTAL_REPOSITORY_URL = 'https://github.com/rdlabo-dev/website';
export const DOCS_PORTAL_REPOSITORY_URL =
  process.env['RDLABO_DOCS_REPOSITORY_URL'] ?? CANONICAL_DOCS_PORTAL_REPOSITORY_URL;

function localPortalRef(): string {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'main';
  }
}

export const DOCS_PORTAL_REF = process.env['RDLABO_DOCS_REF'] ?? localPortalRef();

const portalDocsRoot = join(process.cwd(), 'projects/docs/src');
const pinnedVersionCache = new Map<string, string | undefined>();

async function pinnedVersionFor(packageName: string): Promise<string | undefined> {
  if (pinnedVersionCache.has(packageName)) return pinnedVersionCache.get(packageName);
  const packageJson = JSON.parse(await readFile(join(process.cwd(), 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const version =
    packageJson.dependencies?.[packageName] ?? packageJson.devDependencies?.[packageName];
  pinnedVersionCache.set(packageName, version);
  return version;
}

export async function resolveEnglishSourceRef(project: {
  englishDocsRef?: string;
  releaseTagPrefix?: string;
  packageName: string;
}): Promise<string> {
  if (project.englishDocsRef) {
    if (!/^(?:[0-9a-f]{40}|v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.test(project.englishDocsRef)) {
      throw new Error(`English docs ref must be immutable: ${project.englishDocsRef}`);
    }
    return project.englishDocsRef;
  }
  const version = await pinnedVersionFor(project.packageName);
  return version ? `${project.releaseTagPrefix ?? 'v'}${version}` : 'main';
}

export async function pinPackageSourceLinks(
  project: {
    repositoryUrl: string;
    packageName: string;
    releaseTagPrefix?: string;
    englishDocsAssetsRef?: string;
  },
  content: string,
): Promise<string> {
  const version = await pinnedVersionFor(project.packageName);
  if (!version) return content;

  const tag = `${project.releaseTagPrefix ?? 'v'}${version}`;
  // The 9.1.2 release retains 9.1.0 examples. Keep the historical heading and API Since column.
  if (project.packageName === '@capacitor-community/admob' && version === '9.1.2') {
    content = content
      .replaceAll('AdMob 9.1.0', 'AdMob 9.1.2')
      .replaceAll(
        'WebView Native UI Engine 1.2.1 or later',
        'WebView Native UI Engine 1.2.3 or later',
      );
  }
  // Upstream installation examples can retain an older patch.
  // Keep historical release lines and the Capacitor minimum intact.
  if (
    project.repositoryUrl === 'https://github.com/capacitor-community/stripe' ||
    project.packageName === '@capacitor-community/admob'
  ) {
    const install = 'npm install --save-exact ' + project.packageName + '@';
    const series = version.slice(0, version.lastIndexOf('.') + 1);
    content = content.replace(/^npm install --save-exact [^\s]+@\d+\.\d+\.\d+$/gm, (line) =>
      line.startsWith(install + series) ? install + version : line,
    );
  }
  const assetTag = project.englishDocsAssetsRef
    ? await resolveEnglishSourceRef({ ...project, englishDocsRef: project.englishDocsAssetsRef })
    : tag;
  const { owner, repo } = parseRepositoryUrl(project.repositoryUrl);
  const escapedOwner =
    owner === 'webview-native-ui'
      ? '(?:webview-native-ui|rdlabo-dev)'
      : owner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedRepo =
    project.packageName === '@rdlabo/ionic-theme-ios26'
      ? '(?:ionic-theme-ios26|ionic-theme-ios27)'
      : repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // These app-local extension examples remain in the last monorepo release.
  // The current theme repository no longer contains these extension example files.
  if (project.packageName === '@rdlabo/capacitor-native-ui') {
    content = content
      .replace(
        /https:\/\/github\.com\/webview-native-ui\/ionic-theme-ios27\/blob\/main\/(demo\/(?:ios\/App\/App\/(?:NativeMiniPlayer|NativeUICounter)\.swift|src\/native-ui\/(?:counter|mini-player)\.ts))/g,
        'https://github.com/webview-native-ui/ionic-theme-ios27/blob/ios27-v2.1.0/$1',
      )
      .replace(
        'https://github.com/webview-native-ui/ionic-theme-md3/blob/main/docs/dynamic-colors.md',
        '/ionic-theme-md3/docs/dynamic-colors',
      );
  }
  if (project.packageName === '@rdlabo/ionic-theme-md3') {
    content = content
      .replace(
        'https://github.com/webview-native-ui/capacitor-plugin/blob/main/docs/dynamic-colors.md',
        '/capacitor-native-ui/docs/dynamic-colors',
      )
      .replace(
        /\]\(validation\/([^\s)]+\.md(?:#[^\s)]*)?)\)/g,
        `](https://github.com/${owner}/${repo}/blob/${tag}/docs/validation/$1)`,
      );
  }
  return content
    .replace(
      /((?:github\.com|raw\.githubusercontent\.com)\/)rdlabo-dev\/(ionic-theme-(?:ios27|md3|utils))(?=\/|[)#\s]|$)/g,
      '$1webview-native-ui/$2',
    )
    .replace(
      /(src=["'])(?:\.\/)?screenshots\//g,
      `$1https://raw.githubusercontent.com/${owner}/${repo}/${assetTag}/screenshots/`,
    )
    .replace(
      /(\]\()(?:\.\/)?screenshots\//g,
      `$1https://raw.githubusercontent.com/${owner}/${repo}/${assetTag}/screenshots/`,
    )
    .replace(
      /https:\/\/github\.com\/(?:rdlabo-dev|webview-native-ui)\/ionic-theme-ios27\/tree\/ios26(?=[)#\s]|$)/g,
      '/ionic-theme-ios26/',
    )
    .replace(
      /https:\/\/github\.com\/(?:rdlabo-dev|webview-native-ui)\/ionic-theme-ios27\/blob\/ios26\/docs\/migration\.md/g,
      '/ionic-theme-ios26/docs/migration',
    )
    .replace(/\(\.\.\/\.\.\/(src|tests)\//g, `(https://github.com/${owner}/${repo}/blob/${tag}/$1/`)
    .replace(
      new RegExp(
        `(https://github\\.com/${escapedOwner}/${escapedRepo}/(?:blob|tree)/)[A-Za-z0-9._-]+/`,
        'g',
      ),
      `$1${tag}/`,
    )
    .replace(
      new RegExp(
        `(https://raw\\.githubusercontent\\.com/${escapedOwner}/${escapedRepo}/)[A-Za-z0-9._-]+/(screenshots/)?`,
        'g',
      ),
      (_match, prefix: string, screenshots: string | undefined) =>
        `${prefix}${screenshots ? assetTag : tag}/${screenshots ?? ''}`,
    )
    .replace(
      /https:\/\/github\.com\/rdlabo-dev\/ionic-theme-ios26\/(?=(?:blob|tree)\/)/g,
      'https://github.com/webview-native-ui/ionic-theme-ios27/',
    )
    .replace(
      /https:\/\/raw\.githubusercontent\.com\/rdlabo-dev\/ionic-theme-ios26\//g,
      'https://raw.githubusercontent.com/webview-native-ui/ionic-theme-ios27/',
    );
}

async function portalEnglishTrackedLocally(
  sourceDirectory: string,
  file: string,
): Promise<boolean> {
  try {
    await access(join(portalDocsRoot, sourceDirectory, 'docs', file));
    return true;
  } catch {
    return false;
  }
}

function portalRepositoryPath(sourceDirectory: string, file: string): string {
  return `projects/docs/src/${sourceDirectory}/docs/${file}`;
}

function legacyPortalRepositoryPath(sourceDirectory: string, file: string): string {
  return `src/${sourceDirectory}/docs/${file}`;
}

export interface FetchedEnglishMarkdown {
  content: string;
  repositoryPath: string;
  repositoryRef: string;
  repositoryUrl: string;
}

export function canonicalizePortalSource(
  source: FetchedEnglishMarkdown,
  sourceDirectory?: string,
  file?: string,
): FetchedEnglishMarkdown {
  const repositoryPath =
    sourceDirectory && file
      ? portalRepositoryPath(sourceDirectory, file)
      : source.repositoryPath.replace(/^src\//, 'projects/docs/src/');
  return {
    ...source,
    repositoryPath,
    repositoryUrl: CANONICAL_DOCS_PORTAL_REPOSITORY_URL,
    repositoryRef: 'main',
  };
}

export function parseRepositoryUrl(repositoryUrl: string): RepositoryCoordinates {
  const match = repositoryUrl.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/?$/);
  if (!match) {
    throw new Error(`Unsupported repository URL: ${repositoryUrl}`);
  }
  return { owner: match[1], repo: match[2] };
}

export function repositoryRawUrl(repositoryUrl: string, ref: string, path: string): string {
  const { owner, repo } = parseRepositoryUrl(repositoryUrl);
  return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${path}`;
}

export function repositorySourceLabel(repositoryUrl: string, ref: string, path: string): string {
  const { owner, repo } = parseRepositoryUrl(repositoryUrl);
  return `${owner}/${repo}@${ref}/${path}`;
}

export async function fetchRepositoryFile(
  repositoryUrl: string,
  ref: string,
  path: string,
  cache = new Map<string, string>(),
): Promise<string | undefined> {
  const key = `${repositoryUrl}@${ref}:${path}`;
  if (cache.has(key)) {
    return cache.get(key);
  }

  const response = await fetch(repositoryRawUrl(repositoryUrl, ref, path));
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${repositorySourceLabel(repositoryUrl, ref, path)}: HTTP ${response.status}`,
    );
  }

  const content = await response.text();
  cache.set(key, content);
  return content;
}

async function fetchFirstRepositoryPath(
  repositoryUrl: string,
  ref: string,
  paths: readonly string[],
  cache: Map<string, string>,
): Promise<FetchedEnglishMarkdown | undefined> {
  for (const repositoryPath of paths) {
    const content = await fetchRepositoryFile(repositoryUrl, ref, repositoryPath, cache);
    if (content !== undefined) {
      return { content, repositoryPath, repositoryRef: ref, repositoryUrl };
    }
  }
  return undefined;
}

function packageEnglishPaths(
  project: {
    repositoryUrl: string;
    sourceDirectory: string;
  },
  file: string,
): string[] {
  const { sourceDirectory } = project;
  const scopedDirectory = packageScopedDirectory(project);
  if (scopedDirectory) {
    return [`${scopedDirectory}/docs/${file}`];
  }
  return [`docs/${file}`, `${sourceDirectory}/docs/${file}`];
}

function packageScopedDirectory(project: {
  repositoryUrl: string;
  sourceDirectory: string;
}): string | undefined {
  const { repositoryUrl, sourceDirectory } = project;

  if (repositoryUrl === 'https://github.com/webview-native-ui/ionic-theme-ios27') {
    if (sourceDirectory === 'capacitor-native-ui') return 'packages/capacitor-native-ui';
  }

  if (repositoryUrl === 'https://github.com/rdlabo-dev/workers-hono-kit') {
    if (sourceDirectory === 'workers-timezone') return 'packages/timezone';
    if (sourceDirectory === 'workers-mysql') return 'packages/mysql';
    if (sourceDirectory === 'workers-hono-kit') return 'packages/hono-kit';
    return undefined;
  }

  if (repositoryUrl === 'https://github.com/capacitor-community/stripe') {
    if (sourceDirectory === 'stripe') return 'packages/payment';
    if (sourceDirectory === 'stripe-billing') return 'packages/billing';
    if (sourceDirectory === 'stripe-identity') return 'packages/identity';
    if (sourceDirectory === 'stripe-terminal') return 'packages/terminal';
    return undefined;
  }

  if (repositoryUrl === 'https://github.com/rdlabo-dev/ionic-angular-library') {
    if (sourceDirectory === 'ionic-angular-kit') return 'projects/kit';
    if (sourceDirectory === 'ionic-angular-photo-editor') return 'projects/photo-editor';
    if (sourceDirectory === 'ionic-angular-scroll-header') return 'projects/scroll-header';
    if (sourceDirectory === 'ngx-cdk-scroll-strategies') return 'projects/scroll-strategies';
    return undefined;
  }

  return undefined;
}

function repositoryReadmePaths(project: {
  repositoryUrl: string;
  sourceDirectory: string;
}): string[] {
  const scopedDirectory = packageScopedDirectory(project);
  return scopedDirectory ? [`${scopedDirectory}/README.md`, 'README.md'] : ['README.md'];
}

// Keep the portal's introduction and approval tutorials aligned with the pinned SDK sources.
async function agentInsideGuide(
  repositoryUrl: string,
  ref: string,
  file: string,
  cache: Map<string, string>,
): Promise<FetchedEnglishMarkdown | undefined> {
  const read = async (path: string) => {
    const source = await fetchFirstRepositoryPath(repositoryUrl, ref, [path], cache);
    if (!source) throw new Error('Missing Agent Inside source: ' + path);
    return source;
  };
  if (file === 'introduction.md') {
    const root = await read('README.md');
    const end = root.content.indexOf('\n<a id="how-the-harness-runs-a-turn"></a>');
    if (end < 0) throw new Error('Review the Agent Inside introduction boundary');
    return { ...root, content: root.content.slice(0, end).trimEnd() + '\n' };
  }
  const sdk = /^(typescript|python)\/(README|approval)\.md$/.exec(file)?.[1];
  if (!sdk) return;
  const tool = await read('docs/' + sdk + '/README.md');
  const section = 'Preview and save on one endpoint';
  const anchor = '#preview-and-save-on-one-endpoint';
  const start = tool.content.indexOf('## ' + section + '\n');
  if (start < 0 || tool.content.slice(start + 3).includes('\n## '))
    throw new Error('Review the Agent Inside preview section boundary');
  if (file.endsWith('/README.md')) {
    return {
      ...tool,
      content: tool.content.slice(0, start) + '[' + section + '](approval.md' + anchor + ')\n',
    };
  }
  const approval = await read('docs/' + file);
  const marker = '## Further reading';
  if (!approval.content.includes(marker)) throw new Error('Missing Agent Inside approval section');
  const preview = tool.content
    .slice(start)
    .trimEnd()
    .replaceAll('](approval.md)', '](#define-an-action)')
    .replace(
      '## ' + section,
      '## ' + section + '\n\nThis example defines a separate tool for direct calls.',
    );
  return {
    ...approval,
    content: approval.content
      .replace(
        '## Define an action',
        'For [action IDs and direct previews](migration.md#changes-since-0.3.0), [build the SDK from source](../../CONTRIBUTING.md#build-and-check) with `npm run setup`.\n\n## Define an action',
      )
      .replaceAll('](README.md' + anchor + ')', '](' + anchor + ')')
      .replace(marker, () => preview + '\n\n' + marker),
  };
}

export async function fetchEnglishProjectMarkdown(
  project: {
    repositoryUrl: string;
    englishDocsRef?: string;
    englishDocsRepositoryUrl?: string;
    releaseTagPrefix?: string;
    packageName: string;
    sourceDirectory: string;
  },
  file: string,
  cache = new Map<string, string>(),
): Promise<FetchedEnglishMarkdown> {
  project = {
    ...project,
    repositoryUrl: project.englishDocsRepositoryUrl ?? project.repositoryUrl,
  };
  const ref = await resolveEnglishSourceRef(project);
  if (project.sourceDirectory === 'agent-inside') {
    const guide = await agentInsideGuide(project.repositoryUrl, ref, file, cache);
    if (guide) return guide;
  }
  const shouldFallbackToRepositoryReadme = file === 'readme.md' || file === 'getting-started.md';
  const fromPackage = await fetchFirstRepositoryPath(
    project.repositoryUrl,
    ref,
    packageEnglishPaths(project, file),
    cache,
  );
  if (fromPackage) {
    return {
      ...fromPackage,
      content: await pinPackageSourceLinks(project, fromPackage.content),
    };
  }

  if (shouldFallbackToRepositoryReadme) {
    const fromReadme = await fetchFirstRepositoryPath(
      project.repositoryUrl,
      ref,
      repositoryReadmePaths(project),
      cache,
    );
    if (fromReadme) {
      // `site-contract.test.ts` expects guide links to be normalized to `/docs/...` format.
      // Upstream READMEs often use `./docs/*.md`, so rewrite them here consistently.
      let rewrittenContent =
        file === 'readme.md'
          ? rewritePackageDocLinks(fromReadme.content, new Map())
          : fromReadme.content;

      // Keep the README guide link pinned to the installed documentation release.
      if (file === 'readme.md' && project.packageName === '@rdlabo/ionic-theme-ios26') {
        const version = await pinnedVersionFor(project.packageName);
        if (version) {
          rewrittenContent = rewrittenContent.replace(
            /More info:\s+\.\.?\/docs\/using-ion-item-group\.md/g,
            `More info: ${project.repositoryUrl}/blob/${project.releaseTagPrefix ?? 'v'}${version}/docs/using-ion-item-group.md`,
          );
        }
      }
      return {
        ...fromReadme,
        content: await pinPackageSourceLinks(project, rewrittenContent),
      };
    }
  }

  if (await portalEnglishTrackedLocally(project.sourceDirectory, file)) {
    const fromPortal = await fetchFirstRepositoryPath(
      DOCS_PORTAL_REPOSITORY_URL,
      DOCS_PORTAL_REF,
      [
        portalRepositoryPath(project.sourceDirectory, file),
        legacyPortalRepositoryPath(project.sourceDirectory, file),
      ],
      cache,
    );
    if (fromPortal) {
      return canonicalizePortalSource(fromPortal, project.sourceDirectory, file);
    }
  }

  throw new Error(
    `${project.packageName} is missing English ${file} at ${project.repositoryUrl}@${ref}`,
  );
}

export async function fetchEnglishProjectReadme(
  project: {
    repositoryUrl: string;
    englishDocsRef?: string;
    englishDocsRepositoryUrl?: string;
    releaseTagPrefix?: string;
    packageName: string;
    sourceDirectory: string;
  },
  cache = new Map<string, string>(),
): Promise<FetchedEnglishMarkdown | undefined> {
  project = {
    ...project,
    repositoryUrl: project.englishDocsRepositoryUrl ?? project.repositoryUrl,
  };
  const ref = await resolveEnglishSourceRef(project);
  return (
    (await fetchFirstRepositoryPath(
      project.repositoryUrl,
      ref,
      packageEnglishPaths(project, 'readme.md'),
      cache,
    )) ??
    ((await portalEnglishTrackedLocally(project.sourceDirectory, 'readme.md'))
      ? await fetchFirstRepositoryPath(
          DOCS_PORTAL_REPOSITORY_URL,
          DOCS_PORTAL_REF,
          [
            portalRepositoryPath(project.sourceDirectory, 'readme.md'),
            legacyPortalRepositoryPath(project.sourceDirectory, 'readme.md'),
          ],
          cache,
        ).then((result) =>
          result
            ? canonicalizePortalSource(result, project.sourceDirectory, 'readme.md')
            : undefined,
        )
      : undefined) ??
    (await fetchFirstRepositoryPath(
      project.repositoryUrl,
      ref,
      repositoryReadmePaths(project),
      cache,
    ))
  );
}
