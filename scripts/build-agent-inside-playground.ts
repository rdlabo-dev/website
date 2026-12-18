import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { projectDefinitions } from './project-manifest';

async function main() {
  const ref = projectDefinitions.find((p) => p.id === 'agent-inside')?.englishDocsRef;
  if (!ref || !/^[a-f0-9]{40}$/.test(ref)) throw Error('Pin the Playground to a reviewed commit');
  const root = await mkdtemp(join(tmpdir(), 'agent-inside-build-'));
  const app = join(root, 'playground');
  // The upstream SDK and Playground run their own npm scripts. Do not pass deployment credentials.
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    CI: 'true',
    NG_CLI_ANALYTICS: 'false',
  };
  const npm = (cwd: string, ...args: string[]) =>
    execFileSync('npm', args, { cwd, env, stdio: 'inherit' });
  async function adapt(file: string, before: string, after: string) {
    const path = join(app, 'src', file);
    const source = await readFile(path, 'utf8');
    if (source.split(before).length !== 2)
      throw Error('Review upstream Playground changes in ' + file);
    await writeFile(path, source.replace(before, after));
  }
  try {
    const archive = await fetch(
      'https://codeload.github.com/rdlabo-dev/agent-inside/tar.gz/' + ref,
    );
    if (!archive.ok) throw Error('Playground download failed: ' + archive.status);
    execFileSync('tar', ['-xz', '--strip-components=1', '-C', root], {
      input: Buffer.from(await archive.arrayBuffer()),
    });
    npm(root, 'ci', '--no-audit', '--no-fund');
    npm(root, 'run', 'build');
    npm(app, 'ci', '--no-audit', '--no-fund');
    await adapt('toolbar.html', "'Vercel', 'ChatGPT'", "'Vercel'");
    await adapt(
      'toolbar.html',
      '<strong>Agent Inside</strong>',
      '<a [href]="guide" class="underline underline-offset-4">← Docs</a>',
    );
    await adapt(
      'toolbar.ts',
      'export class Toolbar {',
      `export class Toolbar {
    readonly guide = (() => {
      const params = new URLSearchParams(location.search);
      const lang = params.get('lang') || '';
      const prefix = ['ja','fr','de','es','zh'].includes(lang) ? '/' + lang : '';
      const slug = params.get('from') || '';
      return prefix + '/projects/agent-inside/docs/' + (/^[a-z0-9-]+$/.test(slug) ? slug : 'getting-started');
    })();`,
    );
    await adapt(
      'main.ts',
      'async ngOnInit() {',
      `async ngOnInit() {
    const params = new URLSearchParams(location.search);
    if (params.get('sdk') === 'py') this.language.set('py');
    if (params.get('view') === 'mcp') this.mode.set('mcp');
    const demo = params.get('demo');
    if (demo && Object.hasOwn(demos, demo)) this.demoId.set(demo as Demo);`,
    );
    npm(app, 'test');
    // Cloudflare drops trailing slashes. Keep script, worker and fetch URLs inside this directory.
    npm(app, 'run', 'build', '--', '--base-href=/projects/agent-inside/playground/');
    const dist = join(app, 'dist');
    for (const asset of [
      'index.html',
      'python/turn_bg.wasm',
      'pyodide/pyodide.asm.wasm',
      'python/worker.js',
      'agent_inside/__init__.py',
    ])
      await access(join(dist, asset));
    await cp(dist, 'dist/docs/browser/projects/agent-inside/playground', { recursive: true });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
