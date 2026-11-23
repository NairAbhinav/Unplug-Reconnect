
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';

import { auth } from '../services/firebase';
import { COLORS } from '../theme/colors';
import {
  subscribeToTodayChallenges,
  saveChallengeCompletion,
} from '../services/challengeService';

const challenges = [
  {
    id: 'mindful_walk',
    title: 'Take a mindful walk',
    description: 'Step outside and enjoy the fresh air. Notice five things around you.',
    category: 'Mindfulness',
    duration: '15 min',
    emoji: '🌳',
    reward: '20 points',
  },
  {
    id: 'phone_free_mealtime',
    title: 'Phone-free mealtime',
    description: 'Enjoy your meal without checking your phone or social media.',
    category: 'Digital Detox',
    duration: '20 min',
    emoji: '🍽️',
    reward: '15 points',
  },
  {
    id: 'connect_with_someone',
    title: 'Connect with someone',
    description: 'Call or meet a friend or family member and have a meaningful conversation.',
    category: 'Social',
    duration: '10 min',
    emoji: '💬',
    reward: '25 points',
  },
  {
    id: 'read_a_few_pages',
    title: 'Read a few pages',
    description: 'Spend some quiet time reading a book instead of scrolling.',
    category: 'Mindfulness',
    duration: '15 min',
    emoji: '📖',
    reward: '15 points',
  },
];

const ChallengesScreen = () => {
  const [completed, setCompleted] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Mindfulness', 'Social', 'Digital Detox'];

  useEffect(() => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      return;
    }

    const unsubscribe = subscribeToTodayChallenges(
      userId,
      setCompleted,
      error => {
        console.log('Challenge listener error:', error);
      },
    );

    return unsubscribe;
  }, []);

  const toggleChallenge = async (
    id: string,
    title: string,
    category: string,
  ) => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      Alert.alert('Login required', 'Please log in again.');
      return;
    }

    const isCurrentlyCompleted = completed.includes(id);

    try {
      await saveChallengeCompletion(
        userId,
        id,
        title,
        category,
        !isCurrentlyCompleted,
      );
    } catch (error: any) {
      Alert.alert(
        'Could not update challenge',
        error?.message || 'Please try again.',
      );
    }
  };

  const filteredChallenges =
    selectedCategory === 'All'
      ? challenges
      : challenges.filter(item => item.category === selectedCategory);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.heading}>Daily Challenges 🌱</Text>
          <Text style={styles.subtitle}>
            Small steps, meaningful changes.
          </Text>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressLabel}>Today's progress</Text>
              <Text style={styles.progressCount}>
                {completed.length} of {challenges.length} completed
              </Text>
            </View>
            <Text style={styles.progressEmoji}>🏆</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${(completed.length / challenges.length) * 100}%`,
                },
              ]}
            />
          </View>

          <Text style={styles.progressMessage}>
            {completed.length === challenges.length
              ? 'Amazing! You completed all challenges today! 🎉'
              : 'Keep going! Every small step counts.'}
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore challenges</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map(category => {
            const active = selectedCategory === category;

            return (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  active && styles.activeCategory,
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    active && styles.activeCategoryText,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.challengeList}>
          {filteredChallenges.map(challenge => {
            const isCompleted = completed.includes(challenge.id);

            return (
              <View key={challenge.id} style={styles.challengeCard}>
                <View style={styles.cardTop}>
                  <View style={styles.emojiBox}>
                    <Text style={styles.emoji}>{challenge.emoji}</Text>
                  </View>

                  <View style={styles.cardTopRight}>
                    <Text style={styles.duration}>
                      {challenge.duration.toUpperCase()}
                    </Text>
                    <Text style={styles.reward}>
                      ⭐ {challenge.reward}
                    </Text>
                  </View>
                </View>

                <Text style={styles.challengeTitle}>
                  {challenge.title}
                </Text>

                <Text style={styles.description}>
                  {challenge.description}
                </Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.categoryLabel}>
                    {challenge.category}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.completeButton,
                      isCompleted && styles.completedButton,
                    ]}
                    onPress={() =>
                      toggleChallenge(
                        challenge.id,
                        challenge.title,
                        challenge.category,
                      )
                    }
                  >
                    <Text
                      style={[
                        styles.completeButtonText,
                        isCompleted && styles.completedButtonText,
                      ]}
                    >
                      {isCompleted ? '✓ Completed' : 'Mark completed'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.bottomMessage}>
          <Text style={styles.bottomEmoji}>💜</Text>
          <Text style={styles.bottomTitle}>Progress over perfection</Text>
          <Text style={styles.bottomText}>
            You don't have to do everything at once. Just take one small
            step towards a healthier digital life.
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
  progressCard: {
    backgroundColor: COLORS.primary,
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 22,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  progressCount: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 6,
  },
  progressEmoji: {
    fontSize: 35,
  },
  progressTrack: {
    height: 9,
    backgroundColor: '#FFFFFF55',
    borderRadius: 10,
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  progressMessage: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 12,
  },
  sectionHeader: {
    paddingHorizontal: 22,
    marginTop: 28,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  categoryList: {
    paddingHorizontal: 20,
    gap: 9,
    paddingBottom: 5,
  },
  categoryButton: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeCategory: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondaryText,
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
  challengeList: {
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 14,
  },
  challengeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emojiBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 25,
  },
  cardTopRight: {
    alignItems: 'flex-end',
    gap: 7,
  },
  duration: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  reward: {
    fontSize: 11,
    color: COLORS.secondaryText,
  },
  challengeTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.secondaryText,
    marginTop: 7,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 17,
    gap: 8,
  },
  categoryLabel: {
    fontSize: 11,
    color: COLORS.secondaryText,
    flexShrink: 1,
  },
  completeButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  completedButton: {
    backgroundColor: '#E5F5EC',
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  completedButtonText: {
    color: COLORS.success,
  },
  bottomMessage: {
    margin: 20,
    marginTop: 25,
    padding: 20,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    alignItems: 'center',
  },
  bottomEmoji: {
    fontSize: 27,
  },
  bottomTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 8,
  },
  bottomText: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.secondaryText,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default ChallengesScreen;
