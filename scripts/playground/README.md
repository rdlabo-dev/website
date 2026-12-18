# Agent Inside Playground

The site builds the SDK and the browser app from the same reviewed commit in
`scripts/project-manifest.ts`. The weekly **Check Agent Inside updates** workflow
only reads GitHub metadata. Review the comparison before changing the pin.

## Updating the integration

1. Compare the upstream SDK, Playground and guide changes. Review new or changed
   npm scripts before running the build. Update the guide translations and UI
   dictionaries together.
2. While the host configuration API is being reviewed upstream, `upstream.patch`
   backports it to the pinned tree. It is generated with
   `git diff --unified=0 cae9b47 HEAD -- playground` in Agent Inside. When the
   pinned source contains the API, remove the patch and its application from
   `scripts/build-agent-inside-playground.ts`. Keep the site-owned host.json
   generation and the locale checks.
3. Run `npm run build:docs` then `npm run playground:check`. The browser check
   uses local Chrome by default. Set `PLAYGROUND_CHROME` to an alternative
   Chromium executable if needed. The check blocks external requests.

## Behavior

The standalone app accepts lang, from, sdk, demo and view. The host supplies
the allowed guide paths and languages. Opening a guide chooses the following
demo. Unknown topics use Restaurant.

| Guide topic | Demo | View |
| --- | --- | --- |
| tools, tool-migration, structured | Inventory | Chat |
| mcp | Shared | MCP |
| tool-contract | Shared | Chat |
| confirmation, usage, execution, conversations, context, store-recipes, invocation | Walkthrough | Chat |
| Other topics and examples | Restaurant | Chat |

Keep dictionary keys and the provider placeholder intact. Suggestions use
translated button labels and the original SDK input. Model replies, raw tool
schemas and code retain their source language.

The desktop landing page loads a sandboxed lookup only after activation.
The build records the three Restaurant replies using the upstream Mock model.
The frame contains the recorded answers and localized labels. It has no key
input and its content security policy forbids network connections. Mobile
visitors use the standalone app.
