import { getCollection } from 'astro:content';
import type { BlogPost } from 'types/blog';
import { defaultLocale } from '@/i18n/config';
import { memoize } from './cache';
import { getPostLocale, getPostSlug } from './locale';
import { indexPostVersions } from './post-versions';

async function getPostIndex() {
  return memoize('postVersions', 'all', async () => {
    const posts = await getCollection('blog', ({ data }) => !import.meta.env.PROD || !data.draft);
    const entries = posts
      .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime())
      .map((post) => ({
        post,
        slug: getPostSlug(post),
        language: getPostLocale(post),
        primaryLanguage: post.data.primaryLanguage,
      }));
    return { ...indexPostVersions(entries, defaultLocale), byId: new Map(posts.map((post) => [post.id, post])) };
  });
}

/** List queries keep their locale argument for callers that also localize UI metadata. */
export async function getSortedPosts(_locale?: string): Promise<BlogPost[]> {
  return (await getPostIndex()).primaryPosts;
}

/** All public article paths, including explicit translations, without the UI prefix. */
export async function getAllPostVersions() {
  return (await getPostIndex()).routes;
}

export async function getPostById(id: string) {
  return (await getPostIndex()).byId.get(id);
}

/** All versions of a work, primary first. */
export async function getPostTranslations(slug: string) {
  return (await getPostIndex()).bySlug.get(slug) ?? [];
}
