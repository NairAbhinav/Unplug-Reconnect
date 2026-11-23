
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@react-native-firebase/firestore';

import { db } from './firebase';

export const getTodayDateKey = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const subscribeToTodayChallenges = (
  userId: string,
  callback: (completedIds: string[]) => void,
  onError?: (error: Error) => void,
) => {
  const today = getTodayDateKey();

  const challengesQuery = query(
    collection(db, 'users', userId, 'challenges'),
    where('dateKey', '==', today),
  );

  return onSnapshot(
    challengesQuery,
    snapshot => {
      const completedIds = snapshot.docs
        .filter(item => item.data().completed === true)
        .map(item => item.data().challengeId as string);

      callback(completedIds);
    },
    error => onError?.(error),
  );
};

export const saveChallengeCompletion = async (
  userId: string,
  challengeId: string,
  title: string,
  category: string,
  completed: boolean,
) => {
  const today = getTodayDateKey();
  const documentId = `${today}_${challengeId}`;

  const challengeRef = doc(
    db,
    'users',
    userId,
    'challenges',
    documentId,
  );

  await setDoc(
    challengeRef,
    {
      challengeId,
      title,
      category,
      dateKey: today,
      completed,
      completedAt: completed ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};
