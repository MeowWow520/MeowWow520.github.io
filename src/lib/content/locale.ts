/**
 * Content locale utilities
 *
 * Detects locale from content collection IDs and resolves work slugs.
 */

import type { BlogPost } from 'types/blog';
import { allKnownLocales, defaultLocale } from '@/i18n/config';
import { transliterateSlug } from '@/lib/slug';

export interface SlugLocaleInfo {
  /** Detected locale code (e.g., 'en') or defaultLocale if none found */
  locale: string;
  /** Slug with locale prefix stripped (e.g., 'tools/getting-started') */
  localeFreeSlug: string;
}

/**
 * Extract locale info from a content collection ID.
 *
 * Convention: default-locale files live at root (ID = "tools/getting-started"),
 * translations live under `<locale>/` (ID = "en/tools/getting-started").
 *
 * Uses `allKnownLocales` (including disabled locales) to detect directory prefixes,
 * so disabling a UI locale does not change article identities.
 *
 * @example
 * getSlugLocaleInfo('tools/getting-started')     // { locale: 'zh', localeFreeSlug: 'tools/getting-started' }
 * getSlugLocaleInfo('en/tools/getting-started')   // { locale: 'en', localeFreeSlug: 'tools/getting-started' }
 */
export function getSlugLocaleInfo(slug: string): SlugLocaleInfo {
  const firstSlash = slug.indexOf('/');
  if (firstSlash === -1) {
    // No slash → single-segment slug, always default locale
    return { locale: defaultLocale, localeFreeSlug: slug };
  }

  const firstSegment = slug.slice(0, firstSlash);

  if (allKnownLocales.has(firstSegment)) {
    return {
      locale: firstSegment,
      localeFreeSlug: slug.slice(firstSlash + 1),
    };
  }

  return { locale: defaultLocale, localeFreeSlug: slug };
}

/**
 * Get the locale of a blog post.
 */
export function getPostLocale(post: BlogPost): string {
  return post.data.language ?? getSlugLocaleInfo(post.id).locale;
}

/**
 * Get the locale-free slug for a blog post.
 * Prefers `post.data.link` (custom permalink) over the computed locale-free slug.
 * When slug transliteration is enabled, non-ASCII slugs are converted to romanized form.
 */
export function getPostSlug(post: BlogPost): string {
  return post.data.link ?? transliterateSlug(getSlugLocaleInfo(post.id).localeFreeSlug);
}
