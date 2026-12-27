/** Each work has one permanent entry point and optional language-specific translations. */
interface VersionInput<T> {
  post: T;
  slug: string;
  language: string;
  primaryLanguage?: string;
}

interface PostVersion<T> {
  post: T;
  language: string;
  route: string;
  isPrimary: boolean;
}

/**
 * Resolve primary versions independently of the UI locale. Preserve the input's date order
 * for lists, even if a translation is newer. Reject ambiguous URLs before emitting any pages.
 */
export function indexPostVersions<T>(entries: readonly VersionInput<T>[], defaultLanguage: string) {
  const groups = new Map<string, Map<string, VersionInput<T>>>();
  for (const entry of entries) {
    const { slug, language } = entry;
    const group = groups.get(slug) ?? new Map<string, VersionInput<T>>();
    if (group.has(language)) throw new Error(`Duplicate language "${language}" for post "${slug}"`);
    group.set(language, entry);
    groups.set(slug, group);
  }

  const bySlug = new Map<string, PostVersion<T>[]>();
  const routes = new Map<string, T>();
  for (const [slug, group] of groups) {
    const versions = [...group.values()];
    const declarations = new Set(versions.flatMap((entry) => (entry.primaryLanguage ? [entry.primaryLanguage] : [])));
    if (declarations.size > 1) throw new Error(`Conflicting primaryLanguage values for post "${slug}"`);
    const [declared] = declarations;
    const primary = declared ?? (group.has(defaultLanguage) ? defaultLanguage : [...group.keys()].sort()[0]);
    if (!group.has(primary)) throw new Error(`Missing primary language "${primary}" for post "${slug}"`);

    const resolved = versions.map(({ post, language }) => {
      const isPrimary = language === primary;
      const route = isPrimary ? slug : `${slug}/${language}`;
      if (routes.has(route)) throw new Error(`Duplicate post route "${route}"`);
      routes.set(route, post);
      return { post, language, route, isPrimary };
    });
    bySlug.set(
      slug,
      resolved.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
    );
  }
  const primaryPosts = entries
    .filter(({ slug, language }) => bySlug.get(slug)?.[0].language === language)
    .map(({ post }) => post);
  return { bySlug, routes, primaryPosts };
}

/** Originals link to every translation. Translations link only to the original. */
export function getArticleLanguageLinks<T>(versions: readonly PostVersion<T>[], current: PostVersion<T>) {
  return versions
    .filter((version) => version.isPrimary !== current.isPrimary)
    .map(({ language, route, isPrimary }) => ({ language, route, isPrimary }))
    .sort((a, b) => a.language.localeCompare(b.language));
}
