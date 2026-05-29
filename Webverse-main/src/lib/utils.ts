import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Robustly converts various date formats (Timestamp, string, Date, etc.) 
 * into a human-readable "time ago" string.
 */
export function timeAgo(date: any): string {
  if (!date) return '';
  
  try {
    let d: Date;
    
    if (typeof date === 'string') {
      d = new Date(date);
    } else if (date && typeof date.toDate === 'function') {
      // Handles Firestore Timestamp objects
      d = date.toDate();
    } else if (date instanceof Date) {
      d = date;
    } else if (typeof date === 'number') {
      d = new Date(date);
    } else if (date && typeof date.seconds === 'number') {
      // Fallback for plain objects that look like Timestamps (e.g. from some serialization)
      d = new Date(date.seconds * 1000);
    } else {
      return '';
    }

    // Check if the date is actually valid
    if (isNaN(d.getTime())) return '';
    
    return formatDistanceToNow(d, { addSuffix: true });
  } catch (error) {
    // Return empty string on any unexpected error to prevent UI crashes
    return '';
  }
}
