
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';

import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from '@react-native-firebase/firestore';

import { auth, db } from '../services/firebase';
import { COLORS } from '../theme/colors';

const moods = [
  { label: 'Amazing', emoji: '😁', color: '#FFF0C9' },
  { label: 'Happy', emoji: '😊', color: '#E5F5EC' },
  { label: 'Okay', emoji: '😐', color: '#EAE6FF' },
  { label: 'Sad', emoji: '😔', color: '#E4EEFF' },
  { label: 'Stressed', emoji: '😣', color: '#FFE8E8' },
];

type MoodEntry = {
  id: string;
  mood: string;
  emoji: string;
  note: string;
  date: string;
};

const MoodScreen = () => {
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [history, setHistory] = useState<MoodEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Load only the signed-in user's mood history.
  useEffect(() => {
    const user = auth.currentUser;

    if (!user) {
      setHistoryLoading(false);
      return;
    }

    const moodCollection = collection(
      db,
      'users',
      user.uid,
      'moodHistory',
    );

    const moodQuery = query(
      moodCollection,
      orderBy('createdAt', 'desc'),
    );

    const unsubscribe = onSnapshot(
      moodQuery,
      snapshot => {
        const entries: MoodEntry[] = snapshot.docs.map(document => {
          const data = document.data();
          const timestamp = data.createdAt?.toDate?.();

          const date = timestamp
            ? timestamp.toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : 'Just now';

          return {
            id: document.id,
            mood: data.mood || '',
            emoji: data.emoji || '',
            note: data.note || '',
            date,
          };
        });

        setHistory(entries);
        setHistoryLoading(false);
      },
      error => {
        console.error('Error loading mood history:', error);
        setHistoryLoading(false);
        Alert.alert(
          'Unable to load moods',
          'Please check your internet connection and Firestore permissions.',
        );
      },
    );

    return unsubscribe;
  }, []);

  // Save mood under the current user's UID.
  const saveMood = async () => {
    if (!selectedMood) {
      Alert.alert(
        'Select your mood',
        'Please choose how you are feeling today.',
      );
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      Alert.alert('Login required', 'Please sign in to save your mood.');
      return;
    }

    const mood = moods.find(item => item.label === selectedMood);

    if (!mood) return;

    try {
      setSaving(true);

      await addDoc(
        collection(db, 'users', user.uid, 'moodHistory'),
        {
          mood: mood.label,
          emoji: mood.emoji,
          note: note.trim(),
          createdAt: serverTimestamp(),
        },
      );

      Alert.alert(
        'Mood saved 💜',
        'Your mood has been saved successfully.',
      );

      setSelectedMood(null);
      setNote('');
    } catch (error) {
      console.error('Error saving mood:', error);

      Alert.alert(
        'Could not save mood',
        'Please try again. Check your internet connection and Firestore security rules.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.heading}>Mood Tracker 💜</Text>
          <Text style={styles.subtitle}>
            Take a moment to understand how you feel.
          </Text>
        </View>

        <View style={styles.dateCard}>
          <Text style={styles.dateLabel}>TODAY'S CHECK-IN</Text>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </Text>
          <Text style={styles.dateDescription}>
            Every feeling deserves attention.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            How are you feeling today?
          </Text>
          <Text style={styles.sectionSubtitle}>
            Choose the mood that describes you best.
          </Text>

          <View style={styles.moodGrid}>
            {moods.map(mood => {
              const isSelected = selectedMood === mood.label;

              return (
                <TouchableOpacity
                  key={mood.label}
                  style={[
                    styles.moodOption,
                    { backgroundColor: mood.color },
                    isSelected && styles.selectedMood,
                  ]}
                  onPress={() => setSelectedMood(mood.label)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                  <Text style={styles.moodLabel}>{mood.label}</Text>
                  {isSelected && (
                    <Text style={styles.selectedTick}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Write about your feelings
          </Text>
          <Text style={styles.sectionSubtitle}>
            What's on your mind? (Optional)
          </Text>

          <TextInput
            style={styles.noteInput}
            placeholder="Write a few thoughts about your day..."
            placeholderTextColor={COLORS.secondaryText}
            multiline
            textAlignVertical="top"
            value={note}
            onChangeText={setNote}
          />

          <TouchableOpacity
            style={[
              styles.saveButton,
              saving && styles.disabledButton,
            ]}
            onPress={saveMood}
            activeOpacity={0.8}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : "Save today's mood 💜"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>Recent mood history</Text>
            <Text style={styles.historyCount}>
              {history.length} entries
            </Text>
          </View>

          {historyLoading ? (
            <View style={styles.emptyHistory}>
              <Text style={styles.emptyText}>
                Loading your mood history...
              </Text>
            </View>
          ) : history.length === 0 ? (
            <View style={styles.emptyHistory}>
              <Text style={styles.emptyEmoji}>🌷</Text>
              <Text style={styles.emptyTitle}>
                Your journey starts here
              </Text>
              <Text style={styles.emptyText}>
                Your saved mood entries will appear here.
              </Text>
            </View>
          ) : (
            history.map(item => (
              <View key={item.id} style={styles.historyCard}>
                <Text style={styles.historyEmoji}>{item.emoji}</Text>

                <View style={styles.historyDetails}>
                  <Text style={styles.historyMood}>{item.mood}</Text>
                  <Text style={styles.historyNote}>
                    {item.note || 'No journal note added.'}
                  </Text>
                </View>

                <Text style={styles.historyDate}>{item.date}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.footerCard}>
          <Text style={styles.footerEmoji}>🌈</Text>
          <Text style={styles.footerTitle}>
            It's okay to feel everything.
          </Text>
          <Text style={styles.footerText}>
            Your emotions are part of your journey. Be kind to yourself,
            no matter what today feels like.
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
  header: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 20,
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginTop: 7,
  },
  dateCard: {
    backgroundColor: COLORS.primary,
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 20,
  },
  dateLabel: {
    color: '#FFFFFFBB',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  dateText: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    marginTop: 9,
  },
  dateDescription: {
    color: '#FFFFFFDD',
    fontSize: 12,
    marginTop: 7,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 6,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 18,
    gap: 12,
  },
  moodOption: {
    width: '30%',
    minHeight: 105,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedMood: {
    borderColor: COLORS.primary,
  },
  moodEmoji: {
    fontSize: 31,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 8,
  },
  selectedTick: {
    position: 'absolute',
    top: 6,
    right: 9,
    color: COLORS.primary,
    fontWeight: '800',
  },
  noteInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 110,
    padding: 15,
    marginTop: 15,
    color: COLORS.text,
    fontSize: 13,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyCount: {
    color: COLORS.secondaryText,
    fontSize: 11,
  },
  emptyHistory: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 25,
    alignItems: 'center',
    marginTop: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyEmoji: {
    fontSize: 35,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    marginTop: 6,
    textAlign: 'center',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyEmoji: {
    fontSize: 27,
    marginRight: 13,
  },
  historyDetails: {
    flex: 1,
  },
  historyMood: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  historyNote: {
    fontSize: 11,
    color: COLORS.secondaryText,
    marginTop: 4,
  },
  historyDate: {
    fontSize: 10,
    color: COLORS.secondaryText,
  },
  footerCard: {
    backgroundColor: COLORS.primaryLight,
    margin: 20,
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  footerEmoji: {
    fontSize: 28,
  },
  footerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  footerText: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.secondaryText,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default MoodScreen;
