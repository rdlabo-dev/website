import type { DocsPageSummary, ProjectSummary } from './docs-data';

interface CatalogTranslation {
  shortName: string;
  description: string;
  hostedUrl?: string;
  resourceSections?: ProjectSummary['resourceSections'];
  pages: Record<string, { title: string; navTitle?: string; section: string }>;
}

/** Localized menus share the source catalog's routes, versions, and repository metadata. */
export function localizeCatalog(
  source: readonly ProjectSummary[],
  translations: Record<string, CatalogTranslation>,
): readonly ProjectSummary[] {
  return source.map((project) => {
    const { pages, ...translated } = translations[project.id];
    return {
      ...project,
      ...translated,
      pages: project.pages.map((page): DocsPageSummary => {
        const labels = pages[page.slug];
        return { ...page, ...labels, navTitle: labels.navTitle ?? labels.title };
      }),
    };
  });
}
