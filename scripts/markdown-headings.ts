/** Zenn escapes standalone GitHub fragment anchors. Restore only empty anchors with slug IDs. */
export function restoreFragmentAnchors(document: Document, context: string): void {
  for (const item of document.querySelectorAll('li')) {
    const node = item.firstChild;
    if (node?.nodeType !== 3) continue;
    const prefix = node.textContent?.match(/^(?:<a id="[a-z0-9-]+"><\/a>)+/)?.[0];
    if (!prefix) continue;
    node.textContent = node.textContent!.slice(prefix.length);
    for (const [, id] of prefix.matchAll(/id="([a-z0-9-]+)"/g)) prependAlias(item, id, context);
  }
  // Process consecutive anchor paragraphs from the heading back to the first alias.
  for (const paragraph of Array.from(document.querySelectorAll('body > p')).reverse()) {
    const text = paragraph.textContent.trim();
    if (!text.startsWith('<a id=') || paragraph.querySelector(':not(br)')) continue;
    const ids = text.split('\n').map((line) => /^<a id="([a-z0-9-]+)"><\/a>$/.exec(line)?.[1]);
    const target = paragraph.nextElementSibling;
    if (!target?.matches('p, h2, h3, h4') || ids.some((id) => !id)) continue;
    for (const id of ids) if (id) prependAlias(target, id, context);
    paragraph.remove();
  }
}

export function resolveGeneratedHeadingId(ids: readonly string[], id: string): string {
  if (ids.includes(id)) return id;
  return ids.find((generatedId) => decodeURIComponent(generatedId) === id) ?? id;
}

/** Preserve published fragments when an editorial correction renames a heading. */
export function addHeadingAliases(document: Document, aliases: unknown, context: string): void {
  if (aliases === undefined) return;
  if (!aliases || typeof aliases !== 'object' || Array.isArray(aliases)) {
    throw new Error(`${context}: headingAliases must map old IDs to current heading IDs`);
  }
  const headings = Array.from(document.querySelectorAll('h2, h3, h4'));
  const headingIds = headings.map((heading) => heading.id);
  for (const [alias, target] of Object.entries(aliases)) {
    if (!alias.trim() || typeof target !== 'string' || !target.trim()) {
      throw new Error(`${context}: headingAliases must contain non-empty string IDs`);
    }
    const targetId = resolveGeneratedHeadingId(headingIds, target);
    const heading = headings.find((entry) => entry.id === targetId);
    if (!heading) throw new Error(`${context}: missing alias target #${target}`);
    prependAlias(heading, alias, context);
  }
}

function prependAlias(target: Element, alias: string, context: string): void {
  const document = target.ownerDocument;
  if (document.getElementById(alias)) throw new Error(`${context}: duplicate alias #${alias}`);
  const span = document.createElement('span');
  span.id = alias;
  span.setAttribute('data-docs-heading-alias', '');
  span.setAttribute('aria-hidden', 'true');
  target.prepend(span);
}

function replaceHeading(document: Document, heading: Element, level: number): Element {
  const replacement = document.createElement(`h${level}`);
  for (const attribute of Array.from(heading.attributes)) {
    replacement.setAttribute(attribute.name, attribute.value);
  }
  replacement.innerHTML = heading.innerHTML;
  heading.replaceWith(replacement);
  return replacement;
}

export function normalizeImportedReadmeHeadings(document: Document): void {
  const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  let foundDocumentTitle = false;
  let nestedRootOffset = 0;

  for (const heading of headings) {
    const level = Number(heading.tagName.slice(1));
    if (level === 1) {
      if (!foundDocumentTitle) {
        heading.remove();
        foundDocumentTitle = true;
        nestedRootOffset = 0;
        continue;
      }
      replaceHeading(document, heading, 2);
      nestedRootOffset = 1;
      continue;
    }

    if (nestedRootOffset > 0) {
      replaceHeading(document, heading, Math.min(6, level + nestedRootOffset));
    }
  }
}
