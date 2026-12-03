import { useMemo } from "react";
import type { EpisodeRatingItem } from "@/lib/episode-ratings";

function ratingColor(rating: number | null): string {
  if (rating === null || rating <= 0) return "bg-white/5 text-ink-muted border-white/10";
  if (rating >= 9.0) return "bg-emerald-600 text-white border-emerald-400/50 font-bold";
  if (rating >= 8.0) return "bg-emerald-500/80 text-white border-emerald-400/30";
  if (rating >= 7.0) return "bg-lime-500/80 text-zinc-950 border-lime-400/30";
  if (rating >= 6.0) return "bg-amber-500/80 text-zinc-950 border-amber-400/30";
  return "bg-rose-600/80 text-white border-rose-400/30";
}

export function EpisodeRatingsGrid({
  episodes,
  onSelectEpisode,
}: {
  episodes: EpisodeRatingItem[];
  onSelectEpisode?: (season: number, episode: number) => void;
}) {
  const { seasons, maxEpisodes, grid, hasAnyRating } = useMemo(() => {
    const seasonSet = new Set<number>();
    let maxEp = 0;
    let rated = false;
    const map = new Map<string, EpisodeRatingItem>();

    for (const ep of episodes) {
      if (ep.season <= 0 || ep.episode <= 0) continue;
      seasonSet.add(ep.season);
      if (ep.episode > maxEp) maxEp = ep.episode;
      if (ep.rating && ep.rating > 0) rated = true;
      map.set(`${ep.season}-${ep.episode}`, ep);
    }

    return {
      seasons: Array.from(seasonSet).sort((a, b) => a - b),
      maxEpisodes: maxEp,
      grid: map,
      hasAnyRating: rated,
    };
  }, [episodes]);

  // إخفاء الجدول إذا لم يكن هناك أي تقييم متاح للعمل
  if (!hasAnyRating || seasons.length === 0) return null;

  // للأنمي أو المسلسلات ذات الموسم الواحد الطويل (> 30 حلقة): عرض شبكي مرن (Wrap Grid)
  if (seasons.length === 1 && maxEpisodes > 30) {
    const singleSeason = seasons[0];
    return (
      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <div className="flex flex-wrap gap-1.5">
          {episodes
            .filter((e) => e.season === singleSeason)
            .sort((a, b) => a.episode - b.episode)
            .map((item) => (
              <button
                key={item.episode}
                type="button"
                title={`E${item.episode}: ${item.title} (${item.rating?.toFixed(1) ?? "N/A"})`}
                onClick={() => onSelectEpisode?.(item.season, item.episode)}
                className={`flex h-9 w-12 flex-col items-center justify-center rounded-md border text-[10px] leading-tight transition hover:scale-105 ${ratingColor(
                  item.rating,
                )}`}
              >
                <span className="opacity-70">E{item.episode}</span>
                <span className="font-semibold">
                  {item.rating && item.rating > 0 ? item.rating.toFixed(1) : "—"}
                </span>
              </button>
            ))}
        </div>
      </div>
    );
  }

  // للمسلسلات متعددة المواسم: جدول المواسم × الحلقات (SeriesGraph Style)
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/20 p-4">
      <table className="border-separate border-spacing-1.5 text-center text-xs">
        <thead>
          <tr>
            <th className="w-10 font-medium text-ink-muted">EP</th>
            {seasons.map((s) => (
              <th key={s} className="min-w-[46px] font-semibold text-ink-muted">
                S{s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: maxEpisodes }, (_, i) => i + 1).map((epNum) => (
            <tr key={epNum}>
              <td className="font-medium text-ink-muted">E{epNum}</td>
              {seasons.map((seasonNum) => {
                const item = grid.get(`${seasonNum}-${epNum}`);
                if (!item) return <td key={seasonNum} className="h-8 w-11" />;
                return (
                  <td key={seasonNum}>
                    <button
                      type="button"
                      title={`S${seasonNum}E${epNum}: ${item.title}`}
                      onClick={() => onSelectEpisode?.(seasonNum, epNum)}
                      className={`h-8 w-11 rounded-md border text-[11px] transition hover:scale-105 ${ratingColor(
                        item.rating,
                      )}`}
                    >
                      {item.rating && item.rating > 0 ? item.rating.toFixed(1) : "—"}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
