import type { DocsLocale } from '../shared/docs-locales';
import { METADATA_FR } from './locales/metadata.fr';
import { METADATA_DE } from './locales/metadata.de';
import { METADATA_ES } from './locales/metadata.es';
import { METADATA_ZH } from './locales/metadata.zh';

export type Locale = DocsLocale;

export interface LocalizedText {
  en: string;
  ja: string;
  fr?: string;
  de?: string;
  es?: string;
  zh?: string;
}

export interface ProjectPageDefinition {
  title: LocalizedText;
  section: LocalizedText;
  slug: string;
  file: string;
  /** Optional intent-focused document title for SEO `<title>` metadata. */
  seoTitle?: LocalizedText;
  /** Optional intent-focused summary for SEO description metadata. */
  seoDescription?: LocalizedText;
  /** Optional explicit content update date (`YYYY-MM-DD`) for sitemap `<lastmod>`. */
  updatedAt?: Partial<Record<Locale, string>>;
  /**
   * When true, English generation reads this page from the portal local filesystem
   * (same path layout as Japanese) instead of fetching GitHub English sources.
   * Edit links use the portal path (`fromPackage: false`).
   */
  localEnglishSource?: boolean;
  /** English source fragments that differ from the portal renderer's heading IDs. */
  headingAliases?: Readonly<Record<string, string>>;
  demo?: {
    url: string;
    title: LocalizedText;
  };
}

export interface ProjectFeatureDefinition {
  icon?: string;
  title: LocalizedText;
  description: LocalizedText;
}

export type ProjectCategoryId =
  'translations' | 'capacitor-plugins' | 'frontend-tools' | 'developer-tools';

export interface ProjectCategoryDefinition {
  id: ProjectCategoryId;
  label: LocalizedText;
  description: LocalizedText;
  order: number;
}

export interface ProjectDefinition {
  id: string;
  slug: string;
  sourceDirectory: string;
  name: string;
  shortName: string;
  localizedShortName?: LocalizedText;
  packageName: string;
  repositoryUrl: string;
  /** Optional branch or directory shown by public source links; API calls use repositoryUrl. */
  repositoryBrowseUrl?: string;
  /** Optional interactive demo linked from the project Overview. */
  demoUrl?: string;
  /** Optional link to a specific project release. */
  releaseNotesUrl?: string;
  /** Last substantive update to the API page extracted from the package README. */
  docgenApiUpdatedAt?: ProjectPageDefinition['updatedAt'];
  /** Optional landing-page guide priorities; sidebar order remains unchanged. */
  entryGuideSlugs?: readonly string[];
  /** Hosted documentation URL for catalog-only projects that are not rendered by this portal. */
  hostedUrl?: string;
  category: ProjectCategoryId;
  icon: 'payments' | 'identity' | 'terminal' | 'ads' | 'lint' | 'server' | 'app' | 'theme' | 'docs';
  adapter?: 'capacitor-docs-json' | 'markdown';
  /** Immutable Git ref override for English guides (default: installed package tag). */
  englishDocsRef?: string;
  /** Map upstream links relative to docs/ to portal routes and pin non-guide resources. */
  sourceLinkAliases?: Readonly<Record<string, string>>;
  /** Immutable screenshot source when the npm release tag omits documentation assets. */
  englishDocsAssetsRef?: string;
  /** Historical source repository when reviewed guides predate a repository split. */
  englishDocsRepositoryUrl?: string;
  releaseTagPrefix?: string;
  englishDocsEditBranch?: string;
  /** Additional locales whose reviewed heading structure matches the package source. */
  sourceHeadingAliases?: readonly Locale[];
  /** Optional intent-focused document title for the project landing page SEO `<title>`. */
  seoTitle?: LocalizedText;
  description: LocalizedText;
  headline: LocalizedText;
  overview: LocalizedText;
  featuresHeading: LocalizedText;
  features: readonly ProjectFeatureDefinition[];
  pages: readonly ProjectPageDefinition[];
}

const text = (en: string, ja: string): LocalizedText => ({ en, ja });

export const projectCategoryDefinitions: readonly ProjectCategoryDefinition[] = [
  {
    id: 'translations',
    label: text('Documentation translations', 'ドキュメント翻訳'),
    description: text(
      'Authorized Japanese translations linked from the official open-source project websites.',
      '公式プロジェクトのWebサイトから案内されている公認日本語翻訳です。',
    ),
    order: 5,
  },
  {
    id: 'capacitor-plugins',
    label: text('Capacitor plugins', 'Capacitorプラグイン'),
    description: text(
      'Native payments, identity verification, social login, in-person payments, mobile ads, scanning, screenshot events, printing, and on-device AI for Capacitor applications.',
      'Capacitorアプリ向けのネイティブ決済、本人確認、ソーシャルログイン、対面決済、モバイル広告、スキャン、スクリーンショット検知、印刷、オンデバイスAIを提供します。',
    ),
    order: 10,
  },
  {
    id: 'frontend-tools',
    label: text('UI tools', 'UIツール'),
    description: text(
      'Reusable Angular and Ionic application libraries and UI utilities.',
      'Angular・Ionicアプリ向けの再利用可能なアプリケーションライブラリとUIユーティリティです。',
    ),
    order: 20,
  },
  {
    id: 'developer-tools',
    label: text('Developer tools', '開発ツール'),
    description: text(
      'Cloudflare Workers libraries and code-quality tools for TypeScript.',
      'Cloudflare Workers向けライブラリとTypeScriptのコード品質ツールです。',
    ),
    order: 30,
  },
];
interface PageOptions {
  headingAliases?: ProjectPageDefinition['headingAliases'];
  seoTitle?: LocalizedText;
  seoDescription?: LocalizedText;
  updatedAt?: Partial<Record<Locale, string>>;
  localEnglishSource?: boolean;
  demo?: ProjectPageDefinition['demo'];
}

const page = (
  enTitle: string,
  jaTitle: string,
  slug: string,
  file: string,
  enSection: string,
  jaSection: string,
  options: PageOptions = {},
): ProjectPageDefinition => ({
  title: text(enTitle, jaTitle),
  section: text(enSection, jaSection),
  slug,
  file,
  ...options,
});

const groupPage = (
  object: string,
  slug: string,
  options: PageOptions = {},
): ProjectPageDefinition => page(object, object, slug, `${slug}.md`, 'Guides', 'ガイド', options);

const interactiveDemo = (
  url: string,
  enTitle: string,
  jaTitle: string,
): NonNullable<ProjectPageDefinition['demo']> => {
  const parsed = new URL(url);
  if (
    parsed.origin !== 'https://rdlabo-ionic-angular-library.netlify.app' ||
    !parsed.pathname.startsWith('/main/')
  ) {
    throw new Error(`Untrusted interactive demo URL: ${url}`);
  }
  return { url: parsed.href, title: text(enTitle, jaTitle) };
};

const eslintRuleNames = [
  'component-property-use-readonly',
  'deny-constructor-di',
  'deny-element',
  'deny-overlay-create',
  'deny-soft-private-modifier',
  'implements-ionic-lifecycle',
  'initialize-timezone-at-module-scope',
  'ionic-attr-type-check',
  'ionic-list-structure',
  'no-component-method-except-lifecycle',
  'no-component-writable-signal',
  'no-implicit-timezone',
  'no-reactive-forms',
  'no-template-driven-forms',
  'prefer-disable-handler',
  'prefer-ionic-standalone',
  'prefer-modal-launcher',
  'require-ion-error-text',
  'require-ion-item-group',
  'require-viewmodel',
  'restrict-try-block',
  'signal-use-as-signal-template',
  'signal-use-as-signal',
] as const;

const eslintRulePages = eslintRuleNames.map((ruleName) =>
  page(ruleName, ruleName, `rules/${ruleName}`, `rules/${ruleName}.md`, 'Rules', 'ルール', {
    ...([
      'require-ion-error-text',
      'initialize-timezone-at-module-scope',
      'no-implicit-timezone',
    ].includes(ruleName)
      ? { updatedAt: text('2026-09-06', '2026-10-01') }
      : { updatedAt: { ja: '2026-10-01' } }),
    ...(ruleName === 'no-component-writable-signal'
      ? { updatedAt: { ja: '2026-10-01', zh: '2026-12-02' } }
      : {}),
    ...(ruleName === 'ionic-list-structure'
      ? { updatedAt: { en: '2026-11-17', ja: '2026-11-17', fr: '2026-11-17', de: '2026-11-17' } }
      : {}),
    ...(ruleName === 'require-ion-item-group'
      ? {
          updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
        }
      : {}),
  }),
);

const capacitorPluginsUpdatedAt = {
  en: '2026-12-22',
  ja: '2026-12-22',
  fr: '2026-12-22',
  de: '2026-12-22',
  es: '2026-12-22',
  zh: '2026-12-22',
} as const;

// Agent Inside's upstream index supplies navigation but is not a standalone guide.
export function documentationSources(project: ProjectDefinition): readonly ProjectPageDefinition[] {
  if (project.id !== 'agent-inside') return project.pages;
  return [
    { ...project.pages[0], file: 'README.md', title: text('Agent Inside', 'Agent Inside') },
    ...project.pages,
  ];
}

const agentInsideRef = '6cbf27ffa5d9c1fa948ca11dd9ef08c4690c06ee';
const agentInsideDec26 = {
  en: '2026-12-26',
  ja: '2026-12-26',
  fr: '2026-12-26',
  de: '2026-12-26',
  es: '2026-12-26',
  zh: '2026-12-26',
} as const;
const agentInsideDec27 = {
  en: '2026-12-27',
  ja: '2026-12-27',
  fr: '2026-12-27',
  de: '2026-12-27',
  es: '2026-12-27',
  zh: '2026-12-27',
} as const;

const agentInsideDec28 = {
  en: '2026-12-28',
  ja: '2026-12-28',
  fr: '2026-12-28',
  de: '2026-12-28',
  es: '2026-12-28',
  zh: '2026-12-28',
} as const;

const agentInsideDec29 = {
  en: '2026-12-29',
  ja: '2026-12-29',
  fr: '2026-12-29',
  de: '2026-12-29',
  es: '2026-12-29',
  zh: '2026-12-29',
} as const;

function agentInsideSdkPages(
  title: string,
  jaTitle: string,
  suffix: string,
  file: string,
  section: string,
  jaSection: string,
  updatedAt: Record<Locale, string> | ((sdk: string) => Record<Locale, string>),
  headingAliases?: Record<string, string>,
) {
  return ['TypeScript', 'Python'].map((sdk) =>
    page(
      sdk + ' ' + title,
      sdk + ' ' + jaTitle,
      sdk.toLowerCase() + suffix,
      file.replace('{sdk}', sdk.toLowerCase()),
      section,
      jaSection,
      { updatedAt: typeof updatedAt === 'function' ? updatedAt(sdk) : updatedAt, headingAliases },
    ),
  );
}

