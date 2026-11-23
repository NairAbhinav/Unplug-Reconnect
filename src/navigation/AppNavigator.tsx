
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/HomeScreen';
import FocusScreen from '../screens/FocusScreen';
import ChallengesScreen from '../screens/ChallengesScreen';
import MoodScreen from '../screens/MoodScreen';
import ProfileScreen from '../screens/ProfileScreen';

import { COLORS } from '../theme/colors';

const Tab = createBottomTabNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,

          // Active and inactive tab colors
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.secondaryText,

          // Tab bar appearance
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.border,
            height: 70,
            paddingTop: 8,
            paddingBottom: 8,
          },

          // Highlight active label
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },

          // Highlight active icon
          tabBarIcon: ({ focused, color }) => {
            let icon = '';

            switch (route.name) {
              case 'Home':
                icon = '⌂';
                break;
              case 'Focus':
                icon = '◷';
                break;
              case 'Challenges':
                icon = '✦';
                break;
              case 'Mood':
                icon = '♡';
                break;
              case 'Profile':
                icon = '○';
                break;
            }

            return (
              <View
                style={[
                  styles.iconContainer,
                  focused && styles.activeIconContainer,
                ]}
              >
                <Text
                  style={[
                    styles.tabIcon,
                    { color },
                    focused && styles.activeTabIcon,
                  ]}
                >
                  {icon}
                </Text>
              </View>
            );
          },
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{ tabBarLabel: 'Home' }}
        />

        <Tab.Screen
          name="Focus"
          component={FocusScreen}
          options={{ tabBarLabel: 'Focus' }}
        />

        <Tab.Screen
          name="Challenges"
          component={ChallengesScreen}
          options={{ tabBarLabel: 'Challenges' }}
        />

        <Tab.Screen
          name="Mood"
          component={MoodScreen}
          options={{ tabBarLabel: 'Mood' }}
        />

        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ tabBarLabel: 'Profile' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    width: 42,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeIconContainer: {
    backgroundColor: COLORS.primaryLight,
  },

  tabIcon: {
    fontSize: 23,
  },

  activeTabIcon: {
    fontWeight: '800',
  },
});

export default AppNavigator;
