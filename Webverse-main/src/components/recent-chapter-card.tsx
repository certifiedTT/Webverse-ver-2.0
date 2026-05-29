
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { getImageById } from '@/lib/data';
import type { Manga, Chapter } from '@/lib/definitions';

interface RecentChapterCardProps {
  manga: Manga;
  chapter: Chapter;
}

export function RecentChapterCard({ manga, chapter }: RecentChapterCardProps) {
  const image = getImageById(manga.coverImageId);

  return (
    <Link href={`/manga/${manga.id}/${chapter.id}`}>
      <Card className="overflow-hidden h-full transition-all hover:shadow-lg hover:-translate-y-1 group">
        <CardContent className="p-0 flex">
          <div className="w-1/3 flex-shrink-0">
             <AspectRatio ratio={3 / 4}>
                {image && (
                    <Image
                        src={image.imageUrl}
                        alt={`Cover for ${manga.title}`}
                        fill
                        className="object-cover"
                        data-ai-hint={image.imageHint}
                    />
                )}
             </AspectRatio>
          </div>
          <div className="p-4 flex flex-col justify-center w-2/3">
            <h3 className="font-headline font-semibold text-lg truncate group-hover:text-primary transition-colors" title={manga.title}>{manga.title}</h3>
            <p className="text-sm text-muted-foreground truncate">Chapter {chapter.chapterNumber}</p>
            <p className="text-sm text-muted-foreground truncate" title={chapter.title}>{chapter.title}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
