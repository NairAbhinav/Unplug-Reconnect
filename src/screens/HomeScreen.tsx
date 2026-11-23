
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  Image,
} from 'react-native';

import { signOut } from '@react-native-firebase/auth';

import { auth } from '../services/firebase';
import { COLORS } from '../theme/colors';

import {
  subscribeToCompletedChallengeDates,
  calculateCurrentStreak,
} from '../services/homeStatsService';

import {
  subscribeToTodayChallenges,
  saveChallengeCompletion,
} from '../services/challengeService';

import {
  subscribeToTodayScreenFreeTime,
  startScreenFreeBreak,
  endScreenFreeBreak,
} from '../services/screenFreeService';

const DAILY_GOAL_SECONDS = 2 * 60 * 60;

const HomeScreen = () => {
  const [selectedMood, setSelectedMood] = useState('');

  const [screenFreeSeconds, setScreenFreeSeconds] = useState(0);
  const [breakStartedAt, setBreakStartedAt] = useState<Date | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [breakLoading, setBreakLoading] = useState(false);

  const [currentStreak, setCurrentStreak] = useState(0);
  const [completedTodayCount, setCompletedTodayCount] = useState(0);
  const [completedChallenge, setCompletedChallenge] = useState(false);

  useEffect(() => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    const unsubscribeScreenFree = subscribeToTodayScreenFreeTime(
      userId,
      data => {
        setScreenFreeSeconds(data.totalSeconds);
        setBreakStartedAt(data.activeBreakStartedAt);
      },
    );

    const unsubscribeStreak = subscribeToCompletedChallengeDates(
      userId,
      dates => {
        setCurrentStreak(calculateCurrentStreak(dates));
      },
    );

    const unsubscribeChallenges = subscribeToTodayChallenges(
      userId,
      completedIds => {
        setCompletedChallenge(
          completedIds.includes('mindful_walk'),
        );
        setCompletedTodayCount(completedIds.length);
      },
      error => {
        console.error('Challenge subscription error:', error);
      },
    );

    return () => {
      unsubscribeScreenFree();
      unsubscribeStreak();
      unsubscribeChallenges();
    };
  }, []);

  // Update the visible timer while a break is active.
  useEffect(() => {
    if (!breakStartedAt) return;

    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [breakStartedAt]);

  const liveBreakSeconds = breakStartedAt
    ? Math.max(
        0,
        Math.floor(
          (currentTime - breakStartedAt.getTime()) / 1000,
        ),
      )
    : 0;

  const totalScreenFreeSeconds =
    screenFreeSeconds + liveBreakSeconds;

  const goalProgress = Math.min(
    totalScreenFreeSeconds / DAILY_GOAL_SECONDS,
    1,
  );

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours} hr ${minutes} min`;
    }

    return `${minutes} min`;
  };

  const handleScreenFreeBreak = async () => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      Alert.alert('Login required', 'Please log in again.');
      return;
    }

    if (breakLoading) return;

    setBreakLoading(true);

    try {
      if (breakStartedAt) {
        const duration = await endScreenFreeBreak(userId);

        Alert.alert(
          'Welcome back! 🌿',
          `You completed ${formatTime(duration)} of screen-free time.`,
        );
      } else {
        await startScreenFreeBreak(userId);

        Alert.alert(
          'Your break has started!',
          'Put your phone away and enjoy some time offline. 💜',
        );
      }
    } catch (error) {
      console.error('Screen-free break error:', error);
      Alert.alert(
        'Error',
        'Could not update your screen-free session. Please try again.',
      );
    } finally {
      setBreakLoading(false);
    }
  };

  const handleChallengeCompletion = async () => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      Alert.alert('Login required', 'Please log in again.');
      return;
    }

    try {
      await saveChallengeCompletion(
        userId,
        'mindful_walk',
        'Take a mindful walk',
        'Mindfulness',
        !completedChallenge,
      );
    } catch (error) {
      console.error('Challenge update error:', error);
      Alert.alert(
        'Error',
        'Could not update your challenge. Please try again.',
      );
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
            } catch (error: any) {
              Alert.alert(
                'Error',
                error?.message || 'Could not log out.',
              );
            }
          },
        },
      ],
    );
  };

  const moods = [
    { emoji: '😊', label: 'Happy' },
    { emoji: '😌', label: 'Calm' },
    { emoji: '😐', label: 'Okay' },
    { emoji: '😔', label: 'Low' },
    { emoji: '😣', label: 'Stressed' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            <Text style={styles.greeting}>Good morning ☀️</Text>
            <Text style={styles.userName}>Welcome to unplug.</Text>
            <Text style={styles.headerSubtitle}>
              Make today count, offline.
            </Text>
          </View>

          <View style={styles.avatar}>
            <Image
              source={require('../assets/unplug_logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* SCREEN-FREE TIME */}
        <View style={styles.progressCard}>
          <View style={styles.cardTopRow}>
            <View>
              <Text style={styles.cardEyebrow}>
                YOUR DAILY GOAL
              </Text>
              <Text style={styles.progressTitle}>
                Screen-free time
              </Text>
            </View>

            <View style={styles.goalBadge}>
              <Text style={styles.goalBadgeText}>
                2 hr daily goal
              </Text>
            </View>
          </View>

          <View style={styles.progressNumbers}>
            <Text style={styles.progressTime}>
              {formatTime(totalScreenFreeSeconds)}
            </Text>
            <Text style={styles.progressTarget}>/ 120 min</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${goalProgress * 100}%` },
              ]}
            />
          </View>

          <View style={styles.progressBottom}>
            <Text style={styles.progressCaption}>
              {goalProgress >= 1
                ? 'Daily goal achieved! 🎉'
                : 'Keep making time for yourself!'}
            </Text>

            <Text style={styles.progressPercent}>
              {Math.round(goalProgress * 100)}%
            </Text>
          </View>

          <View style={styles.progressDecoration}>
            <Text style={styles.progressEmoji}>🌱</Text>
          </View>
        </View>

        {/* SCREEN-FREE TIMER BUTTON */}
        <TouchableOpacity
          style={[
            styles.breakButton,
            breakStartedAt && styles.endBreakButton,
          ]}
          onPress={handleScreenFreeBreak}
          disabled={breakLoading}
        >
          <Text style={styles.breakButtonText}>
            {breakLoading
              ? 'Please wait...'
              : breakStartedAt
                ? 'End break'
                : 'Start screen-free break'}
          </Text>
        </TouchableOpacity>

        {breakStartedAt && (
          <Text style={styles.activeBreakText}>
            Your screen-free break is running: {formatTime(liveBreakSeconds)}
          </Text>
        )}

        {/* STATISTICS */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🔥</Text>
            <Text style={styles.statNumber}>
              {currentStreak}{' '}
              {currentStreak === 1 ? 'day' : 'days'}
            </Text>
            <Text style={styles.statLabel}>Current streak</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statEmoji}>🏆</Text>
            <Text style={styles.statNumber}>
              {completedTodayCount}
            </Text>
            <Text style={styles.statLabel}>
              Challenges completed today
            </Text>
          </View>
        </View>

        {/* FOCUS SPACE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Your focus space
          </Text>
          <Text style={styles.sectionSubtitle}>
            Take a little break
          </Text>
        </View>

        <View style={styles.focusCard}>
          <View style={styles.focusIconContainer}>
            <Text style={styles.focusEmoji}>🧘</Text>
          </View>

          <View style={styles.focusContent}>
            <Text style={styles.focusTitle}>
              Be here, right now.
            </Text>
            <Text style={styles.focusDescription}>
              Put your phone away and enjoy the present moment.
            </Text>
          </View>

          <Text style={styles.focusArrow}>→</Text>
        </View>

        {/* DAILY CHALLENGE */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Today's challenge
          </Text>
          <Text style={styles.sectionLink}>Daily activity</Text>
        </View>

        <View style={styles.challengeCard}>
          <View style={styles.challengeTop}>
            <View style={styles.challengeIcon}>
              <Text style={styles.challengeEmoji}>🌳</Text>
            </View>

            <View style={styles.challengeTag}>
              <Text style={styles.challengeTagText}>
                15 MIN ACTIVITY
              </Text>
            </View>
          </View>

          <Text style={styles.challengeTitle}>
            Take a mindful walk
          </Text>

          <Text style={styles.challengeDescription}>
            Step outside, enjoy the fresh air and notice five
            things around you that make you happy.
          </Text>

          <TouchableOpacity
            style={[
              styles.challengeButton,
              completedChallenge && styles.completedButton,
            ]}
            onPress={handleChallengeCompletion}
          >
            <Text style={styles.challengeButtonText}>
              {completedChallenge
                ? '✓ Challenge completed'
                : 'Mark as completed'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* MOOD CHECK-IN */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            How are you feeling?
          </Text>
        </View>

        <View style={styles.moodCard}>
          <Text style={styles.moodSubtitle}>
            Take a moment to check in with yourself.
          </Text>

          <View style={styles.moodRow}>
            {moods.map(mood => (
              <TouchableOpacity
                key={mood.label}
                style={[
                  styles.moodOption,
                  selectedMood === mood.label && styles.selectedMood,
                ]}
                onPress={() => setSelectedMood(mood.label)}
              >
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <Text style={styles.moodLabel}>{mood.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {selectedMood !== '' && (
            <Text style={styles.moodConfirmation}>
              Thanks for checking in. You're feeling{' '}
              {selectedMood.toLowerCase()} 💜
            </Text>
          )}
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerEmoji}>💜</Text>
          <Text style={styles.footerText}>
            Less scrolling. More living.
          </Text>
          <Text style={styles.footerSubtext}>
            Small steps make meaningful changes.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 30,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  headerTextContainer: {
    flex: 1,
    paddingRight: 10,
  },
  greeting: {
    color: COLORS.secondaryText,
    fontSize: 13,
    fontWeight: '600',
  },
  userName: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 5,
  },
  headerSubtitle: {
    color: COLORS.secondaryText,
    fontSize: 13,
    marginTop: 5,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 12,
  },
  progressCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 23,
    padding: 21,
    overflow: 'hidden',
    marginBottom: 15,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardEyebrow: {
    color: '#E8E3FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  progressTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 7,
  },
  goalBadge: {
    backgroundColor: '#FFFFFF30',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  goalBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  progressNumbers: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 23,
  },
  progressTime: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
  },
  progressTarget: {
    color: '#E8E3FF',
    fontSize: 14,
    marginLeft: 7,
  },
  progressTrack: {
    height: 9,
    backgroundColor: '#FFFFFF40',
    borderRadius: 10,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  progressBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  progressCaption: {
    color: '#E8E3FF',
    fontSize: 11,
  },
  progressPercent: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  progressDecoration: {
    position: 'absolute',
    right: 14,
    bottom: 25,
    opacity: 0.13,
  },
  progressEmoji: {
    fontSize: 65,
  },
  breakButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    padding: 16,
    alignItems: 'center',
    marginBottom: 8,
  },
  endBreakButton: {
    backgroundColor: COLORS.success,
  },
  breakButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  activeBreakText: {
    textAlign: 'center',
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 15,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 13,
    marginTop: 12,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  statEmoji: {
    fontSize: 23,
    marginBottom: 10,
  },
  statNumber: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
  },
  statLabel: {
    color: COLORS.secondaryText,
    fontSize: 11,
    marginTop: 5,
  },
  sectionHeader: {
    marginBottom: 13,
    marginTop: 5,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.secondaryText,
    fontSize: 12,
    marginTop: 4,
  },
  sectionLink: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAE6FF',
    borderRadius: 19,
    padding: 16,
    marginBottom: 24,
  },
  focusIconContainer: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusEmoji: {
    fontSize: 25,
  },
  focusContent: {
    flex: 1,
    marginLeft: 13,
  },
  focusTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  focusDescription: {
    color: COLORS.secondaryText,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  focusArrow: {
    fontSize: 22,
    color: COLORS.primary,
    fontWeight: '700',
    marginLeft: 5,
  },
  challengeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 24,
  },
  challengeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  challengeIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: '#E5F3E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  challengeEmoji: {
    fontSize: 25,
  },
  challengeTag: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  challengeTagText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  challengeTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 17,
  },
  challengeDescription: {
    color: COLORS.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  challengeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 17,
  },
  completedButton: {
    backgroundColor: COLORS.success,
  },
  challengeButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  moodCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 24,
  },
  moodSubtitle: {
    color: COLORS.secondaryText,
    fontSize: 12,
    marginBottom: 17,
  },
  moodRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  moodOption: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 13,
  },
  selectedMood: {
    backgroundColor: COLORS.primaryLight,
  },
  moodEmoji: {
    fontSize: 25,
  },
  moodLabel: {
    color: COLORS.secondaryText,
    fontSize: 9,
    marginTop: 6,
  },
  moodConfirmation: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 15,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  footerEmoji: {
    fontSize: 26,
  },
  footerText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  footerSubtext: {
    color: COLORS.secondaryText,
    fontSize: 11,
    marginTop: 5,
  },
  logoutButton: {
    alignItems: 'center',
    padding: 13,
    marginTop: 5,
  },
  logoutText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '700',
  },
});

export default HomeScreen;
