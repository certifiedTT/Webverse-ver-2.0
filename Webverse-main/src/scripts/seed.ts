
/* eslint-disable no-console */
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { firebaseConfig } from '../firebase/config';
import type { Manga } from '../lib/definitions';

const MANGA_DATA: Manga[] = [
  {
    id: 'cosmic-odyssey',
    title: 'Cosmic Odyssey',
    author: 'AstroCreative',
    authorId: 'system-seed',
    description: 'A lone astronaut travels to the edge of the universe, discovering ancient secrets and facing existential threats.',
    coverImageId: 'cover-cosmic-odyssey',
    genres: ['Sci-Fi', 'Adventure', 'Mystery'],
    viewCount: 1200000,
    likeCount: 85000,
    bookmarkCount: 45000,
    uploadDate: '2023-01-15T12:00:00Z',
    lastUpdated: '2023-07-22T12:00:00Z',
    isCompleted: false,
    status: 'Ongoing',
    seriesType: 'comic',
    isHidden: false,
    chapters: [
      { id: 'ch-cosmic-1', chapterNumber: 1, title: 'The Launch', pageImageIds: ['page-cosmic-1-1', 'page-cosmic-1-2', 'page-cosmic-1-3'], viewCount: 1200000, likeCount: 5000, commentCount: 320, releaseDate: '2023-01-15T12:00:00Z', accessTier: 1, tierUpdatedAt: '2023-01-15T12:00:00Z' },
      { id: 'ch-cosmic-2', chapterNumber: 2, title: 'Whispers in the Void', pageImageIds: [], viewCount: 1100000, likeCount: 4800, commentCount: 280, releaseDate: '2023-01-22T12:00:00Z', accessTier: 1, tierUpdatedAt: '2023-01-22T12:00:00Z' },
      { id: 'ch-cosmic-3', chapterNumber: 3, title: 'The Twin Suns', pageImageIds: ['page-cosmic-3-1', 'page-cosmic-3-2'], viewCount: 1050000, likeCount: 4900, commentCount: 450, releaseDate: '2023-01-29T12:00:00Z', accessTier: 1, tierUpdatedAt: '2023-01-29T12:00:00Z' },
    ],
  },
  {
    id: 'blade-of-the-fallen',
    title: 'Blade of the Fallen',
    author: 'FantasyForge',
    authorId: 'system-seed',
    description: 'A disgraced knight seeks redemption by hunting down a legendary beast, wielding a sword cursed with a forgotten power.',
    coverImageId: 'cover-blade-fallen',
    genres: ['Fantasy', 'Action', 'Drama'],
    viewCount: 2500000,
    likeCount: 150000,
    bookmarkCount: 95000,
    uploadDate: '2023-02-20T12:00:00Z',
    lastUpdated: '2023-08-01T12:00:00Z',
    isCompleted: false,
    status: 'Hiatus',
    seriesType: 'comic',
    isHidden: false,
    chapters: [
      { id: 'ch-blade-1', chapterNumber: 1, title: 'The Exile', pageImageIds: ['page-blade-1-1', 'page-blade-1-2'], viewCount: 2500000, likeCount: 8000, commentCount: 750, releaseDate: '2023-02-20T12:00:00Z', accessTier: 1, tierUpdatedAt: '2023-02-20T12:00:00Z' },
      { id: 'ch-blade-2', chapterNumber: 2, title: 'The Ruined City', pageImageIds: ['page-blade-2-1', 'page-blade-2-2'], viewCount: 2300000, likeCount: 7500, commentCount: 680, releaseDate: '2023-02-27T12:00:00Z', accessTier: 1, tierUpdatedAt: '2023-02-27T12:00:00Z' },
    ],
  },
  {
    id: 'chronicles-of-the-void',
    title: 'Chronicles of the Void',
    author: 'NovelistPrime',
    authorId: 'system-seed',
    description: 'An epic space opera novel following the last human diplomat in a galaxy of giants. A story of high-stakes politics and forbidden tech.',
    coverImageId: 'cover-cosmic-odyssey',
    genres: ['Sci-Fi', 'Drama', 'Thriller'],
    viewCount: 450000,
    likeCount: 12000,
    bookmarkCount: 8000,
    uploadDate: '2024-01-01T12:00:00Z',
    lastUpdated: '2024-05-10T12:00:00Z',
    isCompleted: false,
    status: 'Ongoing',
    seriesType: 'novel',
    isHidden: false,
    chapters: [
       { 
         id: 'ch-void-1', 
         chapterNumber: 1, 
         title: 'The Silent Peace', 
         pageImageIds: [], 
         viewCount: 10000, 
         likeCount: 500, 
         commentCount: 50, 
         releaseDate: '2024-01-01T12:00:00Z',
         accessTier: 1,
         tierUpdatedAt: '2024-01-01T12:00:00Z'
       },
    ]
  }
];

const seedDatabase = async () => {
  try {
    console.log('--- Starting Firestore Seed ---');
    const firebaseApp = initializeApp(firebaseConfig);
    const db = getFirestore(firebaseApp);
    const mangaCollection = collection(db, 'mangas');
    console.log(`Found ${MANGA_DATA.length} manga series to seed.`);
    const batch = writeBatch(db);
    for (const manga of MANGA_DATA) {
      const { chapters, ...mangaDocData } = manga;
      const mangaDocRef = doc(mangaCollection, manga.id);
      batch.set(mangaDocRef, mangaDocData);
      console.log(`  > Preparing manga: ${manga.title}`);
      const chaptersCollection = collection(mangaDocRef, 'chapters');
      for (const chapter of chapters || []) {
        const chapterDocRef = doc(chaptersCollection, chapter.id);
        batch.set(chapterDocRef, chapter);
      }
    }
    await batch.commit();
    console.log('\n--- Firestore Seed Completed Successfully! ---');
    process.exit(0);
  } catch (error) {
    console.error('--- Error during Firestore Seed ---');
    console.error(error);
    process.exit(1);
  }
};

seedDatabase();
