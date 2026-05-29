
'use client';

import { collection, serverTimestamp, Firestore } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import type { AdminAction } from './definitions';

/**
 * Utility to log administrative actions for auditing purposes.
 */
export function logAdminAction(
  firestore: Firestore,
  adminUid: string,
  adminUsername: string,
  actionType: AdminAction,
  targetId: string,
  targetName?: string
) {
  const logsRef = collection(firestore, 'admin_logs');
  
  addDocumentNonBlocking(logsRef, {
    adminUid,
    adminUsername,
    actionType,
    targetId,
    targetName: targetName || 'Unknown',
    timestamp: serverTimestamp(),
  });
}
