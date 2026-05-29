
'use client';

import { useUser, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { Manga } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { ChevronRight, Sparkles, TrendingUp, Play, Calendar, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { MangaCard } from '@/components/manga-card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { ContinueReading } from '@/components/continue-reading';
import Image from 'next/image';

export default function Home() {
  const { user } = useUser();
  const firestore = useFirestore();

  const trendingQuery = useMemoFirebase(() => 
    query(
      collection(firestore, 'mangas'), 
      where('isHidden', '==', false),
      where('seriesType', '==', 'comic'),
      orderBy('viewCount', 'desc'), 
      limit(10)
    ), 
    [firestore]
  );
  const { data: trendingMangas, isLoading: isTrendingLoading } = useCollection<Manga>(trendingQuery);

  const novelQuery = useMemoFirebase(() => 
    query(
      collection(firestore, 'mangas'), 
      where('isHidden', '==', false),
      where('seriesType', '==', 'novel'),
      orderBy('viewCount', 'desc'), 
      limit(10)
    ), 
    [firestore]
  );
  const { data: popularNovels, isLoading: areNovelsLoading } = useCollection<Manga>(novelQuery);

  return (
    <div className="bg-background min-h-screen pb-20">
      
      {/* DESKTOP VERSION */}
      <div className="hidden md:block">
        {/* Hero Section - Optimized with priority for Sub-20ms perceived LCP */}
        <section className="relative h-[500px] md:h-[600px] w-full overflow-hidden mb-12">
          <Image 
              src="https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=2070&auto=format&fit=crop"
              alt="WebVerse Hero"
              fill
              priority
              className="object-cover object-center"
              data-ai-hint="fantasy landscape"
              sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/80 to-transparent z-10" />
          <div className="container relative z-20 h-full flex flex-col justify-center px-4 max-w-screen-xl mx-auto">
              <div className="max-w-2xl space-y-6 text-white">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-widest">
                      <Sparkles className="w-3 h-3 text-yellow-400" />
                      Featured Original
                  </div>
                  <h1 className="font-headline text-5xl md:text-7xl font-black leading-tight drop-shadow-xl">
                      Dive into New <br/>Dimensions
                  </h1>
                  <p className="text-lg md:text-xl text-white/80 max-w-lg font-medium">
                      Experience the ultimate universe of stories. From heart-pounding action to epic web novels, find your next obsession.
                  </p>
                  <div className="flex gap-4 pt-4">
                      <Button asChild size="lg" className="h-14 px-8 rounded-2xl text-lg font-bold shadow-xl shadow-black/20 bg-white text-primary hover:bg-white/90 border-none">
                          <Link href="/discover">
                              <Play className="mr-2 w-5 h-5 fill-current" /> Start Reading
                          </Link>
                      </Button>
                      <Button variant="outline" size="lg" className="h-14 px-8 rounded-2xl text-lg font-bold border-white/20 bg-white/5 backdrop-blur-md text-white hover:bg-white/10">
                          View Details
                      </Button>
                  </div>
              </div>
          </div>
        </section>

        <div className="container mx-auto px-4 max-w-screen-xl space-y-20">
          {/* Continue Reading (User Specific) */}
          {user && <ContinueReading />}

          {/* Trending Section */}
          <section>
              <div className="flex justify-between items-end mb-8">
                  <div>
                      <h2 className="font-headline text-3xl md:text-4xl font-black flex items-center gap-3">
                          <TrendingUp className="text-primary w-8 h-8" />
                          Trending Comics
                      </h2>
                      <p className="text-muted-foreground font-medium mt-1">Top picks from the comic community.</p>
                  </div>
                  <Button variant="ghost" asChild className="font-bold text-primary group">
                      <Link href="/discover?tab=explore&sort=viewCount">
                          See All <ChevronRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                  </Button>
              </div>

              <Carousel opts={{ align: "start", slidesToScroll: 2 }} className="w-full">
                  <CarouselContent className="-ml-4">
                      {isTrendingLoading ? (
                          Array.from({ length: 6 }).map((_, i) => (
                              <CarouselItem key={i} className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6">
                                  <div className="aspect-[2/3] bg-muted animate-pulse rounded-2xl" />
                              </CarouselItem>
                          ))
                      ) : (
                          trendingMangas?.map((manga) => (
                              <CarouselItem key={manga.id} className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6">
                                  <MangaCard manga={manga} />
                              </CarouselItem>
                          ))
                      )}
                  </CarouselContent>
                  <CarouselPrevious className="hidden md:flex" />
                  <CarouselNext className="hidden md:flex" />
              </Carousel>
          </section>

          {/* Popular Novels Section */}
          <section>
              <div className="flex justify-between items-end mb-8">
                  <div>
                      <h2 className="font-headline text-3xl md:text-4xl font-black flex items-center gap-3">
                          <BookOpen className="text-primary w-8 h-8" />
                          Popular Novels
                      </h2>
                      <p className="text-muted-foreground font-medium mt-1">Bestselling text-based adventures.</p>
                  </div>
                  <Button variant="ghost" asChild className="font-bold text-primary group">
                      <Link href="/discover?type=novel">
                          See All <ChevronRight className="ml-1 w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                  </Button>
              </div>

              <Carousel opts={{ align: "start", slidesToScroll: 2 }} className="w-full">
                  <CarouselContent className="-ml-4">
                      {areNovelsLoading ? (
                          Array.from({ length: 6 }).map((_, i) => (
                              <CarouselItem key={i} className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6">
                                  <div className="aspect-[2/3] bg-muted animate-pulse rounded-2xl" />
                              </CarouselItem>
                          ))
                      ) : (
                          popularNovels?.map((manga) => (
                              <CarouselItem key={manga.id} className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 xl:basis-1/6">
                                  <MangaCard manga={manga} />
                              </CarouselItem>
                          ))
                      )}
                  </CarouselContent>
                  <CarouselPrevious className="hidden md:flex" />
                  <CarouselNext className="hidden md:flex" />
              </Carousel>
          </section>

          {/* Daily Shortcut */}
          <section className="bg-primary/5 rounded-[40px] p-8 md:p-16 border border-primary/10 text-center space-y-8">
              <div className="max-w-2xl mx-auto space-y-4">
                  <h2 className="font-headline text-4xl md:text-5xl font-black tracking-tight text-primary">Never Miss an Update</h2>
                  <p className="text-lg text-muted-foreground font-medium">Check the daily release schedules to keep up with your favorite creators.</p>
              </div>
              <Button asChild size="lg" className="h-16 px-12 rounded-full text-xl font-black shadow-2xl shadow-primary/20">
                  <Link href="/discover?tab=daily">View Daily Schedules</Link>
              </Button>
          </section>
        </div>
      </div>

      {/* MOBILE VERSION */}
      <div className="block md:hidden">
        {/* Simplified Mobile Hero */}
        <section className="px-4 pt-6 pb-8">
          <div className="bg-primary rounded-3xl p-6 text-white relative overflow-hidden shadow-lg shadow-primary/20">
            <div className="relative z-10 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-2.5 h-2.5 text-yellow-400" />
                Featured
              </div>
              <h1 className="font-headline text-3xl font-black leading-tight">Dive into New Dimensions</h1>
              <p className="text-xs text-white/70 font-medium leading-relaxed">Experience the ultimate universe of stories on the go.</p>
              <Button asChild size="sm" className="bg-white text-primary hover:bg-white/90 rounded-xl font-bold h-10 px-6">
                <Link href="/discover">Browse Now</Link>
              </Button>
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
          </div>
        </section>

        <div className="px-4 space-y-10">
          {/* Continue Reading (Personalized) */}
          {user && <ContinueReading />}

          {/* Trending Grid for Mobile */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-headline text-xl font-black text-primary">Trending Now</h2>
              <Link href="/discover?tab=explore&sort=viewCount" className="text-xs font-bold text-muted-foreground hover:text-primary">
                See All
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {isTrendingLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <div className="aspect-[2/3] bg-muted animate-pulse rounded-xl" />
                    <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                  </div>
                ))
              ) : (
                trendingMangas?.slice(0, 3).map((manga) => (
                  <MangaCard key={manga.id} manga={manga} />
                ))
              )}
            </div>
          </section>

          {/* Popular Novels on Mobile */}
          <section>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-primary" />
                    <h2 className="font-headline text-xl font-black text-primary uppercase">Popular Novels</h2>
                </div>
                <Link href="/discover?type=novel" className="text-xs font-bold text-muted-foreground hover:text-primary">
                    See All
                </Link>
            </div>
            <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
                <CarouselContent className="-ml-3">
                    {areNovelsLoading ? (
                         Array.from({ length: 3 }).map((_, i) => (
                            <CarouselItem key={i} className="pl-3 basis-1/3">
                                <div className="aspect-[2/3] bg-muted animate-pulse rounded-xl" />
                            </CarouselItem>
                        ))
                    ) : (
                        popularNovels?.slice(0, 6).map((manga) => (
                            <CarouselItem key={manga.id} className="pl-3 basis-1/3">
                                <MangaCard key={manga.id} manga={manga} />
                            </CarouselItem>
                        ))
                    )}
                </CarouselContent>
            </Carousel>
          </section>

          {/* Mobile Daily Shortcut */}
          <section className="bg-muted/30 rounded-3xl p-6 border border-border/40">
            <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-2xl">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg">Daily Schedule</h3>
                <p className="text-xs text-muted-foreground">Never miss an update.</p>
              </div>
              <Button asChild variant="ghost" size="icon" className="ml-auto text-primary">
                <Link href="/discover?tab=daily"><ChevronRight /></Link>
              </Button>
            </div>
          </section>
        </div>
      </div>

    </div>
  );
}
