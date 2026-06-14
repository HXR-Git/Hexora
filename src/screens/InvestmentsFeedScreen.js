import React, { useState, useEffect, useLayoutEffect } from 'react';
import { Text, View, TextInput, Alert, ActivityIndicator, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { styles } from '../styles';
import { API_URL, formatCur } from '../utils/helpers';

import BottomNav from '../components/BottomNav';

export default function InvestmentsFeedScreen({ navigation }) {

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const [dateObj, setDateObj] = useState(new Date());
  const [dateStr, setDateStr] = useState(new Date().toISOString().split('T')[0]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [strategy, setStrategy] = useState('Long Term');
  const [type, setType] = useState('Buy');
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [brokerage, setBrokerage] = useState('');
  const [notes, setNotes] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [portfolioValue, setPortfolioValue] = useState('Loading...');
  const [availableCash, setAvailableCash] = useState('Loading...');
  const [portfolioReturn, setPortfolioReturn] = useState('Loading...');
  const [liveTickerPrice, setLiveTickerPrice] = useState(null);
  const [fetchingPrice, setFetchingPrice] = useState(false);

  useEffect(() => {
    fetchBalances();
  }, []);

  const fetchBalances = async () => {
    try {
      let response = await fetch(`${API_URL}?tab=Dashboard`);
      let text = await response.text();

      let result;
      try {
        result = JSON.parse(text);
      } catch (err) {
        console.error("API DID NOT RETURN JSON:", text);
        Alert.alert("API Error", "The script returned HTML instead of JSON. Ensure you clicked 'Deploy as New Version' and set access to 'Anyone'.");
        setPortfolioValue('Error'); setAvailableCash('Error'); setPortfolioReturn('Error');
        return;
      }

      if (result.status === "Success" && result.summary) {
        setPortfolioValue(formatCur(result.summary.portfolioValue || 0));
        setAvailableCash(formatCur(result.summary.availableCash || 0));
        let returnPct = (parseFloat(result.summary.totalReturn || 0) * 100).toFixed(2);
        setPortfolioReturn((returnPct >= 0 ? '+' : '') + returnPct + '%');
      } else {
        Alert.alert("Data Error", result.message || "Missing summary data.");
        setPortfolioValue('Error'); setAvailableCash('Error'); setPortfolioReturn('Error');
      }
    } catch (error) {
      Alert.alert("Network Error", "Could not reach the server.");
      setPortfolioValue('Error'); setAvailableCash('Error'); setPortfolioReturn('Error');
    }
  };

  const fetchLivePrice = async () => {
    if (!ticker) {
      Alert.alert("Missing Ticker", "Please enter a valid ticker (e.g., NSE:RELIANCE).");
      return;
    }
    setFetchingPrice(true);
    setLiveTickerPrice(null);
    try {
      let response = await fetch(`${API_URL}?ticker=${encodeURIComponent(ticker.toUpperCase())}`);
      let result = await response.json();
      if (result.status === "Success" && result.price !== "N/A") {
        setLiveTickerPrice(formatCur(result.price));
        setPrice(result.price.toString());
      } else {
        setLiveTickerPrice("Not Found");
        Alert.alert("Not Found", "Could not find a live price for this ticker.");
      }
    } catch (error) {
      setLiveTickerPrice("Error");
    } finally {
      setFetchingPrice(false);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDateObj(selectedDate);
      setDateStr(selectedDate.toISOString().split('T')[0]);
    }
  };

  const submitTrade = async () => {
    if (strategy !== 'Bank' && (!ticker || !quantity || !price)) {
      Alert.alert("Missing Info", "Please fill in the Ticker/Source and Price/Amount.");
      return;
    }
    if (strategy === 'Bank' && !price) {
      Alert.alert("Missing Info", "Please enter the Total Amount.");
      return;
    }

    setIsLoading(true);
    let qtyNum = quantity ? parseFloat(quantity) : 0;
    let priceNum = price ? parseFloat(price) : 0;
    let brokerageNum = brokerage ? parseFloat(brokerage) : 0;

    let totalAmount = qtyNum > 0 ? (qtyNum * priceNum) : priceNum;

    const payload = {
      date: dateStr,
      strategyBucket: strategy,
      ticker: ticker.trim(),
      type: type,
      quantity: qtyNum || "",
      price: priceNum,
      totalAmount: totalAmount,
      brokerage: brokerageNum,
      notes: notes
    };

    try {
      let response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      let result = await response.json();

      if (result.status === "Success") {
        Alert.alert("Success!", "Trade Logged Successfully.");
        setTicker(''); setQuantity(''); setPrice(''); setBrokerage(''); setNotes(''); setLiveTickerPrice(null);
        fetchBalances();
      } else {
        Alert.alert("Google Error", result.message || "Failed to log trade.");
      }
    } catch (error) {
      Alert.alert("Network Error", "Failed to connect to the database.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      {/* 🟢 CLICKABLE GLOBAL HEXORA HEADER */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Home')}
        style={[styles.globalHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16 }]}
      >
        <Image
          source={require('../../assets/logo.png')}
          style={{ width: 28, height: 28, marginRight: 10 }}
          resizeMode="contain"
        />
        <Text style={{
          color: '#FFFFFF',
          fontSize: 24,
          fontWeight: '800',
          letterSpacing: 3,
          textTransform: 'uppercase',
          includeFontPadding: false,
          textAlignVertical: 'center',
          lineHeight: 28
        }}>
          HE<Text style={{ color: '#D4339A' }}>X</Text>ORA
        </Text>
      </TouchableOpacity>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#0D0D12' }}>

        <ScrollView contentContainerStyle={[styles.scrollContainer, { paddingHorizontal: '5%', paddingBottom: 130 }]} keyboardShouldPersistTaps="handled">

          <View style={styles.dashboardCard}>
            <Text style={styles.dashboardHeader}>PORTFOLIO TERMINAL</Text>
            <View style={styles.balanceRow}>
              <View style={styles.metricBox}>
                <Text style={styles.balanceLabel}>PORTFOLIO</Text>
                <Text style={[styles.balanceValue, { fontSize: 16 }]}>{portfolioValue}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.balanceLabel}>RETURN</Text>
                <Text style={[styles.balanceValue, { fontSize: 16, color: portfolioReturn.includes('-') ? '#ba3fae' : '#3fba6e' }]}>{portfolioReturn}</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.balanceLabel}>CASH</Text>
                <Text style={[styles.balanceValue, { fontSize: 16, color: '#4270d4' }]}>{availableCash}</Text>
              </View>
            </View>
          </View>

          <Text style={styles.label}>DATE (YYYY-MM-DD)</Text>
          <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.inputText}>{dateStr}</Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker value={dateObj} mode="date" display="default" onChange={handleDateChange} maximumDate={new Date()} />
          )}

          <Text style={styles.label}>INVESTMENT TYPE / FUNDS INPUT</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={strategy} onValueChange={(val) => setStrategy(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor="#3fba6e">
              <Picker.Item label="Long Term" value="Long Term" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Swing" value="Swing" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Mutual Fund" value="Mutual Fund" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Bank" value="Bank" color={Platform.OS === 'android' ? '#FFF' : undefined} />
            </Picker>
          </View>

          <Text style={styles.label}>TRANSACTION TYPE</Text>
          <View style={styles.pickerContainer}>
            <Picker selectedValue={type} onValueChange={(val) => setType(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor="#3fba6e">
              <Picker.Item label="Buy" value="Buy" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Sell" value="Sell" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="SIP" value="SIP" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Deposit" value="Deposit" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Withdrawal" value="Withdrawal" color={Platform.OS === 'android' ? '#FFF' : undefined} />
              <Picker.Item label="Dividend" value="Dividend" color={Platform.OS === 'android' ? '#FFF' : undefined} />
            </Picker>
          </View>

          <Text style={styles.label}>TICKER / SOURCE (e.g., NSE:VBL or Jio Bank)</Text>
          <View style={styles.tickerRow}>
            <TextInput
              style={[styles.input, {flex: 1, marginTop: 0}]}
              value={ticker}
              onChangeText={setTicker}
              placeholder="NSE:VBL"
              placeholderTextColor="#555"
              color="#FFF"
              autoCapitalize="characters"
              autoCorrect={false}
            />
            {strategy !== 'Bank' && (
              <TouchableOpacity style={styles.fetchButton} onPress={fetchLivePrice} disabled={fetchingPrice}>
                {fetchingPrice ? <ActivityIndicator size="small" color="#3fba6e" /> : <Text style={styles.fetchButtonText}>Get Price</Text>}
              </TouchableOpacity>
            )}
          </View>
          {liveTickerPrice && strategy !== 'Bank' && (
            <Text style={styles.livePriceText}>Live Price: <Text style={{color: '#3fba6e', fontWeight: 'bold'}}>{liveTickerPrice}</Text></Text>
          )}

          <Text style={styles.label}>QUANTITY (Leave blank for Bank Deposit)</Text>
          <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="0" placeholderTextColor="#555" color="#FFF" />

          <Text style={styles.label}>{quantity ? "PRICE PER UNIT (₹)" : "TOTAL AMOUNT (₹)"}</Text>
          <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#555" color="#FFF" />

          <Text style={styles.label}>CHARGES / BROKERAGE (₹)</Text>
          <TextInput style={styles.input} value={brokerage} onChangeText={setBrokerage} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#555" color="#FFF" />

          <Text style={styles.label}>NOTE / REASON</Text>
          <TextInput style={styles.input} value={notes} onChangeText={setNotes} placeholder="Enter logic or reason for trade..." placeholderTextColor="#555" color="#FFF" />

          {isLoading ? (
            <ActivityIndicator size="large" color="#3fba6e" style={{ marginTop: 40 }} />
          ) : (
            <TouchableOpacity style={styles.button} onPress={submitTrade}>
              <Text style={styles.buttonText}>EXECUTE</Text>
            </TouchableOpacity>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNav navigation={navigation} activeRoute="InvestmentsFeed" />

    </SafeAreaView>
  );
}
