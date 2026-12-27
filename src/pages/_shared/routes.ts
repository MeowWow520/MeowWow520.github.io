/**
 * Single declaration site for every localized dynamic route's parameter space.
 *
 * Each route is declared once here and consumed twice: the root page exports
 * `<route>.root` and its `[lang]/` mirror exports `<route>.mirror`.
 */

import { PAGINATION } from '@constants/layout';
import { editorConfig, postActionsConfig } from '@lib/config/site';
import {
  getAllPostVersions,
  getCategoryLinks,
  getCategoryList,
  getCategoryNameByLink,
  getEnabledSeries,
  getNonFeaturedPosts,
  getSortedPosts,
  normalizeTag,
} from '@lib/content';
import { categoryAtPath } from '@lib/content/index-categories';
import { isPostSourceEnabled, isPostSourcePublic } from '@lib/content/post-source';
import { localePaths } from './utils';

/** Tags can contain `/`, which is not usable as a single route segment. */
const toTagParam = (tag: string) => normalizeTag(tag).replace(/\//g, '-');

export const postRoute = localePaths(async () => {
  const posts = await getAllPostVersions();
  return [...posts].map(([slug, post]) => ({ params: { slug }, props: { postId: post.id } }));
});

/** Same param space as `postRoute`, minus posts with encrypted content (and drafts in production). */
export const postSourceRoute = localePaths(async () => {
  if (!isPostSourceEnabled(postActionsConfig, editorConfig.enabled, import.meta.env.DEV)) return [];
  const posts = await getAllPostVersions();
  return [...posts].flatMap(([slug, post]) =>
    post.filePath && isPostSourcePublic(post.data, post.body, import.meta.env.PROD)
      ? [{ params: { slug }, props: { filePath: post.filePath } }]
      : [],
  );
});

export const tagRoute = localePaths(async ({ locale }) => {
  const posts = await getSortedPosts(locale);
  const tags = new Set(posts.flatMap((post) => (post.data.tags ?? []).map(normalizeTag)));
  return [...tags].map((tag) => ({ params: { tag: toTagParam(tag) }, props: { tag } }));
});

export const categoryRoute = localePaths(async ({ locale }) => {
  const { categories } = await getCategoryList(locale);
  return getCategoryLinks(categories, '').map((link) => {
    const path = link.split('/').map(getCategoryNameByLink);
    return { params: { slug: link }, props: { category: categoryAtPath(categories, path), path } };
  });
});

export const seriesRoute = localePaths(() =>
  getEnabledSeries().map((series) => ({ params: { seriesSlug: series.slug }, props: { series } })),
);

export const postListRoute = localePaths(async ({ locale, localeParams, paginate }) => {
  const posts = await getNonFeaturedPosts(locale);
  return paginate(posts, { pageSize: PAGINATION.pageSize, params: localeParams });
});
