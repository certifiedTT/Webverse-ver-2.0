'use client';

export function initializeFirebase() {
  const dummyObj = { name: '[SupabaseBridge]' };
  return {
    firebaseApp: dummyObj,
    auth: dummyObj,
    firestore: dummyObj,
    storage: dummyObj,
  };
}

export function getSdks(firebaseApp: any) {
  const dummyObj = { name: '[SupabaseBridge]' };
  return {
    firebaseApp: dummyObj,
    auth: dummyObj,
    firestore: dummyObj,
    storage: dummyObj,
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';