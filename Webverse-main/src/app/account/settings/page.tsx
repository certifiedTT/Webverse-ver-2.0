'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, LogOut, Mail, User, ShieldCheck, Palette, Languages, Bell, Settings, Lock, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth, useDoc, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import Link from "next/link";
import { doc } from "firebase/firestore";
import type { UserProfile } from "@/lib/definitions";
import { cn } from "@/lib/utils";

const AppleIcon = () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
        <path d="M19.39,14.73A5.43,5.43,0,0,1,16,11.45a5.18,5.18,0,0,1,1.1-3.33,5.77,5.77,0,0,0-4.1-1.89,5.16,5.16,0,0,0-4.52,2.94,5.4,5.4,0,0,0-2,4.28c0,3.33,2.33,5.16,4.67,5.16s2.51-.78,4-1a1.27,1.27,0,0,0,.68-1.22c0-.57-.42-.87-.87-.87s-.68.22-.88.33a3.52,3.52,0,0,1-2.85,1.2,3.31,3.31,0,0,1-3.22-3.41,3.42,3.42,0,0,1,2.15-3.21,1.5,1.5,0,0,0,.9-.83,3.08,3.08,0,0,1,2.83-1.84,3,3,0,0,1,2.78,1.6,1.4,1.4,0,0,0,1.15,.75.92.92,0,0,0,.76-.3,3.31,3.31,0,0,0-1.83-2.67A5.5,5.5,0,0,0,13.88,4a5.55,5.55,0,0,0-5.26,3.07,5.43,5.43,0,0,0-1.2,3.69C7.42,15,9.26,17.2,12,17.2c1.23,0,2.17-.4,3.22-1.12a.89.89,0,0,0,.51-1.16A4.14,4.14,0,0,0,19.39,14.73Zm-8-10.42a2.82,2.82,0,0,1,2.17-1.14c-.88,0-1.8.54-2.45,1.29a2.76,2.76,0,0,0-1.29,2.22,3.33,3.33,0,0,1,1.57-2.37Z" />
    </svg>
);

const GoogleIcon = () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path fill="currentColor" d="M21.35,11.1H12.18V13.83H18.69C18.36,17.64 15.19,19.27 12.19,19.27C8.36,19.27 5,16.25 5,12.5C5,8.75 8.36,5.73 12.19,5.73C15.19,5.73 17.5,6.72 18.25,7.74L20.24,5.73C18.33,3.77 15.48,2.77 12.19,2.77C6.86,2.77 3,7.36 3,12.5C3,17.64 6.86,22.23 12.19,22.23C17.52,22.23 21.7,18.34 21.7,12.72C21.7,11.96 21.54,11.53 21.35,11.1Z" />
    </svg>
);

const ProviderIcon = ({ providerId }: { providerId: string }) => {
    switch (providerId) {
        case 'google.com':
            return <GoogleIcon />;
        case 'apple.com':
            return <AppleIcon />;
        case 'password':
            return <Mail className="w-5 h-5 text-muted-foreground" />;
        default:
            return <User className="w-5 h-5 text-muted-foreground" />;
    }
}

