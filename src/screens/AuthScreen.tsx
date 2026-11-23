
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
  updateProfile,
} from '@react-native-firebase/auth';

import {
  GoogleSignin,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

import { auth } from '../services/firebase';
import { COLORS } from '../theme/colors';

// Google Sign-In configuration
GoogleSignin.configure({
  webClientId:
    '731903423274-s0pqlpf8e1othqjqtsd6da6ottgt1vb5.apps.googleusercontent.com',
  offlineAccess: false,
});

// Email validation: accepts .com, .co, .co.in, .org, etc.
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(email.trim()) && !email.includes('..');
};

const AuthScreen = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!isLogin && !name.trim()) {
      Alert.alert('Missing name', 'Please enter your full name.');
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Weak password',
        'Password must contain at least 6 characters.',
      );
      return;
    }

    try {
      setLoading(true);

      if (isLogin) {
        await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password,
        );
      } else {
        const credential = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password,
        );

        if (name.trim()) {
          await updateProfile(credential.user, {
            displayName: name.trim(),
          });
        }
      }

      // App.tsx authentication listener handles navigation.
    } catch (error: any) {
      console.log('Email authentication error:', error);

      let message = 'Something went wrong. Please try again.';

      if (error?.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Please log in.';
      } else if (error?.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (error?.code === 'auth/invalid-credential') {
        message = 'Incorrect email or password.';
      } else if (error?.code === 'auth/user-not-found') {
        message = 'No account found with this email.';
      } else if (error?.code === 'auth/wrong-password') {
        message = 'Incorrect password.';
      } else if (error?.code === 'auth/weak-password') {
        message = 'Please choose a stronger password.';
      } else if (error?.message) {
        message = error.message;
      }

      Alert.alert(isLogin ? 'Login failed' : 'Signup failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);

      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const response = await GoogleSignin.signIn();

      if (!isSuccessResponse(response)) {
        return;
      }

      const idToken = response.data.idToken;

      if (!idToken) {
        Alert.alert(
          'Google Sign-In Error',
          'Could not retrieve Google ID token. Please try again.',
        );
        return;
      }

      const googleCredential =
        GoogleAuthProvider.credential(idToken);

      await signInWithCredential(auth, googleCredential);

      // App.tsx authentication listener handles navigation.
    } catch (error: any) {
      if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
        return;
      }

    console.log(
  'GOOGLE SIGN-IN ERROR DETAILS:',
  JSON.stringify(
    {
      code: error?.code,
      message: error?.message,
      details: error,
    },
    null,
    2,
  ),
);
      let message = 'Unable to sign in with Google. Please try again.';

      if (error?.code === statusCodes.IN_PROGRESS) {
        message = 'Google Sign-In is already in progress.';
      } else if (
        error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
      ) {
        message = 'Google Play Services is unavailable or needs updating.';
      } else if (error?.code === 'auth/account-exists-with-different-credential') {
        message =
          'An account already exists with this email using another sign-in method.';
      } else if (error?.message) {
        message = error.message;
      }

      Alert.alert('Google Sign-In Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>unplug.</Text>
          <Text style={styles.heading}>
            {isLogin ? 'Welcome back.' : 'Create account.'}
          </Text>
          <Text style={styles.subtitle}>
            Reconnect with life, one moment at a time.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {isLogin ? 'Login to your account' : 'Create your account'}
          </Text>

          {!isLogin && (
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor={COLORS.secondaryText}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor={COLORS.secondaryText}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={COLORS.secondaryText}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleEmailAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isLogin ? 'Login' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleSignIn}
            disabled={loading}
          >
            <Text style={styles.googleIcon}>G</Text>
            <Text style={styles.googleButtonText}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchButton}
            onPress={() => {
              setIsLogin(!isLogin);
              setName('');
              setEmail('');
              setPassword('');
            }}
          >
            <Text style={styles.switchText}>
              {isLogin
                ? "Don't have an account? "
                : 'Already have an account? '}
              <Text style={styles.switchHighlight}>
                {isLogin ? 'Sign up' : 'Login'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Take a break. Make a connection.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 35,
  },
  header: {
    marginBottom: 28,
  },
  logo: {
    color: COLORS.primary,
    fontSize: 34,
    fontWeight: '900',
    marginBottom: 14,
  },
  heading: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: COLORS.secondaryText,
    fontSize: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 20,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 15,
    color: COLORS.text,
    fontSize: 14,
    marginBottom: 14,
    backgroundColor: COLORS.background,
  },
  primaryButton: {
    height: 54,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    color: COLORS.secondaryText,
    fontSize: 12,
    fontWeight: '600',
    marginHorizontal: 14,
  },
  googleButton: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleIcon: {
    color: '#4285F4',
    fontSize: 21,
    fontWeight: '900',
    marginRight: 12,
  },
  googleButtonText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  switchButton: {
    marginTop: 22,
    alignItems: 'center',
  },
  switchText: {
    color: COLORS.secondaryText,
    fontSize: 13,
  },
  switchHighlight: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    color: COLORS.secondaryText,
    fontSize: 12,
    marginTop: 28,
  },
});

export default AuthScreen;
