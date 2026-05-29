
'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { cn } from '@/lib/utils';
import { Footer } from './footer';
import { OnboardingGuard } from './onboarding-guard';
import { MobileNav } from './mobile-nav';
import { useIsMobile } from '@/hooks/use-mobile';

export function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isMobile = useIsMobile();
  
  const isReadingPage = /^\/manga\/[^/]+\/[^/]+/.test(pathname) && !pathname.endsWith('/comments');
  const isSignInPage = pathname === '/signin' || pathname === '/signup';
  const isOnboardingPage = pathname.startsWith('/onboarding');
  const isCommentsPage = pathname.endsWith('/comments');
  const isHomePage = pathname === '/';

  const isFocusedLayout = 
    isReadingPage ||
    isSignInPage ||
    isOnboardingPage ||
    isCommentsPage;

  // Header is brought back for EVERY page on desktop. 
  // On mobile, it remains home-only to preserve the specific mobile look requested.
  const showHeader = !isMobile || isHomePage;
  
  const showFooterAndMobileNav = !isFocusedLayout;
  const showMobileNav = showFooterAndMobileNav && isMobile;

  return (
      <div className={cn("relative flex min-h-screen flex-col bg-background font-body", showMobileNav && "pb-16")}>
        <OnboardingGuard>
          {showHeader && <Header />}
          <main className={cn("flex-1 flex flex-col", showHeader && "pt-16")}>
              <div className="flex-1">
                  {children}
              </div>
              {showFooterAndMobileNav && <Footer />}
          </main>
          {showMobileNav && <MobileNav />}
        </OnboardingGuard>
      </div>
  );
}