export const projectDefinitions: readonly ProjectDefinition[] = [
  {
    hostedUrl: 'https://webview-native-ui.com/projects/webview-native-ui-engine',
    id: 'webview-native-ui-engine',
    slug: 'webview-native-ui-engine',
    sourceDirectory: 'webview-native-ui-engine',
    name: 'WebView Native UI Engine',
    shortName: 'WebView Native UI Engine',
    packageName: '@webview-native-ui/engine',
    repositoryUrl: 'https://github.com/webview-native-ui/engine',
    englishDocsRef: 'f4ad403a98536fb3f35269cb74326b880145540d',
    releaseNotesUrl: 'https://github.com/webview-native-ui/engine/releases/tag/v1.0.11',
    sourceHeadingAliases: ['ja'],
    category: 'developer-tools',
    icon: 'app',
    adapter: 'markdown',

    description: text(
      'Native UI placement, scroll tracking, and Web projection for Capacitor and Cordova plugin authors.',
      'Capacitor・Cordovaプラグイン開発者向けの、ネイティブUI配置・スクロール追従・Web投影ライブラリ。',
    ),
    headline: text(
      'Bring Native UI seamlessly into Web apps',
      'Native UIをWebアプリへシームレスに',
    ),
    overview: text(
      'Coordinate native controls and Web content across scrolling screens, transitions, and overlays on iOS and Android. Integrate the Engine into your plugin while retaining its renderer and public API.',
      'iOS・Androidのスクロール画面、画面遷移、オーバーレイでネイティブコントロールとWebコンテンツを連携させます。プラグインのレンダラーと公開APIを維持したままEngineを組み込めます。',
    ),
    featuresHeading: text('Features', '機能'),
    features: [],
    pages: [],
  },
  {
    id: 'agent-inside',
    slug: 'agent-inside',
    sourceDirectory: 'agent-inside',
    name: 'Agent Inside',
    shortName: 'Agent Inside',
    packageName: '@agent-inside/core',
    repositoryUrl: 'https://github.com/rdlabo-dev/agent-inside',
    repositoryBrowseUrl: `https://github.com/rdlabo-dev/agent-inside/tree/${agentInsideRef}`,
    releaseNotesUrl: 'https://github.com/rdlabo-dev/agent-inside/releases',
    sourceLinkAliases: {
      'README.md#mcp': '/docs/typescript-authorization#protect-the-mcp-server-with-oauth',
      'runtime/BOUNDARIES.md': `https://github.com/rdlabo-dev/agent-inside/blob/${agentInsideRef}/runtime/BOUNDARIES.md`,
      'reference/@agent-inside.core.md#toolservices':
        '/projects/agent-inside/reference/current/typescript/core#toolservices',
      'reference/python.md#attachment':
        '/projects/agent-inside/reference/current/python#attachment',
      'README.md#models-and-structured-output': '/docs/typescript-models',
      'docs/typescript/README.md': '/docs/typescript-quickstart',
      'docs/python/README.md': '/docs/python-quickstart',
      'docs/typescript/approval.md': '/docs/typescript-drafts',
      'docs/concepts/agent-loop.md': '/docs/agent-loop',
      'docs/reference/errors.md#when-the-outcome-is-unknown':
        '/docs/recovery#when-the-outcome-is-unknown',
      LICENSE: 'https://github.com/rdlabo-dev/agent-inside/blob/v0.8.1/LICENSE',
      'examples/typescript/serverless-nestjs/': `https://github.com/rdlabo-dev/agent-inside/tree/${agentInsideRef}/examples/typescript/serverless-nestjs/`,
      'reference/typescript.md': '/projects/agent-inside/reference/current/typescript',
      'reference/python.md': '/projects/agent-inside/reference/current/python',
      'reference/@agent-inside.core.md#tool':
        '/projects/agent-inside/reference/current/typescript/core#tool',
      'reference/@agent-inside.core.md#createagent':
        '/projects/agent-inside/reference/current/typescript/core#createagent',
      'reference/@agent-inside.mcp.md#createmcpserver':
        '/projects/agent-inside/reference/current/typescript/mcp#createmcpserver',
      'reference/python.md#agent': '/projects/agent-inside/reference/current/python#agent',
      'reference/python.md#create_mcp_server':
        '/projects/agent-inside/reference/current/python#create_mcp_server',
      'reference/python.md#tool': '/projects/agent-inside/reference/current/python#tool',
      '../playground': 'https://docs.rdlabo.dev/projects/agent-inside/playground/',
      '../test': `https://github.com/rdlabo-dev/agent-inside/tree/${agentInsideRef}/test`,
    },
    englishDocsRef: agentInsideRef,
    entryGuideSlugs: ['typescript-quickstart', 'python-quickstart', 'motivation'],
    category: 'developer-tools',
    icon: 'server',
    adapter: 'markdown',
    sourceHeadingAliases: ['ja'],
    description: text(
      'Turn existing functions into tools for AI agents.',
      '既存の関数を AI エージェントのツールに。',
    ),
    headline: text(
      'Your app already has what an AI agent needs.',
      'AI エージェントに必要なものは、すでにアプリに揃っています。',
    ),
    overview: text(
      'Add AI chat and an MCP server to your app using your existing business logic and permissions.',
      '既存のビジネスロジックと権限をそのまま使って、アプリに AI チャットと MCP サーバーを追加できます。',
    ),
    featuresHeading: text('Features', '機能'),
    features: [],
    pages: [
      page(
        'Introduction',
        'はじめに',
        'getting-started',
        'introduction.md',
        'Quickstart',
        'クイックスタート',
        { updatedAt: agentInsideDec29 },
      ),
      ...agentInsideSdkPages(
        'Quick Start',
        'クイックスタート',
        '-quickstart',
        '{sdk}/README.md',
        'Quickstart',
        'クイックスタート',
        agentInsideDec26,
      ),
      ...agentInsideSdkPages(
        'Tools',
        'ツール',
        '',
        '{sdk}/tools.md',
        'Guides',
        'ガイド',
        agentInsideDec27,
        {
          read: 'anatomy-of-a-tool',
          'direct-calls': 'anatomy-of-a-tool',
        },
      ),
      ...agentInsideSdkPages(
        'Agents',
        'エージェント',
        '-agent',
        '{sdk}/agent.md',
        'Guides',
        'ガイド',
        agentInsideDec29,
        {
          'follow-up-questions': 'retrieve-a-conversation',
          'approval-and-recovery': 'handle-a-stopped-turn',
          agentthread: 'retrieve-a-conversation',
          'agent.thread()': 'retrieve-a-conversation',
          'async-thread.run()': 'run-the-agent',
          'when-is-a-thread-saved%3F': 'retrieve-a-conversation',
          'async-thread.resume()': 'handle-a-stopped-turn',
          'async-thread.restore()': 'retrieve-a-conversation',
          'async-run': 'run-the-agent',
          thread: 'retrieve-a-conversation',
          'async-handle': 'manage-agent-runs',
        },
      ),
      ...agentInsideSdkPages(
        'Storage',
        'ストレージ',
        '-storage',
        '{sdk}/storage.md',
        'Guides',
        'ガイド',
        agentInsideDec27,
      ),
      ...agentInsideSdkPages(
        'Preview and approval',
        'プレビューと承認',
        '-drafts',
        '{sdk}/approval.md',
        'Guides',
        'ガイド',
        agentInsideDec29,
        {
          'recover-an-uncertain-write': 'recover-when-no-response-arrives-after-approval',
          'edit-an-offer': 'let-users-edit-a-proposal',
          preview: 'request-approval-in-a-form',
          'request-approval-from-a-form': 'request-approval-in-a-form',
          confirmation: 'approve-or-reject',
          'confirm-or-decline': 'approve-or-reject',
          'reopen-after-a-lost-reply': 'recover-when-no-response-arrives-after-approval',
          'edit-an-offer-and-refresh-the-screen': 'let-users-edit-a-proposal',
        },
      ),
      ...agentInsideSdkPages(
        'MCP authentication and authorization',
        'MCP の認証と認可',
        '-authorization',
        '{sdk}/authorization.md',
        'Guides',
        'ガイド',
        agentInsideDec26,
      ),
      ...agentInsideSdkPages(
        'Tools API',
        'ツール API',
        '-tools-reference',
        'reference/{sdk}-tools.md',
        'Core API',
        'コア API',
        agentInsideDec29,
      ),
      ...agentInsideSdkPages(
        'Agent API',
        'エージェント API',
        '-agent-reference',
        'reference/{sdk}-agent.md',
        'Core API',
        'コア API',
        agentInsideDec28,
      ),
      ...agentInsideSdkPages(
        'Storage API',
        'ストレージ API',
        '-storage-reference',
        'reference/{sdk}-storage.md',
        'Core API',
        'コア API',
        agentInsideDec28,
      ),
      ...agentInsideSdkPages(
        'Approval API',
        '承認 API',
        '-approval-reference',
        'reference/{sdk}-approval.md',
        'Core API',
        'コア API',
        (sdk) => (sdk === 'Python' ? agentInsideDec27 : agentInsideDec26),
      ),
      ...agentInsideSdkPages(
        'Inputs and outputs',
        '入出力',
        '-inputs',
        'reference/{sdk}-inputs.md',
        'Core API',
        'コア API',
        agentInsideDec28,
      ),
      ...agentInsideSdkPages(
        'Models and routing',
        'モデルとルーティング',
        '-models',
        'reference/{sdk}-models.md',
        'Core API',
        'コア API',
        agentInsideDec28,
      ),
      page('Errors', 'エラー', 'recovery', 'reference/errors.md', 'Core API', 'コア API', {
        updatedAt: agentInsideDec27,
      }),
      page(
        'Context and limits',
        'コンテキストと制限',
        'context',
        'reference/context.md',
        'Core API',
        'コア API',
        { updatedAt: agentInsideDec29 },
      ),
      page('Logging', 'ログ記録', 'logging', 'reference/logging.md', 'Core API', 'コア API', {
        updatedAt: agentInsideDec28,
      }),
      ...agentInsideSdkPages(
        'MCP server',
        'MCP サーバー',
        '-mcp',
        'reference/{sdk}-mcp.md',
        'MCP and HTTP',
        'MCP と HTTP',
        agentInsideDec27,
      ),
      page(
        'HTTP protocol',
        'HTTP プロトコル',
        'http',
        'reference/http.md',
        'MCP and HTTP',
        'MCP と HTTP',
        { updatedAt: agentInsideDec29 },
      ),
      ...agentInsideSdkPages(
        'Model providers',
        'モデルプロバイダー',
        '-model-providers',
        'reference/{sdk}-model-providers.md',
        'Adapters',
        'アダプター',
        agentInsideDec28,
      ),
      ...agentInsideSdkPages(
        'Storage adapters',
        'ストレージアダプター',
        '-storage-adapters',
        'reference/{sdk}-storage-adapters.md',
        'Adapters',
        'アダプター',
        agentInsideDec26,
      ),
      ...agentInsideSdkPages(
        'MCP client and server',
        'MCP クライアントとサーバー',
        '-mcp-example',
        'examples/{sdk}-mcp.md',
        'Examples',
        '使用例',
        agentInsideDec26,
      ),
      page(
        'Test a booking change offline',
        '予約変更のオフラインテスト',
        'testing',
        'testing.md',
        'Examples',
        '使用例',
        { updatedAt: agentInsideDec28 },
      ),
      page(
        'Chat from a browser',
        'ブラウザーからのチャット',
        'http-example',
        'examples/http.md',
        'Examples',
        '使用例',
        { updatedAt: agentInsideDec27 },
      ),
      ...agentInsideSdkPages(
        'SQLite example',
        'SQLite の使用例',
        '-storage-example',
        'examples/{sdk}-storage.md',
        'Examples',
        '使用例',
        agentInsideDec26,
      ),
      page(
        'Motivation',
        '開発の背景',
        'motivation',
        'concepts/motivation.md',
        'Concepts',
        '基本概念',
        { updatedAt: agentInsideDec26 },
      ),
      page(
        'One Tool, Three Ways',
        '1つのツール、3つの使い方',
        'tools',
        'concepts/tools.md',
        'Concepts',
        '基本概念',
        { updatedAt: agentInsideDec28 },
      ),
      page(
        'Agent Harness',
        'Agent Harness',
        'agent-loop',
        'concepts/agent-loop.md',
        'Concepts',
        '基本概念',
        { updatedAt: agentInsideDec29 },
      ),
      page('Standards', '標準規格', 'standards', 'concepts/standards.md', 'Concepts', '基本概念', {
        updatedAt: agentInsideDec26,
      }),
      page(
        'Benchmarks',
        'ベンチマーク',
        'benchmarks',
        'concepts/benchmarks.md',
        'Concepts',
        '基本概念',
        { updatedAt: agentInsideDec29 },
      ),
      page(
        'Compatibility in 1.x',
        '1.x の互換性',
        'compatibility',
        'compatibility.md',
        'Migration',
        '移行ガイド',
        { updatedAt: agentInsideDec28 },
      ),
      page(
        'Dependency compatibility',
        '依存パッケージの互換性',
        'dependencies',
        'dependencies.md',
        'Migration',
        '移行ガイド',
        { updatedAt: agentInsideDec27 },
      ),
      page(
        'Migrate saved threads',
        '保存済みスレッドの移行',
        'migration',
        'migration.md',
        'Migration',
        '移行ガイド',
        { updatedAt: agentInsideDec29 },
      ),
      ...agentInsideSdkPages(
        'Migration',
        '移行ガイド',
        '-migration',
        '{sdk}/migration.md',
        'Migration',
        '移行ガイド',
        agentInsideDec28,
      ),
    ],
  },
  {
    id: 'cf-workers-native',
    slug: 'cf-workers-native',
    sourceDirectory: 'cf-workers-native',
    name: 'cf-workers-native',
    shortName: 'cf-workers-native',
    packageName: 'cf-workers-native',
    repositoryUrl: 'https://github.com/rdlabo-dev/cf-workers-native',
    category: 'developer-tools',
    icon: 'app',
    adapter: 'markdown',
    sourceHeadingAliases: ['ja'],
    entryGuideSlugs: ['native-embedding', 'integration', 'void'],
    description: text(
      'Bring Cloudflare Workers apps to existing iOS and Android apps, or create a new mobile app with Capacitor.',
      'Cloudflare Workersアプリを既存のiOS・Androidアプリへ組み込むか、Capacitorで新しいモバイルアプリを作成します。',
    ),
    headline: text(
      'Bring your Cloudflare Workers app to mobile',
      'Cloudflare Workersアプリをモバイルへ',
    ),
    overview: text(
      'Reuse your pages, routes, and application logic in UIKit, SwiftUI, Android, or Capacitor apps. Keep your backend and secrets on Workers, and choose which supported public routes run on the device.',
      '既存のページ・ルート・アプリケーションロジックをUIKit、SwiftUI、Android、Capacitorアプリで再利用します。バックエンドと秘密情報はWorkersに保持し、対応する公開ルートから端末で実行するものを選択します。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'app',
        title: text('Reuse your Workers app', 'Workersアプリを再利用'),
        description: text(
          'Integrate existing Workers projects, including Void, Hono, Workers Express, and Next.js / OpenNext.',
          'Void、Hono、Workers Express、Next.js / OpenNextなどの既存Workersプロジェクトへ組み込みます。',
        ),
      },
      {
        icon: 'server',
        title: text('Device and cloud execution', '端末とクラウドでの実行'),
        description: text(
          'Choose execution policies for bindings and route cloud-dependent requests to your deployed Worker.',
          'バインディングの実行方針を選び、クラウドに依存するリクエストをデプロイ済みWorkerへ送ります。',
        ),
      },
      {
        icon: 'app',
        title: text('Native mobile integration', 'ネイティブモバイル連携'),
        description: text(
          'Embed a Workers screen in an existing native app without Capacitor CLI setup, or use Capacitor to create a new mobile app.',
          'Capacitor CLIの設定なしで既存のネイティブアプリにWorkersの画面を組み込むか、Capacitorで新しいモバイルアプリを作成します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート'),
      page(
        'Native embedding',
        '既存のネイティブアプリへの組み込み',
        'native-embedding',
        'native-embedding.md',
        'Quickstart',
        'クイックスタート',
      ),
      page(
        'Capacitor integration',
        'Capacitorへの組み込み',
        'integration',
        'integration.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: { zh: '2026-12-02' },
          headingAliases: {
            '2-install-capacitor-and-this-package': '2.-install-capacitor-and-this-package',
            '3-configure-and-build-the-native-application':
              '3.-configure-and-build-the-native-application',
            '5-security-the-device-is-not-a-trusted-server':
              '5.-security%3A-the-device-is-not-a-trusted-server',
            '6-verify-the-existing-application-in-capacitor':
              '6.-verify-the-existing-application-in-capacitor',
          },
        },
      ),
      page('Void', 'Void', 'void', 'void.md', 'Guides', 'ガイド'),
      page('Build setup', 'ビルド設定', 'build-setup', 'build-setup.md', 'Guides', 'ガイド', {
        headingAliases: { 'browser-es-modules-no-bundler': 'browser-es-modules-(no-bundler)' },
      }),
      page(
        'Next.js / OpenNext',
        'Next.js / OpenNext',
        'opennext',
        'opennext.md',
        'Guides',
        'ガイド',
        { updatedAt: { zh: '2026-12-02', es: '2026-12-02' } },
      ),
      page('Runtime behavior', 'ランタイムの動作', 'runtime', 'runtime.md', 'Guides', 'ガイド', {
        updatedAt: { zh: '2026-12-02', es: '2026-12-02' },
      }),
      page(
        'Cloudflare bindings',
        'Cloudflareバインディング',
        'cloudflare-bindings',
        'cloudflare-bindings.md',
        'Guides',
        'ガイド',
        { updatedAt: { es: '2026-12-02' } },
      ),
      page('Workers KV', 'Workers KV', 'kv', 'kv.md', 'Guides', 'ガイド'),
      page(
        'D1 transparent migration',
        'D1の透過的な移行',
        'd1-transparent-migration',
        'd1-transparent-migration.md',
        'Guides',
        'ガイド',
      ),
      page(
        'Hyperdrive transparent migration',
        'Hyperdriveの透過的な移行',
        'hyperdrive-transparent-migration',
        'hyperdrive-transparent-migration.md',
        'Guides',
        'ガイド',
      ),
      page(
        'Remote service bindings',
        'リモートサービスバインディング',
        'remote-service-bindings',
        'remote-service-bindings.md',
        'Guides',
        'ガイド',
        { updatedAt: { zh: '2026-12-02' } },
      ),
      page(
        'Native rendering API',
        'ネイティブ描画API',
        'native-rendering-api',
        'native-rendering-api.md',
        'Reference',
        'リファレンス',
        { updatedAt: { zh: '2026-12-02' } },
      ),
      page(
        'Compatibility and limitations',
        '互換性と制限事項',
        'compatibility',
        'compatibility.md',
        'Reference',
        'リファレンス',
        { updatedAt: { zh: '2026-12-02' } },
      ),
      page(
        'Runtime contracts',
        'ランタイムの契約',
        'contracts',
        'contracts.md',
        'Reference',
        'リファレンス',
      ),
      page(
        'Development and testing',
        '開発とテスト',
        'development',
        'development.md',
        'Reference',
        'リファレンス',
      ),
    ].map((guide) => ({
      ...guide,
      updatedAt: {
        ...([
          'readme',
          'native-embedding',
          'integration',
          'build-setup',
          'compatibility',
          'development',
        ].includes(guide.slug)
          ? { en: '2026-10-28', ja: '2026-10-28', fr: '2026-10-28', de: '2026-10-28' }
          : { en: '2026-10-22', ja: '2026-10-22', fr: '2026-10-22', de: '2026-10-22' }),
        ...guide.updatedAt,
      },
    })),
  },
  {
    id: 'ionic-docs',
    slug: 'ionic-docs',
    sourceDirectory: 'ionic-docs',
    name: 'Ionic Framework Japanese Documentation',
    shortName: 'Ionic Docs 日本語版',
    localizedShortName: text('Ionic Docs Japanese', 'Ionic Docs 日本語版'),
    packageName: 'Authorized Japanese translation',
    repositoryUrl: 'https://github.com/ionic-jp/ionic-docs',
    hostedUrl: 'https://ionicframework.jp/docs/',
    category: 'translations',
    icon: 'docs',
    adapter: 'markdown',
    description: text(
      'Authorized Japanese translation of the Ionic Framework documentation, linked from the official site.',
      'Ionic公式サイトから案内されている、Ionic Frameworkドキュメントの公認日本語翻訳。',
    ),
    headline: text(
      'Authorized Japanese documentation for Ionic Framework',
      'Ionic Frameworkの公認日本語ドキュメント',
    ),
    overview: text(
      'This portal hosts the authorized Japanese overview linked from ionicframework.com, covering the Web UI toolkit, cross-platform goals, and framework integrations.',
      'ionicframework.comから案内されている公認日本語翻訳の概要として、Web UI toolkit、クロスプラットフォーム、フレームワーク連携を紹介します。',
    ),
    featuresHeading: text('Highlights', '主なポイント'),
    features: [
      {
        icon: 'layout',
        title: text('Web UI toolkit', 'Web UI toolkit'),
        description: text(
          'Build performant mobile UX with HTML, CSS, and JavaScript components.',
          'HTML・CSS・JavaScriptのコンポーネントで、高性能なモバイルUXを構築します。',
        ),
      },
      {
        icon: 'devices',
        title: text('Cross-platform', 'Cross-platform'),
        description: text(
          'Ship one codebase to iOS, Android, and the mobile web.',
          'ひとつのコードベースからiOS、Android、モバイルWebへ配信します。',
        ),
      },
      {
        icon: 'layers',
        title: text('Framework integrations', 'Framework integrations'),
        description: text(
          'Use Ionic with Angular, React, Vue, or as standalone Web Components.',
          'Angular、React、Vue、またはスタンドアロンのWeb Componentsとして利用できます。',
        ),
      },
    ],
    pages: [],
  },
  {
    id: 'capacitor-docs',
    slug: 'capacitor-docs',
    sourceDirectory: 'capacitor-docs',
    name: 'Capacitor Japanese Documentation',
    shortName: 'Capacitor Docs 日本語版',
    localizedShortName: text('Capacitor Docs Japanese', 'Capacitor Docs 日本語版'),
    packageName: 'Authorized Japanese translation',
    repositoryUrl: 'https://github.com/ionic-jp/capacitor-docs',
    hostedUrl: 'https://capacitorjs.jp/docs',
    category: 'translations',
    icon: 'docs',
    adapter: 'markdown',
    description: text(
      'Authorized Japanese translation of the Capacitor documentation, linked from the official site.',
      '公式サイトから案内されている、Capacitorドキュメントの公認日本語翻訳。',
    ),
    headline: text(
      'Authorized Japanese documentation for Capacitor',
      'Capacitorの公認日本語ドキュメント',
    ),
    overview: text(
      'This portal hosts the authorized Japanese overview linked from the official documentation, covering the native runtime, native SDK access, and web-first workflow.',
      '公式ドキュメントから案内されている公認日本語翻訳の概要として、ネイティブランタイム、ネイティブSDKアクセス、Webファーストのワークフローを紹介します。',
    ),
    featuresHeading: text('Highlights', '主なポイント'),
    features: [
      {
        icon: 'phone',
        title: text('Native runtime', 'Native runtime'),
        description: text(
          'Run modern web apps natively on iOS, Android, and beyond.',
          'モダンなWebアプリをiOS、Androidをはじめとするプラットフォームでネイティブ実行します。',
        ),
      },
      {
        icon: 'flow',
        title: text('Native SDK access', 'Native SDK access'),
        description: text(
          'Reach device features through a consistent Plugin API when you need it.',
          '必要なときに一貫したPlugin API経由でデバイス機能へアクセスします。',
        ),
      },
      {
        icon: 'web',
        title: text('Web-first workflow', 'Web-first workflow'),
        description: text(
          'Keep a web-first development flow without giving up native capabilities.',
          'ネイティブ機能を犠牲にせず、Webファーストの開発フローを維持します。',
        ),
      },
    ],
    pages: [],
  },
  {
    id: 'ionic-angular-kit',
    slug: 'ionic-angular-kit',
    sourceDirectory: 'ionic-angular-kit',
    name: 'rdlabo Ionic Angular Kit',
    shortName: 'Ionic Angular Kit',
    packageName: '@rdlabo/ionic-angular-kit',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-library',
    category: 'frontend-tools',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Shared application infrastructure for Ionic Angular projects.',
      'Ionic Angularプロジェクト向けの共有アプリケーション基盤。',
    ),
    headline: text(
      'Build consistent, resilient Ionic Angular applications',
      '一貫性と耐障害性を備えたIonic Angularアプリを構築する',
    ),
    overview: text(
      'Save typed preferences, open modals with typed results, and connect Ionic controls to Angular Signal Forms. Add authentication and native features as your app grows.',
      '型付きの設定を保存し、モーダルの戻り値を型安全に扱い、Ionic の入力欄を Angular Signal Forms に接続できます。認証やネイティブ機能は必要に応じて追加できます。',
    ),
    featuresHeading: text('Application infrastructure', '提供するアプリケーション基盤'),
    features: [
      {
        icon: 'layers',
        title: text('Storage and overlays', 'ストレージとオーバーレイ'),
        description: text(
          'Prevent lost writes and present typed Ionic modals, popovers, toasts, and alerts.',
          'ストレージへの書き込みが失われるのを防ぎ、型付きのモーダル、ポップオーバー、トースト、アラートを Ionic で表示します。',
        ),
      },
      {
        icon: 'shield',
        title: text('Authentication and HTTP', '認証・HTTP'),
        description: text(
          'Share route guards, access capability state, auth headers, safe retries, and error hooks.',
          'ルートガード、アクセス権限の状態、認証ヘッダー、安全な再試行処理、エラー通知フックを共有します。',
        ),
      },
      {
        icon: 'sheet',
        title: text('Signal Forms', 'Signal Forms'),
        description: text(
          'Connect Ionic controls to Angular Signal Forms with validation messages and field state.',
          'Ionicの入力欄をAngular Signal Formsに接続し、検証メッセージとフィールドの状態を連携します。',
        ),
      },
      {
        icon: 'phone',
        title: text('Optional native features', '任意で追加するネイティブ機能'),
        description: text(
          'Add theme, review, printing, Firebase authentication, and Live Update support by subpath.',
          'テーマ、アプリ内レビュー、印刷、Firebase 認証、Live Update のうち、必要な機能を専用のパスから読み込めます。',
        ),
      },
    ],
    pages: [
      page(
        'Getting Started',
        'はじめに',
        'getting-started',
        'getting-started.md',
        'Guide',
        'ガイド',
        { updatedAt: { en: '2026-10-19', ja: '2026-12-02', fr: '2026-10-19', de: '2026-10-19' } },
      ),
      page(
        'Storage and Overlays',
        'ストレージとオーバーレイ',
        'storage-overlays',
        'storage-overlays.md',
        'Guide',
        'ガイド',
        { updatedAt: { ja: '2026-12-02' } },
      ),
      page('Forms', 'フォーム', 'forms', 'forms.md', 'Guide', 'ガイド', {
        updatedAt: { en: '2026-09-06', ja: '2026-12-02', zh: '2026-12-02' },
        seoTitle: text(
          'Angular Signal Forms for Ionic Controls | rdlabo',
          'Ionic向けAngular Signal Forms | rdlabo',
        ),
        seoDescription: text(
          'Adapt Angular 22 Signal Forms to Ionic controls with automatic errorText, localized validation messages, and state classes.',
          'Angular 22 Signal FormsをIonicの入力コンポーネントと連携し、errorTextの自動設定、検証メッセージの多言語化、入力状態を示すクラスを利用する方法を解説します。',
        ),
      }),
      page(
        'Check your Kit integration with ESLint',
        'ESLintでKitの使い方をチェック',
        'eslint',
        'eslint.md',
        'Guide',
        'ガイド',
        {
          seoTitle: text(
            'Check Ionic Angular Kit integration with ESLint | rdlabo',
            'Ionic Angular Kitの使い方をESLintでチェック | rdlabo',
          ),
          seoDescription: text(
            'Configure ESLint checks for Ionic Angular Kit modal launchers, async action handlers, and Signal Forms error text.',
            'Ionic Angular Kitのモーダル起動、非同期操作、Signal Formsのエラー表示をESLintで検査する設定と例を紹介します。',
          ),
          updatedAt: { en: '2026-09-06', ja: '2026-12-02' },
        },
      ),
      page(
        'Authentication and HTTP',
        '認証・HTTP',
        'auth-http',
        'auth-http.md',
        'Guide',
        'ガイド',
        {
          updatedAt: {
            en: '2026-12-03',
            ja: '2026-12-03',
            fr: '2026-12-03',
            de: '2026-12-03',
            es: '2026-12-03',
            zh: '2026-12-03',
          },
        },
      ),
      page(
        'Offline and Realtime',
        'オフラインとリアルタイム通信',
        'offline-realtime',
        'offline-realtime.md',
        'Guide',
        'ガイド',
        {
          updatedAt: {
            en: '2026-12-03',
            ja: '2026-12-03',
            fr: '2026-12-03',
            de: '2026-12-03',
            zh: '2026-12-03',
            es: '2026-12-03',
          },
        },
      ),
      page(
        'Optional Features',
        '任意機能',
        'optional-features',
        'optional-features.md',
        'Reference',
        'リファレンス',
        {
          updatedAt: {
            en: '2026-10-19',
            ja: '2026-12-02',
            fr: '2026-12-02',
            de: '2026-12-02',
            zh: '2026-12-02',
            es: '2026-12-02',
          },
        },
      ),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: {
          en: '2026-12-03',
          ja: '2026-12-03',
          fr: '2026-12-03',
          de: '2026-12-03',
          zh: '2026-12-03',
          es: '2026-12-03',
        },
      }),
    ],
  },
  {
    id: 'ionic-angular-photo-editor',
    slug: 'ionic-angular-photo-editor',
    sourceDirectory: 'ionic-angular-photo-editor',
    name: 'rdlabo Ionic Angular Photo Editor',
    shortName: 'Ionic Angular Photo Editor',
    packageName: '@rdlabo/ionic-angular-photo-editor',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-library',
    demoUrl: 'https://rdlabo-ionic-angular-library.netlify.app/main/photo-editor',
    category: 'frontend-tools',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Photo editing and viewing flows for Ionic Angular and Capacitor applications.',
      'Ionic Angular・Capacitorアプリ向けの写真編集・閲覧フロー。',
    ),
    headline: text(
      'Edit and review photos in Ionic modals',
      'Ionic のモーダルで写真を編集・確認する',
    ),
    overview: text(
      'Load photos from camera or album, crop and edit images, and present a configurable photo viewer from one Ionic Angular package.',
      '一つの Ionic Angular パッケージで、カメラやアルバムから写真を読み込み、切り抜きや編集を行い、表示方法を選べるビューアーで閲覧できます。',
    ),
    featuresHeading: text('Photo workflow', '写真ワークフロー'),
    features: [
      {
        icon: 'image',
        title: text('Camera and album', 'カメラ・アルバム'),
        description: text(
          'Load and resize photos through Capacitor Camera and browser file input flows.',
          'Capacitor Cameraとブラウザのファイル入力から写真を読み込み、リサイズします。',
        ),
      },
      {
        icon: 'edit',
        title: text('Editor modal', '写真編集用のモーダル'),
        description: text(
          'Crop and edit images with configurable square requirements and labels.',
          '編集時に正方形への切り抜きを必須にするかを選び、ボタンなどの文言を設定できます。',
        ),
      },
      {
        icon: 'eye',
        title: text('Viewer modal', '写真閲覧用のモーダル'),
        description: text(
          'Browse multiple images with optional deletion, circular display, and safe-area support.',
          '複数の画像を閲覧できます。削除ボタン、円形表示、セーフエリアへの対応は必要に応じて有効にします。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: { en: '2026-09-06', ja: '2026-12-02' },
      }),
      page(
        'PhotoFileService',
        'PhotoFileService',
        'photo-file',
        'photo-file.md',
        'Guides',
        'ガイド',
        { updatedAt: { en: '2026-09-06', ja: '2026-12-02' } },
      ),
      page('Photo Editor', 'Photo Editor', 'editor', 'editor.md', 'Guides', 'ガイド', {
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/photo-editor',
          'Interactive Photo Editor demo',
          'Photo Editorの操作デモ',
        ),
        updatedAt: { en: '2026-09-06', ja: '2026-12-02' },
      }),
      page('Photo Viewer', 'Photo Viewer', 'viewer', 'viewer.md', 'Guides', 'ガイド', {
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/photo-editor',
          'Interactive Photo Viewer demo',
          'Photo Viewerの操作デモ',
        ),
        updatedAt: { en: '2026-09-06', ja: '2026-12-02' },
      }),
      page('Theme', 'テーマ', 'theme', 'theme.md', 'Guides', 'ガイド', {
        updatedAt: { ja: '2026-12-02' },
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: {
          en: '2026-10-19',
          ja: '2026-12-02',
          fr: '2026-10-19',
          de: '2026-10-19',
          es: '2026-12-02',
        },
      }),
    ],
  },
  {
    id: 'ionic-angular-scroll-header',
    slug: 'ionic-angular-scroll-header',
    sourceDirectory: 'ionic-angular-scroll-header',
    name: 'rdlabo Ionic Angular Scroll Header',
    shortName: 'Ionic Angular Scroll Header',
    packageName: '@rdlabo/ionic-angular-scroll-header',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-library',
    demoUrl: 'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-header',
    category: 'frontend-tools',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Scroll-aware header directives for Ionic and Angular CDK viewports.',
      'Ionic・Angular CDK viewport向けのScroll連動Header Directive。',
    ),
    headline: text(
      'Build headers that respond to content scrolling',
      'Scrollに追従するHeaderを実装する',
    ),
    overview: text(
      'Hide and reveal Ionic headers for IonContent and CDK virtual scrolling while preserving safe-area and native-header layouts.',
      'Safe AreaとNative Headerレイアウトを維持しながら、IonContentとCDK Virtual Scrollに応じてIonic Headerを表示・非表示にします。',
    ),
    featuresHeading: text('Header behavior', 'Header動作'),
    features: [
      {
        icon: 'scroll',
        title: text('IonContent scrolling', 'IonContent Scroll'),
        description: text(
          'Attach scroll-aware behavior directly to Ionic content.',
          'Ionic ContentへScroll連動動作を直接追加します。',
        ),
      },
      {
        icon: 'layers',
        title: text('CDK virtual scrolling', 'CDK Virtual Scroll'),
        description: text(
          'Coordinate headers with Angular CDK virtual viewports.',
          'Angular CDKのVirtual ViewportとHeaderを連携します。',
        ),
      },
      {
        icon: 'layout',
        title: text('Safe-area layouts', 'Safe Area Layout'),
        description: text(
          'Support hidden safe-area headers and always-visible native headers.',
          'Safe Area用の非表示Headerと常時表示Native Headerを扱います。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('IonContent', 'IonContent', 'ion-content', 'ion-content.md', 'Guides', 'ガイド', {
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-header',
          'Interactive IonContent scroll header demo',
          'IonContent Scroll Headerの操作デモ',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page(
        'Virtual Scroll',
        'Virtual Scroll',
        'virtual-scroll',
        'virtual-scroll.md',
        'Guides',
        'ガイド',
        {
          demo: interactiveDemo(
            'https://rdlabo-ionic-angular-library.netlify.app/main/virtual-scroll-header',
            'Interactive virtual scroll header demo',
            'Virtual Scroll Headerの操作デモ',
          ),
          updatedAt: text('2026-09-06', '2026-09-06'),
        },
      ),
      page('Safe Area', 'Safe Area', 'safe-area', 'safe-area.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Ionic Safe Area with Scroll-Aware Headers | rdlabo',
          'IonicのSafe AreaとScroll連動Header | rdlabo',
        ),
        seoDescription: text(
          'Configure hidden safe-area headers and always-visible native headers with @rdlabo/ionic-angular-scroll-header for Ionic content layouts.',
          'Ionic・Angular CDKのScroll連動Headerで、Safe Area用の非表示Headerと常時表示するNative Headerを設定する方法を解説します。',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
      }),
    ],
  },
  {
    id: 'ngx-cdk-scroll-strategies',
    slug: 'ngx-cdk-scroll-strategies',
    sourceDirectory: 'ngx-cdk-scroll-strategies',
    name: 'rdlabo Angular CDK Scroll Strategies',
    shortName: 'Angular CDK Scroll Strategies',
    packageName: '@rdlabo/ngx-cdk-scroll-strategies',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-library',
    demoUrl: 'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies',
    category: 'frontend-tools',
    icon: 'app',
    adapter: 'markdown',
    seoTitle: text(
      'Angular CDK Virtual Scroll: Variable Item Heights | rdlabo',
      'Angular CDK Virtual Scrollの可変アイテム高さ対応 | rdlabo',
    ),
    description: text(
      'Use Angular CDK virtual scroll with variable or dynamic item heights. Supply exact per-item sizes for stable lists, chat UIs, and reverse scrolling.',
      'Angular CDK Virtual Scrollで、項目ごとに異なる高さや動的に変化する高さに対応します。各項目の正確なサイズにより、リスト、チャットUI、逆方向のスクロールを安定させます。',
    ),
    headline: text(
      'Angular CDK virtual scroll with variable item heights',
      'Angular CDK Virtual Scrollで項目ごとに異なる高さに対応する',
    ),
    overview: text(
      'Supply known or measured per-item heights instead of a fixed itemSize or autosize estimation. Get exact scroll geometry, programmatic scrolling, and reverse chat layouts.',
      '固定のitemSizeやautosizeによる推定の代わりに、既知または計測した項目ごとの高さを指定します。正確なスクロール位置の計算、コードからのスクロール操作、チャット形式の逆順レイアウトに対応します。',
    ),
    featuresHeading: text('Variable-height virtual scrolling', '可変高さのVirtual Scroll'),
    features: [
      {
        icon: 'resize',
        title: text('Variable item heights', '項目ごとに異なる高さ'),
        description: text(
          'Give every list item its own known or measured pixel height.',
          'リストの各項目に、既知または計測した高さをピクセル単位で指定します。',
        ),
      },
      {
        icon: 'ruler',
        title: text('Exact scroll geometry', '正確なスクロール位置の計算'),
        description: text(
          'Avoid average-size estimation when calculating ranges and index offsets.',
          '表示範囲やインデックスからのオフセットを計算するときに、項目の平均サイズによる推定を避けます。',
        ),
      },
      {
        icon: 'reverse',
        title: text('Reverse virtual scroll', 'Reverse Virtual Scroll'),
        description: text(
          'Support chat-style reverse layouts and logical index scrolling.',
          'チャット形式の逆順レイアウトと、論理インデックスを指定したスクロールに対応します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        seoTitle: text(
          'Angular CDK Variable Height Virtual Scroll Setup | rdlabo',
          'Angular CDK可変高さVirtual Scrollの導入方法 | rdlabo',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Simple Usage', 'シンプルな使い方', 'simple', 'simple.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Angular CDK Virtual Scroll: Variable Height Example | rdlabo',
          'Angular CDK Virtual Scrollの可変高さサンプル | rdlabo',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/simple',
          'Interactive simple virtual scroll demo',
          'Simple Virtual Scrollの操作デモ',
        ),
      }),
      page('Advanced Usage', '応用的な使い方', 'advanced', 'advanced.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Angular CDK Virtual Scroll: Dynamic Item Height | rdlabo',
          'Angular CDK Virtual Scrollで動的に変わる項目の高さを計測 | rdlabo',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/advanced',
          'Interactive advanced virtual scroll demo',
          'Advanced Virtual Scrollの操作デモ',
        ),
      }),
      page('Reverse Scroll', 'リバーススクロール', 'reverse', 'reverse.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Angular CDK Reverse Virtual Scroll for Chat UIs | rdlabo',
          'Angular CDK Reverse Virtual ScrollでChat UIを実装 | rdlabo',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
        demo: interactiveDemo(
          'https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/reverse',
          'Interactive reverse virtual scroll demo',
          'Reverse Virtual Scrollの操作デモ',
        ),
      }),
      page('FAQ', 'FAQ', 'faq', 'faq.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Angular CDK Virtual Scroll: Autosize vs Variable Height',
          'Angular CDK Virtual Scrollのautosizeと可変高さの違い',
        ),
        updatedAt: text('2026-08-25', '2026-08-25'),
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
      }),
    ],
  },
  {
    hostedUrl: 'https://webview-native-ui.com/projects/ionic-theme-ios27',
    id: 'ionic-theme-ios27',
    sourceHeadingAliases: ['ja'],
    slug: 'ionic-theme-ios27',
    sourceDirectory: 'ionic-theme-ios27',
    name: 'rdlabo Ionic Theme iOS27',
    shortName: 'Ionic Theme iOS27',
    packageName: '@rdlabo/ionic-theme-ios27',
    repositoryUrl: 'https://github.com/webview-native-ui/ionic-theme-ios27',
    englishDocsRef: 'c70beb9d1e5b39de696b2b2c47a3d9bc5ffcdfbe',
    englishDocsAssetsRef: 'c70beb9d1e5b39de696b2b2c47a3d9bc5ffcdfbe',
    releaseNotesUrl:
      'https://github.com/webview-native-ui/ionic-theme-ios27/releases/tag/ios27-v2.2.0',
    demoUrl: 'https://ionic-theme-ios27.rdlabo.dev/',
    category: 'frontend-tools',
    icon: 'theme',
    adapter: 'markdown',
    description: text(
      'iOS 27 styling, motion, and Web layout for Ionic.',
      'Ionic向けのiOS 27スタイル、アニメーション、Webレイアウト。',
    ),
    headline: text('Ionic Theme iOS27', 'Ionic Theme iOS27'),
    overview: text(
      'Apply Liquid Glass, animations, and device-driven layouts to Ionic. Add the separate Capacitor Native UI plugin when you need native controls.',
      'IonicにLiquid Glass、アニメーション、デバイスに応じたレイアウトを適用します。ネイティブコントロールが必要な場合は、独立したCapacitor Native UIプラグインを追加できます。',
    ),
    featuresHeading: text('Features', '機能'),
    features: [],
    pages: [],
  },
  {
    hostedUrl: 'https://webview-native-ui.com/projects/capacitor-native-ui',
    id: 'capacitor-native-ui',
    sourceHeadingAliases: ['ja'],
    slug: 'capacitor-native-ui',
    sourceDirectory: 'capacitor-native-ui',
    name: 'Capacitor Native UI',
    shortName: 'Capacitor Native UI',
    packageName: '@rdlabo/capacitor-native-ui',
    repositoryUrl: 'https://github.com/webview-native-ui/capacitor-plugin',
    englishDocsRef: '8588512d51324d9c6aab672da45a6598edf71927',
    releaseNotesUrl: 'https://github.com/webview-native-ui/capacitor-plugin/releases/tag/v2.1.13',
    demoUrl: 'https://ionic-theme-ios27.rdlabo.dev/',
    category: 'capacitor-plugins',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Native controls for Ionic and HTML apps, with Web-owned state and events.',
      'Web側の状態とイベントを維持する、Ionic／HTMLアプリ向けのNative UI。',
    ),
    headline: text('Capacitor Native UI', 'Capacitor Native UI'),
    overview: text(
      'Project supported Ionic and HTML controls into UIKit and SwiftUI on iOS. Keep your theme and Web fallback; app-local SwiftUI and Android Compose extensions are experimental.',
      '対応するIonic／HTMLコントロールをiOSのUIKitとSwiftUIで描画します。既存テーマとWebフォールバックを維持でき、アプリ内のSwiftUI／Android Compose拡張は実験的機能です。',
    ),
    featuresHeading: text('Features', '機能'),
    features: [],
    pages: [],
  },
  {
    hostedUrl: 'https://webview-native-ui.com/projects/ionic-theme-ios26',
    id: 'ionic-theme-ios26',
    slug: 'ionic-theme-ios26',
    sourceDirectory: 'ionic-theme-ios26',
    name: 'rdlabo Ionic Theme iOS26',
    shortName: 'Ionic Theme iOS26',
    packageName: '@rdlabo/ionic-theme-ios26',
    repositoryUrl: 'https://github.com/webview-native-ui/ionic-theme-ios27',
    // Reviewed documentation from ios26, independently of the npm release.
    englishDocsRef: 'f1b9c02d870d033a03afa2313cade4146def69c0',
    repositoryBrowseUrl: 'https://github.com/webview-native-ui/ionic-theme-ios27/tree/ios26',
    englishDocsEditBranch: 'ios26',
    demoUrl: 'https://ionic-theme-ios26.rdlabo.dev/',
    releaseNotesUrl:
      'https://github.com/webview-native-ui/ionic-theme-ios27/releases/tag/ios26-v9.5.0',
    releaseTagPrefix: 'ios26-v',
    category: 'frontend-tools',
    icon: 'theme',
    adapter: 'markdown',
    description: text(
      'iOS 26 design styling for Ionic applications.',
      'Ionicアプリ向けのiOS 26デザインスタイル。',
    ),
    headline: text('Bring iOS 26 design to Ionic apps', 'IonicアプリにiOS 26デザインを取り入れる'),
    overview: text(
      'Apply iOS 26 CSS, transitions, and Liquid Glass interactions to Ionic components, with dark mode and selective migration support.',
      'IonicコンポーネントへiOS 26のCSS、トランジション、Liquid Glassインタラクションを適用し、ダークモードと段階的な移行にも対応します。',
    ),
    featuresHeading: text('Theme capabilities', 'テーマの機能'),
    features: [
      {
        icon: 'layout',
        title: text('iOS 26 CSS and design', 'iOS 26のCSSとデザイン'),
        description: text(
          'Restyle Ionic components to follow the latest iOS 26 design language.',
          'Ionicコンポーネントを最新のiOS 26デザイン言語に合わせて再スタイルします。',
        ),
      },
      {
        icon: 'motion',
        title: text('Transitions and Liquid Glass', 'トランジションとLiquid Glass'),
        description: text(
          'Use iOS-oriented navigation animations and Liquid Glass interaction effects.',
          'iOS向けのナビゲーションアニメーションとLiquid Glassのインタラクション効果を利用します。',
        ),
      },
      {
        icon: 'dark',
        title: text('Dark mode and selective migration', 'ダークモードと段階的移行'),
        description: text(
          'Adopt dark-mode styles and migrate component by component when needed.',
          '必要に応じてダークモードスタイルを導入し、コンポーネント単位で移行できます。',
        ),
      },
    ],
    pages: [],
  },
  {
    hostedUrl: 'https://webview-native-ui.com/projects/ionic-theme-md3',
    id: 'ionic-theme-md3',
    sourceHeadingAliases: ['ja'],
    slug: 'ionic-theme-md3',
    sourceDirectory: 'ionic-theme-md3',
    name: 'rdlabo Ionic Theme Material Design 3',
    shortName: 'Ionic Theme MD3',
    packageName: '@rdlabo/ionic-theme-md3',
    repositoryUrl: 'https://github.com/webview-native-ui/ionic-theme-md3',
    // Reviewed documentation from main, independently of the npm release.
    englishDocsRef: 'e2ccd2ed99fdca724cbc10e3a9468b8536e1d827',
    demoUrl: 'https://ionic-theme-md3.rdlabo.dev/',
    releaseNotesUrl: 'https://github.com/webview-native-ui/ionic-theme-md3/releases/tag/v9.3.0',
    category: 'frontend-tools',
    icon: 'theme',
    adapter: 'markdown',
    description: text(
      'Material Design 3 styling for Ionic applications.',
      'Ionicアプリ向けのMaterial Design 3スタイル。',
    ),
    headline: text(
      'Bring Material Design 3 to Ionic apps',
      'IonicアプリにMaterial Design 3を取り入れる',
    ),
    overview: text(
      'Apply Material Design 3 styling to Ionic while keeping markup compatible with the iOS 26 theme and shared transition animations.',
      'iOS 26テーマと共通のマークアップ互換性を保ちつつ、IonicへMaterial Design 3スタイルとトランジションアニメーションを適用します。',
    ),
    featuresHeading: text('Theme capabilities', 'テーマの機能'),
    features: [
      {
        icon: 'layout',
        title: text('Material Design 3 styling', 'Material Design 3スタイル'),
        description: text(
          'Update Ionic components to follow Material Design 3 guidelines.',
          'IonicコンポーネントをMaterial Design 3ガイドラインに合わせて更新します。',
        ),
      },
      {
        icon: 'layers',
        title: text('iOS 26-compatible markup', 'iOS 26互換マークアップ'),
        description: text(
          'Share one HTML structure with `@rdlabo/ionic-theme-ios26` across platforms.',
          'プラットフォームをまたぎ `@rdlabo/ionic-theme-ios26` と同じHTML構造を共有します。',
        ),
      },
      {
        icon: 'motion',
        title: text('Transition animation', 'トランジションアニメーション'),
        description: text(
          'Configure MD3 navigation transitions for non-iOS platforms.',
          '非iOSプラットフォーム向けにMD3のナビゲーショントランジションを設定します。',
        ),
      },
    ],
    pages: [],
  },
  {
    id: 'ionic-angular-collect-icons',
    slug: 'ionic-angular-collect-icons',
    sourceDirectory: 'ionic-angular-collect-icons',
    name: 'rdlabo Ionic Angular Collect Icons',
    shortName: 'Ionic Angular Collect Icons',
    packageName: '@rdlabo/ionic-angular-collect-icons',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-collect-icons',
    category: 'frontend-tools',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Automate ionIcons collection and export for Ionic Angular projects.',
      'Ionic Angularプロジェクト向けのionIcons収集・エクスポート自動化。',
    ),
    headline: text(
      'Collect used ionIcons before production builds',
      '本番ビルド前に使用中のionIconsを収集する',
    ),
    overview: text(
      'Group unique ionIcons in a project and generate an export file—register all icons during development, then collect icons used in templates before production builds.',
      'プロジェクト内のionIconsを一意にまとめエクスポート用ファイルを生成します。開発時は全アイコンを登録し、本番ビルド前にテンプレートで使われているアイコンを収集します。',
    ),
    featuresHeading: text('Icon workflow', 'アイコンワークフロー'),
    features: [
      {
        icon: 'layers',
        title: text('Template collection', 'テンプレート収集'),
        description: text(
          'Scan templates and generate a unique ionIcons export before production builds.',
          'テンプレートを走査し、本番ビルド前に一意なionIconsエクスポートを生成します。',
        ),
      },
      {
        icon: 'flash',
        title: text('Development convenience', '開発時の利便性'),
        description: text(
          'Register all icons with addIcons during development for stress-free iteration.',
          '開発時はaddIconsに全アイコンを登録し、ストレスなく反復できます。',
        ),
      },
      {
        icon: 'terminal',
        title: text('Initialize CLI', '初期化CLI'),
        description: text(
          'Wire addIcons automatically with --initialize and remove per-component calls.',
          '--initializeでaddIconsの登録処理を自動設定し、コンポーネントごとの呼び出しを削除します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Initialize', '初期化', 'initialize', 'initialize.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-10-19', '2026-10-19'),
      }),
      page('Usage', '使い方', 'usage', 'usage.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('CLI Options', 'CLI オプション', 'options', 'options.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-10-19', '2026-10-19'),
      }),
      page('FAQ', 'FAQ', 'faq', 'faq.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('Migration', '移行', 'migration', 'migration.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-10-19', '2026-10-19'),
      }),
      page('CLI API', 'CLI API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: text('2026-10-19', '2026-10-19'),
      }),
    ],
  },
  {
    id: 'workers-timezone',
    slug: 'workers-timezone',
    sourceDirectory: 'workers-timezone',
    name: 'rdlabo Workers Timezone',
    shortName: 'Workers Timezone',
    packageName: '@rdlabo/workers-timezone',
    repositoryUrl: 'https://github.com/rdlabo-dev/workers-hono-kit',
    seoTitle: text(
      'Cloudflare Workers timezone utilities + ESLint | rdlabo',
      'Cloudflare Workersのタイムゾーン・日時変換とESLint | rdlabo',
    ),
    category: 'developer-tools',
    icon: 'server',
    adapter: 'markdown',
    description: text(
      'IANA timezone conversion and calendar helpers for Cloudflare Workers, paired with ESLint checks for implicit Date and Intl timezone usage.',
      'Cloudflare WorkersのIANAタイムゾーン変換と日付計算。ESLintと組み合わせ、Date・Intlの暗黙のタイムゾーン依存を検出します。',
    ),
    headline: text('Timezone conversion for Cloudflare Workers', 'Cloudflare Workersの日時変換'),
    overview: text(
      'Convert dates with explicit IANA timezones. Pair with @rdlabo/eslint-plugin-rules to catch implicit timezone dependencies in Date and Intl.',
      'IANAタイムゾーンを指定して日時を変換。@rdlabo/eslint-plugin-rulesと組み合わせ、Date・Intlの暗黙のタイムゾーン依存を検出します。',
    ),
    featuresHeading: text('Calendar building blocks', 'カレンダー処理の基本機能'),
    features: [
      {
        icon: 'globe',
        title: text('IANA timezones', 'IANAタイムゾーン'),
        description: text(
          'Convert between UTC instants and timezone-local wall clocks.',
          'UTCの時刻とタイムゾーンごとのローカル時刻を相互変換します。',
        ),
      },
      {
        icon: 'calendar',
        title: text('Calendar boundaries', '日付の境界'),
        description: text(
          'Handle daylight-saving overlaps, skipped clocks, and calendar-day arithmetic.',
          '夏時間の重複・欠落とカレンダー日付の加算を扱います。',
        ),
      },
    ],
    pages: [
      page(
        'Try conversions and lint',
        '日時変換とlintを試す',
        'quickstart',
        'quickstart.md',
        'Quickstart',
        'クイックスタート',
        {
          seoTitle: text(
            'Cloudflare Workers timezone + ESLint quickstart | rdlabo',
            'Cloudflare Workersの日時変換とESLintを試す | rdlabo',
          ),
          seoDescription: text(
            'Try IANA timezone conversions for Cloudflare Workers locally, then detect implicit Date and Intl timezone usage with ESLint.',
            'Cloudflare Workers向けのIANAタイムゾーン変換をローカルで実行。ESLintでDate・Intlの暗黙のタイムゾーン依存を検出・修正します。',
          ),
          updatedAt: text('2026-09-06', '2026-09-06'),
        },
      ),
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        seoTitle: text(
          'Cloudflare Workers timezone library: setup | rdlabo',
          'Cloudflare Workersのタイムゾーン設定・導入 | rdlabo',
        ),
        seoDescription: text(
          'Set up workers-timezone for Cloudflare Workers: initialize an IANA timezone, convert UTC and local dates, and enable the companion ESLint preset.',
          'Cloudflare Workersにworkers-timezoneを導入。IANAタイムゾーンの初期化、UTCとローカル日時の変換、併用するESLint presetの設定を紹介します。',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page(
        'Catch timezone bugs with ESLint',
        'ESLintで日時のバグを防ぐ',
        'eslint',
        'eslint.md',
        'Guides',
        'ガイド',
        {
          seoTitle: text(
            'Catch Cloudflare Workers timezone bugs with ESLint | rdlabo',
            'Cloudflare Workersの日時のバグをESLintで防ぐ | rdlabo',
          ),
          seoDescription: text(
            'Pair workers-timezone with typed ESLint checks to detect host-local Date and Intl operations and request-scoped initialization in Cloudflare Workers.',
            'Cloudflare Workersのworkers-timezoneに型情報付きESLintを併用し、Date・Intlの暗黙のタイムゾーン依存とリクエスト内の初期化を検出します。',
          ),
          updatedAt: text('2026-09-06', '2026-09-06'),
        },
      ),
      page(
        'Timezones and calendar dates',
        'タイムゾーンと日付',
        'timezones',
        'timezones.md',
        'Guides',
        'ガイド',
        {
          updatedAt: { ja: '2026-10-01' },
          seoTitle: text(
            'Cloudflare Workers: timezones, dates and DST | rdlabo',
            'Cloudflare Workersのタイムゾーン・日付計算・夏時間 | rdlabo',
          ),
          seoDescription: text(
            'Handle local dates and daylight saving time in Cloudflare Workers with IANA timezones, calendar-day arithmetic, and explicit conversion policies.',
            'Cloudflare WorkersでIANAタイムゾーンを指定し、ローカル日付・日付加算・夏時間の重複と欠落を扱う方法を解説します。',
          ),
        },
      ),
      page('Migration', '移行', 'migration', 'migration.md', 'Guides', 'ガイド', {
        updatedAt: { ja: '2026-10-01' },
        seoTitle: text(
          'Cloudflare Workers timezone migration guide | rdlabo',
          'Cloudflare Workersの日時処理をworkers-timezoneへ移行 | rdlabo',
        ),
        seoDescription: text(
          'Migrate Cloudflare Workers date handling to workers-timezone. Update imports and review changes to historical offsets, invalid dates, and DST behavior.',
          'Cloudflare Workersの日時処理をworkers-timezoneへ移行。import変更、過去のUTCオフセット、不正日付、夏時間の動作変更を確認できます。',
        ),
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        seoTitle: text(
          'Cloudflare Workers timezone API reference | rdlabo',
          'Cloudflare Workers向け日時変換APIリファレンス | rdlabo',
        ),
        seoDescription: text(
          'API reference for workers-timezone on Cloudflare Workers: initialization, IANA timezones, local date conversion, and calendar helpers.',
          'Cloudflare Workers向けworkers-timezoneのAPI。初期化、IANAタイムゾーン、ローカル日時変換、カレンダー処理の関数と型を確認できます。',
        ),
      }),
    ],
  },
  {
    id: 'workers-mysql',
    slug: 'workers-mysql',
    sourceDirectory: 'workers-mysql',
    name: 'rdlabo Workers MySQL',
    shortName: 'Workers MySQL',
    packageName: '@rdlabo/workers-mysql',
    repositoryUrl: 'https://github.com/rdlabo-dev/workers-hono-kit',
    seoTitle: text(
      'Cloudflare Workers MySQL + Hyperdrive library | rdlabo',
      'Cloudflare WorkersのMySQL・Hyperdrive連携 | rdlabo',
    ),
    category: 'developer-tools',
    icon: 'server',
    adapter: 'markdown',
    description: text(
      'MySQL access for Cloudflare Workers with Hyperdrive, primary/replica routing, deadlock retries, and Drizzle integration.',
      'Cloudflare WorkersのMySQL接続基盤。Hyperdrive、primary/replicaの使い分け、デッドロック発生時の処理の再試行、Drizzle連携を提供します。',
    ),
    headline: text(
      'MySQL and Hyperdrive for Cloudflare Workers',
      'Cloudflare WorkersのMySQL・Hyperdrive連携',
    ),
    overview: text(
      'MySQL access through Hyperdrive, with primary/replica routing, deadlock retries, and Drizzle integration.',
      'Hyperdrive経由のMySQL接続、primary/replicaの使い分け、デッドロック発生時の処理の再試行、Drizzle連携を提供します。',
    ),
    featuresHeading: text('Database building blocks', 'データベースの基本機能'),
    features: [
      {
        icon: 'database',
        title: text('Hyperdrive runtime', 'Hyperdriveランタイム'),
        description: text(
          'Use invocation-scoped connections and explicit primary/replica read paths.',
          '呼び出し単位の接続と明示的なprimary/replicaの読み取り経路を利用します。',
        ),
      },
      {
        icon: 'layers',
        title: text('Optional Drizzle integration', '任意のDrizzle連携'),
        description: text(
          'Keep schemas in the application and share one Drizzle type identity.',
          'スキーマをアプリで管理し、Drizzleの型を同じ依存から共有します。',
        ),
      },
      {
        icon: 'terminal',
        title: text('Tooling boundaries', 'ツールの境界'),
        description: text(
          'Keep migration and destructive test helpers separate from Worker bundles.',
          '移行処理や破壊的テストヘルパーをWorkerのバンドルから分離します。',
        ),
      },
    ],
    pages: [
      page(
        'Run your first query',
        '最初のクエリを実行する',
        'quickstart',
        'quickstart.md',
        'Quickstart',
        'クイックスタート',
        {
          seoTitle: text(
            'Cloudflare Workers MySQL: local query to Hyperdrive | rdlabo',
            'Cloudflare WorkersのMySQL入門：ローカルからHyperdriveへ | rdlabo',
          ),
          seoDescription: text(
            'Run a local MySQL query with workers-mysql, then use a Hyperdrive binding in Cloudflare Workers. Includes setup, code, and expected output.',
            'workers-mysqlでローカルMySQLのクエリを実行し、Cloudflare WorkersのHyperdrive接続へ進みます。設定・コード・実行結果を掲載。',
          ),
          updatedAt: text('2026-09-06', '2026-10-01'),
        },
      ),
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        seoTitle: text(
          'Cloudflare Workers MySQL library: setup | rdlabo',
          'Cloudflare WorkersのMySQLライブラリを導入する | rdlabo',
        ),
        seoDescription: text(
          'Install workers-mysql for Cloudflare Workers. Configure nodejs_compat and choose Hyperdrive runtime, Drizzle, or migration and testing entry points.',
          'Cloudflare Workersにworkers-mysqlを導入。nodejs_compat設定と、Hyperdrive・Drizzle・移行・テスト用エントリポイントを紹介します。',
        ),
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('Runtime', 'ランタイム', 'runtime', 'runtime.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Cloudflare Workers MySQL connections with Hyperdrive | rdlabo',
          'Cloudflare WorkersとHyperdriveのMySQL接続管理 | rdlabo',
        ),
        seoDescription: text(
          'Manage Cloudflare Workers MySQL connections with Hyperdrive, primary/replica routing, transactions, and deadlock retries using workers-mysql.',
          'workers-mysqlでCloudflare WorkersのMySQL接続を管理。Hyperdrive、primary/replicaの使い分け、トランザクション、デッドロック発生時の処理の再試行を解説します。',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Drizzle and dates', 'Drizzleと日付', 'drizzle', 'drizzle.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Cloudflare Workers MySQL: Drizzle and date handling | rdlabo',
          'Cloudflare WorkersのMySQL・Drizzleと日時の扱い | rdlabo',
        ),
        seoDescription: text(
          'Use Drizzle with MySQL on Cloudflare Workers. Configure ORM integration and fixed +09:00 storage helpers separately from IANA display timezones.',
          'Cloudflare WorkersのMySQLでDrizzleを利用。ORM連携と固定+09:00の保存ヘルパーを、表示用IANAタイムゾーンと分けて解説します。',
        ),
      }),
      page('Migrations and testing', '移行とテスト', 'tooling', 'tooling.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Cloudflare Workers MySQL: migrations and testing | rdlabo',
          'Cloudflare Workers向けMySQLのマイグレーションとテスト | rdlabo',
        ),
        seoDescription: text(
          'Run Node.js migration and database test tooling for Cloudflare Workers MySQL projects. Keep these tools separate from the Worker runtime.',
          'Cloudflare WorkersのMySQLプロジェクト向けに、Node.jsで動かすマイグレーションとDBテストツールの設定・使い方を解説します。',
        ),
      }),
      page('Migration', '移行', 'migration', 'migration.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'Cloudflare Workers MySQL package migration | rdlabo',
          'Cloudflare WorkersのDB処理をworkers-mysqlへ移行 | rdlabo',
        ),
        seoDescription: text(
          'Move database imports from workers-hono-kit to workers-mysql for Cloudflare Workers, including Hyperdrive runtime and the Hono adapter.',
          'Cloudflare WorkersのDB処理をworkers-hono-kitからworkers-mysqlへ移行。import、Hyperdriveランタイム、Hono adapterを整理します。',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        seoTitle: text(
          'Cloudflare Workers MySQL API reference | rdlabo',
          'Cloudflare Workers向けMySQL APIリファレンス | rdlabo',
        ),
        seoDescription: text(
          'API reference for workers-mysql: Cloudflare Workers Hyperdrive connections, transactions, retries, Drizzle integration, and Node.js tooling.',
          'Cloudflare Workers向けworkers-mysqlのAPI。Hyperdrive接続、transaction、再試行、Drizzle連携、Node.jsツールの関数と型を掲載。',
        ),
      }),
    ],
  },
  {
    id: 'workers-hono-kit',
    slug: 'workers-hono-kit',
    sourceDirectory: 'workers-hono-kit',
    name: 'rdlabo Workers Hono Kit',
    shortName: 'Workers Hono Kit',
    packageName: '@rdlabo/workers-hono-kit',
    repositoryUrl: 'https://github.com/rdlabo-dev/workers-hono-kit',
    seoTitle: text(
      'Hono for Cloudflare Workers: API toolkit | rdlabo',
      'Cloudflare WorkersのHono API開発ツールキット | rdlabo',
    ),
    category: 'developer-tools',
    icon: 'server',
    adapter: 'markdown',
    description: text(
      'Build Hono APIs on Cloudflare Workers with validation, Firebase authentication, JSON errors, queues, and testing helpers.',
      'Cloudflare WorkersのHono API向けに、バリデーション、Firebase認証、JSONエラー、Queue、テストヘルパーを提供します。',
    ),
    headline: text(
      'Hono API helpers for Cloudflare Workers',
      'Cloudflare WorkersのHono API開発を支える',
    ),
    overview: text(
      'Compose Hono APIs with shared validation, authentication, JSON errors, queues, and test helpers.',
      'バリデーション、認証、JSONエラー、Queue、テストヘルパーを組み合わせてHono APIを構築できます。',
    ),
    featuresHeading: text('Infrastructure areas', '提供するインフラ領域'),
    features: [
      {
        icon: 'shield',
        title: text('HTTP and auth', 'HTTP・認証'),
        description: text(
          'Standardize validation, Firebase authentication, errors, maintenance, and response finalization.',
          '検証、Firebase認証、エラー、メンテナンス、レスポンス確定を標準化します。',
        ),
      },
      {
        icon: 'database',
        title: text('Workers data layer', 'Workersデータ層'),
        description: text(
          'Connect standalone MySQL and timezone packages through the Hono container adapter.',
          '独立したMySQL・タイムゾーンパッケージをHonoコンテナーアダプターと組み合わせます。',
        ),
      },
      {
        icon: 'sync',
        title: text('Realtime and offline', 'Realtime・Offline'),
        description: text(
          'Share Durable Object WebSocket patterns and table-agnostic offline replica contracts.',
          'Durable Object WebSocketパターンとテーブル非依存のOffline Replica契約を共有します。',
        ),
      },
      {
        icon: 'check',
        title: text('Testing and operations', 'テスト・運用'),
        description: text(
          'Reuse database fixtures, service fakes, performance logging, queues, and operational CLIs.',
          'DB fixture、service fake、性能ログ、Queue、運用CLIを再利用します。',
        ),
      },
    ],
    pages: [
      page(
        'Try a Hono API locally',
        'Hono APIをローカルで試す',
        'quickstart',
        'quickstart.md',
        'Quickstart',
        'クイックスタート',
        {
          seoTitle: text(
            'Cloudflare Workers Hono API: local quickstart | rdlabo',
            'Cloudflare Workers向けHono APIをローカルで試す | rdlabo',
          ),
          seoDescription: text(
            'Try workers-hono-kit for Cloudflare Workers locally with Hono app.request. Verify a health response, weak ETags, and JSON errors.',
            'Cloudflare Workers向けworkers-hono-kitをHonoのapp.requestで試します。health応答、weak ETag、JSONエラーをローカルで確認できます。',
          ),
          updatedAt: text('2026-09-06', '2026-09-06'),
        },
      ),
      page(
        'Getting Started',
        'はじめに',
        'getting-started',
        'getting-started.md',
        'Guide',
        'ガイド',
        {
          seoTitle: text(
            'Cloudflare Workers Hono Kit: installation and setup | rdlabo',
            'Cloudflare WorkersのHono Kit：インストールと設定 | rdlabo',
          ),
          seoDescription: text(
            'Install workers-hono-kit for Hono APIs on Cloudflare Workers. Choose entry points for HTTP, authentication, queues, and testing.',
            'Cloudflare WorkersのHono APIにworkers-hono-kitを導入。HTTP、認証、Queue、テストに必要なエントリポイントを紹介します。',
          ),
          updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
        },
      ),
      page(
        'HTTP and Authentication',
        'HTTP・認証',
        'http-auth',
        'http-auth.md',
        'Guide',
        'ガイド',
        {
          seoTitle: text(
            'Cloudflare Workers Hono: validation and Firebase auth | rdlabo',
            'Cloudflare WorkersのHono：バリデーションとFirebase認証 | rdlabo',
          ),
          seoDescription: text(
            'Build Hono APIs on Cloudflare Workers with validation, Firebase authentication, consistent JSON errors, and response finalization helpers.',
            'Cloudflare WorkersのHono APIでバリデーション、Firebase認証、共通JSONエラー、レスポンス確定のヘルパーを利用する方法を解説します。',
          ),
          updatedAt: {
            en: '2026-10-19',
            ja: '2026-10-19',
            fr: '2026-10-19',
            de: '2026-10-19',
            zh: '2026-12-02',
          },
        },
      ),
      page('Data Layer', 'データ層', 'data-layer', 'data-layer.md', 'Guide', 'ガイド', {
        seoTitle: text(
          'Cloudflare Workers Hono: MySQL and Hyperdrive | rdlabo',
          'Cloudflare WorkersのHonoとMySQL・Hyperdrive連携 | rdlabo',
        ),
        seoDescription: text(
          'Connect Hono request containers to workers-mysql on Cloudflare Workers. Use the Hyperdrive adapter, timezone helpers, and database retry utilities.',
          'Cloudflare WorkersのHonoコンテナーとworkers-mysqlを接続。Hyperdrive adapter、日時ヘルパー、DB再試行の使い方を解説します。',
        ),
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page(
        'Realtime and Offline',
        'Realtime・Offline',
        'realtime-offline',
        'realtime-offline.md',
        'Guide',
        'ガイド',
        {
          seoTitle: text(
            'Cloudflare Workers Hono: WebSockets and offline sync | rdlabo',
            'Cloudflare WorkersのHono：WebSocketとオフライン同期 | rdlabo',
          ),
          seoDescription: text(
            'Use Durable Object WebSocket patterns and offline replica contracts with workers-hono-kit for Cloudflare Workers applications.',
            'Cloudflare Workers向けworkers-hono-kitのDurable Object WebSocketパターンと、オフラインレプリカ・同期の契約を解説します。',
          ),
          updatedAt: { en: '2026-09-06', ja: '2026-10-01', es: '2026-12-02' },
        },
      ),
      page(
        'Testing and Operations',
        'テスト・運用',
        'testing-operations',
        'testing-operations.md',
        'Reference',
        'リファレンス',
        {
          seoTitle: text(
            'Cloudflare Workers Hono: testing, queues and logging | rdlabo',
            'Cloudflare WorkersのHono：テスト・Queue・ログ | rdlabo',
          ),
          seoDescription: text(
            'Test and operate Hono APIs on Cloudflare Workers with service fakes, database fixtures, Queue error logging, and operational CLIs.',
            'Cloudflare WorkersのHono APIをテスト・運用。service fake、DB fixture、Queueのエラーログ、運用CLIの使い方を紹介します。',
          ),
          updatedAt: { en: '2026-09-06', ja: '2026-10-01', es: '2026-12-02' },
        },
      ),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        seoTitle: text(
          'Cloudflare Workers Hono Kit API reference | rdlabo',
          'Cloudflare Workers Hono Kit APIリファレンス | rdlabo',
        ),
        seoDescription: text(
          'API reference for workers-hono-kit on Cloudflare Workers: HTTP, Firebase auth, database adapters, queues, realtime, and testing helpers.',
          'Cloudflare Workers向けworkers-hono-kitのAPI。HTTP、Firebase認証、DB adapter、Queue、Realtime、テストのエントリポイントを掲載。',
        ),
        localEnglishSource: true,
        updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
      }),
    ],
  },
  {
    id: 'eslint-plugin-rules',
    slug: 'eslint-plugin-rules',
    sourceDirectory: 'eslint-plugin-rules',
    name: 'rdlabo ESLint Plugin Rules',
    shortName: 'ESLint Plugin Rules',
    packageName: '@rdlabo/eslint-plugin-rules',
    repositoryUrl: 'https://github.com/rdlabo-dev/eslint-plugin-rules',
    // Reviewed release includes ionic-list-structure and canonical guide links.
    englishDocsRef: 'v22.1.2',
    category: 'developer-tools',
    icon: 'lint',
    adapter: 'markdown',
    description: text(
      'Opinionated Angular, Ionic, TypeScript, and Cloudflare Workers rules for maintainable applications.',
      '保守しやすいアプリケーションのためのAngular・Ionic・TypeScript・Cloudflare Workers向けESLintルール集。',
    ),
    headline: text(
      'See code conventions work before code review',
      'コード規約をレビュー前に実行できる検査にする',
    ),
    overview: text(
      'ESLint presets for Angular/Ionic conventions, Workers error boundaries, and timezone-safe code.',
      'Angular・Ionicの設計規約、Workersのエラー境界、日時処理を検査するESLint presetを提供します。',
    ),
    featuresHeading: text('What the plugin covers', 'プラグインが検査する領域'),
    features: [
      {
        icon: 'events',
        title: text('Angular Signals', 'Angular Signals'),
        description: text(
          'Catch Signals used as plain values in TypeScript and templates.',
          'TypeScript とテンプレートで Signals を通常の値として誤用するケースを検出します。',
        ),
      },
      {
        icon: 'layers',
        title: text('Component boundaries', 'Component境界'),
        description: text(
          'Enforce ViewModel ownership, readonly properties, and lifecycle contracts.',
          'コンポーネントによるViewModelの保持、readonlyプロパティ、ライフサイクルの実装規約を検査します。',
        ),
      },
      {
        icon: 'phone',
        title: text('Ionic interaction', 'Ionic操作'),
        description: text(
          'Standardize overlays, standalone imports, attribute bindings, and double-tap prevention.',
          'Overlay、standalone import、属性バインディング、二重操作防止を標準化します。',
        ),
      },
      {
        icon: 'web',
        title: text('Framework-independent TypeScript', '汎用TypeScript'),
        description: text(
          'Use the /typescript entry point for Workers error-boundary and timezone presets without loading Angular or Ionic.',
          'AngularやIonicを読み込まず、/typescriptからWorkersのエラー境界・タイムゾーンpresetを利用できます。',
        ),
      },
    ],
    pages: [
      page(
        'Try detection and autofix',
        '検出と自動修正を試す',
        'quickstart',
        'quickstart.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: text('2026-09-06', '2026-09-06'),
        },
      ),
      page(
        'Getting Started',
        'はじめに',
        'getting-started',
        'getting-started.md',
        'Guide',
        'ガイド',
        { updatedAt: text('2026-09-06', '2026-09-06') },
      ),
      page('Configuration', '設定', 'configuration', 'configuration.md', 'Guide', 'ガイド', {
        seoTitle: text(
          'Configure Angular and Ionic ESLint Rules | rdlabo',
          'Angular・Ionic向けESLintルールの設定 | rdlabo',
        ),
        seoDescription: text(
          'Configure @rdlabo/eslint-plugin-rules with flat config presets for Angular, Ionic, or framework-independent TypeScript projects.',
          '@rdlabo/eslint-plugin-rulesのFlat Configを使い、Angular・Ionic・汎用TypeScript向けのESLintプリセットを設定します。',
        ),
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('Rules', 'ルール一覧', 'rules', 'rules.md', 'Reference', 'リファレンス', {
        seoTitle: text(
          'Angular, Ionic, and TypeScript ESLint Rules | rdlabo',
          'Angular・Ionic・TypeScript向けESLintルール一覧 | rdlabo',
        ),
        seoDescription: text(
          'Browse every @rdlabo/eslint-plugin-rules rule for Angular Signals, Ionic components, component boundaries, forms, and safe asynchronous code.',
          'Angular Signals、Ionic コンポーネント、コンポーネントの境界、フォーム、安全な非同期処理を検査する@rdlabo/eslint-plugin-rulesのルール一覧です。',
        ),
        updatedAt: { en: '2026-11-17', ja: '2026-11-17', fr: '2026-11-17', de: '2026-11-17' },
      }),
      page('Migration', '移行', 'migration', 'migration.md', 'Guide', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      ...eslintRulePages,
    ],
  },
  {
    id: 'capacitor-docgen',
    slug: 'capacitor-docgen',
    sourceDirectory: 'capacitor-docgen',
    name: 'rdlabo Capacitor Docgen',
    shortName: 'Docgen',
    packageName: '@rdlabo/capacitor-docgen',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-docgen',
    // v0.4.1 predates the portal guide; pin the reviewed immutable docs revision.
    englishDocsRef: 'bcec66c8cedd896bc0ecb620c2f95875d372328e',
    category: 'developer-tools',
    icon: 'docs',
    adapter: 'markdown',
    description: text(
      'Upstream-compatible Capacitor documentation generator with interface inheritance.',
      'interface継承に対応した、本家互換のCapacitorドキュメント生成CLI。',
    ),
    headline: text(
      'Generate Capacitor plugin docs with inherited interfaces',
      '継承したinterfaceを含めてCapacitorプラグインドキュメントを生成する',
    ),
    overview: text(
      'Generate Markdown and JSON from TypeScript interfaces and JSDoc, including inherited members, using the familiar docgen command.',
      '使い慣れたdocgenコマンドで、TypeScriptのinterfaceとJSDocからMarkdown・JSONを生成。継承したメンバーも出力に含めます。',
    ),
    featuresHeading: text('Why use the fork', 'forkを使う理由'),
    features: [
      {
        icon: 'terminal',
        title: text('Upstream-compatible CLI', '本家互換CLI'),
        description: text(
          'Keep the same docgen binary, flags, placeholders, output commands, and exported functions as @capacitor/docgen.',
          '@capacitor/docgenと同じdocgen実行ファイル、フラグ、プレースホルダー、出力コマンド、公開関数を維持します。',
        ),
      },
      {
        icon: 'flow',
        title: text('Interface inheritance', 'interface継承'),
        description: text(
          'Resolve TypeScript extends clauses and append inherited methods and properties, including on the primary API.',
          'TypeScriptのextends句を解決し、主要APIを含めて、継承したメソッドとプロパティを生成ドキュメントへ追加します。',
        ),
      },
    ],
    pages: [
      page(
        'Getting Started',
        'はじめに',
        'getting-started',
        'getting-started.md',
        'Guide',
        'ガイド',
        { updatedAt: text('2026-09-06', '2026-09-06') },
      ),
      page(
        'Differences from Upstream',
        '本家との差分',
        'upstream-differences',
        'upstream-differences.md',
        'Comparison',
        '比較',
      ),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス'),
    ],
  },
  {
    id: 'stripe',
    entryGuideSlugs: ['vanilla-js', 'server-integration', 'payment-sheet'],
    slug: 'capacitor-stripe',
    sourceDirectory: 'stripe',
    name: 'Capacitor Community Stripe',
    shortName: 'Stripe',
    packageName: '@capacitor-community/stripe',
    repositoryUrl: 'https://github.com/capacitor-community/stripe',
    category: 'capacitor-plugins',
    icon: 'payments',
    seoTitle: text(
      'Capacitor Stripe Plugin Documentation | rdlabo',
      'Capacitor Stripe プラグイン ドキュメント | rdlabo',
    ),
    description: text(
      'Integrate Stripe PaymentSheet, Apple Pay, and Google Pay in Capacitor apps with @capacitor-community/stripe for iOS, Android, and web.',
      'Capacitorアプリに@capacitor-community/stripeを導入し、iOS・Android・WebでPaymentSheet、Apple Pay、Google Payを実装するためのドキュメント。',
    ),
    headline: text(
      'Accept Stripe payments in Capacitor apps',
      'CapacitorアプリでStripe決済を受け付ける',
    ),
    overview: text(
      'Present native PaymentSheet and PaymentFlow, accept Apple Pay and Google Pay, and integrate payments on the web from the same Capacitor codebase.',
      '同じCapacitorコードベースからネイティブのPaymentSheetとPaymentFlow、Apple Pay、Google Pay、Web決済を利用できます。',
    ),
    featuresHeading: text('What you can build', '実装できること'),
    features: [
      {
        icon: 'sheet',
        title: text('PaymentSheet', 'PaymentSheet'),
        description: text(
          'Collect payment in a single native flow with PaymentIntent or SetupIntent.',
          'PaymentIntentまたはSetupIntentを使い、ひとつのネイティブフローで支払いを受け付けます。',
        ),
      },
      {
        icon: 'flow',
        title: text('PaymentFlow', 'PaymentFlow'),
        description: text(
          'Collect payment details first, then confirm after an intermediate step in your app.',
          '先に支払い情報を収集し、アプリ内の確認ステップを挟んでから確定します。',
        ),
      },
      {
        icon: 'sheet',
        title: text('Embedded Payment Element', 'Embedded Payment Element'),
        description: text(
          'Embed the native payment method selector in an iOS or Android order screen and confirm payment from your own button.',
          'iOS・Android の注文画面にネイティブの支払い方法セレクターを埋め込み、アプリのボタンで支払いを確定します。',
        ),
      },
      {
        icon: 'wallet',
        title: text('Apple Pay', 'Apple Pay'),
        description: text(
          'Present Apple Pay for instant checkout where it is available.',
          '対応環境でApple Payによるすばやい決済を表示します。',
        ),
      },
      {
        icon: 'contactless',
        title: text('Google Pay', 'Google Pay'),
        description: text(
          'Present Google Pay for instant checkout where it is available.',
          '対応環境でGoogle Payによるすばやい決済を表示します。',
        ),
      },
      {
        icon: 'web',
        title: text('Web integration', 'Web連携'),
        description: text(
          'Use the same plugin APIs with web frameworks and browsers alongside native apps.',
          'ネイティブアプリと同じプラグインAPIをWebフレームワークやブラウザでも利用します。',
        ),
      },
    ],
    pages: [
      page(
        'Configuration',
        '設定',
        'configuration',
        'configuration.md',
        'Quickstart',
        'クイックスタート',
        {
          seoTitle: text(
            'Configure Capacitor Stripe for iOS, Android, and Web | rdlabo',
            'Capacitor StripeのiOS・Android・Web設定 | rdlabo',
          ),
          seoDescription: text(
            'Configure @capacitor-community/stripe with a publishable key and platform settings before presenting PaymentSheet, Apple Pay, or Google Pay.',
            '@capacitor-community/stripeに公開可能キーと各Platformの設定を追加し、PaymentSheet、Apple Pay、Google Payを利用する準備をします。',
          ),
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page(
        'Vanilla JS',
        'Vanilla JS',
        'vanilla-js',
        'vanilla-js.md',
        'Quickstart',
        'クイックスタート',
        { updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' } },
      ),
      page('Angular', 'Angular', 'angular', 'angular.md', 'Quickstart', 'クイックスタート', {
        updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
      }),
      page('React', 'React', 'react', 'react.md', 'Quickstart', 'クイックスタート', {
        updatedAt: capacitorPluginsUpdatedAt,
      }),
      page(
        'Event Listeners',
        'イベントリスナー',
        'learn/event-listeners',
        'learn/event-listeners.md',
        'Learn',
        '学ぶ',
        { updatedAt: { en: '2026-10-05', ja: '2026-10-05', fr: '2026-10-05', de: '2026-10-05' } },
      ),
      page(
        'Server Integration',
        'サーバー連携',
        'server-integration',
        'server-integration.md',
        'Learn',
        '学ぶ',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page('Initialize', 'initialize', 'initialize', 'initialize.md', 'Methods', 'メソッド', {
        updatedAt: capacitorPluginsUpdatedAt,
      }),
      page(
        'PaymentSheet',
        'PaymentSheet',
        'payment-sheet',
        'payment-sheet.md',
        'Methods',
        'メソッド',
        {
          seoTitle: text(
            'Capacitor Stripe PaymentSheet API | rdlabo',
            'Capacitor Stripe PaymentSheet API リファレンス | rdlabo',
          ),
          seoDescription: text(
            'Use createPaymentSheet and presentPaymentSheet in Capacitor to accept a payment with PaymentIntent or save a payment method with SetupIntent.',
            'Capacitor の createPaymentSheet と presentPaymentSheet を使い、PaymentIntent で決済する方法と SetupIntent で支払い方法を保存する手順を解説します。',
          ),
          updatedAt: { en: '2026-10-05', ja: '2026-10-05', fr: '2026-10-05', de: '2026-10-05' },
        },
      ),
      page('PaymentFlow', 'PaymentFlow', 'payment-flow', 'payment-flow.md', 'Methods', 'メソッド', {
        updatedAt: { en: '2026-10-05', ja: '2026-10-05', fr: '2026-10-05', de: '2026-10-05' },
      }),
      page(
        'Embedded Payment Element',
        'Embedded Payment Element',
        'embedded-payment-element',
        'embedded-payment-element.md',
        'Methods',
        'メソッド',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page('Apple Pay', 'Apple Pay', 'apple-pay', 'apple-pay.md', 'Methods', 'メソッド', {
        seoTitle: text(
          'Capacitor Stripe Apple Pay Integration | rdlabo',
          'Capacitor StripeでApple Payを実装 | rdlabo',
        ),
        seoDescription: text(
          'Create, present, and confirm Apple Pay payments in a Capacitor app with @capacitor-community/stripe on supported Apple devices.',
          '@capacitor-community/stripeを使い、対応するApple端末のCapacitorアプリでApple Pay決済を作成・表示・確定します。',
        ),
        updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' },
      }),
      page('Google Pay', 'Google Pay', 'google-pay', 'google-pay.md', 'Methods', 'メソッド', {
        seoTitle: text(
          'Capacitor Stripe Google Pay Integration | rdlabo',
          'Capacitor StripeでGoogle Payを実装 | rdlabo',
        ),
        seoDescription: text(
          'Create, present, and confirm Google Pay payments in a Capacitor app with @capacitor-community/stripe on supported Android devices.',
          '@capacitor-community/stripeを使い、対応するAndroid端末のCapacitorアプリでGoogle Pay決済を作成・表示・確定します。',
        ),
        updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' },
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        updatedAt: capacitorPluginsUpdatedAt,
        localEnglishSource: true,
      }),
    ],
  },
  {
    id: 'stripe-billing',
    slug: 'capacitor-stripe-billing',
    sourceDirectory: 'stripe-billing',
    name: 'Capacitor Community Stripe Billing',
    shortName: 'Stripe Billing',
    packageName: '@capacitor-community/stripe-billing',
    repositoryUrl: 'https://github.com/capacitor-community/stripe',
    category: 'capacitor-plugins',
    icon: 'payments',
    sourceHeadingAliases: ['ja'],
    docgenApiUpdatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
    description: text(
      'Stripe Billing subscriptions for Capacitor apps on iOS.',
      'Capacitor の iOS アプリに Stripe Billing のサブスクリプションを追加します。',
    ),
    headline: text(
      'Offer subscriptions with Stripe Billing on iOS',
      'iOS で Stripe Billing のサブスクリプションを提供する',
    ),
    overview: text(
      'Connect a Capacitor 9 app to the experimental Stripe BillingSDK on iOS 16 or later. Installation requires Swift Package Manager and access to the Stripe private preview.',
      'iOS 16 以降の Capacitor 9 アプリに、試験提供中の Stripe BillingSDK を組み込みます。利用には Swift Package Manager と Stripe のプライベートプレビューへのアクセスが必要です。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'card',
        title: text('Subscription checkout', 'サブスクリプションの購入'),
        description: text(
          'Present a native buy button that opens Stripe Checkout in the browser.',
          'ネイティブの購入ボタンを表示し、ブラウザーで Stripe Checkout を開きます。',
        ),
      },
      {
        icon: 'identity',
        title: text('Customer Portal', 'Customer Portal'),
        description: text(
          'Let customers manage subscriptions in the app or in their browser.',
          '利用者はアプリ内またはブラウザーでサブスクリプションを管理できます。',
        ),
      },
      {
        icon: 'events',
        title: text('Active entitlements', '有効な利用権限'),
        description: text(
          'Use entitlements to update the app interface and enforce feature access on your server.',
          '利用権限に応じてアプリの表示を更新し、機能へのアクセスをサーバー側で制御します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: capacitorPluginsUpdatedAt,
      }),
      page(
        'iOS subscription integration',
        'iOS サブスクリプションの実装',
        'integration',
        'integration.md',
        'Guides',
        'ガイド',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
    ],
  },
  {
    id: 'stripe-identity',
    slug: 'capacitor-stripe-identity',
    sourceDirectory: 'stripe-identity',
    name: 'Capacitor Community Stripe Identity',
    shortName: 'Stripe Identity',
    packageName: '@capacitor-community/stripe-identity',
    repositoryUrl: 'https://github.com/capacitor-community/stripe',
    category: 'capacitor-plugins',
    icon: 'identity',
    description: text(
      'Stripe Identity SDK bindings for Capacitor applications.',
      'Capacitor アプリで Stripe Identity の本人確認を表示するプラグイン。',
    ),
    headline: text(
      'Present Stripe Identity verification in Capacitor apps',
      'CapacitorアプリでStripe Identityの本人確認を表示する',
    ),
    overview: text(
      "Present Stripe's identity verification sheet on native platforms and the web. Your app listens for result events; Stripe performs the verification.",
      'ネイティブとWebでStripe の Identity Verification Sheet を表示します。アプリは結果イベントを受け取り、本人確認はStripeが実行します。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'identity',
        title: text('Identity Verification Sheet', 'Identity Verification Sheet'),
        description: text(
          'Create and present the verification sheet after your backend supplies the required session credentials.',
          'バックエンドから必要なセッション認証情報を受け取り、Capacitorから本人確認シートを作成・表示します。',
        ),
      },
      {
        icon: 'devices',
        title: text('Native and web', 'ネイティブとWeb'),
        description: text(
          'Use one API across platforms, including supported browser integrations.',
          'プラットフォーム共通のAPIを使用し、対応ブラウザにも統合します。',
        ),
      },
      {
        icon: 'events',
        title: text('Result events', '結果イベント'),
        description: text(
          'Register listeners before presenting the sheet so verification outcomes are not missed.',
          '結果を取りこぼさないよう、シート表示前に本人確認結果のリスナーを登録します。',
        ),
      },
    ],
    pages: [
      page(
        'Configuration',
        '設定',
        'configuration',
        'configuration.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page(
        'Identity Verification Sheet',
        'Identity Verification Sheet',
        'identity-verification-sheet',
        'identity-verification-sheet.md',
        'Guide',
        'ガイド',
        {
          updatedAt: {
            en: '2026-11-22',
            ja: '2026-11-22',
            fr: '2026-11-22',
            de: '2026-11-22',
            es: '2026-12-02',
          },
        },
      ),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        updatedAt: capacitorPluginsUpdatedAt,
        localEnglishSource: true,
      }),
    ],
  },
  {
    id: 'stripe-terminal',
    slug: 'capacitor-stripe-terminal',
    sourceDirectory: 'stripe-terminal',
    name: 'Capacitor Community Stripe Terminal',
    shortName: 'Stripe Terminal',
    packageName: '@capacitor-community/stripe-terminal',
    repositoryUrl: 'https://github.com/capacitor-community/stripe',
    category: 'capacitor-plugins',
    icon: 'terminal',
    description: text(
      'Stripe Terminal SDK bindings for Capacitor applications.',
      'Capacitor アプリで Stripe Terminal の対面決済を利用するプラグイン。',
    ),
    headline: text(
      'Collect in-person payments with Stripe Terminal',
      'Stripe Terminalで対面決済を受け付ける',
    ),
    overview: text(
      'Discover and connect readers, collect and confirm PaymentIntents, and respond to reader events, including Tap to Pay where supported.',
      'リーダーの探索と接続、PaymentIntentの収集と確定、画面・状態・入力・ソフトウェア更新イベントを処理します。対応環境ではTap to Payも利用できます。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'card',
        title: text('In-person payments', '対面決済'),
        description: text(
          'Collect a payment method on a connected reader and confirm the PaymentIntent.',
          '接続したリーダーで支払い方法を収集し、PaymentIntentを確定します。',
        ),
      },
      {
        icon: 'search',
        title: text('Reader discovery', 'リーダーの探索'),
        description: text(
          'Discover nearby or simulated readers, then connect before collecting payment details.',
          '近くのリーダーまたはシミュレーションリーダーを探索し、支払い情報を収集する前に接続します。',
        ),
      },
      {
        icon: 'events',
        title: text('Reader events', 'リーダーイベント'),
        description: text(
          'Handle display, status, input, and software update events during checkout.',
          '会計中の画面、状態、入力、ソフトウェア更新イベントを処理します。',
        ),
      },
      {
        icon: 'phone',
        title: text('Tap to Pay', 'Tap to Pay'),
        description: text(
          'Connect with Tap to Pay on devices and configurations that support it.',
          '対応する端末と設定でTap to Payへ接続します。',
        ),
      },
    ],
    pages: [
      page(
        'Configuration',
        '設定',
        'configuration',
        'configuration.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page(
        'Collect a Payment',
        '支払いを受け付ける',
        'collect-a-payment',
        'collect-a-payment.md',
        'Guides',
        'ガイド',
        { updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' } },
      ),
      page(
        'Reader Lifecycle',
        'リーダーのライフサイクル',
        'reader-lifecycle',
        'reader-lifecycle.md',
        'Guides',
        'ガイド',
        {
          updatedAt: {
            en: '2026-10-05',
            ja: '2026-10-05',
            fr: '2026-10-05',
            de: '2026-10-05',
            zh: '2026-12-02',
          },
        },
      ),
      page('Tap to Pay', 'Tap to Pay', 'tap-to-pay', 'tap-to-pay.md', 'Guides', 'ガイド', {
        updatedAt: capacitorPluginsUpdatedAt,
      }),
      page('API', 'API', 'api', 'api.md', 'Reference', 'リファレンス', {
        localEnglishSource: true,
        updatedAt: capacitorPluginsUpdatedAt,
      }),
    ],
  },
  {
    id: 'admob',
    slug: 'capacitor-admob',
    sourceDirectory: 'admob',
    name: 'Capacitor Community AdMob',
    shortName: 'AdMob',
    packageName: '@capacitor-community/admob',
    docgenApiUpdatedAt: capacitorPluginsUpdatedAt,
    repositoryUrl: 'https://github.com/capacitor-community/admob',
    category: 'capacitor-plugins',
    icon: 'ads',
    seoTitle: text(
      'Capacitor AdMob Plugin Documentation | rdlabo',
      'Capacitor AdMob プラグイン ドキュメント | rdlabo',
    ),
    description: text(
      'Native Google AdMob ads for Capacitor applications.',
      'Capacitor アプリで Google AdMob のネイティブ広告を表示するプラグイン。',
    ),
    headline: text(
      'Monetize Capacitor apps with Google AdMob',
      'Google AdMobでCapacitorアプリを収益化する',
    ),
    overview: text(
      'Initialize Google Mobile Ads, manage privacy consent, and present native ad formats on iOS and Android.',
      'Google Mobile Adsの初期化、プライバシー同意の管理、iOS・Androidでのネイティブ広告表示を行います。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'banner',
        title: text('Banner ads', 'バナー広告'),
        description: text(
          'Place adaptive or fixed-size banners at the top or bottom of the native view.',
          'ネイティブビューの上部または下部に、アダプティブまたは固定サイズのバナーを表示します。',
        ),
      },
      {
        icon: 'expand',
        title: text('Full-screen ads', 'フルスクリーン広告'),
        description: text(
          'Prepare and show interstitial, rewarded, and rewarded interstitial ads.',
          'インタースティシャル、リワード、リワード付きインタースティシャル広告を準備して表示します。',
        ),
      },
      {
        icon: 'launch',
        title: text('App open ads', 'アプリ起動時広告'),
        description: text(
          'Load and present ads when users bring your app to the foreground.',
          'ユーザーがアプリをフォアグラウンドに戻したときに広告をロードして表示します。',
        ),
      },
      {
        icon: 'shield',
        title: text('Consent controls', '同意管理'),
        description: text(
          'Use Google UMP and iOS tracking authorization APIs before requesting ads.',
          '広告のリクエスト前にGoogle UMPとiOSのトラッキング許可APIを使います。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        seoTitle: text(
          'Capacitor AdMob Plugin Setup Guide | rdlabo',
          'Capacitor AdMob プラグイン導入ガイド | rdlabo',
        ),
        seoDescription: text(
          'Install and configure @capacitor-community/admob to initialize Google Mobile Ads and display native ads in Capacitor apps on iOS and Android.',
          '@capacitor-community/admobを導入し、iOS・AndroidのCapacitorアプリでGoogle Mobile Adsを初期化してネイティブ広告を表示します。',
        ),
        updatedAt: capacitorPluginsUpdatedAt,
      }),
      page(
        'Initialize',
        'initialize',
        'configuration',
        'configuration.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: capacitorPluginsUpdatedAt,
        },
      ),
      page('Consent', '同意管理', 'consent', 'consent.md', 'Guides', 'ガイド', {
        updatedAt: { en: '2026-10-05', ja: '2026-10-05', fr: '2026-10-05', de: '2026-10-05' },
      }),
      page('Testing', 'テスト', 'testing', 'testing.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Banner Ads', 'バナー広告', 'banner', 'banner.md', 'Ad formats', '広告フォーマット', {
        updatedAt: {
          en: '2026-12-03',
          ja: '2026-12-03',
          fr: '2026-12-03',
          de: '2026-12-03',
          es: '2026-12-03',
          zh: '2026-12-03',
        },
      }),
      page(
        'Native Ads',
        'Native Ads',
        'native-ads',
        'native-ads.md',
        'Ad formats',
        '広告フォーマット',
        {
          updatedAt: {
            en: '2026-12-03',
            ja: '2026-12-03',
            fr: '2026-12-03',
            de: '2026-12-03',
            es: '2026-12-03',
            zh: '2026-12-03',
          },
        },
      ),
      page(
        'Interstitial Ads',
        'インタースティシャル広告',
        'interstitial',
        'interstitial.md',
        'Ad formats',
        '広告フォーマット',
        {
          seoTitle: text(
            'Capacitor AdMob Interstitial Ads Guide | rdlabo',
            'Capacitor AdMobインタースティシャル広告ガイド | rdlabo',
          ),
          seoDescription: text(
            'Prepare, show, and handle interstitial ad events in Capacitor apps with @capacitor-community/admob on iOS and Android.',
            '@capacitor-community/admobを使い、iOS・AndroidのCapacitorアプリでインタースティシャル広告の準備・表示・Event処理を実装します。',
          ),
          updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' },
        },
      ),
      page(
        'Rewarded Ads',
        'リワード広告',
        'rewarded',
        'rewarded.md',
        'Ad formats',
        '広告フォーマット',
        { updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' } },
      ),
      page(
        'App Open Ads',
        'App Open Ads',
        'app-open',
        'app-open.md',
        'Ad formats',
        '広告フォーマット',
        { updatedAt: { en: '2026-11-22', ja: '2026-11-22', fr: '2026-11-22', de: '2026-11-22' } },
      ),
      page('Ad Events', '広告イベント', 'events', 'events.md', 'Guides', 'ガイド', {
        updatedAt: { en: '2026-10-05', ja: '2026-10-05', fr: '2026-10-05', de: '2026-10-05' },
      }),
      page('Migration', '移行', 'migration', 'migration.md', 'Guides', 'ガイド', {
        updatedAt: capacitorPluginsUpdatedAt,
      }),
    ],
  },
  {
    id: 'facebook-login',
    slug: 'capacitor-facebook-login',
    sourceDirectory: 'facebook-login',
    name: 'Capacitor Community Facebook Login',
    shortName: 'Facebook Login',
    packageName: '@capacitor-community/facebook-login',
    docgenApiUpdatedAt: {
      en: '2026-12-01',
      ja: '2026-12-01',
      fr: '2026-12-01',
      de: '2026-12-01',
      zh: '2026-12-02',
    },
    repositoryUrl: 'https://github.com/capacitor-community/facebook-login',
    category: 'capacitor-plugins',
    icon: 'identity',
    adapter: 'markdown',
    description: text(
      'Native Facebook Login and App Events for Capacitor applications.',
      'CapacitorアプリでFacebook LoginとApp Eventsを利用するためのプラグイン。',
    ),
    headline: text(
      'Add Facebook authentication to Capacitor apps',
      'CapacitorアプリにFacebook認証を追加する',
    ),
    overview: text(
      'Sign users in with the native Meta SDKs or Facebook JavaScript SDK, request profile data, and log App Events across Android, iOS, and Web.',
      'Android・iOSのネイティブMeta SDKまたはFacebook JavaScript SDKでユーザーを認証し、プロフィール取得とApp Eventsの記録を行います。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'shield',
        title: text('Facebook authentication', 'Facebook認証'),
        description: text(
          'Log in, log out, inspect the current token, and renew data access.',
          'ログイン、ログアウト、現在のトークン取得、データアクセスの再認証を行います。',
        ),
      },
      {
        icon: 'profile',
        title: text('Profile requests', 'プロフィール取得'),
        description: text(
          'Request permitted profile fields from the Facebook Graph API.',
          'Facebook Graph APIから許可されたプロフィール項目を取得します。',
        ),
      },
      {
        icon: 'events',
        title: text('App Events', 'App Events'),
        description: text(
          'Log custom events and configure automatic event and advertiser settings.',
          'カスタムイベントを記録し、自動イベントと広告主向け設定を構成します。',
        ),
      },
      {
        icon: 'devices',
        title: text('Native and web', 'ネイティブとWeb'),
        description: text(
          'Use one Capacitor API across Android, iOS, and Web.',
          'Android・iOS・Webで共通のCapacitor APIを利用します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: {
          en: '2026-12-01',
          ja: '2026-12-01',
          fr: '2026-12-01',
          de: '2026-12-01',
          zh: '2026-12-02',
        },
      }),
      page('Configuration', '設定', 'configuration', 'configuration.md', 'Guides', 'ガイド', {
        updatedAt: {
          en: '2026-12-01',
          ja: '2026-12-01',
          fr: '2026-12-01',
          de: '2026-12-01',
          zh: '2026-12-02',
        },
      }),
      page('Authentication', '認証', 'authentication', 'authentication.md', 'Guides', 'ガイド', {
        updatedAt: { en: '2026-09-06', ja: '2026-10-01', zh: '2026-12-02' },
      }),
      page('App Events', 'App Events', 'app-events', 'app-events.md', 'Guides', 'ガイド'),
    ],
  },
  {
    id: 'capacitor-local-llm',
    slug: 'capacitor-local-llm',
    sourceDirectory: 'capacitor-local-llm',
    name: 'rdlabo Capacitor Local LLM',
    shortName: 'Local LLM',
    packageName: '@rdlabo/capacitor-local-llm',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-local-llm',
    seoTitle: text(
      'Capacitor Local LLM for iOS, Android and Chrome | rdlabo',
      'Capacitor Local LLM：iOS・Android・ChromeでAIを実行 | rdlabo',
    ),
    category: 'capacitor-plugins',
    icon: 'app',
    description: text(
      'On-device text generation for Capacitor iOS, Android, and supported desktop Chrome, plus native image features.',
      'CapacitorのiOS・Android・対応デスクトップChromeでオンデバイステキスト生成。ネイティブの画像機能も提供します。',
    ),
    headline: text('Run AI on the device', 'デバイス上でAIを実行する'),
    overview: text(
      'Use one chat API for native apps and supported desktop Chrome, with streaming, cancellation, and availability checks. Image features use native backends. Independently maintained fork of Ionic Local LLM.',
      'ネイティブアプリと対応デスクトップChromeで共通のチャットAPIを使い、ストリーミング、キャンセル、利用可否を扱えます。画像機能はネイティブのバックエンドを利用します。Ionic Local LLMの独立管理フォークです。',
    ),
    featuresHeading: text('On-device AI features', 'オンデバイスAI機能'),
    features: [
      {
        icon: 'web',
        title: text('Text generation in Chrome', 'Chromeでテキスト生成'),
        description: text(
          'Use Chrome’s built-in Prompt API without a server or API key. Check model availability before starting.',
          'Chrome内蔵のPrompt APIで、サーバーやAPIキーなしに生成します。開始前にモデルの利用可否を確認します。',
        ),
      },
      {
        icon: 'chat',
        title: text('Chat lifecycle', 'チャットのライフサイクル'),
        description: text(
          'Create chats, stream responses, observe generation state, and cancel work.',
          'チャット作成、応答のストリーミング、生成状態の監視、キャンセルに対応します。',
        ),
      },
      {
        icon: 'check',
        title: text('Availability first', '利用可否を先に確認'),
        description: text(
          'Check text and image capabilities separately before generation.',
          '生成前にテキストと画像それぞれの利用可否を確認します。',
        ),
      },
      {
        icon: 'download',
        title: text('Explicit Android fallback', '明示的なAndroidフォールバック'),
        description: text(
          'Configure an app-managed LiteRT-LM model when needed; validate on physical devices.',
          '必要に応じてアプリ管理のLiteRT-LMモデルを設定します。実機検証が必要です。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
      }),
      page('Setup', 'セットアップ', 'setup', 'setup.md', 'Guides', 'ガイド', {
        updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
      }),
      page('Web (Chrome)', 'Web（Chrome）', 'web', 'web.md', 'Guides', 'ガイド', {
        seoTitle: text(
          'On-device AI in Chrome with Capacitor Local LLM | rdlabo',
          'Capacitor Local LLMでChromeのオンデバイスAIを使う | rdlabo',
        ),
        seoDescription: text(
          'Set up Chrome Prompt API text generation with Capacitor Local LLM: model availability, downloads, streaming, cancellation, and Web limitations.',
          'Capacitor Local LLMでChrome Prompt APIを利用。モデルの利用可否・ダウンロード、ストリーミング、キャンセル、Webの制約を解説します。',
        ),
        updatedAt: { en: '2026-09-06', ja: '2026-10-01', zh: '2026-12-02' },
      }),
      page('Availability', '利用可否', 'availability', 'availability.md', 'Guides', 'ガイド', {
        updatedAt: { en: '2026-09-06', ja: '2026-12-02' },
      }),
      page('Chat', 'チャット', 'chat', 'chat.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('Images', '画像', 'images', 'images.md', 'Guides', 'ガイド'),
      page(
        'Android fallback model',
        'Androidフォールバックモデル',
        'android-fallback',
        'android-fallback.md',
        'Guides',
        'ガイド',
        { updatedAt: { ja: '2026-10-01' } },
      ),
      page('Events', 'イベント', 'events', 'events.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Error Handling', 'エラー処理', 'errors', 'errors.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Migration', '移行', 'migration', 'migration.md', 'Guides', 'ガイド'),
    ],
  },
  {
    id: 'capacitor-codescanner',
    slug: 'capacitor-codescanner',
    sourceDirectory: 'capacitor-codescanner',
    name: 'rdlabo Capacitor Code Scanner',
    shortName: 'Code Scanner',
    packageName: '@rdlabo/capacitor-codescanner',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-codescanner',
    category: 'capacitor-plugins',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Barcode and QR scanning for Capacitor through a native modal.',
      'ネイティブモーダルでバーコード・QRコードをスキャンするCapacitorプラグイン。',
    ),
    headline: text(
      'Scan QR codes and barcodes in a native modal',
      'QR・バーコードをネイティブモーダルで読み取る',
    ),
    overview: text(
      'Read a code into your app, or keep the camera open for consecutive scans. Configure the detection area, light, and feedback. In v9, set CodeTypes to choose which formats to recognize.',
      '読み取ったコードをアプリで受け取り、連続スキャンにも対応。検出エリア、ライト、読み取り時のフィードバックを設定できます。v9 では CodeTypes で読み取るコードの種類を指定できます。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'scan',
        title: text('Modal scanning', 'モーダルスキャン'),
        description: text(
          'Open a native modal and scan inside it so web assets do not need to change.',
          'ネイティブモーダルを開きその中でスキャンするため、Webアセットの変更は不要です。',
        ),
      },
      {
        icon: 'layers',
        title: text('Continuous multi-scan', '連続マルチスキャン'),
        description: text(
          'Keep scanning successive codes with isMulti mode.',
          'isMultiモードでコードを連続スキャンできます。',
        ),
      },
      {
        icon: 'flash',
        title: text('Light and feedback', 'ライトとフィードバック'),
        description: text(
          'Use automatic light control, vibration, and visible detection highlighting.',
          '自動ライト制御、バイブレーション、検出エリアの視覚表示を使います。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      groupPage('CodeScanner', 'code-scanner', { updatedAt: text('2026-09-06', '2026-09-06') }),
    ],
  },
  {
    id: 'capacitor-screenshot-event',
    slug: 'capacitor-screenshot-event',
    sourceDirectory: 'capacitor-screenshot-event',
    name: 'rdlabo Capacitor Screenshot Event',
    shortName: 'Screenshot Event',
    packageName: '@rdlabo/capacitor-screenshot-event',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-screenshot-event',
    category: 'capacitor-plugins',
    icon: 'app',
    adapter: 'markdown',
    description: text(
      'Notify Capacitor apps when the user takes a screenshot.',
      'ユーザーがスクリーンショットを撮ったことをCapacitorアプリへ通知するプラグイン。',
    ),
    headline: text('React when users take screenshots', 'ユーザーのスクリーンショットに反応する'),
    overview: text(
      'Start watching for screenshot events and handle userDidTakeScreenshot callbacks from Capacitor.',
      'スクリーンショット監視を開始し、CapacitorからuserDidTakeScreenshotコールバックを処理します。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'capture',
        title: text('React after a capture', '撮影後の案内'),
        description: text(
          'Show a message or update app UI when a screenshot event arrives.',
          'スクリーンショットの通知を受けて、メッセージやアプリ内の表示を更新します。',
        ),
      },
      {
        icon: 'eye',
        title: text('Watch while a screen is open', '画面に合わせて監視'),
        description: text(
          'Start watching on entry and release the watcher and listener when leaving.',
          '画面を開いたら監視を開始し、離れるときに監視とリスナーを解放します。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      groupPage('ScreenshotEvent', 'screenshot-event', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
    ],
  },
  {
    id: 'capacitor-printer',
    slug: 'capacitor-printer',
    sourceDirectory: 'capacitor-printer',
    name: 'rdlabo Capacitor Printer',
    shortName: 'Printer',
    packageName: '@rdlabo/capacitor-printer',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-printer',
    category: 'capacitor-plugins',
    icon: 'terminal',
    adapter: 'markdown',
    description: text(
      'Native printing for files and WebView content in Capacitor apps.',
      'CapacitorアプリでファイルとWebView内容をネイティブ印刷するプラグイン。',
    ),
    headline: text(
      'Present the system print UI from Capacitor',
      'Capacitorからシステム印刷UIを表示する',
    ),
    overview: text(
      'Print a file or the current WebView through the platform printing interface on Android and iOS.',
      'AndroidとiOSの印刷UIを通じて、ファイルまたは現在のWebViewを印刷します。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'file',
        title: text('Print files', 'ファイル印刷'),
        description: text(
          'Present the printing UI for a file path or local URL on Android and iOS.',
          'AndroidとiOSでファイルパスまたはローカルURLの印刷UIを表示します。',
        ),
      },
      {
        icon: 'web',
        title: text('Print WebView', 'WebView印刷'),
        description: text(
          'Present the printing UI for the current WebView content.',
          '現在のWebView内容の印刷UIを表示します。',
        ),
      },
      {
        icon: 'shield',
        title: text('Safe file lifecycle', '安全なファイルライフサイクル'),
        description: text(
          'Await printFile until the OS no longer needs the source, then delete it safely.',
          'printFileの完了を待つと、OSが元ファイルを使用し終えたあとに、そのファイルを安全に削除できます。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Print the WebView', 'WebViewを印刷', 'web', 'web.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-09-06'),
      }),
      page('Print PDF and files', 'PDF・ファイルを印刷', 'pdf', 'pdf.md', 'Guides', 'ガイド', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
    ],
  },
  {
    id: 'capacitor-brotherprint',
    slug: 'capacitor-brotherprint',
    sourceDirectory: 'capacitor-brotherprint',
    name: 'rdlabo Capacitor Brother Print',
    shortName: 'Brother Print',
    packageName: '@rdlabo/capacitor-brotherprint',
    repositoryUrl: 'https://github.com/rdlabo-dev/capacitor-brotherprint',
    category: 'capacitor-plugins',
    icon: 'terminal',
    adapter: 'markdown',
    description: text(
      'Native Brother Print SDK bindings for Capacitor on iOS and Android.',
      'iOS・Android向けのネイティブBrother Print SDKをCapacitorから利用するプラグイン。',
    ),
    headline: text(
      'Print to Brother label printers from Capacitor',
      'CapacitorからBrotherラベルプリンターへ印刷する',
    ),
    overview: text(
      'Search Brother printers over USB, Wi-Fi, Bluetooth, or BLE and print images to supported QL and TD models.',
      'USB・Wi-Fi・Bluetooth・BLEでBrotherプリンターを検索し、対応するQL・TDモデルへ画像を印刷します。',
    ),
    featuresHeading: text('What you can do', 'できること'),
    features: [
      {
        icon: 'search',
        title: text('Printer discovery', 'プリンター探索'),
        description: text(
          'Search nearby Brother printers by port and receive availability events.',
          'ポート指定でBrotherプリンターを探索し、利用可能イベントを受け取ります。',
        ),
      },
      {
        icon: 'image',
        title: text('Image printing', '画像印刷'),
        description: text(
          'Send base64 images with model, label, and channel settings to printImage.',
          'base64形式の画像を、モデル・ラベル・チャネルの設定とともにprintImageへ渡します。',
        ),
      },
      {
        icon: 'events',
        title: text('Print lifecycle events', '印刷ライフサイクルイベント'),
        description: text(
          'Listen for print success, communication failure, and print error outcomes.',
          '印刷成功、通信失敗、印刷エラーの結果をリスナーで受け取ります。',
        ),
      },
    ],
    pages: [
      page('Getting Started', 'はじめに', 'readme', 'readme.md', 'Quickstart', 'クイックスタート', {
        updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
      }),
      page(
        'Installation',
        'インストール',
        'installation',
        'installation.md',
        'Quickstart',
        'クイックスタート',
        {
          updatedAt: { en: '2026-12-01', ja: '2026-12-01', fr: '2026-12-01', de: '2026-12-01' },
        },
      ),
      page(
        'JavaScript printer helpers',
        'JavaScriptプリンターヘルパー',
        'connection-management',
        'connection-management.md',
        'JavaScript helpers',
        'JavaScriptヘルパー',
        { updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' } },
      ),
      page(
        'Helper design decisions',
        'ヘルパーの設計方針',
        'helper-design',
        'helper-design.md',
        'JavaScript helpers',
        'JavaScriptヘルパー',
        { updatedAt: text('2026-09-10', '2026-09-10') },
      ),
      page('Search', 'Search', 'search', 'search.md', 'Plugin API', 'プラグインAPI', {
        updatedAt: { en: '2026-10-19', ja: '2026-10-19', fr: '2026-10-19', de: '2026-10-19' },
      }),
      page('Print', 'Print', 'print', 'print.md', 'Plugin API', 'プラグインAPI', {
        updatedAt: text('2026-09-06', '2026-10-01'),
      }),
      page('Events', 'Events', 'events', 'events.md', 'Plugin API', 'プラグインAPI', {
        updatedAt: { ja: '2026-10-01' },
      }),
    ],
  },
];

export function localize(value: LocalizedText, locale: Locale): string {
  const metadata: Partial<Record<Locale, Readonly<Record<string, string>>>> = {
    fr: METADATA_FR,
    de: METADATA_DE,
    es: METADATA_ES,
    zh: METADATA_ZH,
  };
  const translated = value[locale] ?? metadata[locale]?.[value.en];
  if (!translated?.trim()) {
    throw new Error(`Missing ${locale} translation for: ${value.en}`);
  }
  return translated;
}
