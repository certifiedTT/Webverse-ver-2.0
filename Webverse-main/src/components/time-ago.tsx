'use client';

import { useState, useEffect } from 'react';
import { timeAgo } from '@/lib/utils';

interface TimeAgoProps {
  date: any;
  className?: string;
}

/**
 * A hydration-safe component for displaying relative time.
 * Prevents "Text content does not match" errors by deferring rendering until mount.
 */
export function TimeAgo({ date, className }: TimeAgoProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Return a non-breaking space or null during SSR to avoid mismatch
    return <span className={className}>...</span>;
  }

  return <span className={className}>{timeAgo(date)}</span>;
}
