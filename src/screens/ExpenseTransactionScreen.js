import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Text, View, TextInput, Alert, ActivityIndicator, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { styles } from '../styles';
import { API_URL, formatCur } from '../utils/helpers';
import BottomNav from '../components/BottomNav';

export default function ExpenseTransactionScreen({ navigation }) {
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
        navigation.navigate('Home'); // Normal Single Tap
      }, 250);
    }
  };

  const [totalBalance, setTotalBalance] = useState('Loading...');
  const [cashBalance, setCashBalance] = useState('Loading...');
  const [onlineBalance, setOnlineBalance] = useState('Loading...');
  const [dateObj, setDateObj] = useState(new Date());
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [type, setType] = useState('Expense');
  const [category, setCategory] = useState('Food & Dining');
  const [customCategory, setCustomCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Online');
  const [merchant, setMerchant] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const incomeCategories = ['Salary', 'Investments Dividend', 'Freelance / Business', 'Gifts', 'Miscellaneous Income', '+ Add Custom...'];
  const expenseCategories = ['Food & Dining', 'Groceries', 'Utilities (Gas/Electricity)', 'Broadband & Mobile', 'Subscriptions', 'Education & Courses', 'Health & Fitness', 'Transportation', 'Shopping', 'Miscellaneous', '+ Add Custom...'];

  useEffect(() => { fetchBalances(); }, []);
  useEffect(() => { setCategory(type === 'Income' ? incomeCategories[0] : expenseCategories[0]); setCustomCategory(''); }, [type]);

  const fetchBalances = async () => {
    try {
      let response = await fetch(`${API_URL}?tab=ExpenseTracker`);
      let result = await response.json();
      if (result.status === "Success" && result.summary) {
        setTotalBalance(formatCur(result.summary.totalBalance || 0));
        setCashBalance(formatCur(result.summary.cashBalance || 0));
        setOnlineBalance(formatCur(result.summary.onlineBalance || 0));
      } else {
        setTotalBalance('₹0.00'); setCashBalance('₹0.00'); setOnlineBalance('₹0.00');
      }
    } catch (error) { setTotalBalance('Error'); setCashBalance('Error'); setOnlineBalance('Error'); }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) { setDateObj(selectedDate); setDateStr(selectedDate.toISOString().split('T')[0]); }
  };

  // 🟢 QUICK-FILL HABITS LOGIC
  const quickHabits = [
    { icon: '☕', label: 'Coffee', category: 'Food & Dining', merchant: 'Cafe / Tea', amount: '150', type: 'Expense' },
    { icon: '🍔', label: 'Swiggy', category: 'Food & Dining', merchant: 'Swiggy', amount: '350', type: 'Expense' },
    { icon: '🚕', label: 'Uber', category: 'Transportation', merchant: 'Uber / Rapido', amount: '200', type: 'Expense' }
  ];

  const applyQuickHabit = (habit) => {
    setType(habit.type);
    setCategory(habit.category);
    setMerchant(habit.merchant);
    setAmount(habit.amount);
    setPaymentMethod('Online');
  };

  const submitTransaction = async () => {
    if (!amount) { Alert.alert("Missing Info", "Please provide a valid transaction amount."); return; }
    let finalCategory = category;
    if (category === '+ Add Custom...') {
      if (!customCategory.trim()) { Alert.alert("Missing Info", "Please type your custom category name."); return; }
      finalCategory = customCategory.trim();
    }
    setIsLoading(true);
    const payload = { action: "logExpense", date: dateStr, type: type, category: finalCategory, amount: parseFloat(amount), paymentMethod: paymentMethod, merchant: merchant.trim(), notes: notes };
    try {
      let response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      let result = await response.json();
      if (result.status === "Success") {
        Alert.alert("Success!", "Ledger Entry Added Successfully.");
        setAmount(''); setMerchant(''); setNotes(''); setCustomCategory('');
        setCategory(type === 'Income' ? incomeCategories[0] : expenseCategories[0]);
        fetchBalances();
      } else { Alert.alert("Error", result.message || "Execution blocked by database."); }
    } catch (error) { Alert.alert("Network Error", "Failed to connect to spreadsheet pipeline."); }
    finally { setIsLoading(false); }
  };

  const themeAccent = type === 'Income' ? '#3fba6e' : '#D4339A';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      {/* 🟢 APPLYING PANIC BUTTON HEADER */}
      <TouchableOpacity activeOpacity={0.9} onPress={handlePanicTap} style={[styles.globalHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16 }]}>
        <Image source={require('../../assets/logo.png')} style={{ width: 28, height: 28, marginRight: 10 }} resizeMode="contain" />
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', includeFontPadding: false, textAlignVertical: 'center', lineHeight: 28 }}>HE<Text style={{ color: '#D4339A' }}>X</Text>ORA</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#0D0D12' }}>
        <ScrollView contentContainerStyle={[styles.scrollContainer, { paddingHorizontal: '5%', paddingBottom: 130 }]} keyboardShouldPersistTaps="handled">

          <View style={styles.dashboardCard}>
            <Text style={styles.dashboardHeader}>CASH FLOW TERMINAL</Text>
            <View style={styles.balanceRow}>
              <View style={styles.metricBox}><Text style={styles.balanceLabel}>TOTAL NET</Text><Text style={[styles.balanceValue, { fontSize: 15, color: '#FFF' }]}>{totalBalance}</Text></View>
              <View style={styles.metricBox}><Text style={styles.balanceLabel}>CASH WALLET</Text><Text style={[styles.balanceValue, { fontSize: 15, color: '#ba953f' }]}>{cashBalance}</Text></View>
              <View style={styles.metricBox}><Text style={styles.balanceLabel}>ONLINE BANK</Text><Text style={[styles.balanceValue, { fontSize: 15, color: '#4270d4' }]}>{onlineBalance}</Text></View>
            </View>
          </View>

          {/* 🟢 QUICK-FILL BUTTONS UI */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
            {quickHabits.map((habit, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => applyQuickHabit(habit)}
                style={{ flex: 1, backgroundColor: '#1E1E2A', paddingVertical: 12, marginHorizontal: 4, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: '#333344' }}
              >
                <Text style={{ fontSize: 16, marginBottom: 4 }}>{habit.icon}</Text>
                <Text style={{ color: '#A0A0B0', fontSize: 10, fontWeight: 'bold' }}>{habit.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>TRANSACTION TYPE</Text>
          <View style={[styles.pickerContainer, { borderColor: themeAccent }]}>
            <Picker selectedValue={type} onValueChange={(val) => setType(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor={themeAccent}>
              <Picker.Item label="Expense / Outflow" value="Expense" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Income / Inflow" value="Income" color={Platform.OS === 'android' ? '#FFF' : undefined} />
            </Picker>
          </View>

          <Text style={styles.label}>DATE (YYYY-MM-DD)</Text>
          <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.inputText}>{dateStr}</Text>
          </TouchableOpacity>
          {showDatePicker && (<DateTimePicker value={dateObj} mode="date" display="default" onChange={handleDateChange} maximumDate={new Date()} />)}

          <Text style={styles.label}>AMOUNT (₹)</Text>
          <TextInput style={[styles.input, { fontSize: 24, fontWeight: 'bold', color: themeAccent }]} value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#555" />

          <Text style={styles.label}>CATEGORY</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={category} onValueChange={(val) => setCategory(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor={themeAccent}>
              {(type === 'Income' ? incomeCategories : expenseCategories).map((catName) => (
                <Picker.Item key={catName} label={catName} value={catName} color={Platform.OS === 'android' ? '#FFF' : undefined} />
              ))}
            </Picker>
          </View>

          {category === '+ Add Custom...' && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.label}>CUSTOM CATEGORY NAME</Text>
              <TextInput style={[styles.input, { borderColor: themeAccent, borderWidth: 1 }]} value={customCategory} onChangeText={setCustomCategory} placeholder="Type your own category..." placeholderTextColor="#555" color="#FFF" autoFocus={true} />
            </View>
          )}

          <Text style={styles.label}>ACCOUNT / WALLET MODE</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={paymentMethod} onValueChange={(val) => setPaymentMethod(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor={themeAccent}>
              <Picker.Item label="Online (UPI / Cards / NetBanking)" value="Online" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Physical Cash" value="Cash" color={Platform.OS === 'android' ? '#FFF' : undefined} />
            </Picker>
          </View>

          <Text style={styles.label}>{type === 'Income' ? "SOURCE / PAYER" : "MERCHANT / PAYEE"}</Text>
          <TextInput style={styles.input} value={merchant} onChangeText={setMerchant} placeholder={type === 'Income' ? "e.g., Company Name, Client, Dividend..." : "e.g., Swiggy, Indane, Jio..."} placeholderTextColor="#555" color="#FFF" />

          <Text style={styles.label}>NOTES</Text>
          <TextInput style={styles.input} value={notes} onChangeText={setNotes} placeholder="Optional notes..." placeholderTextColor="#555" color="#FFF" />

          {isLoading ? (
            <ActivityIndicator size="large" color={themeAccent} style={{ marginTop: 40 }} />
          ) : (
            <TouchableOpacity style={[styles.button, { backgroundColor: themeAccent }]} onPress={submitTransaction}>
              <Text style={[styles.buttonText, { color: '#FFF' }]}>EXECUTE ENTRY</Text>
            </TouchableOpacity>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNav navigation={navigation} activeRoute="ExpenseTransaction" mode="expense" />
    </SafeAreaView>
  );
}
