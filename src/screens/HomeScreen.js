import React, { useLayoutEffect, useRef } from 'react';
import { Text, View, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';

export default function HomeScreen({ navigation }) {
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // 🟢 FEATURE 4: Double-Tap Panic Button Logic
  const tapTimer = useRef(null);
  const handlePanicTap = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      navigation.replace('Auth'); // Insta-Lock the Vault!
    } else {
      tapTimer.current = setTimeout(() => {
        tapTimer.current = null;
        // Do nothing on single tap since we are already on Home
      }, 250);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      {/* 🟢 APPLYING PANIC BUTTON HEADER */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePanicTap}
        style={[styles.globalHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16 }]}
      >
        <Image source={require('../../assets/logo.png')} style={{ width: 28, height: 28, marginRight: 10 }} resizeMode="contain" />
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', includeFontPadding: false, textAlignVertical: 'center', lineHeight: 28 }}>
          HE<Text style={{ color: '#D4339A' }}>X</Text>ORA
        </Text>
      </TouchableOpacity>

      <View style={styles.homeContainer}>

        <TouchableOpacity style={[styles.menuBlock, { borderLeftColor: '#3fba6e' }]} onPress={() => navigation.navigate('Auth', { target: 'InvestmentsFeed' })}>
          <Text style={styles.menuBlockTitle}>Investment Transaction</Text>
          <Ionicons name="swap-horizontal" size={40} color="#3fba6e" />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuBlock, { borderLeftColor: '#00D2FF' }]} onPress={() => navigation.navigate('InvestmentTracker')}>
          <Text style={styles.menuBlockTitle}>Investment Tracker</Text>
          <Ionicons name="trending-up" size={40} color="#00D2FF" />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuBlock, { borderLeftColor: '#ba953f' }]} onPress={() => navigation.navigate('Auth', { target: 'ExpenseTransaction' })}>
          <Text style={styles.menuBlockTitle}>Expense Transaction</Text>
          <Ionicons name="receipt-outline" size={40} color="#ba953f" />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuBlock, { borderLeftColor: '#9442d4', marginBottom: 0 }]} onPress={() => navigation.navigate('ExpenseTracker')}>
          <Text style={styles.menuBlockTitle}>Expense Tracker</Text>
          <Ionicons name="pie-chart-outline" size={40} color="#9442d4" />
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
}
