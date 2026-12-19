import { buildAgentInsideReference } from './agent-inside-reference';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PUBLISHED_DOCS_LOCALES } from '../shared/docs-locales';
import { projectDefinitions } from './project-manifest';

async function main() {
  const project = projectDefinitions.find((p) => p.id === 'agent-inside')!;
  const ref = project.englishDocsRef;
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
  try {
    const archive = await fetch(
      'https://codeload.github.com/rdlabo-dev/agent-inside/tar.gz/' + ref,
    );
    if (!archive.ok) throw Error('Playground download failed: ' + archive.status);
    execFileSync('tar', ['-xz', '--strip-components=1', '-C', root], {
      input: Buffer.from(await archive.arrayBuffer()),
    });
    await buildAgentInsideReference(root, 'dist/docs/browser');
    npm(root, 'ci', '--no-audit', '--no-fund');
    npm(root, 'run', 'build');
    npm(app, 'ci', '--no-audit', '--no-fund');
    const languages = await Promise.all(
      PUBLISHED_DOCS_LOCALES.map(async ({ code, name }) => ({
        code,
        name,
        messages: JSON.parse(
          await readFile(`scripts/playground/locales/${code}.json`, 'utf8'),
        ) as Record<string, string>,
      })),
    );
    const english = languages.find((item) => item.code === 'en')!.messages;
    for (const { code, messages } of languages) {
      for (const key of new Set([...Object.keys(english), ...Object.keys(messages)])) {
        if (
          !english[key] ||
          !messages[key]?.trim() ||
          (messages[key].match(/{provider}/g) ?? []).length !==
            (key.match(/{provider}/g) ?? []).length
        )
          throw Error(`Invalid Playground label: ${code} / ${key}`);
      }
    }
    const guides = Object.fromEntries(
      project.pages.map(({ slug }) => [slug, `/projects/agent-inside/docs/${slug}`]),
    );
    await writeFile(join(app, 'src/host.json'), JSON.stringify({ languages, guides }));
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
    const labels = languages.map(({ code, messages }) => ({
      code,
      title: messages['Availability'],
      guests: messages['Guests'],
      note: messages['Local demo · No API key'],
      prompt: messages['Select a party size to check tonight’s tables.'],
      labels: turns.map(({ question }) => {
        if (!messages[question]) throw Error('Untranslated mock choice: ' + question);
        return messages[question];
      }),
    }));
    await cp('scripts/playground/embed.html', join(dist, 'lookup.html'));
    const render = await readFile('scripts/playground/embed.js', 'utf8');
    await writeFile(
      join(dist, 'lookup.js'),
      `const languages=${JSON.stringify(labels)},answers=${JSON.stringify(turns.map((t) => t.answer))};\n${render}`,
    );
    for (const asset of [
      'index.html',
      'python/turn_bg.wasm',
      'pyodide/pyodide.asm.wasm',
      'python/worker.js',
      'agent_inside/__init__.py',
      'agent_inside/_schema.py',
      'agent_inside/_contracts.py',
      'agent_inside/_utils.py',
      'agent_inside/_tools.py',
      'agent_inside/_mcp_tools.py',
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
