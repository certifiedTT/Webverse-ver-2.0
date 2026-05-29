'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';

export const WebVerseLogo = ({ className }: { className?: string }) => {
  return (
    <Link href="/" className={cn("flex items-center", className)} aria-label="WebVerse Home">
      <span className="font-headline font-black text-2xl tracking-tighter italic text-primary">webverse</span>
    </Link>
  );
};
