
'use client';

import { usePathname } from "next/navigation";
import { 
    LayoutDashboard, 
    Library, 
    BarChart3, 
    Megaphone, 
    MessageCircleQuestion, 
    Coins, 
    FileText,
    Users
} from "lucide-react";
import Link from "next/link";
import { CreatorGuard } from "@/components/auth/creator-guard";
import { cn } from "@/lib/utils";
import { useUser, useDoc, useFirestore, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import type { UserProfile } from "@/lib/definitions";

const SidebarNavItem = ({ icon: Icon, label, href, active }: { icon: any, label: string, href: string, active: boolean }) => (
    <Link href={href} className={cn(
        "flex flex-col items-center justify-center py-2 gap-1.5 cursor-pointer group transition-colors",
        active ? "text-primary" : "text-slate-400 hover:text-white"
    )}>
        <div className={cn(
            "p-2 rounded-xl transition-all",
            active ? "bg-primary text-white" : "group-hover:bg-slate-800"
        )}>
            <Icon className="w-6 h-6" />
        </div>
        <span className="text-[10px] font-bold text-center tracking-tight leading-none">{label}</span>
    </Link>
);

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user } = useUser();
    const firestore = useFirestore();

    const userProfileRef = useMemoFirebase(() => 
        user ? doc(firestore, 'user_profiles', user.uid) : null, 
        [firestore, user]
    );
    const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

    const isStudioOwner = userProfile?.creatorType === 'Studio' && !userProfile.studioOwnerId;
    const isStaffMember = !!userProfile?.studioOwnerId;

    return (
        <CreatorGuard>
            <div className="flex flex-col lg:flex-row min-h-screen bg-background">
                {/* Sidebar Desktop */}
                <aside className="hidden lg:flex w-24 bg-slate-900 flex-col items-center py-8 gap-8 border-r shrink-0">
                    <Link href="/" className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white font-black italic shadow-lg mb-4">W</Link>
                    <nav className="flex flex-col gap-6 w-full px-2">
                        <SidebarNavItem icon={LayoutDashboard} label="Dashboard" href="/upload" active={pathname === '/upload'} />
                        <SidebarNavItem icon={Library} label="Series" href="/upload/series" active={pathname === '/upload/series'} />
                        
                        {isStudioOwner && (
                            <SidebarNavItem icon={Users} label="Team" href="/upload/staff" active={pathname === '/upload/staff'} />
                        )}

                        <SidebarNavItem icon={BarChart3} label="Performance" href="/upload/performance" active={pathname === '/upload/performance'} />
                        <SidebarNavItem icon={Megaphone} label="Ads" href="/upload/ads" active={pathname === '/upload/ads'} />
                        <SidebarNavItem icon={MessageCircleQuestion} label="Support" href="/upload/support" active={pathname === '/upload/support'} />
                        
                        {/* REVENUE PRIVACY: Hide for staff members */}
                        {!isStaffMember && (
                            <SidebarNavItem icon={Coins} label="Revenue" href="/upload/revenue" active={pathname === '/upload/revenue'} />
                        )}
                        
                        <SidebarNavItem icon={FileText} label="Reports" href="/upload/reports" active={pathname === '/upload/reports'} />
                    </nav>
                </aside>

                {/* Main Content Area */}
                <main className="flex-1 bg-slate-50/50 dark:bg-transparent overflow-y-auto">
                    <div className="max-w-6xl mx-auto px-4 py-8 md:px-8">
                        {children}
                    </div>
                </main>
            </div>
        </CreatorGuard>
    );
}
