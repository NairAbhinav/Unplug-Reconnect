
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from '@react-native-firebase/firestore';

import { db } from './firebase';

export const createFocusSession = async (userId: string) => {
  const sessionRef = await addDoc(
    collection(db, 'users', userId, 'focusSessions'),
    {
      plannedDurationSeconds: 25 * 60,
      durationSeconds: 0,
      status: 'active',
      startedAt: new Date(),
      endedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  );

  return sessionRef.id;
};

export const updateFocusSession = async (
  userId: string,
  sessionId: string,
  durationSeconds: number,
  status: 'active' | 'paused' | 'completed' | 'abandoned',
  isFinished = false,
) => {
  const sessionRef = doc(
    db,
    'users',
    userId,
    'focusSessions',
    sessionId,
  );

  await updateDoc(sessionRef, {
    durationSeconds,
    status,
    endedAt: isFinished ? new Date() : null,
    updatedAt: serverTimestamp(),
  });
};
