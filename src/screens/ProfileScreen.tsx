
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';

import {
  signOut,
  updateProfile,
  sendPasswordResetEmail,
} from '@react-native-firebase/auth';

import {
  doc,
  setDoc,
  getDoc,
} from '@react-native-firebase/firestore';

import { auth, db } from '../services/firebase';
import { COLORS } from '../theme/colors';

const ProfileScreen = () => {
  const user = auth.currentUser;

  const [name, setName] = useState(
    user?.displayName || user?.email?.split('@')[0] || 'Unplug User',
  );
  const [email] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');

  const [editName, setEditName] = useState(name);
  const [editPhone, setEditPhone] = useState('');
  const [editBio, setEditBio] = useState('');

  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [dailyReminder, setDailyReminder] = useState(true);
  const [challengeReminder, setChallengeReminder] = useState(true);
  const [weeklySummary, setWeeklySummary] = useState(false);

  // Load additional user information from Firestore
  React.useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;

      try {
        const profileRef = doc(db, 'users', user.uid);
        const profileSnapshot = await getDoc(profileRef);

        if (profileSnapshot.exists()) {
          const data = profileSnapshot.data();

          setPhone(data.phone || '');
          setBio(data.bio || '');
        }
      } catch (error) {
        console.log('Profile loading error:', error);
      }
    };

    loadProfile();
  }, [user]);

  // Open edit form
  const openEditProfile = () => {
    setEditName(name);
    setEditPhone(phone);
    setEditBio(bio);
    setEditVisible(true);
  };

  // Save profile details
  const saveProfile = async () => {
    if (!user) {
      Alert.alert('Error', 'Please log in again.');
      return;
    }

    if (!editName.trim()) {
      Alert.alert('Invalid name', 'Please enter your full name.');
      return;
    }

    try {
      setSaving(true);

      // Update Firebase Authentication display name
      await updateProfile(user, {
        displayName: editName.trim(),
      });

      // Save additional information in Firestore
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          name: editName.trim(),
          email: user.email || '',
          phone: editPhone.trim(),
          bio: editBio.trim(),
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );

      setName(editName.trim());
      setPhone(editPhone.trim());
      setBio(editBio.trim());

      setEditVisible(false);

      Alert.alert('Success 💜', 'Your profile details have been saved.');
    } catch (error) {
      console.log('Profile save error:', error);
      Alert.alert(
        'Save failed',
        'Unable to save your details. Check your internet connection and Firestore permissions.',
      );
    } finally {
      setSaving(false);
    }
  };

  // Password reset
  const resetPassword = () => {
    if (!email) return;

    Alert.alert(
      'Reset password',
      `Send a password reset link to ${email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            try {
              await sendPasswordResetEmail(auth, email);
              Alert.alert('Email sent', 'Check your inbox for the reset link.');
            } catch (error) {
              Alert.alert('Error', 'Unable to send the reset email.');
            }
          },
        },
      ],
    );
  };

  // Logout
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut(auth);
          } catch (error) {
            Alert.alert('Error', 'Unable to log out.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.heading}>My Profile 👤</Text>
          <Text style={styles.subtitle}>
            Your personal space to reconnect.
          </Text>
        </View>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{email}</Text>

          <View style={styles.memberBadge}>
            <Text style={styles.memberBadgeText}>🌿 Unplug Member</Text>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={openEditProfile}
            activeOpacity={0.7}
          >
            <Text style={styles.editButtonText}>✎ Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Personal information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <View style={styles.menuCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Full name</Text>
              <Text style={styles.detailValue}>{name}</Text>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Email address</Text>
              <Text style={styles.detailValue}>{email}</Text>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Phone number</Text>
              <Text style={styles.detailValue}>
                {phone || 'Not added'}
              </Text>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>About me</Text>
              <Text style={styles.detailValue}>
                {bio || 'Not added'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.editDetailsButton}
              onPress={openEditProfile}
            >
              <Text style={styles.actionText}>Edit personal details →</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Progress */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Progress</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>⏱️</Text>
              <Text style={styles.statValue}>2.5 hrs</Text>
              <Text style={styles.statLabel}>Time reclaimed</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={styles.statValue}>3 days</Text>
              <Text style={styles.statLabel}>Current streak</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statEmoji}>🏆</Text>
              <Text style={styles.statValue}>4</Text>
              <Text style={styles.statLabel}>Challenges</Text>
            </View>
          </View>

          <Text style={styles.helperText}>
            These are sample statistics. Actual activity will be connected later.
          </Text>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manage Notifications</Text>

          <View style={styles.menuCard}>
            <View style={styles.notificationRow}>
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>🌅 Daily reminders</Text>
                <Text style={styles.menuSubtitle}>Mindful daily reminders</Text>
              </View>
              <TouchableOpacity
                onPress={() => setDailyReminder(!dailyReminder)}
                style={[styles.toggle, dailyReminder && styles.toggleOn]}
              >
                <Text style={styles.toggleText}>{dailyReminder ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.notificationRow}>
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>🎯 Challenge reminders</Text>
                <Text style={styles.menuSubtitle}>Daily challenge updates</Text>
              </View>
              <TouchableOpacity
                onPress={() => setChallengeReminder(!challengeReminder)}
                style={[styles.toggle, challengeReminder && styles.toggleOn]}
              >
                <Text style={styles.toggleText}>{challengeReminder ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.menuDivider} />

            <View style={styles.notificationRow}>
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>📊 Weekly summary</Text>
                <Text style={styles.menuSubtitle}>Weekly activity report</Text>
              </View>
              <TouchableOpacity
                onPress={() => setWeeklySummary(!weeklySummary)}
                style={[styles.toggle, weeklySummary && styles.toggleOn]}
              >
                <Text style={styles.toggleText}>{weeklySummary ? 'ON' : 'OFF'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.helperText}>
            These are currently interface preferences. Actual notifications
            will be integrated separately.
          </Text>
        </View>

        {/* Privacy and security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy & Security</Text>

          <View style={styles.menuCard}>
            <View style={styles.securityRow}>
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>🔐 Email verification</Text>
                <Text style={styles.menuSubtitle}>
                  {user?.emailVerified ? 'Email verified' : 'Email not verified'}
                </Text>
              </View>
              <Text style={styles.statusText}>
                {user?.emailVerified ? 'Verified ✓' : 'Pending'}
              </Text>
            </View>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.securityRow}
              onPress={resetPassword}
            >
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>🔑 Reset password</Text>
                <Text style={styles.menuSubtitle}>Receive a secure reset link</Text>
              </View>
              <Text style={styles.actionText}>Open →</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <View style={styles.securityRow}>
              <View style={styles.menuDetails}>
                <Text style={styles.menuTitle}>🆔 Account ID</Text>
                <Text style={styles.uidText}>{user?.uid || 'Unavailable'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>↪  Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Made with 💜 for a more mindful life.
        </Text>
      </ScrollView>

      {/* Edit profile modal */}
      <Modal
        visible={editVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Your Details ✨</Text>
            <Text style={styles.modalSubtitle}>
              Update your personal information below.
            </Text>

            <Text style={styles.inputLabel}>Full name *</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your full name"
              placeholderTextColor={COLORS.secondaryText}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Email address</Text>
            <View style={[styles.input, styles.readOnlyInput]}>
              <Text style={styles.readOnlyText}>{email}</Text>
            </View>

            <Text style={styles.inputLabel}>Phone number</Text>
            <TextInput
              style={styles.input}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Enter your phone number"
              placeholderTextColor={COLORS.secondaryText}
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>About me</Text>
            <TextInput
              style={[styles.input, styles.bioInput]}
              value={editBio}
              onChangeText={setEditBio}
              placeholder="Tell us something about yourself..."
              placeholderTextColor={COLORS.secondaryText}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.saveButton}
              onPress={saveProfile}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>
                {saving ? 'Saving...' : 'Save Details'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setEditVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, paddingTop: 30,},
  header: { paddingHorizontal: 22, paddingTop: 22, paddingBottom: 20 },
  heading: { fontSize: 25, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.secondaryText, marginTop: 7 },
  profileCard: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 20,
    padding: 22,
    borderRadius: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 85, height: 85, borderRadius: 43,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 35, fontWeight: '800', color: COLORS.primary },
  name: { fontSize: 21, fontWeight: '800', color: COLORS.text, marginTop: 14 },
  email: { fontSize: 13, color: COLORS.secondaryText, marginTop: 5 },
  memberBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 15, paddingVertical: 8,
    borderRadius: 20, marginTop: 14,
  },
  memberBadgeText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  editButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 25, paddingVertical: 12,
    borderRadius: 13, marginTop: 17,
  },
  editButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  section: { marginTop: 27, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 14 },
  menuCard: {
    backgroundColor: COLORS.surface, borderRadius: 18,
    paddingHorizontal: 15, borderWidth: 1, borderColor: COLORS.border,
  },
  detailRow: { paddingVertical: 13 },
  detailLabel: { fontSize: 11, color: COLORS.secondaryText },
  detailValue: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 5 },
  editDetailsButton: { paddingVertical: 15, alignItems: 'center' },
  actionText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 9 },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 17,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  statEmoji: { fontSize: 22 },
  statValue: { fontSize: 15, fontWeight: '800', color: COLORS.primary, marginTop: 9 },
  statLabel: { fontSize: 10, color: COLORS.secondaryText, marginTop: 5, textAlign: 'center' },
  helperText: { fontSize: 11, color: COLORS.secondaryText, marginTop: 9, lineHeight: 17 },
  menuDivider: { height: 1, backgroundColor: COLORS.border },
  notificationRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  menuDetails: { flex: 1 },
  menuTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  menuSubtitle: { fontSize: 11, color: COLORS.secondaryText, marginTop: 4 },
  toggle: {
    backgroundColor: COLORS.border, paddingHorizontal: 12,
    paddingVertical: 7, borderRadius: 15,
  },
  toggleOn: { backgroundColor: COLORS.primary },
  toggleText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  securityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  statusText: { color: COLORS.success, fontSize: 11, fontWeight: '700' },
  uidText: { fontSize: 10, color: COLORS.secondaryText, marginTop: 5 },
  logoutButton: {
    marginHorizontal: 20, marginTop: 28,
    backgroundColor: '#FCEAEA', paddingVertical: 16,
    borderRadius: 16, alignItems: 'center',
  },
  logoutText: { color: COLORS.danger, fontSize: 15, fontWeight: '700' },
  footer: { textAlign: 'center', color: COLORS.secondaryText, fontSize: 11, marginTop: 22, marginBottom: 25 },
  modalOverlay: {
    flex: 1, backgroundColor: '#00000080',
    justifyContent: 'center', paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface, borderRadius: 22,
    padding: 22, elevation: 10,
  },
  modalTitle: { fontSize: 21, fontWeight: '800', color: COLORS.text },
  modalSubtitle: { fontSize: 12, color: COLORS.secondaryText, marginTop: 6, marginBottom: 18 },
  inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 7 },
  input: {
    backgroundColor: COLORS.background, borderWidth: 1,
    borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: 13, paddingVertical: 12,
    color: COLORS.text, fontSize: 13, marginBottom: 14,
  },
  readOnlyInput: { justifyContent: 'center', minHeight: 45 },
  readOnlyText: { color: COLORS.secondaryText, fontSize: 13 },
  bioInput: { height: 75 },
  saveButton: {
    backgroundColor: COLORS.primary, borderRadius: 13,
    paddingVertical: 15, alignItems: 'center', marginTop: 5,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: 13 },
  cancelButtonText: { color: COLORS.secondaryText, fontWeight: '600' },
});

export default ProfileScreen;
