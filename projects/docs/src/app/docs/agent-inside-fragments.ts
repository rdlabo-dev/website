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

// Published headings removed with model review in 0.8.
const oldReviewIds = new Set([
  'choose-a-separate-reviewer',
  'choose-a-reviewer',
  'reviewer-selection-order',
  'override-reviewer',
  'what-the-reviewer-checks',
  'decision-endpoint-support',
  'custom-decision-providers',
  'レビュアーを選ぶ',
  'レビュアーの選択順',
  'reviewer-を上書きする',
  'レビュアーの確認事項',
  '判定エンドポイントへの対応',
  '独自の判断プロバイダー',
  'choisir-un-vérificateur',
  'ordre-de-sélection-du-vérificateur',
  'redéfinir-reviewer',
  'points-contrôlés',
  'prise-en-charge-des-points-de-terminaison-decisions',
  'fournisseurs-de-décision-personnalisés',
  'prüfer-wählen',
  'prüfer-auswählen',
  'reihenfolge-bei-der-prüferauswahl',
  'reviewer-überschreiben',
  'was-der-prüfer-kontrolliert',
  'unterstützung-für-decisions-endpunkte',
  'eigene-entscheidungsanbieter',
  'elegir-un-revisor',
  'orden-de-selección-del-revisor',
  'sustituir-reviewer',
  'qué-comprueba-el-revisor',
  'compatibilidad-con-endpoints-de-decisión',
  'proveedores-de-decisión-personalizados',
  '选择审核器',
  '审核器选择顺序',
  '替换-reviewer',
  '审核器检查的内容',
  '决策端点支持',
  '自定义决策提供商',
]);
const oldGenerateIds = new Set([
  'implement-generate-and-review',
  'generate-と-review-を実装する',
  'implémenter-generate-et-review',
  'generate-und-review-implementieren',
  'implementar-generate-y-review',
  '实现-generate-和-review',
]);

// Published guide links now covered by the split SDK guides and reference.
const movedSections = new Map([
  ['agent-loop#reviewing-a-tool-call', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#what-a-review-can-establish', 'agent-loop#checking-the-outcome'],
  ['agent-loop#ツール呼び出しのレビュー', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#レビューで確認できること', 'agent-loop#checking-the-outcome'],
  ['agent-loop#vérifier-un-appel-d’outil', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#portée-de-la-vérification', 'agent-loop#checking-the-outcome'],
  ['agent-loop#einen-toolaufruf-prüfen', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#aussagekraft-einer-prüfung', 'agent-loop#checking-the-outcome'],
  ['agent-loop#revisar-una-llamada-a-una-herramienta', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#qué-puede-determinar-una-revisión', 'agent-loop#checking-the-outcome'],
  ['agent-loop#审核工具调用', 'agent-loop#checking-a-tool-call'],
  ['agent-loop#审核能确认什么', 'agent-loop#checking-the-outcome'],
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
    if (['-agent', '-models', '-model-providers'].includes(suffix) && oldReviewIds.has(fragment)) {
      return localizedPublicPath(
        locale,
        base + '/docs/' + language + '-models#migrate-from-model-review',
      );
    }
    if (slug === 'python-model-providers' && oldGenerateIds.has(fragment)) {
      return localizedPublicPath(locale, base + '/docs/python-model-providers#implement-generate');
    }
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
