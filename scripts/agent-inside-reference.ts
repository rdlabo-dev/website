import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { JSDOM } from 'jsdom';
import MarkdownIt from 'markdown-it';

const referenceRoot = '/projects/agent-inside/reference';

// These are generated SDK artifacts, shared across languages like the Playground sources.
export async function buildAgentInsideReference(
  root: string,
  destination: string,
  edition: 'archive' | 'current',
) {
  const archived = edition === 'archive';
  const base = referenceRoot + (archived ? '' : '/current');
  const docs = join(root, 'docs');
  const routes = new Map<string, string>();
  if (archived) {
    const tree = 'typescript/reference';
    routes.set('typescript/reference.md', base + '/typescript');
    routes.set('python/reference.md', base + '/python');
    for (const file of await readdir(join(docs, tree), { recursive: true })) {
      if (!file.endsWith('.md')) continue;
      const slug = file
        .replace(/\.md$/, '')
        .replace('/README', '')
        .replace('/@', '/')
        .replaceAll('.', '-');
      routes.set(tree + '/' + file, base + '/typescript/' + slug);
    }
  } else {
    routes.set('api/README.md', base + '/typescript');
    routes.set('api/python.md', base + '/python');
    for (const file of await readdir(join(docs, 'api'))) {
      const match = /^@agent-inside\.([a-z.]+)\.md$/.exec(file);
      if (match) routes.set('api/' + file, base + '/typescript/' + match[1].replaceAll('.', '-'));
    }
  }
  if (new Set(routes.values()).size !== routes.size) throw Error('Duplicate SDK reference route');
  const md = new MarkdownIt({ html: false });
  const ids = new Map<string, Set<string>>();
  const fragments: [string, string, string][] = [];
  for (const [file, route] of routes) {
    const doc = new JSDOM(md.render(await readFile(join(docs, file), 'utf8'))).window.document;
    const headings = new Set<string>();
    ids.set(file, headings);
    for (const heading of doc.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
      const slug = heading.textContent
        .trim()
        .toLowerCase()
        .replace(/[^\w -]/g, '')
        .replaceAll(' ', '-');
      let id = slug;
      for (let i = 1; headings.has(id); i++) id = slug + '-' + i;
      heading.id = id;
      headings.add(id);
    }
    for (const link of doc.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href')!;
      if (
        href ===
        'https://github.com/rdlabo-dev/agent-inside/blob/main/docs/typescript/providers/openrouter.md'
      ) {
        link.setAttribute('href', '/projects/agent-inside/docs/typescript-models');
        continue;
      }
      if (/^https:\/\//.test(href)) continue;
      const [relative, hash] = href.split('#');
      const target = relative ? posix.join(posix.dirname(file), relative) : file;
      const path = routes.get(target);
      if (!path) throw Error('Missing API reference from ' + file + ' to ' + href);
      if (hash) fragments.push([file, target, hash]);
      link.setAttribute('href', path + (hash ? '#' + hash : ''));
    }
    const directory = join(destination, route);
    await mkdir(directory, { recursive: true });
    const title = doc.querySelector('h1')!.innerHTML;
    const sdk = file.startsWith('python/') || file === 'api/python.md' ? 'python' : 'typescript';
    await writeFile(
      join(directory, 'index.html'),
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${archived ? '<meta name="robots" content="noindex,follow">' : ''}<title>${title} · Agent Inside${archived ? ' 0.2 archive' : ''}</title>
<style>
:root{color-scheme:light dark;font:16px/1.65 system-ui,sans-serif;--line:color-mix(in srgb,currentColor 16%,transparent)}
body{max-width:64rem;margin:auto;padding:1.5rem clamp(1rem,5vw,4rem) 5rem;overflow-wrap:anywhere}
nav{display:flex;gap:1.25rem;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:1rem}
a{color:light-dark(#1358a5,#95caff);text-underline-offset:.2em}
h2,h3{margin-top:2em;border-bottom:1px solid var(--line)}
h4,h5,h6{font-size:1rem;margin-bottom:.5rem}
code,pre{font: .94em/1.6 ui-monospace,monospace;background:color-mix(in srgb,currentColor 6%,transparent);border-radius:.3rem}
pre{padding:1rem;overflow:auto}pre code{background:none}table{display:block;overflow:auto;border-collapse:collapse}
td,th{padding:.5rem;text-align:left;border:1px solid var(--line)}:target{scroll-margin-top:1rem;background:color-mix(in srgb,#599aff 18%,transparent)}
</style></head><body>
${archived ? `<p>Agent Inside 0.2 archive · <a href="/projects/agent-inside/docs/${sdk}-migration">Upgrade to 0.3</a> · <a href="${referenceRoot}/current/${sdk}">Current reference</a></p>` : '<p>Development API · May include changes since the latest release.</p>'}<nav><a href="/projects/agent-inside/docs/${sdk}">Agent Inside · Guide</a><a href="${base}/typescript">TypeScript API</a><a href="${base}/python">Python API</a></nav>
<main>${doc.body.innerHTML}</main></body></html>`,
    );
    doc.defaultView?.close();
  }
  for (const [file, target, hash] of fragments) {
    if (!ids.get(target)?.has(hash))
      throw Error('Missing API fragment from ' + file + ' to ' + target + '#' + hash);
  }
  console.log(
    'Built',
    routes.size,
    'SDK references and checked',
    fragments.length,
    'fragment links',
  );
}
