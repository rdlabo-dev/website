# Agent Inside Playground

The site verifies the published core and MCP SDK versions against the release commit in
`scripts/build-agent-inside-playground.ts`. The weekly **Check Agent Inside updates** workflow
only reads GitHub metadata. Review the comparison before changing the pin.

## Updating the integration

1. Compare the upstream SDK, Playground and guide changes. Review new or changed
   npm scripts before running the build. Update the guide translations and UI
   dictionaries together.
2. Update the guide and reference commit in the manifest. Update the Playground pin with the matching release binaries.
   Check the translated commands and refresh their reviewed source revisions.
3. Run `npm run build:docs` then `npm run playground:check`. The browser check
   uses local Chrome by default. Set `PLAYGROUND_CHROME` to an alternative
   Chromium executable if needed. The check blocks external requests.

## Behavior

The standalone app accepts lang, from, sdk, demo and view. The host supplies
the allowed guide paths and languages. Opening a guide chooses the following
demo. Unknown topics use Restaurant.

| Guide topic | Demo | View |
| --- | --- | --- |
| agent | Inventory | Chat |
| mcp | Shared | MCP |
| drafts, approval, recovery, agent-loop | Walkthrough | Chat |
| Other topics and examples | Restaurant | Chat |

Keep dictionary keys and the provider placeholder intact. Suggestions use
translated button labels and the original SDK input. Model replies, raw tool
schemas and code retain their source language.

The desktop landing page loads a sandboxed lookup only after activation.
The build records the three Restaurant replies using the upstream Mock model.
The frame contains the recorded answers and localized labels. It has no key
input and its content security policy forbids network connections. Mobile
visitors use the standalone app.

## SDK references

The 0.3 release removed the old TypeDoc and Python indexes. Existing URLs under
`/projects/agent-inside/reference/` serve a noindex 0.2 archive with links to the
current guides and migration instructions. The build checks archived fragments
and stages the published runtime for Python as well as TypeScript.

The current development API is generated upstream and served under
`/projects/agent-inside/reference/current/`. It follows the reviewed guide commit.
