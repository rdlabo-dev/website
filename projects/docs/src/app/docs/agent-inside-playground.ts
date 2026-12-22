import { resolveDocsLocale } from '../../../../../shared/docs-locales';

export function playgroundUrl(locale: string, slug = 'getting-started') {
  const query = new URLSearchParams({ lang: resolveDocsLocale(locale), from: slug });
  if (slug === 'python' || slug.startsWith('python-')) query.set('sdk', 'py');
  const topic = slug.replace(/^(typescript|python)-/, '');
  if (topic === 'tools') query.set('demo', 'inventory');
  if (topic === 'mcp') {
    query.set('demo', 'shared');
    query.set('view', 'mcp');
  }
  if (['drafts', 'approval', 'recovery', 'agent-loop'].includes(topic)) query.set('demo', 'walkthrough');
  return '/projects/agent-inside/playground?' + query;
}
