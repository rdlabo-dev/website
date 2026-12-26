import { localizedPublicPath } from '../locale-path';

const base = '/projects/agent-inside';

// Published IDs from the former Tool pages, including links copied from translated headings.
const oldPreviewIds = new Set([
  'preview-and-save-on-one-endpoint',
  '1-つのエンドポイントでプレビューと保存を行う',
  'afficher-un-aperçu-et-enregistrer-via-le-même-point-de-terminaison',
  'vorschau-und-speichern-über-denselben-endpunkt',
  'vista-previa-y-guardado-en-un-mismo-endpoint',
  '在同一端点预览和保存',
]);

// Published guide links now covered by the split SDK guides and reference.
const movedSections = new Map([
  ['context#observing-calls', 'logging'],
  ['getting-started#runtime-support', 'getting-started#support'],
  ['http#waiting-for-approval', 'http#pending-approval'],
  ['recovery#restore-the-operation', 'recovery#when-the-outcome-is-unknown'],
  ['recovery#stopped-turns', 'recovery#when-a-turn-stops'],
  ['recovery#switch-traffic-safely', 'migration#switch-environments-safely'],
  ['recovery#verify-the-receipt', 'recovery#when-the-outcome-is-unknown'],
  // The original shared guides redirect to their TypeScript counterparts.
  ['typescript-authorization#python', 'python-authorization'],
  ['typescript-drafts#mcp', 'typescript-drafts#request-approval-over-mcp'],
  ['typescript-drafts#upgrading-existing-integrations', 'migration'],
  ['typescript-drafts#what-the-host-guarantees', 'typescript-drafts#check-permissions-and-terms'],
]);

const movedSdkSections = new Map([
  ['#schemas', '-tools-reference#schemas'],
  ['-agent#result', '-agent-reference#result'],
  [
    '-drafts#call-an-action-as-a-function',
    '-tools-reference#direct-call-arguments-and-return-values',
  ],
  ['-drafts#define-an-action', '-drafts#ask-for-approval-before-running-a-tool'],
  ['-drafts#request-approval-from-chat', '-drafts#request-approval-in-chat'],
  ['-drafts#thread-storage', '-storage'],
  ['-inputs#files', '-inputs#attachment-fields'],
  ['-inputs#output', '-agent#get-a-typed-response'],
  ['-mcp#approve-a-change-in-the-host', '-drafts#request-approval-over-mcp'],
  ['-mcp#recover-a-lost-reply', '-drafts#recover-when-no-response-arrives-after-approval'],
  [
    '-mcp#share-permissions-across-callers',
    '-authorization#pass-authenticated-user-information-to-tools',
  ],
  ['-models#choose-a-separate-reviewer', '-models#choose-a-reviewer'],
]);

const movedModelSections = new Map([
  ['send-an-image', 'attach-images-and-pdfs'],
  ['send-multiple-files', 'attach-images-and-pdfs'],
  ['request-a-typed-reply', 'get-a-typed-response'],
  ['supply-app-facts-for-one-turn', 'give-the-model-information-from-your-app'],
]);

const oldIndexSections = new Map<string, string>();
for (const [destination, ids] of [
  ['docs/motivation', ['concepts', '基本概念', 'konzepte', 'conceptos']],
  [
    'docs/context',
    [
      'shared-guides',
      'guides',
      '共通ガイド',
      'gemeinsame-anleitungen',
      'guides-communs',
      'guías-comunes',
      '共享指南',
    ],
  ],
  ['docs/http', ['http', 'http-and-mcp']],
  ['docs/typescript-authorization', ['mcp-and-authorization']],
  ['docs/typescript-drafts', ['approval-and-recovery']],
  ['docs/typescript-models', ['models-and-structured-output']],
  [
    '#documentation',
    [
      'api',
      'api-reference',
      'sdk-reference',
      'api-リファレンス',
      'api-referenz',
      'référence-de-l’api',
      'referencia-de-la-api',
      'api-参考',
      'examples',
      '使用例',
      'exemples',
      'beispiele',
      'ejemplos',
      '示例',
      'guides-by-language',
      'sdk-guides',
      'migration',
      'upgrade-to-03',
      '0.3-への移行',
      'mise-à-niveau-vers-la-version-0.3',
      'upgrade-auf-0.3',
      'actualizar-a-0.3',
      '升级到-0.3',
    ],
  ],
] as const) {
  for (const id of ids) oldIndexSections.set(id, destination);
}

export function movedAgentInsideFragment(
  locale: string,
  slug: string,
  fragment: string,
): string | undefined {
  const sdk = /^(typescript|python)(?:-drafts)?$/.exec(slug)?.[1];
  if (sdk && oldPreviewIds.has(fragment)) {
    return localizedPublicPath(
      locale,
      base + '/docs/' + sdk + '-migration#migrate-direct-previews',
    );
  }
  if (sdk && fragment === 'version-conflicts') {
    return localizedPublicPath(
      locale,
      base + '/docs/' + sdk + '-storage#prevent-conflicting-updates',
    );
  }
  const shared = movedSections.get(slug + '#' + fragment);
  if (shared) return localizedPublicPath(locale, base + '/docs/' + shared);
  const parts = /^(typescript|python)(.*)$/.exec(slug);
  if (parts) {
    const [, language, suffix] = parts;
    const target = movedSdkSections.get(suffix + '#' + fragment);
    if (target) return localizedPublicPath(locale, base + '/docs/' + language + target);
    if (suffix === '-models' || suffix === '-inputs') {
      const topic = movedModelSections.get(fragment);
      if (topic) return localizedPublicPath(locale, base + '/docs/' + language + '-agent#' + topic);
    }
  }
  if (slug !== 'getting-started') return;
  const target = oldIndexSections.get(fragment);
  if (!target) return;
  return localizedPublicPath(locale, base + (target.startsWith('#') ? '' : '/') + target);
}
