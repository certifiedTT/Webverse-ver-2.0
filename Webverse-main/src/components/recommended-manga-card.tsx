
import Link from 'next/link';
import Image from 'next/image';
import type { Manga } from '@/lib/definitions';
import { getImageById } from '@/lib/data';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Badge } from './ui/badge';
import { Layers } from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';

interface RecommendedMangaCardProps {
  manga: Manga;
}

export function RecommendedMangaCard({ manga }: RecommendedMangaCardProps) {
  const image = getImageById(manga.coverImageId);
  
  const chapters = manga.chapters || [];
  
  const mostRecentChapterDate = chapters.length > 0
    ? chapters.reduce((latest, chapter) => {
        const chapterDate = chapter.releaseDate ? parseISO(chapter.releaseDate) : new Date(0);
        return chapterDate > latest ? chapterDate : latest;
      }, new Date(0))
    : new Date(0);

  const isNewEpisode = chapters.length > 0 && differenceInDays(new Date(), mostRecentChapterDate) <= 7;
  const isNewTitle = !isNewEpisode && manga.uploadDate && differenceInDays(new Date(), parseISO(manga.uploadDate)) <= 30;

  return (
    <Link href={`/manga/${manga.id}`} className="group">
      <div className="overflow-hidden rounded-md relative">
        <AspectRatio ratio={3 / 4} className="bg-muted">
            {image && (
                <Image
                    src={image.imageUrl}
                    alt={`Cover for ${manga.title}`}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                    data-ai-hint={image.imageHint}
                />
            )}
            {isNewTitle && (
                 <Badge className="absolute top-2 left-2 bg-primary text-primary-foreground">
                    NEW
                </Badge>
            )}
            {isNewEpisode && (
                 <Badge className="absolute top-2 left-2 bg-destructive text-destructive-foreground">
                    NEW EPISODE
                </Badge>
            )}
        </AspectRatio>
      </div>
      <div className="pt-2">
        <h3 className="font-semibold text-sm truncate text-foreground group-hover:text-primary" title={manga.title}>{manga.title}</h3>
        <div className="flex items-center gap-2 mt-1">
            {manga.genres.slice(0,1).map(g => <Badge key={g} variant="secondary" className="text-xs">{g}</Badge>)}
        </div>
      </div>
    </Link>
  );
}
