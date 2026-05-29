'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Home, Compass, Library, Bell, LayoutGrid } from 'lucide-react';
import { useUser } from '@/firebase';
import { useNotifications } from '@/firebase/firestore/use-notifications';

const navItems = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/discover', label: 'Discover', icon: Compass },
  { href: '/library', label: 'Library', icon: Library },
  { href: '/inbox', label: 'Inbox', icon: Bell },
  { href: '/more', label: 'Account', icon: LayoutGrid },
];

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const { unreadCount } = useNotifications(user?.uid);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 h-16 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 md:hidden print:hidden">
      <div className="mx-auto grid h-full max-w-lg grid-cols-5 font-medium">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'group inline-flex flex-col items-center justify-center px-4 text-center text-muted-foreground transition-colors hover:text-primary',
                isActive && 'text-primary'
              )}
            >
              <div className="relative">
                <item.icon className="h-6 w-6" />
                {item.href === '/inbox' && unreadCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="absolute -right-2 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full p-0 text-[10px]"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Badge>
                )}
              </div>
              <span
                className={cn(
                  'text-xs',
                  isActive ? 'font-bold' : 'font-normal'
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
