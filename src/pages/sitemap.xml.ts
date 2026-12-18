import type { APIRoute } from 'astro';
import { EXAM_CATEGORIES, getPublishedExams } from '@/lib/content';

interface SitemapUrl {
  loc: string;
  lastmod?: string;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = ({ site }) => {
  const origin = (site ? site.toString() : 'https://satwinder777.github.io').replace(/\/$/, '');
  const rawBase =
    (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/pariksha-prep';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  const urls: SitemapUrl[] = [
    { loc: `${origin}${base}` },
    ...EXAM_CATEGORIES.map((category) => ({
      loc: `${origin}${base}categories/${category.id}/`,
    })),
    ...getPublishedExams().map((exam) => ({
      loc: `${origin}${base}exams/${exam.id}/`,
      ...(exam.last_verified ? { lastmod: exam.last_verified } : {}),
    })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((entry) => {
    const lastmodTag = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
    return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmodTag}\n  </url>`;
  })
  .join('\n')}
</urlset>
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
