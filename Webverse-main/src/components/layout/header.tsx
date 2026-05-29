
'use client';

import Link from 'next/link';
import { Mail, Search, ChevronDown, Clock, CircleUser, Sparkles, Settings, LogOut, Upload, ShieldCheck, Crown, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from '../ui/skeleton';
import { useNotifications } from '@/firebase/firestore/use-notifications';
import { Badge } from '../ui/badge';
import type { UserProfile } from '@/lib/definitions';
import { doc } from 'firebase/firestore';
import { Input } from '../ui/input';
import { useState } from 'react';

const navItems = [
  { href: '/', label: 'Home' },
  { href: '/discover', label: 'Comics' },
  { href: '/discover?type=novel', label: 'Novels' },
  { href: '/community', label: 'Community' },
];

export function Header() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { unreadCount } = useNotifications(user?.uid);
  const [searchQuery, setSearchQuery] = useState('');

  const userProfileRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, 'user_profiles', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const handleSignOut = () => {
    if (auth) {
      auth.signOut();
      router.push('/');
    }
  }

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
        router.push(`/discover?tab=explore&q=${encodeURIComponent(searchQuery.trim())}`);
        setSearchQuery('');
    }
  }
  
  const profilePic = userProfile?.profilePicture || user?.photoURL;

  const isMasterAdmin = user?.uid === 'gVnOkt0KqcYQeok1m35W68KOgXE3';
  const isCreator = !!userProfile?.isCreator;
  const isStaff = !!(userProfile?.isAdmin || isMasterAdmin);

  return (
    <header className="fixed top-0 z-50 w-full bg-background/80 backdrop-blur-md border-b border-border/40 h-16 print:hidden">
      <div className="container flex h-full max-w-screen-xl items-center justify-between px-4">
        
        {/* Left Side: Logo + Nav */}
        <div className="flex items-center gap-6 lg:gap-10">
            <Link href="/" className="flex items-center transition-transform hover:scale-105 active:scale-95 shrink-0">
                <span className="font-headline font-black text-2xl tracking-tighter italic text-primary">
                    webverse
                </span>
            </Link>
            
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const itemPath = item.href.split('?')[0];
                const itemType = new URLSearchParams(item.href.split('?')[1] || '').get('type');
                const currentType = searchParams.get('type');
                
                const isActive = pathname === itemPath && (
                    itemType === currentType || 
                    (!itemType && !currentType)
                );

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "relative text-sm font-bold px-3 py-2 transition-colors",
                      isActive 
                        ? "text-primary after:absolute after:bottom-[-18px] after:left-0 after:right-0 after:h-[3px] after:bg-primary" 
                        : "text-muted-foreground/60 hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-1 text-sm font-bold px-3 py-2 text-muted-foreground/60 hover:text-foreground transition-colors outline-none">
                        More <ChevronDown className="w-3.5 h-3.5 opacity-50" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 mt-2 rounded-xl shadow-xl">
                    <DropdownMenuItem asChild><Link href="/library" className="cursor-pointer">My Library</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="/discover?sort=trending" className="cursor-pointer">Trending Now</Link></DropdownMenuItem>
                    {!isCreator && !isStaff && (
                        <DropdownMenuItem asChild><Link href="/account/apply" className="cursor-pointer">Become a Creator</Link></DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild><Link href="/subscribe" className="cursor-pointer">Go Premium</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="/merch" className="cursor-pointer">Merch Shop</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link href="/help" className="cursor-pointer">Help Center</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center gap-2 lg:gap-4">
           <div className="w-[180px] hidden md:block mr-2">
                <div className="relative group">
                    <Input 
                        placeholder="Search" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearch}
                        className="w-full bg-muted/40 border-none rounded-lg h-9 pl-3 pr-10 focus-visible:ring-1 focus-visible:ring-primary/20 text-sm placeholder:text-muted-foreground/50"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60 pointer-events-none" />
                </div>
            </div>

           {isUserLoading || (user && isProfileLoading) ? (
              <Skeleton className="h-8 w-32 rounded-full" />
           ) : user ? (
              <>
                <Button variant="ghost" size="icon" asChild className="hidden md:flex text-foreground hover:bg-muted/50 rounded-full h-10 w-10">
                  <Link href="/library">
                    <Clock className="w-5 h-5" />
                    <span className="sr-only">Library</span>
                  </Link>
                </Button>

                <Button variant="ghost" size="icon" asChild className="hidden md:flex relative text-foreground hover:bg-muted/50 rounded-full h-10 w-10">
                  <Link href="/inbox">
                    <Mail className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <Badge variant="destructive" className="absolute -top-1 -right-1 h-4.5 min-w-[18px] justify-center rounded-full px-1 text-[10px] border-2 border-background">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </Badge>
                    )}
                  </Link>
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-10 w-10 rounded-full overflow-hidden p-0 hover:bg-muted/50 transition-all outline-none">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profilePic || undefined} alt={userProfile?.username || ""} referrerPolicy="no-referrer" className="object-cover" />
                        <AvatarFallback className="bg-muted text-muted-foreground text-xs font-bold">
                            {(userProfile?.username || user.displayName || user.email || "?").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-80 p-4 overflow-hidden border-border/40 bg-card shadow-2xl rounded-[24px] mt-2" align="end">
                    <div className="flex items-center gap-3 mb-6">
                        <Avatar className="h-12 w-12 border-2 border-primary/10 shadow-md">
                            <AvatarImage src={profilePic || undefined} alt={userProfile?.username || ""} referrerPolicy="no-referrer" className="object-cover" />
                            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">
                                {(userProfile?.username || user.displayName || user.email || "?").charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col overflow-hidden">
                            <p className="font-bold text-base text-foreground truncate leading-tight flex items-center gap-1.5">
                                {userProfile?.username || user.displayName || "User"}
                                {isMasterAdmin && <Crown className="w-3.5 h-3.5 text-primary" />}
                            </p>
                            <p className="text-xs text-muted-foreground truncate font-medium">
                                {user.email}
                            </p>
                        </div>
                    </div>

                    <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-primary via-blue-500 to-indigo-500 mb-6 group cursor-pointer transition-transform hover:scale-[1.02]">
                        <Link href="/subscribe" className="block bg-card rounded-[15px] p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-3 h-3 text-primary fill-current" />
                                <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Premium</span>
                            </div>
                            <h3 className="text-xl font-black text-foreground mb-1">WebVerse<span className="text-primary ml-1">+</span></h3>
                            <div className="flex items-center text-sm font-bold text-primary hover:text-primary/80 transition-colors">
                                Get Started <ChevronDown className="w-4 h-4 ml-1 -rotate-90" />
                            </div>
                        </Link>
                    </div>

                    <div className="space-y-1 mb-4">
                        <DropdownMenuItem asChild className="p-2 rounded-xl cursor-pointer focus:bg-primary/5 transition-all outline-none group">
                            <Link href="/account/profile" className="flex items-center gap-3 w-full">
                                <div className="p-2 bg-primary/10 rounded-xl group-focus:bg-primary/20 transition-colors">
                                    <CircleUser className="w-5 h-5 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-foreground leading-none">Profile</p>
                                </div>
                                <ChevronDown className="w-4 h-4 text-muted-foreground/30 -rotate-90" />
                            </Link>
                        </DropdownMenuItem>

                        {isCreator && (
                            <DropdownMenuItem asChild className="p-2 rounded-xl cursor-pointer focus:bg-primary/5 transition-all outline-none group">
                                <Link href="/upload" className="flex items-center gap-3 w-full">
                                    <div className="p-2 bg-primary/10 rounded-xl group-focus:bg-primary/20 transition-colors">
                                        <Upload className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-foreground leading-none">Creator Studio</p>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-muted-foreground/30 -rotate-90" />
                                </Link>
                            </DropdownMenuItem>
                        )}

                        {isStaff && (
                            <DropdownMenuItem asChild className="p-2 rounded-xl cursor-pointer focus:bg-primary/5 transition-all outline-none group">
                                <Link href="/admin" className="flex items-center gap-3 w-full">
                                    <div className="p-2 bg-primary/10 rounded-xl group-focus:bg-primary/20 transition-colors">
                                        {isMasterAdmin ? <Crown className="w-5 h-5 text-primary" /> : <ShieldCheck className="w-5 h-5 text-primary" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-foreground leading-none">{isMasterAdmin ? 'Command Center' : 'Admin Hub'}</p>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-muted-foreground/30 -rotate-90" />
                                </Link>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuItem asChild className="p-2 rounded-xl cursor-pointer focus:bg-primary/5 transition-all outline-none group">
                            <Link href="/library" className="flex items-center gap-3 w-full">
                                <div className="p-2 bg-primary/10 rounded-xl group-focus:bg-primary/20 transition-colors">
                                    <Clock className="w-5 h-5 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-foreground leading-none">History</p>
                                </div>
                                <ChevronDown className="w-4 h-4 text-muted-foreground/30 -rotate-90" />
                            </Link>
                        </DropdownMenuItem>

                        <DropdownMenuItem asChild className="p-2 rounded-xl focus:bg-primary/5 outline-none cursor-pointer">
                            <Link href="/account/settings" className="flex items-center gap-3 w-full">
                                <div className="p-2 bg-primary/10 rounded-xl">
                                    <Settings className="w-5 h-5 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-foreground leading-none">Settings</p>
                                </div>
                            </Link>
                        </DropdownMenuItem>
                    </div>

                    <div className="pt-2 border-t border-border/40">
                        <Button 
                            variant="ghost" 
                            onClick={handleSignOut}
                            className="w-full h-12 rounded-xl bg-muted/50 hover:bg-destructive/10 hover:text-destructive text-foreground font-bold gap-2 mt-2"
                        >
                            <LogOut className="w-4 h-4" />
                            Sign out
                        </Button>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
           ) : (
             <Button asChild variant="ghost" className="text-sm font-bold hover:bg-muted/50 rounded-full px-4">
                <Link href="/signin">Login</Link>
             </Button>
           )}

            {isCreator && (
                <Button asChild className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-5 h-9 hidden md:flex transition-all">
                    <Link href="/upload">Publish</Link>
                </Button>
            )}
        </div>
      </div>
    </header>
  );
}
