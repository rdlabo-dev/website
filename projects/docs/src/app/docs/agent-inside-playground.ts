import { resolveDocsLocale } from '../../../../../shared/docs-locales';

export function playgroundUrl(locale: string, slug = 'getting-started') {
  const query = new URLSearchParams({ lang: resolveDocsLocale(locale), from: slug });
  if (slug === 'python' || slug.startsWith('python-')) query.set('sdk', 'py');
  const topic = slug.replace(/^(typescript|python)-/, '');
  if (topic === 'tools') query.set('demo', 'inventory');
  if (['mcp', 'tool-contract'].includes(topic)) query.set('demo', 'shared');
  if (['confirmation', 'usage', 'execution', 'conversations'].includes(topic))
    query.set('demo', 'walkthrough');
  if (topic === 'mcp') query.set('view', 'mcp');
  return '/projects/agent-inside/playground?' + query;
}
