
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from '@react-native-firebase/firestore';

import { db } from './firebase';

export const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Listen to today's Unplug app usage.
export const subscribeToTodayAppUsage = (
  userId: string,
  callback: (seconds: number) => void,
) => {
  const dateKey = getLocalDateKey();

  const usageRef = doc(
    db,
    'users',
    userId,
    'appUsage',
    dateKey,
  );

  return onSnapshot(usageRef, snapshot => {
    const data = snapshot.data();
    callback(Number(data?.totalSeconds ?? 0));
  });
};

// Listen to all completed daily challenges.
export const subscribeToCompletedChallengeDates = (
  userId: string,
  callback: (dates: string[]) => void,
) => {
  const challengesQuery = query(
    collection(db, 'users', userId, 'challenges'),
    where('completed', '==', true),
  );

  return onSnapshot(challengesQuery, snapshot => {
    const dates = snapshot.docs
      .map(item => item.data().dateKey as string)
      .filter(Boolean);

    callback([...new Set(dates)]);
  });
};

// Calculate the current consecutive-day challenge streak.
export const calculateCurrentStreak = (completedDates: string[]) => {
  const completedSet = new Set(completedDates);

  const today = new Date();
  let checkDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const todayKey = getLocalDateKey(checkDate);

  // If today's challenge is not completed yet,
  // continue counting from yesterday.
  if (!completedSet.has(todayKey)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  let streak = 0;

  while (completedSet.has(getLocalDateKey(checkDate))) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
};
