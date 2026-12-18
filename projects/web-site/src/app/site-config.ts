export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
  sameSite?: boolean;
  mobile?: boolean;
}

export interface FeaturedProject {
  name: string;
  packageName: string;
  description: string;
  repositoryUrl: string;
  docsUrl: string;
  playgroundUrl?: string;
}

export const SITE = {
  name: 'rdlabo.dev',
  tagline: 'Engineering notes and open-source tools for modern application teams.',
  description:
    'Engineering notes and maintained open-source tools for Ionic, Angular, Capacitor, and Cloudflare Workers applications.',
  docsUrl: 'https://docs.rdlabo.dev',
  supportUrl: 'https://docs.rdlabo.dev/support',
  sponsorUrl: 'https://github.com/sponsors/rdlabo?metadata_campaign=rdlabo-home',
  githubUrl: 'https://github.com/rdlabo-dev',
  zennUrl: 'https://zenn.dev/rdlabo',
  xUrl: 'https://x.com/rdlabo',
} as const;

export const NAV_LINKS: readonly NavLink[] = [
  { label: 'Articles', href: '/articles' },
  { label: 'Docs', href: SITE.docsUrl, sameSite: true },
  { label: 'Sponsor', href: SITE.supportUrl, sameSite: true },
  { label: 'GitHub', href: SITE.githubUrl, external: true, mobile: false },
];

export const FEATURED_PROJECTS: readonly FeaturedProject[] = [
  {
    name: 'cf-workers-native',
    packageName: 'cf-workers-native',
    description:
      'Bring Cloudflare Workers apps to existing iOS and Android apps, or create a new mobile app with Capacitor. Reuse your pages and keep your backend on Workers.',
    repositoryUrl: 'https://github.com/rdlabo-dev/cf-workers-native',
    docsUrl: 'https://docs.rdlabo.dev/projects/cf-workers-native',
  },
  {
    name: 'Agent Inside',
    packageName: '@agent-inside/core',
    playgroundUrl: 'https://docs.rdlabo.dev/projects/agent-inside/playground',
    description:
      'Build an in-app assistant with TypeScript or Python. Share lookups over MCP and ask for approval before changing a booking.',
    repositoryUrl: 'https://github.com/rdlabo-dev/agent-inside',
    docsUrl: 'https://docs.rdlabo.dev/projects/agent-inside',
  },
  {
    name: 'Capacitor Community Stripe',
    packageName: '@capacitor-community/stripe',
    description:
      'Native Stripe payments for Capacitor apps — PaymentSheet, Apple Pay, Google Pay, and web checkout from one codebase.',
    repositoryUrl: 'https://github.com/capacitor-community/stripe',
    docsUrl: 'https://docs.rdlabo.dev/projects/capacitor-stripe',
  },
  {
    name: 'Ionic Theme iOS27',
    packageName: '@rdlabo/ionic-theme-ios27',
    description: 'iOS 27 styling, motion, Liquid Glass, and device-driven Web layouts for Ionic.',
    repositoryUrl: 'https://github.com/webview-native-ui/ionic-theme-ios27',
    docsUrl: 'https://webview-native-ui.com/projects/ionic-theme-ios27',
  },
  {
    name: 'Capacitor Native UI',
    packageName: '@rdlabo/capacitor-native-ui',
    description:
      'Native iOS controls for Ionic and HTML apps, with Web-owned state, routing, and handlers. Use it with your existing theme.',
    repositoryUrl:
      'https://github.com/webview-native-ui/ionic-theme-ios27/tree/main/packages/capacitor-native-ui',
    docsUrl: 'https://webview-native-ui.com/projects/capacitor-native-ui',
  },
  {
    name: 'Ionic Theme MD3',
    packageName: '@rdlabo/ionic-theme-md3',
    description:
      'Material Design 3 styling for Ionic applications, compatible with the iOS26 theme from a single HTML structure.',
    repositoryUrl: 'https://github.com/webview-native-ui/ionic-theme-md3',
    docsUrl: 'https://webview-native-ui.com/projects/ionic-theme-md3',
  },
  {
    name: 'Angular CDK Scroll Strategies',
    packageName: '@rdlabo/ngx-cdk-scroll-strategies',
    description:
      'Dynamic item-size strategies for Angular CDK virtual scrolling, including reverse layouts and stable geometry.',
    repositoryUrl: 'https://github.com/rdlabo-dev/ionic-angular-library',
    docsUrl: 'https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies',
  },
];

export const WORKERS_PROJECTS = [
  {
    name: 'Hono API toolkit',
    description: 'Validation, authentication, queues, and testing.',
    docsUrl: 'https://docs.rdlabo.dev/projects/workers-hono-kit',
  },
  {
    name: 'MySQL + Hyperdrive',
    description: 'Database connections, retries, and Drizzle.',
    docsUrl: 'https://docs.rdlabo.dev/projects/workers-mysql',
  },
  {
    name: 'Timezone + ESLint',
    description: 'Explicit date conversions with lint checks.',
    docsUrl: 'https://docs.rdlabo.dev/projects/workers-timezone',
  },
] as const;