const SettingsListItem = ({ icon, label, value, isLink, children, description, asChild, href }: { icon: React.ReactNode, label: string, value?: string, isLink?: boolean, children?: React.ReactNode, description?: string, asChild?: boolean, href?: string }) => {
    const content = (
        <div className="flex justify-between items-center py-4 w-full group cursor-pointer">
            <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/5 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    {icon}
                </div>
                <div>
                    <p className="font-medium group-hover:text-primary transition-colors">{label}</p>
                    {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                {value && <p className="text-sm text-muted-foreground">{value}</p>}
                {children}
                {isLink && <ChevronRight className="w-5 h-5 text-muted-foreground" />}
            </div>
        </div>
    );

    const Wrapper = asChild && href ? Link : 'div';
    const wrapperProps = asChild && href ? { href } : {};

    return <Wrapper {...wrapperProps}>{content}</Wrapper>;
};

const NavLink = ({ icon: Icon, label, href, active }: { icon: any, label: string, href: string, active?: boolean }) => (
    <Link href={href} className={cn(
        "flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-bold transition-all",
        active ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "text-muted-foreground hover:bg-muted hover:text-foreground"
    )}>
        <Icon className="w-4 h-4" />
        {label}
    </Link>
)

export default function SettingsPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const auth = useAuth();
    const [language, setLanguage] = useState(auth?.languageCode || 'en');

    const userProfileRef = useMemoFirebase(() => {
        if (!user) return null;
        return doc(firestore, 'user_profiles', user.uid);
    }, [firestore, user]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/signin');
        }
    }, [user, isUserLoading, router]);

    if (isUserLoading || isProfileLoading) {
        return <div className="container mx-auto max-w-2xl text-center py-20">Loading...</div>;
    }

    if (!user || !auth) {
        return null;
    }
    
    const handleSignOut = () => {
        auth.signOut();
        router.push('/signin');
    }

    const handleLanguageChange = (lang: string) => {
        auth.languageCode = lang;
        setLanguage(lang);
    }

    const hasPasswordProvider = user.providerData.some(p => p.providerId === 'password');

    return (
        <div className="bg-muted/30 min-h-screen">
            <div className="container mx-auto max-w-6xl py-8 md:py-12 px-4">
                
                {/* Desktop Sidebar + Main Content Layout */}
                <div className="flex flex-col md:flex-row gap-10">
                    
                    {/* LEFT COLUMN: Sidebar Navigation (Desktop Only) */}
                    <aside className="hidden md:block w-64 space-y-8 sticky top-24 h-fit">
                        <div>
                            <h1 className="font-headline text-3xl font-black mb-6 tracking-tight">Settings</h1>
                            <nav className="space-y-1">
                                <NavLink icon={User} label="Account" href="#account" active />
                                <NavLink icon={ShieldCheck} label="Security" href="#security" />
                                <NavLink icon={Bell} label="Preferences" href="#preferences" />
                                {userProfile?.isAdmin && <NavLink icon={Settings} label="Admin" href="/admin" />}
                            </nav>
                        </div>
                        
                        <div className="pt-8 border-t">
                            <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/5 font-bold" onClick={handleSignOut}>
                                <LogOut className="mr-3 w-4 h-4" /> Sign Out
                            </Button>
                        </div>
                    </aside>

                    {/* RIGHT COLUMN: Settings Sections */}
                    <div className="flex-1 space-y-8 md:space-y-12">
                        
                        {/* Mobile Header (Hidden on Desktop) */}
                        <header className="flex items-center justify-between py-4 bg-background rounded-t-xl px-6 border-b md:hidden">
                            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                                <ArrowLeft />
                            </Button>
                            <h1 className="text-xl font-bold">Settings</h1>
                            <div className="w-10"></div>
                        </header>

                        {/* Profile Summary Card */}
                        <section id="account">
                            <div className="bg-background rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 shadow-sm border border-border/40">
                                <Avatar className="w-20 h-20 md:w-24 md:h-24 ring-4 ring-primary/10">
                                    <AvatarImage src={userProfile?.profilePicture || user.photoURL || undefined} className="object-cover" />
                                    <AvatarFallback className="text-2xl font-black bg-primary/5 text-primary">
                                        {(userProfile?.username || user.displayName || user.email || "U").charAt(0).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="text-center md:text-left flex-1">
                                    <h2 className="text-2xl font-headline font-bold">{userProfile?.username || user.displayName || 'Anonymous User'}</h2>
                                    <p className="text-muted-foreground">{userProfile?.email || user.email || 'No email provided'}</p>
                                    <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-2">
                                        <Button size="sm" variant="outline" asChild className="rounded-full">
                                            <Link href="/account/profile">View Public Profile</Link>
                                        </Button>
                                        <Button size="sm" variant="secondary" className="rounded-full bg-primary/5 text-primary border-primary/10 hover:bg-primary hover:text-primary-foreground" asChild>
                                            <Link href="/subscribe">Go Premium</Link>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Account & Billing */}
                        <section>
                            <h2 className="text-sm font-black text-muted-foreground tracking-widest uppercase mb-4 px-2">Account Details</h2>
                            <div className="bg-background rounded-2xl shadow-sm border border-border/40 divide-y overflow-hidden">
                                <div className="px-6">
                                    <SettingsListItem asChild href="/account/profile" icon={<User className="w-5 h-5"/>} label="Personal Information" description="Update your username, bio, and social links" isLink />
                                </div>
                                <div className="px-6">
                                    <SettingsListItem asChild href="/subscribe" icon={<Smartphone className="w-5 h-5"/>} label="WebVerse Premium" description="Manage your current subscription and billing" isLink />
                                </div>
                            </div>
                        </section>
                        
                        {/* Security Section */}
                        <section id="security">
                            <h2 className="text-sm font-black text-muted-foreground tracking-widest uppercase mb-4 px-2">Security & Privacy</h2>
                            <div className="bg-background rounded-2xl shadow-sm border border-border/40 divide-y overflow-hidden">
                                <div className="px-6">
                                    <SettingsListItem 
                                        icon={<Mail className="w-5 h-5"/>}
                                        label="Change Email Address"
                                        isLink
                                        description="Update the email associated with your account"
                                    />
                                </div>
                                {hasPasswordProvider && (
                                    <div className="px-6">
                                        <SettingsListItem 
                                            icon={<Lock className="w-5 h-5"/>}
                                            label="Update Password"
                                            isLink
                                            description="Reset or change your account password"
                                        />
                                    </div>
                                )}
                                <div className="px-6 py-6">
                                    <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                                        <Smartphone className="w-4 h-4 text-muted-foreground" />
                                        Linked Accounts
                                    </h3>
                                    <div className="space-y-3">
                                        {user.providerData.map(profile => (
                                            <div key={profile.providerId} className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/20">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-1.5 rounded-lg bg-background shadow-sm">
                                                        <ProviderIcon providerId={profile.providerId} />
                                                    </div>
                                                    <span className="font-bold capitalize">{profile.providerId.replace('.com', '')}</span>
                                                </div>
                                                <span className="text-xs font-medium text-muted-foreground">{profile.email}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>
                        
                        {/* Preferences Section */}
                        <section id="preferences">
                            <h2 className="text-sm font-black text-muted-foreground tracking-widest uppercase mb-4 px-2">App Preferences</h2>
                            <div className="bg-background rounded-2xl shadow-sm border border-border/40 divide-y overflow-hidden">
                                <div className="px-6">
                                    <SettingsListItem 
                                        asChild 
                                        href="/account/notification-settings"
                                        icon={<Bell className="w-5 h-5"/>} 
                                        label="Notifications" 
                                        description="Control which updates you receive"
                                        isLink 
                                    />
                                </div>
                                <div className="px-6">
                                    <SettingsListItem icon={<Languages className="w-5 h-5"/>} label="Display Language" description="Select your preferred language for the interface">
                                        <Select value={language} onValueChange={handleLanguageChange}>
                                            <SelectTrigger className="w-[140px] h-9 rounded-lg border-none bg-muted/50 font-bold">
                                                <SelectValue placeholder="Select" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="en">English</SelectItem>
                                                <SelectItem value="es">Español</SelectItem>
                                                <SelectItem value="fr">Français</SelectItem>
                                                <SelectItem value="it">Italiano</SelectItem>
                                                <SelectItem value="jp">日本語</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </SettingsListItem>
                                </div>
                                <div className="px-6">
                                    <SettingsListItem icon={<Palette className="w-5 h-5"/>} label="Visual Theme" description="Choose between light and dark appearance">
                                        <ThemeToggle />
                                    </SettingsListItem>
                                </div>
                            </div>
                        </section>

                        {/* Mobile Sign Out (Hidden on Desktop Sidebar) */}
                        <section className="md:hidden pt-4 pb-12">
                            <Button variant="ghost" className="w-full justify-start p-0 h-auto" onClick={handleSignOut}>
                                 <div className="bg-background rounded-2xl px-6 w-full shadow-sm border border-border/40">
                                    <SettingsListItem icon={<LogOut className="text-destructive w-5 h-5"/>} label="Sign Out" />
                                 </div>
                            </Button>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
}