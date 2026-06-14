import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const MASTER_PIN = process.env.EXPO_PUBLIC_AUTH_PIN;

export default function AuthScreen({ route, navigation }) {
  const [pin, setPin] = useState('');
  const [padNumbers, setPadNumbers] = useState([]);

  const targetScreen = route.params?.target || 'Home';

  // 🟢 FEATURE 1: Scramble the 1-9 numpad on load!
  useEffect(() => {
    let nums = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    setPadNumbers(nums);
  }, []);

  const handlePress = (num) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);

      if (newPin.length === 4) {
        if (newPin === MASTER_PIN) {
          navigation.replace(targetScreen);
        } else {
          Alert.alert('Access Denied', 'Incorrect Vault PIN.');
          setPin('');
        }
      }
    }
  };

  const handleDelete = () => setPin(pin.slice(0, -1));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.brandContainer}>
        <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.appName}>HE<Text style={styles.accent}>X</Text>ORA</Text>
        <Text style={styles.subtitle}>VERIFY TO EXECUTE</Text>
      </View>

      <View style={styles.pinContainer}>
        {[0, 1, 2, 3].map((_, idx) => (
          <View key={idx} style={[styles.pinDot, pin.length > idx && styles.pinDotFilled]} />
        ))}
      </View>

      <View style={styles.numPad}>
        {padNumbers.map((num) => (
          <TouchableOpacity key={num} style={styles.numButton} onPress={() => handlePress(num)}>
            <Text style={styles.numText}>{num}</Text>
          </TouchableOpacity>
        ))}
        <View style={styles.numButton} />
        <TouchableOpacity style={styles.numButton} onPress={() => handlePress('0')}>
          <Text style={styles.numText}>0</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.numButton} onPress={handleDelete}>
          <Ionicons name="backspace-outline" size={28} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.guestButton} onPress={() => navigation.goBack()}>
        <Ionicons name="close-circle-outline" size={20} color="#888899" style={{ marginRight: 8 }} />
        <Text style={styles.guestText}>Cancel Transaction</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D12', alignItems: 'center', justifyContent: 'center' },
  brandContainer: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 70, height: 70, marginBottom: 12 },
  appName: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', letterSpacing: 6, textTransform: 'uppercase' },
  accent: { color: '#D4339A' },
  subtitle: { color: '#4E4E61', fontSize: 12, fontWeight: '600', letterSpacing: 2, marginTop: 8 },
  pinContainer: { flexDirection: 'row', gap: 20, marginBottom: 50 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: '#333344', backgroundColor: 'transparent' },
  pinDotFilled: { backgroundColor: '#00D2FF', borderColor: '#00D2FF', shadowColor: '#00D2FF', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 10, elevation: 5 },
  numPad: { flexDirection: 'row', flexWrap: 'wrap', width: 280, justifyContent: 'center', gap: 15 },
  numButton: { width: 75, height: 75, borderRadius: 40, backgroundColor: '#1E1E2A', justifyContent: 'center', alignItems: 'center' },
  numText: { color: '#FFFFFF', fontSize: 28, fontWeight: '500' },
  guestButton: { flexDirection: 'row', alignItems: 'center', marginTop: 50, padding: 15 },
  guestText: { color: '#888899', fontSize: 14, fontWeight: '600' }
});
