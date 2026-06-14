import React from 'react';
import { View, TouchableOpacity, Text, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function BottomNav({ navigation, activeRoute, mode = 'investment' }) {

  const investmentNav = [
    { label: 'Investment Tracker', route: 'InvestmentTracker', icon: 'bar-chart' },
    { label: 'Transaction', route: 'InvestmentsFeed', icon: 'swap-horizontal' }
  ];

  const expenseNav = [
    { label: 'Expense Tracker', route: 'ExpenseTracker', icon: 'pie-chart' },
    { label: 'Transaction', route: 'ExpenseTransaction', icon: 'receipt' }
  ];

  const navItems = mode === 'expense' ? expenseNav : investmentNav;

  return (
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }} pointerEvents="box-none">

      <LinearGradient
        colors={['transparent', 'rgba(13, 13, 18, 0.8)', 'rgba(13, 13, 18, 1)']}
        locations={[0, 0.4, 1]}
        style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          height: Platform.OS === 'ios' ? 140 : 120,
        }}
        pointerEvents="none"
      />

      <View style={{
        alignSelf: 'center',
        width: '70%',
        flexDirection: 'row',
        backgroundColor: '#1E1E2A',
        borderRadius: 50,
        paddingVertical: 12,
        marginBottom: Platform.OS === 'ios' ? 35 : 25,
        justifyContent: 'space-evenly',
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#333344',
      }}>
        {navItems.map((item, index) => {
          const isActive = activeRoute === item.route;
          const activeColor = mode === 'expense' ? '#D4339A' : '#00D2FF';
          const iconColor = isActive ? activeColor : '#888899';

          return (
            <TouchableOpacity
              key={index}
              activeOpacity={0.7}
              onPress={() => {
                if (!isActive) {
                  // 🟢 BUG FIX: Intercept Transactions and route to the Vault!
                  if (item.label === 'Transaction') {
                    navigation.navigate('Auth', { target: item.route });
                  } else {
                    navigation.navigate(item.route);
                  }
                }
              }}
              style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}
            >
              <Ionicons
                name={isActive ? item.icon : `${item.icon}-outline`}
                size={24}
                color={iconColor}
              />
              <Text
                style={{
                  color: iconColor,
                  fontSize: 10,
                  fontWeight: isActive ? 'bold' : '500',
                  marginTop: 4,
                  textAlign: 'center'
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
