
import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp,
} from '@react-native-firebase/firestore';

import { db } from './firebase';

const getTodayDateKey = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1,
  ).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const getScreenFreeRef = (userId: string) => {
  return doc(
    db,
    'users',
    userId,
    'screenFreeTime',
    getTodayDateKey(),
  );
};

export const subscribeToTodayScreenFreeTime = (
  userId: string,
  callback: (data: {
    totalSeconds: number;
    activeBreakStartedAt: Date | null;
  }) => void,
) => {
  return onSnapshot(getScreenFreeRef(userId), snapshot => {
    const data = snapshot.data();

    const timestamp = data?.activeBreakStartedAt;

    callback({
      totalSeconds: Number(data?.totalSeconds ?? 0),
      activeBreakStartedAt: timestamp
        ? typeof timestamp.toDate === 'function'
          ? timestamp.toDate()
          : new Date(timestamp)
        : null,
    });
  });
};

export const startScreenFreeBreak = async (userId: string) => {
  const ref = getScreenFreeRef(userId);
  const snapshot = await getDoc(ref);

  if (snapshot.exists() && snapshot.data()?.activeBreakStartedAt) {
    return;
  }

  await setDoc(
    ref,
    {
      dateKey: getTodayDateKey(),
      activeBreakStartedAt: new Date(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};

export const endScreenFreeBreak = async (userId: string) => {
  const ref = getScreenFreeRef(userId);
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) return 0;

  const data = snapshot.data();
  const startedAt = data?.activeBreakStartedAt;

  if (!startedAt) return 0;

  const startDate =
    typeof startedAt.toDate === 'function'
      ? startedAt.toDate()
      : new Date(startedAt);

  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - startDate.getTime()) / 1000),
  );

  const previousTotal = Number(data?.totalSeconds ?? 0);

  await updateDoc(ref, {
    totalSeconds: previousTotal + elapsedSeconds,
    activeBreakStartedAt: null,
    updatedAt: serverTimestamp(),
  });

  return elapsedSeconds;
};
