import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, Theme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Text, StyleSheet, ActivityIndicator, View } from 'react-native';

// Auth
import { AuthProvider, useAuth } from './src/context/AuthContext';

// Screens
import { SpeedCountScreen } from './src/screens/SpeedCountScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { AdminScreen } from './src/screens/AdminScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// Navigation types
type RootTabParamList = {
  SpeedCount: undefined;
  Dashboard: undefined;
  Admin: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

// Simple tab bar icons using text
function TabBarIcon({ name, focused }: { name: string; focused: boolean }) {
  const getIcon = () => {
    switch (name) {
      case 'SpeedCount':
        return '⚡';
      case 'Dashboard':
        return '📊';
      case 'Admin':
        return '⚙️';
      default:
        return '•';
    }
  };

  return (
    <Text style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      {getIcon()}
    </Text>
  );
}

// Dark theme for navigation
const DarkTheme: Theme = {
  dark: true,
  colors: {
    primary: '#6366F1',
    background: '#111827',
    card: '#1F2937',
    text: '#F9FAFB',
    border: '#374151',
    notification: '#EF4444',
  },
  fonts: {
    regular: {
      fontFamily: 'System',
      fontWeight: '400',
    },
    medium: {
      fontFamily: 'System',
      fontWeight: '500',
    },
    bold: {
      fontFamily: 'System',
      fontWeight: '700',
    },
    heavy: {
      fontFamily: 'System',
      fontWeight: '800',
    },
  },
};

// Main tabs for authenticated users
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => (
          <TabBarIcon name={route.name} focused={focused} />
        ),
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: '#6B7280',
        tabBarLabelStyle: styles.tabBarLabel,
      })}
    >
      <Tab.Screen
        name="SpeedCount"
        component={SpeedCountScreen}
        options={{ tabBarLabel: 'Speed' }}
      />
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="Admin"
        component={AdminScreen}
        options={{ tabBarLabel: 'Admin' }}
      />
    </Tab.Navigator>
  );
}

// Auth screens for unauthenticated users
function AuthScreens() {
  const [showLogin, setShowLogin] = useState(true);

  if (showLogin) {
    return (
      <LoginScreen onNavigateToRegister={() => setShowLogin(false)} />
    );
  }

  return (
    <RegisterScreen onNavigateToLogin={() => setShowLogin(true)} />
  );
}

// Loading screen while checking auth state
function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#6366F1" />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );
}

// Root navigator that checks auth state
function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return isAuthenticated ? <MainTabs /> : <AuthScreens />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NavigationContainer theme={DarkTheme}>
          <StatusBar style="light" />
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#1F2937',
    borderTopColor: '#374151',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 8,
    height: 64,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  tabIcon: {
    fontSize: 22,
  },
  tabIconFocused: {
    transform: [{ scale: 1.1 }],
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9CA3AF',
    marginTop: 16,
    fontSize: 16,
  },
});
