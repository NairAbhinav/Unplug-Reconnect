
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
} from 'react-native';

import { COLORS } from '../theme/colors';
import { auth } from '../services/firebase';
import {
  createFocusSession,
  updateFocusSession,
} from '../services/focusSessionService';

const FOCUS_DURATION = 25 * 60;

const FocusScreen = () => {
  const [seconds, setSeconds] = useState(FOCUS_DURATION);
  const [isRunning, setIsRunning] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const isSavingRef = useRef(false);

  const getUserId = () => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      Alert.alert(
        'Login required',
        'Please log in to save your focus session.',
      );
      return null;
    }

    return userId;
  };

  const startTimer = async () => {
    if (isRunning) return;

    const userId = getUserId();
    if (!userId) return;

    try {
      if (seconds === FOCUS_DURATION || seconds === 0) {
        sessionIdRef.current = await createFocusSession(userId);
        isSavingRef.current = false;

        if (seconds === 0) {
          setSeconds(FOCUS_DURATION);
        }
      } else if (sessionIdRef.current) {
        await updateFocusSession(
          userId,
          sessionIdRef.current,
          FOCUS_DURATION - seconds,
          'active',
        );
      } else {
        sessionIdRef.current = await createFocusSession(userId);
      }

      setIsRunning(true);
    } catch (error) {
      console.error('Could not start focus session:', error);
      Alert.alert(
        'Error',
        'Could not save your focus session. Please try again.',
      );
    }
  };

  const pauseTimer = async () => {
    setIsRunning(false);

    const userId = auth.currentUser?.uid;
    const sessionId = sessionIdRef.current;

    if (!userId || !sessionId) return;

    try {
      await updateFocusSession(
        userId,
        sessionId,
        FOCUS_DURATION - seconds,
        'paused',
      );
    } catch (error) {
      console.error('Could not pause focus session:', error);
      Alert.alert('Error', 'Your pause could not be saved.');
    }
  };

  const finishSession = async () => {
    if (isSavingRef.current) return;

    isSavingRef.current = true;
    setIsRunning(false);
    setSeconds(0);

    const userId = auth.currentUser?.uid;
    const sessionId = sessionIdRef.current;

    if (!userId || !sessionId) return;

    try {
      await updateFocusSession(
        userId,
        sessionId,
        FOCUS_DURATION,
        'completed',
        true,
      );

      sessionIdRef.current = null;
    } catch (error) {
      isSavingRef.current = false;
      console.error('Could not complete focus session:', error);
      Alert.alert(
        'Error',
        'Your completed session could not be saved.',
      );
    }
  };

  const resetTimer = async () => {
    setIsRunning(false);

    const userId = auth.currentUser?.uid;
    const sessionId = sessionIdRef.current;
    const elapsedSeconds = FOCUS_DURATION - seconds;

    if (userId && sessionId && elapsedSeconds > 0) {
      try {
        await updateFocusSession(
          userId,
          sessionId,
          elapsedSeconds,
          'abandoned',
          true,
        );
      } catch (error) {
        console.error('Could not save reset session:', error);
        Alert.alert(
          'Error',
          'Could not save the interrupted session.',
        );
      }
    }

    sessionIdRef.current = null;
    isSavingRef.current = false;
    setSeconds(FOCUS_DURATION);
  };

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      if (seconds <= 1) {
        clearInterval(interval);
        finishSession();
      } else {
        setSeconds(previous => previous - 1);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, seconds]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const remainingSeconds = time % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds,
    ).padStart(2, '0')}`;
  };

  const progress = (FOCUS_DURATION - seconds) / FOCUS_DURATION;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Focus Time</Text>

        <Text style={styles.subtitle}>
          Take a moment for yourself.
        </Text>

        <View style={styles.timerContainer}>
          <View style={styles.outerCircle}>
            <View style={styles.innerCircle}>
              <Text style={styles.timerLabel}>
                TIME REMAINING
              </Text>

              <Text style={styles.timerText}>
                {formatTime(seconds)}
              </Text>

              <Text style={styles.timerStatus}>
                {seconds === 0
                  ? 'Session completed!'
                  : isRunning
                    ? 'Stay focused ✨'
                    : 'Ready when you are'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.progressText}>
          {Math.round(progress * 100)}% completed
        </Text>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.mainButton}
            onPress={isRunning ? pauseTimer : startTimer}
          >
            <Text style={styles.mainButtonText}>
              {isRunning
                ? 'Pause'
                : seconds === 0
                  ? 'Start Again'
                  : 'Start Focus'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resetButton}
            onPress={resetTimer}
          >
            <Text style={styles.resetButtonText}>↻</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipCard}>
          <Text style={styles.tipEmoji}>🌿</Text>

          <Text style={styles.tipTitle}>
            A little reminder
          </Text>

          <Text style={styles.tipText}>
            Put your phone aside, breathe deeply, and give your full
            attention to what matters right now.
          </Text>
        </View>

        <View style={styles.sessionCard}>
          <Text style={styles.sessionTitle}>
            Your focus session
          </Text>

          <Text style={styles.sessionDetail}>
            ⏱ 25 minutes of distraction-free time
          </Text>

          <Text style={styles.sessionDetail}>
            ☕ Take a short break after finishing
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 30,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 30,
    alignItems: 'center',
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginTop: 7,
  },
  timerContainer: {
    marginTop: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerCircle: {
    width: 270,
    height: 270,
    borderRadius: 135,
    borderWidth: 12,
    borderColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 235,
    height: 235,
    borderRadius: 118,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  timerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: COLORS.secondaryText,
  },
  timerText: {
    fontSize: 54,
    fontWeight: '800',
    color: COLORS.primary,
    marginVertical: 8,
    fontVariant: ['tabular-nums'],
  },
  timerStatus: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  progressText: {
    color: COLORS.secondaryText,
    fontSize: 13,
    marginTop: 22,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 25,
  },
  mainButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 38,
    borderRadius: 16,
    minWidth: 190,
    alignItems: 'center',
  },
  mainButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  resetButton: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    color: COLORS.primary,
    fontSize: 29,
  },
  tipCard: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    padding: 20,
    marginTop: 35,
  },
  tipEmoji: {
    fontSize: 25,
    marginBottom: 8,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.secondaryText,
    marginTop: 7,
  },
  sessionCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    marginTop: 16,
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  sessionDetail: {
    fontSize: 13,
    color: COLORS.secondaryText,
    marginTop: 7,
  },
});

export default FocusScreen;
