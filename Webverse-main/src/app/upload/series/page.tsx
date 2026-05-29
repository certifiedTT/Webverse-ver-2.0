
'use client'

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { 
    UploadCloud, 
    BookPlus, 
    Plus, 
    Library, 
    X, 
    Loader2,
    Users,
    Search,
    Type,
    FileText,
    ShieldCheck,
    Settings,
    Lock,
    Unlock,
    Gem,
    Play
} from "lucide-react"
import { useUser, useDoc, useFirestore, useMemoFirebase, useCollection, addDocumentNonBlocking, uploadFileAndGetURL, updateDocumentNonBlocking } from "@/firebase"
import { doc, collection, query, orderBy, where, or, getDocs, writeBatch } from "firebase/firestore"
import type { UserProfile, Manga, MangaStatus, Collaborator, CollaboratorRole, SeriesType, Chapter, AccessTier } from "@/lib/definitions"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { GENRES, MANGA_STATUSES } from "@/lib/data"
import Image from "next/image"
import { getUserProfileByUsername } from "@/ai/flows/get-user-profile-by-username"
import { TimeAgo } from "@/components/time-ago"
import { MonetizationSettingsDialog } from "@/components/monetization/monetization-settings-dialog"
import { calculateTargetTiers } from "@/lib/monetization-utils"

const CreatorUploadForm = ({ user, userProfile, onCancel }: { user: any, userProfile: UserProfile, onCancel: () => void }) => {
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [status, setStatus] = useState<MangaStatus>('Ongoing');
    const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [selectedRole, setSelectedRole] = useState<CollaboratorRole>('Artist');
    
    const [seriesType, setSeriesType] = useState<SeriesType>('comic');
    const canChangeType = userProfile.creatorType === 'Studio';

    useEffect(() => {
        if (userProfile.creatorType === 'Novel Writer') { setSeriesType('novel'); } else { setSeriesType('comic'); }
    }, [userProfile.creatorType]);

    const [formData, setFormData] = useState({ title: '', description: '', coverFile: null as File | null });

    useEffect(() => {
        if (formData.coverFile) {
            const url = URL.createObjectURL(formData.coverFile);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
        setPreviewUrl(null);
    }, [formData.coverFile]);

    const toggleGenre = (genre: string) => {
        setSelectedGenres(prev => prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]);
    };

    const handleAddCollaborator = async () => {
        const username = searchQuery.trim().replace('@', '');
        if (!username || !userProfile) return;
        if (username === userProfile.username) { toast({ variant: 'destructive', title: "Invalid Collaborator" }); return; }
        if (collaborators.some(c => c.username === username)) { toast({ variant: 'destructive', title: "Already Added" }); return; }
        setIsSearching(true);
        try {
            const profile = await getUserProfileByUsername({ username });
            if (profile?.isCreator) {
                setCollaborators([...collaborators, { userId: profile.id, username: profile.username, role: selectedRole }]);
                setSearchQuery('');
            } else {
                toast({ variant: 'destructive', title: "Not found or not a creator" });
            }
        } catch (e) { toast({ variant: 'destructive', title: "Search failed" }); } finally { setIsSearching(false); }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !formData.title || !formData.description || !formData.coverFile || selectedGenres.length === 0) return;
        setIsSubmitting(true);
        try {
            const coverUrl = await uploadFileAndGetURL(`manga_covers/${user.uid}/${Date.now()}_${formData.coverFile.name}`, formData.coverFile, (p) => setUploadProgress(p));
            const newManga: Partial<Manga> = {
                title: formData.title, description: formData.description,
                author: userProfile.username, authorId: user.uid, genres: selectedGenres,
                coverImageUrl: coverUrl, status: status, isCompleted: status === 'Completed',
                viewCount: 0, likeCount: 0, uploadDate: new Date().toISOString(), lastUpdated: new Date().toISOString(),
                collaborators: collaborators, collaboratorIds: collaborators.map(c => c.userId),
                seriesType: seriesType, isHidden: false, isFeatured: false,
                monetizationConfig: { adSystemEnabled: true, unlockIntervalDays: 7, isMonetizationActive: true }
            };
            await addDocumentNonBlocking(collection(firestore, 'mangas'), newManga);
            toast({ title: "Series Created!" });
            onCancel();
        } catch (error) { setIsSubmitting(false); }
    }

    return (
        <form className="space-y-8 animate-in zoom-in-95" onSubmit={handleSubmit}>
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black">Create Series</h2>
                <Button variant="ghost" size="sm" type="button" onClick={onCancel}>Cancel</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div className="space-y-2">
                        <Label className="font-bold">Series Type</Label>
                        <Select value={seriesType} onValueChange={(v: SeriesType) => setSeriesType(v)} disabled={!canChangeType}>
                            <SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="comic">Comic</SelectItem><SelectItem value="novel">Novel</SelectItem></SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2"><Label className="font-bold">Title</Label><Input placeholder="Series Title" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="font-bold">Description</Label><Textarea placeholder="Synopsis..." required className="min-h-[120px]" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
                </div>
                <div className="space-y-2">
                    <Label className="font-bold">Cover Art</Label>
                    <div className="relative border-2 border-dashed rounded-2xl aspect-[3/4] flex flex-col items-center justify-center bg-muted/10 overflow-hidden cursor-pointer">
                        {previewUrl ? <Image src={previewUrl} alt="" fill className="object-cover" unoptimized /> : <UploadCloud className="w-12 h-12" />}
                        <input type="file" className="absolute inset-0 opacity-0" accept="image/*" onChange={e => setFormData({...formData, coverFile: e.target.files?.[0] || null})} />
                    </div>
                </div>
            </div>
            {isSubmitting && <Progress value={uploadProgress} className="h-2" />}
            <Button type="submit" className="w-full h-12 text-lg font-bold rounded-xl" disabled={isSubmitting}>Publish Series</Button>
        </form>
    )
}

