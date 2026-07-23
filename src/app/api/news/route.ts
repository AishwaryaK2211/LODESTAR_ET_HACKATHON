import { NextResponse } from 'next/server';
import { FALLBACK_NEWS } from '../../../constants';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || 'Strait of Hormuz OR Iran OR UAE OR Oman OR Saudi Arabia OR Oil Shipping Maritime Security';

    const apiKey = process.env.NEWS_API_KEY;

    // No key — return rich fallback immediately (no error)
    if (!apiKey || apiKey.includes('INSERT_') || apiKey.length < 10) {
      console.warn('[News] No valid NEWS_API_KEY — returning fallback news.');
      return NextResponse.json({
        status: 'ok',
        totalResults: FALLBACK_NEWS.length,
        articles: FALLBACK_NEWS.map((item) => ({
          title: item.title,
          description: item.summary,
          publishedAt: item.publishedAt,
          source: { name: item.source },
          url: item.url ?? '#',
          urlToImage: null,
        })),
      });
    }

    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&sortBy=publishedAt&language=en&pageSize=20&apiKey=${apiKey}`;

    const response = await fetch(url, {
      method: 'GET',
      next: { revalidate: 300 }, // 5-min cache
    });

    if (!response.ok) {
      console.warn(`[News] API returned ${response.status} — using fallback.`);
      return NextResponse.json({
        status: 'ok',
        totalResults: FALLBACK_NEWS.length,
        articles: FALLBACK_NEWS.map((item) => ({
          title: item.title,
          description: item.summary,
          publishedAt: item.publishedAt,
          source: { name: item.source },
          url: item.url ?? '#',
          urlToImage: null,
        })),
      });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[News] Route error:', msg);
    // Always return 200 with fallback so the UI doesn't break
    return NextResponse.json({
      status: 'ok',
      totalResults: FALLBACK_NEWS.length,
      articles: FALLBACK_NEWS.map((item) => ({
        title: item.title,
        description: item.summary,
        publishedAt: item.publishedAt,
        source: { name: item.source },
        url: item.url ?? '#',
        urlToImage: null,
      })),
    });
  }
}
