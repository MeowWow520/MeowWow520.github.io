import { defineMiddleware } from 'astro:middleware';
import { defaultLocale, isLocaleSupported } from '@/i18n/config';

// Only [lang] is a UI prefix. A post slug can end in any article language,
// including the site's default locale (e.g. /post/example/en/).
export const onRequest = defineMiddleware(({ params }, next) => {
  const { lang } = params;
  if (lang && (lang === defaultLocale || !isLocaleSupported(lang))) return new Response(null, { status: 404 });
  return next();
});
