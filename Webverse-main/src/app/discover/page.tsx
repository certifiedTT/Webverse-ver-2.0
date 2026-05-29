
'use client';

import { MangaCard } from '@/components/manga-card';
import { GENRES, MANGA_STATUSES } from '@/lib/data';
import { Search, Wind, SlidersHorizontal, CalendarDays, Compass, BookOpen, Layers } from 'lucide-react';
import { useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Manga, SeriesType } from '@/lib/definitions';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useEffect, useState, Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const GENRE_FILTERS = [
    { label: 'Daily', value: 'daily' },
    { label: 'All Comics', value: 'all' },
    { label: 'Romance Fantasy', value: 'Romance Fantasy' },
    { label: 'Romance', value: 'Romance' },
    { label: 'Action Fantasy', value: 'Action Fantasy' },
    { label: 'Action', value: 'Action' },
    { label: 'Drama', value: 'Drama' },
    { label: 'Thriller-Horror', value: 'Thriller-Horror' },
    { label: 'BL', value: 'BL' },
];

const MangaGridSkeleton = () => (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-3 gap-y-6 justify-center">
        {[...Array(16)].map((_, i) => (
            <div key={i} className="space-y-2">
                <Skeleton className="aspect-[2/3] w-full rounded-xl" />
                <Skeleton className="h-3 w-3/4" />
            </div>
        ))}
    </div>
);

function DiscoverContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'explore';
  const initialQuery = searchParams.get('q') || '';
  const initialType = searchParams.get('type') as SeriesType || 'comic';
  
  const firestore = useFirestore();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [genreFilter, setGenreFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('viewCount');
  const [activeDailyGenre, setActiveDailyGenre] = useState('daily');
  const [seriesType, setSeriesType] = useState<SeriesType>(initialType);

  // Sync search input with URL param if it changes
  useEffect(() => {
    if (initialQuery !== searchQuery) {
        setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    if (initialType !== seriesType) {
        setSeriesType(initialType);
    }
  }, [initialType]);

  // Query for the filterable "Explore" view
  const exploreQuery = useMemoFirebase(() => {
    // Only show non-hidden series to the general public
    let q = query(
        collection(firestore, 'mangas'), 
        where('isHidden', '==', false),
        where('seriesType', '==', seriesType)
    );
    
    if (genreFilter !== 'all') {
        q = query(q, where('genres', 'array-contains', genreFilter));
    }
    if (statusFilter !== 'all') {
        q = query(q, where('status', '==', statusFilter));
    }
    let queryLimit = 50;
    if (sortOrder === 'viewCount' || sortOrder === 'trending') {
        q = query(q, orderBy('viewCount', 'desc'));
    } else if (sortOrder === 'uploadDate') {
        q = query(q, orderBy('uploadDate', 'desc'));
    }
    return query(q, limit(queryLimit));
  }, [firestore, genreFilter, statusFilter, sortOrder, seriesType]);

  // Query for the centered "Daily" view
  const dailyQuery = useMemoFirebase(() => {
    let q = query(
      collection(firestore, 'mangas'), 
      where('isHidden', '==', false),
      where('seriesType', '==', 'comic'), // Daily schedules are primarily for comics
      orderBy('viewCount', 'desc'), 
      limit(24)
    );
    if (activeDailyGenre !== 'daily' && activeDailyGenre !== 'all') {
        q = query(q, where('genres', 'array-contains', activeDailyGenre));
    }
    return q;
  }, [firestore, activeDailyGenre]);

  const { data: exploreManga, isLoading: isLoadingExplore } = useCollection<Manga>(exploreQuery);
  const { data: dailyManga, isLoading: isLoadingDaily } = useCollection<Manga>(dailyQuery);
  
  const [filteredExploreManga, setFilteredExploreManga] = useState<Manga[]>([]);
  const [filteredDailyManga, setFilteredDailyManga] = useState<Manga[]>([]);

  useEffect(() => {
    const filter = (list: Manga[] | null) => {
        if (!list) return [];
        if (!searchQuery) return list;
        return list.filter(manga => 
            manga.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            manga.author.toLowerCase().includes(searchQuery.toLowerCase())
        );
    };
    setFilteredExploreManga(filter(exploreManga));
    setFilteredDailyManga(filter(dailyManga));
  }, [searchQuery, exploreManga, dailyManga]);

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 max-w-screen-xl">
      <header className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12">
        <div>
            <h1 className="font-headline text-4xl md:text-6xl font-black tracking-tight text-primary flex items-center gap-4">
                {seriesType === 'comic' ? 'Comics' : 'Novels'}
                {seriesType === 'novel' ? <BookOpen className="w-8 h-8 md:w-12 md:h-12" /> : <Layers className="w-8 h-8 md:w-12 md:h-12" />}
            </h1>
            <p className="text-lg text-muted-foreground font-medium mt-2">
                {seriesType === 'comic' ? 'Discover your next favorite visual journey.' : 'Lose yourself in the ultimate prose collection.'}
            </p>
        </div>
        
        <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                type="search"
                placeholder={`Search ${seriesType}s...`}
                className="pl-10 h-12 rounded-2xl bg-muted/40 border-none focus-visible:ring-2 focus-visible:ring-primary/20 shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
        </div>
      </header>

      <Tabs defaultValue={initialTab} className="space-y-10">
        <TabsList className="w-full justify-start h-auto p-0 bg-transparent gap-8 border-b rounded-none mb-4">
            <TabsTrigger 
                value="explore" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-4 text-lg font-bold text-muted-foreground data-[state=active]:text-foreground"
            >
                <Compass className="w-5 h-5 mr-2" />
                Explore
            </TabsTrigger>
            <TabsTrigger 
                value="daily" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-4 text-lg font-bold text-muted-foreground data-[state=active]:text-foreground"
            >
                <CalendarDays className="w-5 h-5 mr-2" />
                Schedule
            </TabsTrigger>
        </TabsList>

        <TabsContent value="explore" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-muted/20 p-4 rounded-2xl border border-border/40">
                <div className="flex gap-2 flex-wrap items-center w-full md:w-auto">
                    <div className="flex items-center gap-2 mr-2 text-muted-foreground">
                        <SlidersHorizontal className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Filters</span>
                    </div>
                    <Select value={seriesType} onValueChange={(v: SeriesType) => setSeriesType(v)}>
                        <SelectTrigger className="w-full md:w-[160px] h-10 rounded-xl bg-background border-none shadow-sm text-sm">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="comic">Visual Comics</SelectItem>
                            <SelectItem value="novel">Prose Novels</SelectItem>
                        </SelectContent>
                    </Select>
                    <Select value={genreFilter} onValueChange={setGenreFilter}>
                        <SelectTrigger className="w-full md:w-[160px] h-10 rounded-xl bg-background border-none shadow-sm text-sm">
                            <SelectValue placeholder="All Genres" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Genres</SelectItem>
                            {GENRES.sort().map(genre => (
                                <SelectItem key={genre} value={genre}>{genre}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-full md:w-[160px] h-10 rounded-xl bg-background border-none shadow-sm text-sm">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            {MANGA_STATUSES.map(status => (
                                <SelectItem key={status} value={status}>{status}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto md:justify-end border-t md:border-t-0 pt-3 md:pt-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground whitespace-nowrap">Sort by</span>
                    <Select value={sortOrder} onValueChange={setSortOrder}>
                        <SelectTrigger className="flex-1 md:w-[160px] h-10 rounded-xl bg-background border-none shadow-sm text-sm">
                            <SelectValue placeholder="Sort By" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="viewCount">Popularity</SelectItem>
                            <SelectItem value="uploadDate">Latest Upload</SelectItem>
                            <SelectItem value="trending">Trending Now</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <section className="min-h-[40vh] pb-20">
                {isLoadingExplore ? (
                    <MangaGridSkeleton />
                ) : filteredExploreManga.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-3 gap-y-6">
                        {filteredExploreManga.map((manga) => (
                            <MangaCard key={manga.id} manga={manga} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 border-2 border-dashed rounded-3xl bg-muted/5">
                        <Wind className="mx-auto w-12 h-12 text-muted-foreground/30 mb-4" />
                        <h3 className="text-xl font-bold">No results found</h3>
                        <p className="mt-2 text-muted-foreground">Try broadening your search or adjusting filters.</p>
                    </div>
                )}
            </section>
        </TabsContent>

        <TabsContent value="daily" className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <section className="overflow-x-auto no-scrollbar py-2">
                <div className="flex items-center justify-center gap-3">
                    {GENRE_FILTERS.map((genre) => (
                        <button
                            key={genre.label}
                            onClick={() => setActiveDailyGenre(genre.value)}
                            className={cn(
                                "px-6 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all border shadow-sm",
                                activeDailyGenre === genre.value 
                                    ? "bg-primary text-primary-foreground border-primary shadow-primary/20" 
                                    : "bg-card text-muted-foreground border-border hover:border-primary/50"
                            )}
                        >
                            {genre.label}
                        </button>
                    ))}
                </div>
            </section>

            <section className="min-h-[40vh] pb-20">
                {isLoadingDaily ? (
                    <MangaGridSkeleton />
                ) : filteredDailyManga.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-3 gap-y-6 justify-center">
                        {filteredDailyManga.map((manga) => (
                            <MangaCard key={manga.id} manga={manga} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 border-2 border-dashed rounded-3xl bg-muted/5">
                        <Wind className="mx-auto w-12 h-12 text-muted-foreground/30 mb-4" />
                        <h3 className="text-xl font-bold">No series found</h3>
                        <p className="mt-2 text-muted-foreground">Try broadening your search or selecting another genre.</p>
                    </div>
                )}
            </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function DiscoverPage() {
    return (
        <Suspense fallback={<div className="container mx-auto px-4 py-20 text-center"><Skeleton className="h-12 w-48 mx-auto mb-8" /><MangaGridSkeleton /></div>}>
            <DiscoverContent />
        </Suspense>
    );
}