const ChapterUploadForm = ({ user, manga, onCancel }: { user: any, manga: Manga, onCancel: () => void }) => {
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [pageFiles, setPageFiles] = useState<File[]>([]);
    const [novelText, setNovelText] = useState('');
    const [title, setTitle] = useState('');
    const [chapterNumber, setChapterNumber] = useState<string>('');

    const isNovel = manga.seriesType === 'novel';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || chapterNumber === '') return;
        setIsSubmitting(true);
        try {
            const uploadedUrls: string[] = [];
            if (!isNovel) {
                for (let i = 0; i < pageFiles.length; i++) {
                    const url = await uploadFileAndGetURL(`manga_pages/${user.uid}/${manga.id}/${Date.now()}_p${i}`, pageFiles[i], (p) => {
                        setUploadProgress(((i / pageFiles.length) * 100) + (p / pageFiles.length));
                    });
                    uploadedUrls.push(url);
                }
            }

            // 1. Get all current chapters to calculate new tiers
            const chaptersSnap = await getDocs(collection(firestore, 'mangas', manga.id, 'chapters'));
            const currentChapters = chaptersSnap.docs.map(d => ({ ...d.data(), id: d.id } as Chapter));
            
            // 2. Create the new chapter
            const newChapterRef = doc(collection(firestore, 'mangas', manga.id, 'chapters'));
            const newChapter: Partial<Chapter> = {
                id: newChapterRef.id, title, chapterNumber: Number(chapterNumber),
                pageImageUrls: isNovel ? [] : uploadedUrls, viewCount: 0, likeCount: 0,
                commentCount: 0, likedBy: [], releaseDate: new Date().toISOString(),
                accessTier: 3, tierUpdatedAt: new Date().toISOString(), content: isNovel ? novelText : null 
            };

            // 3. Re-calculate tiers for the entire catalog
            const allChaptersPlusNew = [...currentChapters, newChapter as Chapter];
            const targetTiers = calculateTargetTiers(allChaptersPlusNew);

            // 4. Batch update all chapters
            const batch = writeBatch(firestore);
            batch.set(newChapterRef, newChapter);
            
            allChaptersPlusNew.forEach(ch => {
                const tier = targetTiers[ch.id];
                if (tier && tier !== ch.accessTier) {
                    batch.update(doc(firestore, 'mangas', manga.id, 'chapters', ch.id), {
                        accessTier: tier,
                        tierUpdatedAt: new Date().toISOString()
                    });
                }
            });

            batch.update(doc(firestore, 'mangas', manga.id), { lastUpdated: new Date().toISOString() });
            await batch.commit();
            
            toast({ title: "Episode Published!", description: "Access tiers re-balanced across catalog." });
            onCancel();
        } catch (error) { setIsSubmitting(false); }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-right-4">
            <div className="flex items-center justify-between">
                <div><h2 className="text-2xl font-black">New Episode</h2><p className="text-sm text-muted-foreground">{manga.title}</p></div>
                <Button variant="ghost" onClick={onCancel}>Back</Button>
            </div>
            <div className="grid grid-cols-4 gap-4">
                <div className="col-span-1 space-y-2"><Label>#</Label><Input type="number" value={chapterNumber} onChange={e => setChapterNumber(e.target.value)} required /></div>
                <div className="col-span-3 space-y-2"><Label>Title</Label><Input placeholder="Chapter Title" value={title} onChange={e => setTitle(e.target.value)} required /></div>
            </div>
            {isNovel ? (
                <Textarea placeholder="Write story..." className="min-h-[400px] p-8" value={novelText} onChange={e => setNovelText(e.target.value)} required />
            ) : (
                <div className="p-10 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center bg-muted/10 relative hover:border-primary transition-all">
                    <BookPlus className="w-12 h-12 mb-2" />
                    <p className="font-bold">Select Pages ({pageFiles.length})</p>
                    <input type="file" multiple className="absolute inset-0 opacity-0" onChange={e => setPageFiles(Array.from(e.target.files || []))} />
                </div>
            )}
            <Button type="submit" className="w-full h-14 text-lg font-black rounded-2xl shadow-xl" disabled={isSubmitting}>Publish Now</Button>
        </form>
    )
}

