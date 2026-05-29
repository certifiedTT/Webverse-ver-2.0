import Link from "next/link";
import { InstagramIcon } from "@/components/icons/instagram";
import { FacebookIcon } from "@/components/icons/facebook";
import { TiktokIcon } from "@/components/icons/tiktok";
import { TwitterIcon } from "@/components/icons/twitter";

export function Footer() {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="mt-auto border-t border-border/40 bg-background/50 print:hidden">
      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <div className="text-sm font-headline font-bold tracking-tight text-foreground/90 text-center md:text-left">
              WebVerse
            </div>
            <p className="text-[11px] text-muted-foreground/60">
              © {currentYear} WebVerse. All rights reserved.
            </p>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <Link 
              href="/pitch" 
              className="text-xs font-bold text-primary transition-colors hover:text-primary/80"
            >
              Pitch Deck
            </Link>
            <Link 
              href="/terms" 
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Terms of Use
            </Link>
            <Link 
              href="/guidelines" 
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Guidelines
            </Link>
            <Link 
              href="/monetization-policy" 
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Policy
            </Link>
          </nav>

          <div className="flex items-center gap-6">
            <Link 
              href="https://instagram.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-muted-foreground/40 transition-colors hover:text-foreground"
            >
              <InstagramIcon className="h-4 w-4" />
              <span className="sr-only">Instagram</span>
            </Link>
            <Link 
              href="https://facebook.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-muted-foreground/40 transition-colors hover:text-foreground"
            >
              <FacebookIcon className="h-4 w-4" />
              <span className="sr-only">Facebook</span>
            </Link>
            <Link 
              href="https://tiktok.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-muted-foreground/40 transition-colors hover:text-foreground"
            >
              <TiktokIcon className="h-4 w-4" />
              <span className="sr-only">TikTok</span>
            </Link>
            <Link 
              href="https://x.com/contactwebverse?s=21" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-muted-foreground/40 transition-colors hover:text-foreground"
            >
              <TwitterIcon className="h-4 w-4" />
              <span className="sr-only">Twitter</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
