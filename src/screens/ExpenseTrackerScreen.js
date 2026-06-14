import React, { useState, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { Text, View, ScrollView, RefreshControl, Image, ActivityIndicator, TouchableOpacity, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import { API_URL, formatCur, generateSmartInsights, getRelativeTime } from '../utils/helpers';
import BottomNav from '../components/BottomNav';

export default function ExpenseTrackerScreen({ navigation }) {
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const tapTimer = useRef(null);
  const handlePanicTap = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      navigation.replace('Auth');
    } else {
      tapTimer.current = setTimeout(() => {
        tapTimer.current = null;
        navigation.navigate('Home');
      }, 250);
    }
  };

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isStealthMode, setIsStealthMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // 🟢 NEW STATE: Transaction List Duration Filter
  const [txRange, setTxRange] = useState('All');

  const [summary, setSummary] = useState({ totalBalance: 0, cashBalance: 0, onlineBalance: 0 });
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [averages, setAverages] = useState({ avgIncome: 0, avgExpense: 0, avgSavingsRate: 0 });
  const [dailySpending, setDailySpending] = useState([]);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [activeDailyIdx, setActiveDailyIdx] = useState(null);
  const [activeMonthlyIdx, setActiveMonthlyIdx] = useState(null);
  const [catRange, setCatRange] = useState('All');

  const fetchData = async () => {
    try {
      let response = await fetch(`${API_URL}?tab=ExpenseTracker`);
      let result = await response.json();
      if (result.status === "Success" && result.transactions) {
        const rawTxList = result.transactions || [];
        setTransactions(rawTxList);

        const dailySpendingLocal = [];
        const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dayPad = String(d.getDate()).padStart(2, '0');
          const monthPad = String(d.getMonth() + 1).padStart(2, '0');
          dailySpendingLocal.push({ day: String(d.getDate()), label: `${shortMonths[d.getMonth()]} ${dayPad}`, keyYYYYMMDD: `${d.getFullYear()}-${monthPad}-${dayPad}`, keyDDMMYYYY: `${dayPad}-${monthPad}-${d.getFullYear()}`, amount: 0 });
        }

        let cashBalance = 0; let onlineBalance = 0;
        const catMap = {}; const monthlyMap = {};

        rawTxList.forEach(tx => {
          const amt = Number(tx.amount) || 0;
          const txType = String(tx.type).trim();
          const mode = String(tx.mode).trim();
          const cat = String(tx.category).trim();

          if (txType === 'Income') {
            if (mode === 'Cash') cashBalance += amt; else onlineBalance += amt;
          } else if (txType === 'Expense') {
            if (mode === 'Cash') cashBalance -= amt; else onlineBalance -= amt;
            if (!catMap[cat]) catMap[cat] = 0;
            catMap[cat] += amt;
          }

          if (txType === 'Expense') {
            const dailyMatch = dailySpendingLocal.find(d => d.keyYYYYMMDD === tx.date || d.keyDDMMYYYY === tx.date);
            if (dailyMatch) dailyMatch.amount += amt;
          }

          const parts = tx.date.split('-');
          if (parts.length === 3) {
            let yearStr = parts[0]; let monthStr = parts[1];
            if (yearStr.length !== 4) { yearStr = parts[2]; monthStr = parts[1]; }
            const mIdx = parseInt(monthStr, 10) - 1;
            const monthKey = `${shortMonths[mIdx]} ${yearStr.slice(-2)}`;
            if (!monthlyMap[monthKey]) monthlyMap[monthKey] = { month: monthKey, income: 0, expense: 0, sortKey: yearStr + monthStr };
            if (txType === 'Income') monthlyMap[monthKey].income += amt;
            if (txType === 'Expense') monthlyMap[monthKey].expense += amt;
          }
        });

        const sortedCategories = Object.keys(catMap).map(c => ({ name: c, value: catMap[c] })).sort((a, b) => b.value - a.value);
        const monthlyTrendsLocal = Object.values(monthlyMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

        let totalHistoricalIncome = 0; let totalHistoricalExpense = 0;
        monthlyTrendsLocal.forEach(m => { totalHistoricalIncome += m.income; totalHistoricalExpense += m.expense; });

        const numMonths = monthlyTrendsLocal.length || 1;
        const avgIncome = totalHistoricalIncome / numMonths;
        const avgExpense = totalHistoricalExpense / numMonths;
        const avgSavingsRate = avgIncome > 0 ? ((avgIncome - avgExpense) / avgIncome) * 100 : 0;

        setSummary({ totalBalance: cashBalance + onlineBalance, cashBalance, onlineBalance });
        setCategories(sortedCategories);
        setDailySpending(dailySpendingLocal);
        setMonthlyTrends(monthlyTrendsLocal);
        setAverages({ avgIncome, avgExpense, avgSavingsRate });
      }
    } catch (error) {} finally { setIsLoading(false); setRefreshing(false); }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, []));
  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const safeDaily = dailySpending || []; const safeMonthly = monthlyTrends || []; const safeTx = transactions || [];

  const generatedInsights = useMemo(() => {
    return generateSmartInsights(safeTx, averages.avgIncome);
  }, [safeTx, averages.avgIncome]);

  const maxDailySpend = safeDaily.length > 0 ? Math.max(...safeDaily.map(d => d.amount), 1) : 1;
  const maxMonthlyVal = safeMonthly.length > 0 ? Math.max(...safeMonthly.map(m => m.income + m.expense), 1) : 1;

  const parseDateLocal = (dStr) => {
    if (!dStr) return new Date(0);
    if (dStr.match(/^\d{2}-\d{2}-\d{4}$/)) { const parts = dStr.split('-'); return new Date(parts[2], parseInt(parts[1]) - 1, parts[0]); }
    return new Date(dStr);
  };

  const filteredCategories = useMemo(() => {
    let cutoffDate = new Date(0); const today = new Date();
    if (catRange === '1W') { cutoffDate = new Date(today); cutoffDate.setDate(today.getDate() - 7); }
    else if (catRange === '1M') { cutoffDate = new Date(today); cutoffDate.setMonth(today.getMonth() - 1); }
    else if (catRange === '3M') { cutoffDate = new Date(today); cutoffDate.setMonth(today.getMonth() - 3); }

    const catMap = {};
    safeTx.forEach(tx => {
      const txDate = parseDateLocal(tx.date);
      if (txDate >= cutoffDate && String(tx.type).trim() === 'Expense') {
        const cat = String(tx.category).trim(); const amt = Number(tx.amount) || 0;
        if (!catMap[cat]) catMap[cat] = 0; catMap[cat] += amt;
      }
    });
    return Object.keys(catMap).map(c => ({ name: c, value: catMap[c] })).sort((a, b) => b.value - a.value);
  }, [safeTx, catRange]);

  const maxFilteredCategorySpend = filteredCategories.length > 0 ? Math.max(...filteredCategories.map(c => c.value), 1) : 1;

  const getCategoryIcon = (catName) => {
    if (!catName) return 'receipt'; const lower = catName.toLowerCase();
    if (lower.includes('food') || lower.includes('groceries') || lower.includes('dining')) return 'fast-food';
    if (lower.includes('car') || lower.includes('transport')) return 'car';
    if (lower.includes('health') || lower.includes('medical')) return 'medkit';
    if (lower.includes('edu') || lower.includes('course')) return 'school';
    if (lower.includes('shop') || lower.includes('buy')) return 'bag-handle';
    if (lower.includes('util') || lower.includes('gas') || lower.includes('electric')) return 'flash';
    if (lower.includes('salary') || lower.includes('income')) return 'cash';
    return 'receipt';
  };

  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);

  // 🟢 FEATURE: Filter Transactions by Duration & Search
  const searchedTransactions = useMemo(() => {
    let cutoffDate = new Date(0);
    const today = new Date();

    if (txRange === '1W') { cutoffDate = new Date(today); cutoffDate.setDate(today.getDate() - 7); }
    else if (txRange === '1M') { cutoffDate = new Date(today); cutoffDate.setMonth(today.getMonth() - 1); }
    else if (txRange === '3M') { cutoffDate = new Date(today); cutoffDate.setMonth(today.getMonth() - 3); }

    let filtered = safeTx;

    // Filter by Date first
    if (txRange !== 'All') {
      filtered = safeTx.filter(tx => parseDateLocal(tx.date) >= cutoffDate);
    }

    // Then filter by Search Query
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(tx => (tx.merchant || '').toLowerCase().includes(lowerQuery) || (tx.category || '').toLowerCase().includes(lowerQuery));
    }

    return filtered;
  }, [searchQuery, safeTx, txRange]);

  const safeToSpendPulse = useMemo(() => {
    if (!safeTx || averages.avgIncome === 0) return 0;
    const today = new Date();
    const currentMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    let spentThisMonth = 0;

    safeTx.forEach(tx => {
      if (tx.type === 'Expense' && (tx.date.startsWith(currentMonthStr) || tx.date.includes(`-${String(today.getMonth() + 1).padStart(2, '0')}-`))) {
        spentThisMonth += Number(tx.amount) || 0;
      }
    });

    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysLeft = daysInMonth - today.getDate() + 1;

    return Math.max(0, (averages.avgIncome - spentThisMonth) / daysLeft);
  }, [safeTx, averages.avgIncome]);

  if (isLoading) return <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24', justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator size="large" color="#D4339A" /></SafeAreaView>;

  const safeIncomeForBurn = averages.avgIncome > 0 ? averages.avgIncome : 1;
  const expenseRatio = Math.min((averages.avgExpense / safeIncomeForBurn) * 100, 100);
  const incomeRatio = 100 - expenseRatio;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      <TouchableOpacity activeOpacity={0.9} onPress={handlePanicTap} style={[styles.globalHeader, { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 16 }]}>
        <Image source={require('../../assets/logo.png')} style={{ width: 28, height: 28, marginRight: 10 }} resizeMode="contain" />
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', includeFontPadding: false, textAlignVertical: 'center', lineHeight: 28 }}>HE<Text style={{ color: '#D4339A' }}>X</Text>ORA</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ paddingHorizontal: '5%', paddingBottom: 130 }} refreshing={refreshing} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D4339A" />}>

        <View style={[styles.dashboardCard, { marginTop: 20 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={[styles.dashboardHeader, { marginBottom: 0 }]}>NET LIQUIDITY</Text>
            <TouchableOpacity onPress={() => setIsStealthMode(!isStealthMode)} style={{ padding: 5 }}>
              <Ionicons name={isStealthMode ? "eye-off-outline" : "eye-outline"} size={20} color="#888899" />
            </TouchableOpacity>
          </View>
          <View style={styles.balanceRow}>
            <View style={styles.metricBox}><Text style={styles.balanceLabel}>TOTAL NET</Text><Text style={[styles.balanceValue, { fontSize: 16, color: '#FFF' }]}>{displayCur(summary.totalBalance)}</Text></View>
            <View style={styles.metricBox}><Text style={styles.balanceLabel}>CASH WALLET</Text><Text style={[styles.balanceValue, { fontSize: 16, color: '#ba953f' }]}>{displayCur(summary.cashBalance)}</Text></View>
            <View style={styles.metricBox}><Text style={styles.balanceLabel}>ONLINE BANK</Text><Text style={[styles.balanceValue, { fontSize: 16, color: '#4270d4' }]}>{displayCur(summary.onlineBalance)}</Text></View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 }}>
          <View style={{ flex: 1, backgroundColor: '#1E1E2A', padding: 15, borderRadius: 12, marginRight: 8, borderLeftWidth: 3, borderLeftColor: '#3fba6e' }}>
            <Text style={{ color: '#888899', fontSize: 10, fontWeight: 'bold' }}>AVG MONTHLY INCOME</Text>
            <Text style={{ color: '#3fba6e', fontSize: 16, fontWeight: 'bold', marginTop: 4 }}>{displayCur(averages.avgIncome)}</Text>
          </View>
          <View style={{ flex: 1, backgroundColor: '#1E1E2A', padding: 15, borderRadius: 12, marginLeft: 8, borderLeftWidth: 3, borderLeftColor: '#D4339A' }}>
            <Text style={{ color: '#888899', fontSize: 10, fontWeight: 'bold' }}>AVG MONTHLY EXPENSE</Text>
            <Text style={{ color: '#D4339A', fontSize: 16, fontWeight: 'bold', marginTop: 4 }}>{displayCur(averages.avgExpense)}</Text>
          </View>
        </View>

        <View style={{ backgroundColor: '#1E1E2A', padding: 15, borderRadius: 12, marginTop: 15, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 }}>
            <Text style={{ color: '#888899', fontSize: 12, fontWeight: 'bold' }}>MONTHLY BURN RATE</Text>
            <Text style={{ color: averages.avgSavingsRate >= 0 ? '#3fba6e' : '#D4339A', fontSize: 12, fontWeight: '800' }}>
              SAVINGS: {isStealthMode ? '**.*%' : `${averages.avgSavingsRate.toFixed(1)}%`}
            </Text>
          </View>
          <View style={{ height: 10, width: '100%', flexDirection: 'row', borderRadius: 5, overflow: 'hidden', backgroundColor: '#2A2A36' }}>
            <View style={{ width: `${expenseRatio.toFixed(1)}%`, height: '100%', backgroundColor: '#D4339A' }} />
            <View style={{ width: `${incomeRatio.toFixed(1)}%`, height: '100%', backgroundColor: '#3fba6e' }} />
          </View>
        </View>

        <View style={{ backgroundColor: 'rgba(63, 186, 110, 0.1)', borderColor: '#3fba6e', borderWidth: 1, padding: 15, borderRadius: 12, marginTop: 15, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="shield-checkmark" size={24} color="#3fba6e" style={{ marginRight: 15 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#888899', fontSize: 10, fontWeight: 'bold' }}>SAFE-TO-SPEND DAILY PULSE</Text>
            <Text style={{ color: '#3fba6e', fontSize: 16, fontWeight: 'bold', marginTop: 2 }}>
              {displayCur(safeToSpendPulse)} <Text style={{ fontSize: 12, color: '#A0A0B0', fontWeight: 'normal' }}>/ day remaining</Text>
            </Text>
          </View>
        </View>

        <View style={[styles.dashboardCard, { marginTop: 20 }]}>
          <Text style={[styles.dashboardHeader, { color: '#D4339A', marginBottom: 10 }]}>DAILY SPENDING (LAST 7 DAYS)</Text>
          <View style={{ height: 200, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            {safeDaily.map((dayData, index) => {
              const barHeight = maxDailySpend > 0 ? ((dayData.amount / maxDailySpend) * 100).toFixed(1) : '0.0';
              const isSelected = activeDailyIdx === index;
              return (
                <View key={index} style={{ alignItems: 'center', width: '12%', height: '100%', justifyContent: 'flex-end', zIndex: isSelected ? 10 : 1 }}>
                  {isSelected && (
                    <View style={{ position: 'absolute', bottom: '75%', marginBottom: 8, backgroundColor: '#2A2A36', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4, shadowRadius: 4, elevation: 5, minWidth: 60 }}>
                      <Text style={{ color: '#FFF', fontSize: 11, fontWeight: 'bold' }}>{displayCur(dayData.amount)}</Text>
                      <View style={{ position: 'absolute', bottom: -5, width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#2A2A36' }} />
                    </View>
                  )}
                  <TouchableOpacity activeOpacity={0.8} onPress={() => setActiveDailyIdx(isSelected ? null : index)} style={{ width: '100%', height: '70%', justifyContent: 'flex-end' }}>
                    <View style={{ height: `${barHeight}%`, minHeight: 6, width: '100%', backgroundColor: isSelected ? '#FFF' : '#D4339A', borderRadius: 4 }} />
                  </TouchableOpacity>
                  <Text style={{ color: isSelected ? '#FFF' : '#888899', fontSize: 9, marginTop: 8, fontWeight: isSelected ? '700' : '400' }}>{dayData.day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.dashboardCard, { marginTop: 20 }]}>
          <Text style={[styles.dashboardHeader, { color: '#ba953f', marginBottom: 10 }]}>MONTHLY INCOME VS EXPENSE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 20 }}>
            <View style={{ height: 220, flexDirection: 'row' }}>
              {safeMonthly.map((monthData, index) => {
                const totalMonthVal = monthData.income + monthData.expense;
                const wrapperHeightPct = maxMonthlyVal > 0 ? ((totalMonthVal / maxMonthlyVal) * 100).toFixed(1) : '0.0';
                const isSelected = activeMonthlyIdx === index;
                return (
                  <View key={index} style={{ alignItems: 'center', marginRight: 25, width: 50, height: '100%', justifyContent: 'flex-end', zIndex: isSelected ? 10 : 1 }}>
                    {isSelected && (
                      <View style={{ position: 'absolute', bottom: '75%', marginBottom: 10, backgroundColor: '#2A2A36', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 6, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4, shadowRadius: 4, elevation: 5, minWidth: 80 }}>
                        <Text style={{ color: '#3fba6e', fontSize: 10, fontWeight: 'bold', marginBottom: 2 }}>+{displayCur(monthData.income)}</Text>
                        <Text style={{ color: '#D4339A', fontSize: 10, fontWeight: 'bold' }}>-{displayCur(monthData.expense)}</Text>
                        <View style={{ position: 'absolute', bottom: -5, width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#2A2A36' }} />
                      </View>
                    )}
                    <TouchableOpacity activeOpacity={0.8} onPress={() => setActiveMonthlyIdx(isSelected ? null : index)} style={{ width: '100%', height: '70%', alignItems: 'center', justifyContent: 'flex-end' }}>
                      <View style={{ width: 26, height: `${Math.min(100, Number(wrapperHeightPct))}%`, minHeight: 10, borderRadius: 4, overflow: 'hidden', flexDirection: 'column' }}>
                        {monthData.income > 0 && <View style={{ flex: monthData.income, width: '100%', backgroundColor: isSelected ? '#FFF' : '#3fba6e' }} />}
                        {monthData.expense > 0 && <View style={{ flex: monthData.expense, width: '100%', backgroundColor: isSelected ? '#E91E63' : '#D4339A' }} />}
                      </View>
                    </TouchableOpacity>
                    <Text style={{ color: isSelected ? '#FFF' : '#888899', fontSize: 10, marginTop: 8, fontWeight: isSelected ? '700' : '400' }}>{monthData.month}</Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <View style={[styles.dashboardCard, { marginTop: 20 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
            <Text style={[styles.dashboardHeader, { color: '#FFF', marginBottom: 0 }]}>SPENDING BY CATEGORY</Text>
            <View style={{ flexDirection: 'row', backgroundColor: '#2A2A36', borderRadius: 6, padding: 2 }}>
              {['1W', '1M', '3M', 'All'].map(r => (
                <TouchableOpacity key={r} onPress={() => setCatRange(r)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: catRange === r ? '#4270d4' : 'transparent' }}>
                  <Text style={{ fontSize: 10, fontWeight: 'bold', color: catRange === r ? '#FFF' : '#888899' }}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          {filteredCategories.length === 0 ? (
            <Text style={{ color: '#6A6A80', textAlign: 'center', marginVertical: 20, fontStyle: 'italic' }}>No expenses found for this duration.</Text>
          ) : (
            filteredCategories.map((cat, index) => {
              const fillPercentage = Number((cat.value / maxFilteredCategorySpend) * 100).toFixed(1);
              return (
                <View key={index} style={{ marginBottom: 15 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ color: '#E0E0E0', fontSize: 13, fontWeight: '600' }}>{cat.name}</Text>
                    <Text style={{ color: '#A0A0B0', fontSize: 13 }}>{displayCur(cat.value)}</Text>
                  </View>
                  <View style={{ height: 8, backgroundColor: '#2A2A36', borderRadius: 4, overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${fillPercentage}%`, backgroundColor: '#4270d4', borderRadius: 4 }} />
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* 🟢 NEW UI: RECENT TRANSACTIONS DURATION FILTER */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 30, marginBottom: 15 }}>
          <Text style={[styles.dashboardHeader, { marginBottom: 0 }]}>RECENT TRANSACTIONS</Text>
          <View style={{ flexDirection: 'row', backgroundColor: '#2A2A36', borderRadius: 6, padding: 2 }}>
            {['1W', '1M', '3M', 'All'].map(r => (
              <TouchableOpacity key={r} onPress={() => setTxRange(r)} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: txRange === r ? '#D4339A' : 'transparent' }}>
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: txRange === r ? '#FFF' : '#888899' }}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ backgroundColor: 'rgba(66, 112, 212, 0.1)', borderColor: '#4270d4', borderWidth: 1, padding: 15, borderRadius: 12, marginBottom: 15, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="hardware-chip-outline" size={24} color="#4270d4" style={{ marginRight: 15 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#888899', fontSize: 10, fontWeight: 'bold', letterSpacing: 1 }}>HEXORA INTELLIGENCE</Text>
            <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '500', marginTop: 4, lineHeight: 18 }}>
              {generatedInsights[0]}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', backgroundColor: '#1E1E2A', borderRadius: 8, paddingHorizontal: 12, alignItems: 'center', marginBottom: 15, borderWidth: 1, borderColor: '#333344' }}>
          <Ionicons name="search" size={18} color="#888899" />
          <TextInput style={{ flex: 1, color: '#FFF', paddingVertical: 12, marginLeft: 10 }} placeholder="Search merchants or categories..." placeholderTextColor="#6A6A80" value={searchQuery} onChangeText={setSearchQuery} autoCorrect={false} />
          {searchQuery.length > 0 && (<TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 5 }}><Ionicons name="close-circle" size={18} color="#888899" /></TouchableOpacity>)}
        </View>

        {searchedTransactions.length === 0 ? (
          <Text style={{ color: '#6A6A80', textAlign: 'center', marginVertical: 20 }}>{searchQuery ? 'No transactions match your search.' : `No transactions found for ${txRange === 'All' ? 'this ledger' : 'this duration'}.`}</Text>
        ) : (
          searchedTransactions.map((tx, index) => {
            const isIncome = tx.type === 'Income';
            const dateDisplay = getRelativeTime(tx.date);
            const dateColor = dateDisplay === 'Today' ? '#3fba6e' : (dateDisplay === 'Yesterday' ? '#A0A0B0' : '#888899');
            const isBold = dateDisplay === 'Today';

            return (
              <View key={index} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E1E2A', padding: 16, borderRadius: 12, marginBottom: 10 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: isIncome ? 'rgba(63, 186, 110, 0.15)' : 'rgba(212, 51, 154, 0.15)', justifyContent: 'center', alignItems: 'center', marginRight: 15 }}>
                  <Ionicons name={getCategoryIcon(tx.category)} size={20} color={isIncome ? '#3fba6e' : '#D4339A'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '700', marginBottom: 4 }} numberOfLines={1}>{tx.merchant || tx.category}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ color: dateColor, fontSize: 12, marginRight: 10, fontWeight: isBold ? 'bold' : 'normal' }}>{dateDisplay}</Text>
                    <View style={{ backgroundColor: '#2A2A36', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                      <Text style={{ color: '#A0A0B0', fontSize: 10 }}>{tx.mode}</Text>
                    </View>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color: isIncome ? '#3fba6e' : '#FFF', fontSize: 16, fontWeight: 'bold' }}>{isIncome ? '+' : '-'}{displayCur(tx.amount)}</Text>
                  <Text style={{ color: '#6A6A80', fontSize: 11, marginTop: 4 }}>{tx.category}</Text>
                </View>
              </View>
            );
          })
        )}

      </ScrollView>

      <BottomNav navigation={navigation} activeRoute="ExpenseTracker" mode="expense" />
    </SafeAreaView>
  );
}
