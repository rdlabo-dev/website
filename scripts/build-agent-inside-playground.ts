import { buildAgentInsideReference } from './agent-inside-reference';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PUBLISHED_DOCS_LOCALES } from '../shared/docs-locales';
import { projectDefinitions } from './project-manifest';

async function main() {
  const project = projectDefinitions.find((p) => p.id === 'agent-inside')!;
  const docsRef = project.englishDocsRef;
  if (!docsRef || !/^[a-f0-9]{40}$/.test(docsRef))
    throw Error('Pin the API reference to a reviewed commit');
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
  try {
    async function extract(sha: string, destination: string) {
      const archive = await fetch(
        'https://codeload.github.com/rdlabo-dev/agent-inside/tar.gz/' + sha,
      );
      if (!archive.ok) throw Error('Agent Inside download failed: ' + archive.status);
      execFileSync('tar', ['-xz', '--strip-components=1', '-C', destination], {
        input: Buffer.from(await archive.arrayBuffer()),
      });
    }
    await extract(docsRef, root);
    const archiveRoot = await mkdtemp(join(root, 'archive-'));
    await extract('fae175c3bca73418ea6a757f9bd021fcb621dbc8', archiveRoot);
    await buildAgentInsideReference(archiveRoot, 'dist/docs/browser', 'archive');
    await buildAgentInsideReference(root, 'dist/docs/browser', 'current');
    // main uses unreleased SDK exports. Build the browser subset of scripts/build.sh
    // from the same revision as the demos, including the shared Python/TS runtime.
    npm(root, 'ci', '--ignore-scripts', '--no-audit', '--no-fund');
    const options = { cwd: root, env, stdio: 'inherit' } as const;
    execFileSync(
      'cargo',
      [
        'build',
        '--locked',
        '--release',
        '--manifest-path',
        'runtime/Cargo.toml',
        '--target',
        'wasm32-unknown-unknown',
      ],
      {
        ...options,
        env: {
          ...env,
          CARGO_PROFILE_RELEASE_OPT_LEVEL: 'z',
          CARGO_PROFILE_RELEASE_CODEGEN_UNITS: '1',
        },
      },
    );
    const out = join(root, 'sdk/typescript/core/dist');
    execFileSync(
      'wasm-bindgen',
      [
        '--target',
        'web',
        '--out-name',
        'turn',
        '--out-dir',
        out,
        'runtime/target/wasm32-unknown-unknown/release/inside_turn.wasm',
      ],
      options,
    );
    execFileSync(process.execPath, ['scripts/package-turn.mjs', out], options);
    const threadScript = await readFile(join(root, 'sdk/python/agent_inside/thread.lua'), 'utf8');
    await writeFile(
      join(out, 'thread-script.js'),
      'export default ' + JSON.stringify(threadScript),
    );
    for (const name of ['core', 'mcp']) {
      execFileSync(join(root, 'node_modules/.bin/tsc'), ['-p', 'sdk/typescript/' + name], options);
    }
    for (const file of ['turn.js', 'turn_bg.wasm']) {
      await cp(join(root, 'sdk/typescript/core/dist', file), join(app, 'python', file));
    }
    npm(app, 'ci', '--no-audit', '--no-fund');
    const languages = [{ code: 'en', name: 'English', messages: {} }];
    const guides = Object.fromEntries(
      project.pages.map(({ slug }) => [slug, `/projects/agent-inside/docs/${slug}`]),
    );
    const guideLocales = PUBLISHED_DOCS_LOCALES.map(({ code }) => code);
    await writeFile(
      join(app, 'src/host.json'),
      JSON.stringify({ languages, guides, guideLocales }),
    );

    // The pinned Playground couples the return locale to the UI language and reuses
    // Model for the provider picker and the tools tab. Keep these host overrides scoped.
    async function replacePlaygroundSource(file: string, before: string, after: string) {
      const path = join(app, 'src', file);
      const source = await readFile(path, 'utf8');
      if (source.split(before).length !== 2) throw Error('Review Playground integration: ' + file);
      await writeFile(path, source.replace(before, after));
    }
    await replacePlaygroundSource(
      'ui-language.ts',
      "return path ? (locale() === 'en' ? '' : '/' + locale()) + path : '';",
      `const lang = host.guideLocales.find(code => code === params.get('lang'));
    return path && lang && lang !== 'en' ? '/' + lang + path : path || '';`,
    );
    await replacePlaygroundSource(
      'playground.html',
      '{{ t(view) }}',
      "{{ view === 'Model' ? 'Tools' : view }}",
    );
    npm(app, 'test');
    // Cloudflare drops trailing slashes. Keep script, worker and fetch URLs inside this directory.
    npm(app, 'run', 'build', '--', '--base-href=/projects/agent-inside/playground/');
    const dist = join(app, 'dist');
    // Fail before publishing if Angular drops a module staged for the Python worker.
    for (const file of await readdir(join(app, 'src/agent_inside'))) {
      if (file.endsWith('.py')) await access(join(dist, 'agent_inside', file));
    }
    // Record the SDK's scripted example at build time. No provider, credentials or SDK in the frame.
    await cp('scripts/playground/record.mjs', join(app, 'record.mjs'));
    const turns: { question: string; answer: string }[] = JSON.parse(
      execFileSync(process.execPath, ['record.mjs'], { cwd: app, env, encoding: 'utf8' }),
    );
    await cp('scripts/playground/embed.html', join(dist, 'lookup.html'));
    const render = await readFile('scripts/playground/embed.js', 'utf8');
    await writeFile(join(dist, 'lookup.js'), `const turns=${JSON.stringify(turns)};\n${render}`);
    for (const asset of [
      'index.html',
      'python/turn_bg.wasm',
      'pyodide/pyodide.asm.wasm',
      'python/worker.js',
      'agent_inside/__init__.py',
      'agent_inside/_agent.py',
      'agent_inside/_types.py',
      'agent_inside/_tool.py',
      'agent_inside/_callbacks.py',
      'agent_inside/_limits.py',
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
