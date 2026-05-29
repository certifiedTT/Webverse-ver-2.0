
import { differenceInDays, parseISO, addDays } from 'date-fns';
import type { Chapter, Manga, AccessTier } from './definitions';

/**
 * Calculates the automated tier allocation for a set of chapters.
 * Follows the 30/30/40 ratio logic for ongoing series and 1/1/1 for launch series.
 */
export function calculateTargetTiers(chapters: Chapter[]): Record<string, AccessTier> {
    const sorted = [...chapters].sort((a, b) => a.chapterNumber - b.chapterNumber);
    const count = sorted.length;
    const tierMap: Record<string, AccessTier> = {};

    if (count <= 3) {
        // Case A: New Series Launch (Initial 1-3 chapters)
        if (count >= 1) tierMap[sorted[0].id] = 1;
        if (count >= 2) tierMap[sorted[1].id] = 2;
        if (count >= 3) tierMap[sorted[2].id] = 3;
    } else {
        // Case B: Ongoing Series (Dynamic Ratio Scaling)
        // 30% Tier 1, 30% Tier 2, 40% Tier 3
        const t1Count = Math.floor(count * 0.3);
        const t2Count = Math.floor(count * 0.3);
        
        sorted.forEach((ch, index) => {
            if (ch.isPermanentlyLocked) {
                // If manual lock is set, we don't automatically calculate.
                // It stays at its current (manual) tier.
                tierMap[ch.id] = ch.accessTier;
                return;
            }

            if (index < t1Count) {
                tierMap[ch.id] = 1;
            } else if (index < t1Count + t2Count) {
                tierMap[ch.id] = 2;
            } else {
                tierMap[ch.id] = 3;
            }
        });
    }

    return tierMap;
}

/**
 * Determines the effective access tier of a chapter based on time decay.
 */
export function getEffectiveTier(chapter: Chapter, manga: Manga): AccessTier {
    if (chapter.accessTier === 1) return 1;
    if (chapter.isPermanentlyLocked) return chapter.accessTier;

    const interval = manga.monetizationConfig?.unlockIntervalDays || 7;
    const daysSinceUpdate = differenceInDays(new Date(), parseISO(chapter.tierUpdatedAt));
    
    // Calculate how many tier drops should have happened
    const drops = Math.floor(daysSinceUpdate / interval);
    
    if (drops <= 0) return chapter.accessTier;
    
    // Tier 3 -> Tier 2 -> Tier 1
    const newTier = Math.max(1, chapter.accessTier - drops) as AccessTier;
    return newTier;
}

/**
 * Formats the time remaining for the next tier drop.
 */
export function getUnlockStatus(chapter: Chapter, manga: Manga): string | null {
    const effectiveTier = getEffectiveTier(chapter, manga);
    if (effectiveTier === 1) return null;
    if (chapter.isPermanentlyLocked) return "Premium Exclusive";

    const interval = manga.monetizationConfig?.unlockIntervalDays || 7;
    const updatedAt = parseISO(chapter.tierUpdatedAt);
    const nextDropDate = addDays(updatedAt, interval);
    const daysLeft = differenceInDays(nextDropDate, new Date());

    if (effectiveTier === 3) {
        return `Ad-Unlock in ${daysLeft <= 0 ? 'soon' : daysLeft + 'd'}`;
    }
    
    return `Free in ${daysLeft <= 0 ? 'soon' : daysLeft + 'd'}`;
}
