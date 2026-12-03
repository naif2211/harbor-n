import { idbCacheGet, idbCacheSet } from "@/lib/idb-cache";

export type EpisodeRatingItem = {
  season: number;
  episode: number;
  title: string;
  rating: number | null; // مقياس موحد من 10
};

type CinemetaVideo = {
  season?: number;
  episode?: number;
  number?: number;
  title?: string;
  name?: string;
  rating?: string | number;
  imdbRating?: string | number;
};

/**
 * 1. استخراج تقييمات المسلسلات من بيانات Cinemeta الموجودة أصلاً
 */
export function extractSeriesRatings(
  videos: CinemetaVideo[] = [],
): EpisodeRatingItem[] {
  return videos
    .filter((v) => (v.season ?? 0) > 0)
    .map((v) => {
      const raw = Number(v.imdbRating ?? v.rating ?? 0);
      return {
        season: Number(v.season),
        episode: Number(v.episode ?? v.number ?? 0),
        title: v.title || v.name || `Episode ${v.episode ?? v.number}`,
        rating: raw > 0 ? Math.min(10, raw) : null,
      };
    });
}

/**
 * 2. جلب تقييمات حلقات الأنمي من Jikan API (مع كاش 24 ساعة)
 */
export async function fetchAnimeEpisodeRatings(
  malId: string | number,
): Promise<EpisodeRatingItem[]> {
  const cacheKey = `anime-ep-ratings:${malId}`;
  const cached = await idbCacheGet(cacheKey);
  if (
    cached &&
    Date.now() - cached.at < 24 * 60 * 60 * 1000 &&
    Array.isArray(cached.data)
  ) {
    return cached.data as EpisodeRatingItem[];
  }

  const items: EpisodeRatingItem[] = [];
  let page = 1;
  let hasNext = true;

  try {
    while (hasNext && page <= 15) {
      const res = await fetch(
        `https://api.jikan.moe/v4/anime/${malId}/episodes?page=${page}`,
      );
      if (!res.ok) break;
      const json = await res.json();

      for (const ep of json.data ?? []) {
        // تقييم الحلقات في MAL يكون من 5، نضربه في 2 ليطابق ألوان مقياس 10
        const score10 = typeof ep.score === "number" && ep.score > 0 ? ep.score * 2 : null;
        items.push({
          season: 1,
          episode: ep.mal_id,
          title: ep.title || `Episode ${ep.mal_id}`,
          rating: score10,
        });
      }

      hasNext = Boolean(json.pagination?.has_next_page);
      page++;
      if (hasNext) await new Promise((r) => setTimeout(r, 350)); // احترام حد Jikan (3 طلبات/ثانية)
    }

    if (items.length > 0) {
      await idbCacheSet(cacheKey, { at: Date.now(), data: items });
    }
  } catch {
    // في حال فشل الشبكة نرجع ما تم جمعه
  }

  return items;
}