const SeriesListItem = ({ manga, onAddChapter, onManageMonetization }: { manga: Manga, onAddChapter: (m: Manga) => void, onManageMonetization: (m: Manga) => void }) => (
    <Card className="overflow-hidden bg-background border shadow-sm rounded-2xl">
        <div className="flex flex-col md:flex-row">
            <div className="relative w-full md:w-32 h-40 md:h-auto bg-muted">
                {manga.coverImageUrl && <Image src={manga.coverImageUrl} alt="" fill className="object-cover" unoptimized />}
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between">
                <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                             <Badge variant="secondary" className="text-[8px] font-black uppercase">{manga.seriesType}</Badge>
                             <h3 className="font-headline font-bold text-lg">{manga.title}</h3>
                        </div>
                        <div className="flex gap-4">
                            <Badge variant="outline" className={cn("text-[8px] font-black gap-1", manga.monetizationConfig?.isMonetizationActive ? "text-green-500" : "text-muted-foreground")}>
                                <ShieldCheck className="w-2.5 h-2.5" />
                                {manga.monetizationConfig?.isMonetizationActive ? "MONETIZATION ACTIVE" : "MONETIZATION OFF"}
                            </Badge>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={() => onManageMonetization(manga)} variant="outline" size="sm" className="rounded-xl h-9 font-black text-xs gap-2">
                            <Settings className="w-3.5 h-3.5" /> Monetization
                        </Button>
                        <Button onClick={() => onAddChapter(manga)} size="sm" className="rounded-xl h-9 px-4 gap-2 font-black text-xs bg-green-600 hover:bg-green-700">
                            <Plus className="w-4 h-4" /> New Episode
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    </Card>
);

export default function CreatorSeriesPage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const [view, setView] = useState<'list' | 'add-series' | 'add-chapter'>('list');
    const [activeManga, setActiveManga] = useState<Manga | null>(null);
    const [isMonetizationOpen, setIsMonetizationOpen] = useState(false);

    const userProfileRef = useMemoFirebase(() => user?.uid ? doc(firestore, 'user_profiles', user.uid) : null, [firestore, user?.uid]);
    const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

    const seriesQuery = useMemoFirebase(() => {
        if (!user?.uid || !userProfile) return null;
        const creatorId = userProfile.studioOwnerId || user.uid;
        return query(collection(firestore, 'mangas'), or(where('authorId', '==', creatorId), where('collaboratorIds', 'array-contains', user.uid)), orderBy('lastUpdated', 'desc'));
    }, [firestore, user?.uid, userProfile?.studioOwnerId]);
    const { data: userManagedSeries, isLoading } = useCollection<Manga>(seriesQuery);

    if (view === 'add-series') return <CreatorUploadForm user={user} userProfile={userProfile!} onCancel={() => setView('list')} />;
    if (view === 'add-chapter' && activeManga) return <ChapterUploadForm user={user} manga={activeManga} onCancel={() => setView('list')} />;

    return (
        <div className="space-y-10 animate-in fade-in">
            <div className="flex justify-between items-center">
                <h1 className="font-headline text-3xl font-black tracking-tight">Catalog</h1>
                {!userProfile?.studioOwnerId && <Button onClick={() => setView('add-series')} className="rounded-2xl h-14 px-8 font-black gap-2 shadow-xl shadow-primary/20"><BookPlus className="w-5 h-5" /> Start New Series</Button>}
            </div>

            {isLoading ? <Skeleton className="h-40 w-full rounded-3xl" /> : 
            userManagedSeries?.map(m => (
                <SeriesListItem key={m.id} manga={m} onAddChapter={(m) => { setActiveManga(m); setView('add-chapter'); }} onManageMonetization={(m) => { setActiveManga(m); setIsMonetizationOpen(true); }} />
            ))}
            
            {activeManga && (
                <MonetizationSettingsDialog 
                    isOpen={isMonetizationOpen} 
                    onOpenChange={setIsMonetizationOpen} 
                    manga={activeManga} 
                />
            )}
        </div>
    );
}
