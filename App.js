import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// 1. IMPORT ALL MAIN SCREENS & NAVIGATORS
import SplashScreen from './src/screens/SplashScreen';
import HomeScreen from './src/screens/HomeScreen';
import InvestmentTrackerTabs from './src/screens/InvestmentTrackerTabs';
import InvestmentsFeedScreen from './src/screens/InvestmentsFeedScreen';
import ExpenseTrackerScreen from './src/screens/ExpenseTrackerScreen';
import ExpenseTransactionScreen from './src/screens/ExpenseTransactionScreen';
import AuthScreen from './src/screens/AuthScreen'; // 👈 The Vault Screen

// 2. INITIALIZE THE STACK
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Splash">

        {/* BOOT, AUTH, & HOME */}
        <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />

        {/* 🟢 ADDED: The Auth Screen is now registered in the stack 🟢 */}
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />

        <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />

        {/* INVESTMENT SIDE */}
        <Stack.Screen name="InvestmentTracker" component={InvestmentTrackerTabs} options={{ headerShown: false }} />
        <Stack.Screen name="InvestmentsFeed" component={InvestmentsFeedScreen} options={{ headerShown: false }} />

        {/* EXPENSE SIDE */}
        <Stack.Screen name="ExpenseTracker" component={ExpenseTrackerScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ExpenseTransaction" component={ExpenseTransactionScreen} options={{ headerShown: false }} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}
