import { resolveDocsLocale } from '../../../../../shared/docs-locales';

export function playgroundUrl(locale: string, slug = 'getting-started', scenario?: 'reapproval') {
  const query = new URLSearchParams({ lang: resolveDocsLocale(locale), from: slug });
  if (slug === 'python' || slug.startsWith('python-')) query.set('sdk', 'py');
  if (scenario) {
    query.set('demo', 'restaurant');
    query.set('scenario', scenario);
    return '/projects/agent-inside/playground?' + query;
  }
  const topic = slug.replace(/^(typescript|python)-/, '').replace(/-(reference|example)$/, '');
  if (topic === 'agent') query.set('demo', 'inventory');
  if (topic === 'mcp' || topic === 'authorization') {
    query.set('demo', 'shared');
    query.set('view', 'mcp');
  }
  if (['drafts', 'approval', 'recovery', 'agent-loop'].includes(topic))
    query.set('demo', 'walkthrough');
  return '/projects/agent-inside/playground?' + query;
}
