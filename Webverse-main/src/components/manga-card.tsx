
import Link from 'next/link';
import Image from 'next/image';
import type { Manga } from '@/lib/definitions';
import { getImageById } from '@/lib/data';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Badge } from './ui/badge';
import { Clock, TrendingUp, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import { differenceInDays, parseISO } from 'date-fns';

interface MangaCardProps {
  manga: Manga;
  isOffline?: boolean;
  href?: string;
  isLarge?: boolean;
}

function formatCount(count: number): string {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
}

export function MangaCard({ manga, isOffline = false, href, isLarge = false }: MangaCardProps) {
  const placeholder = getImageById(manga.coverImageId);
  const coverUrl = manga.coverImageUrl || placeholder?.imageUrl;
  const linkHref = href || `/manga/${manga.id}`;

  const now = new Date();
  const lastUpdatedDate = manga.lastUpdated ? parseISO(manga.lastUpdated) : null;
  const uploadDate = manga.uploadDate ? parseISO(manga.uploadDate) : null;

  const isUpdatedToday = lastUpdatedDate && differenceInDays(now, lastUpdatedDate) <= 1;
  const isNewSeries = uploadDate && differenceInDays(now, uploadDate) <= 14;
  const isTrending = manga.viewCount > 100000;

  return (
    <Link href={linkHref} className="group block w-full">
      <div className="flex flex-col gap-2">
        <div className="relative overflow-hidden rounded-xl bg-muted shadow-sm transition-all duration-500 group-hover:shadow-xl group-hover:-translate-y-1 ring-1 ring-primary/5">
          <AspectRatio ratio={2 / 3}>
            {coverUrl && (
                <Image
                    src={coverUrl}
                    alt={manga.title}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                    sizes="(max-width: 768px) 33vw, (max-width: 1200px) 25vw, 20vw"
                    data-ai-hint={placeholder?.imageHint || "manga cover"}
                    unoptimized={!!manga.coverImageUrl}
                />
            )}
            
            <div className="absolute top-1.5 left-1.5 flex flex-col gap-1">
              <div className="flex items-center gap-1">
                  {isUpdatedToday && (
                      <Badge variant="destructive" className="bg-red-600 text-white border-none text-[9px] h-4 px-1.5 font-black tracking-tighter uppercase">
                          UP
                      </Badge>
                  )}
                  {isNewSeries && (
                      <Badge variant="default" className="bg-white text-primary border-none text-[9px] h-4 px-1.5 font-black tracking-tighter uppercase">
                          NEW
                      </Badge>
                  )}
                  {isTrending && !isUpdatedToday && !isNewSeries && (
                      <div className="bg-yellow-400 text-black rounded-full p-0.5 shadow-sm">
                          <TrendingUp className="w-2.5 h-2.5 fill-current" />
                      </div>
                  )}
              </div>
            </div>

            {isOffline && (
                <div className="absolute top-1.5 right-1.5 bg-white/90 backdrop-blur-md p-0.5 rounded-full shadow-lg border border-primary/10">
                  <Clock className="w-2.5 h-2.5 text-primary" />
                </div>
            )}
          </AspectRatio>
        </div>

        <div className="flex flex-col px-0.5">
          <h3 className="font-headline font-bold text-foreground text-[11px] sm:text-xs md:text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors h-8 md:h-10" title={manga.title}>
            {manga.title}
          </h3>
          <div className="flex items-center gap-1 mt-1 text-muted-foreground">
              <Eye className="w-3 h-3 text-primary/60" />
              <span className="text-[10px] font-bold">
                  {formatCount(manga.viewCount || 0)}
              </span>
              <span className="mx-1 opacity-20">•</span>
              <span className="text-[9px] font-black uppercase tracking-tighter opacity-60">{manga.seriesType}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
