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
  ['docs/authorization', ['mcp-and-authorization']],
  ['docs/approval', ['approval-and-recovery']],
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
    return localizedPublicPath(locale, base + '/docs/' + sdk + '-migration#migrate-direct-previews');
  }
  if (sdk && slug.endsWith('-drafts') && fragment === 'version-conflicts') {
    return localizedPublicPath(locale, base + '/docs/' + sdk + '#version-conflicts');
  }
  if (slug !== 'getting-started') return;
  const target = oldIndexSections.get(fragment);
  if (!target) return;
  return localizedPublicPath(locale, base + (target.startsWith('#') ? '' : '/') + target);
}
