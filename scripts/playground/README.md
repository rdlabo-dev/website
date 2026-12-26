# Agent Inside Playground

The guide sources, SDK reference, Playground, TypeScript SDK and WebAssembly runtime all come from the commit pinned by `agentInsideRef` in `scripts/project-manifest.ts`. The npm version shown in the package catalog tracks the published release separately. The weekly **Check Agent Inside updates** workflow compares the pin with upstream main without executing upstream code.

## Updating the integration

1. Review changes to the README, guides, runtime, SDKs, Playground and build scripts before updating the commit. Check the Rust target and wasm-bindgen version in the site README against the upstream Cargo lockfile.
2. Stage the English sources with `npm run docs:stage-translations`. Review the five translations, including the index and source revisions. Keep the generated SDK reference in English.
3. Run `npm run docs:validate-translations`, `npm run build:docs` and `npm run playground:check`. The browser check blocks external requests and uses local Chrome by default. Set `PLAYGROUND_CHROME` to use another Chromium executable.

## Behavior

The standalone Playground uses English. The `lang` and `from` parameters identify the guide to return to. The host supplies an allowlist of locales and pages. Python pages set `sdk=py`.

| Guide topic | Demo | View |
| --- | --- | --- |
| Agent | Inventory | Chat |
| MCP and authorization | Shared | MCP |
| Approval, recovery and agent loop | Walkthrough | Chat |
| Explicit reapproval links | Restaurant with a price change | Chat |
| Other topics | Restaurant | Chat |

The desktop landing page loads a sandboxed lookup only after activation. The build records the Restaurant replies with the upstream mock model. The frame has no API key input and its content security policy forbids network connections. Only the surrounding guide controls use the labels in `locales/`. Mobile visitors use the standalone app.

## SDK references

The current reference lives under `/projects/agent-inside/reference/current/`. Older URLs under `/projects/agent-inside/reference/` serve a noindex 0.2 archive with links to current guides and migration instructions. The build checks fragment links in both editions.
