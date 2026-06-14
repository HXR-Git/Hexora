import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Text, View, ActivityIndicator, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-gifted-charts';
import { styles } from '../styles';
import BottomNav from '../components/BottomNav';
import {
  API_URL,
  formatCur,
  safeChartWidth,
  dynamicLineThickness,
  chartInitSpace,
  chartEndSpace,
  constructChartPayload
} from '../utils/helpers';

export default function FundTrackerScreen({ navigation }) {

  useLayoutEffect(() => {
    if (navigation) {
      navigation.setOptions({ headerShown: false });
    }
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

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [isStealthMode, setIsStealthMode] = useState(false);
  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);

  // 🟢 Chart Controls
  const [chartRange, setChartRange] = useState('All Time');
  const [chartZoomFactor, setChartZoomFactor] = useState(1);

  useEffect(() => {
    fetch(`${API_URL}?tab=FundTracker`)
      .then(res => res.json())
      .then(result => {
        if (result.status === "Success") {
          setData(result);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.tabContainer, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#3fba6e" />
        <Text style={{ color: '#888', marginTop: 15 }}>Syncing Bank Ledgers...</Text>
      </SafeAreaView>
    );
  }

  if (!data) return <SafeAreaView style={styles.tabContainer}><Text style={{ color: '#FFF' }}>No Bank Data Found.</Text></SafeAreaView>;

  const summary = data.summary || {};
  const transactions = data.transactions || [];

  // 🟢 Prepare Data for the Chart (Chronological Order)
  // 🔄 CHANGED: Replaced tx.runningBalance with your new column key (e.g., fundRunningBalance)
  let rawChartData = transactions.length > 0 ? transactions.map(tx => ({
    value: Number(tx.fundRunningBalance || tx.actualRunningBalance || tx.runningBalance) || 0,
    dateFull: tx.date
  })) : [{ value: 0, dateFull: 'N/A' }, { value: 1, dateFull: 'N/A' }];

  // Pass an empty array for the second line since we only track 1 metric here
  const chartPayload = constructChartPayload(rawChartData, [], chartRange, false);
  const activeSpacing = chartPayload.baseSpacing * chartZoomFactor;

  // Reverse transactions for the ledger list so newest is on top
  const reversedTransactions = [...transactions].reverse();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      <TouchableOpacity activeOpacity={0.9} onPress={handlePanicTap} style={{ width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12, backgroundColor: '#1A1A24' }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 28, height: 28, marginRight: 8 }} resizeMode="contain" />
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', includeFontPadding: false, textAlignVertical: 'center', marginTop: -3 }}>
          HE<Text style={{ color: '#D4339A' }}>X</Text>ORA
        </Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 5 }}>
          <Text style={[styles.balanceLabel, { marginBottom: 0 }]}>CASH FLOW METRICS</Text>
          <TouchableOpacity onPress={() => setIsStealthMode(!isStealthMode)} style={{ padding: 5 }}>
            <Ionicons name={isStealthMode ? "eye-off-outline" : "eye-outline"} size={20} color="#888899" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View>
              <Text style={styles.balanceLabel}>TOTAL DEPOSITED</Text>
              <Text style={styles.summaryValue}>{displayCur(summary.totalDeposited)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.balanceLabel}>TOTAL INVESTED</Text>
              <Text style={styles.summaryValue}>{displayCur(summary.totalInvested)}</Text>
            </View>
          </View>

          <View style={[styles.balanceRow, { marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344', justifyContent: 'center' }]}>
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.balanceLabel}>UNINVESTED CASH IN BANK</Text>
              <Text style={[styles.summaryValue, { fontSize: 28, color: '#3fba6e', marginTop: 4 }]}>
                {displayCur(summary.uninvestedCash)}
              </Text>
            </View>
          </View>
        </View>

        {/* 🟢 RUNNING BALANCE CHART */}
        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>BALANCE TIMELINE</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['1M', '6M', '1Yr', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setChartRange(r); setChartZoomFactor(1); }} style={[styles.rangeBtn, chartRange === r && {backgroundColor: '#3fba6e'}]}>
                  <Text style={[styles.rangeBtnText, chartRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setChartZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setChartZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 100}]}>
          {transactions && transactions.length > 0 ? (
            <LineChart
              data={chartPayload.finalData1}
              height={180}
              width={safeChartWidth}
              scrollToEnd={true}
              initialSpacing={chartInitSpace}
              endSpacing={chartEndSpace}
              spacing={activeSpacing}
              yAxisOffset={0}
              yAxisLabelTexts={chartPayload.labels}
              stepValue={chartPayload.stepVal}
              maxValue={chartPayload.maxVal}
              noOfSections={4}
              color1="#3fba6e"
              thickness={dynamicLineThickness}
              hideDataPoints={true}
              yAxisTextStyle={{color: '#888', fontSize: 10}}
              xAxisThickness={0}
              yAxisThickness={0}
              hideRules={false}
              rulesColor="#2A2A35"
              isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160,
                pointerStripColor: 'rgba(255,255,255,0.3)',
                pointerStripWidth: 2,
                pointerColor: 'transparent',
                radius: 0,
                pointerLabelWidth: 120,
                pointerLabelHeight: 60,
                activatePointersOnLongPress: false,
                autoAdjustPointerLabelPosition: true,
                shiftPointerLabelX: -60,
                shiftPointerLabelY: -120,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  return (
                    <View style={{height: 60, width: 120, justifyContent: 'center', backgroundColor: '#1E1E2A', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#3fba6e', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center'}}>{item.dateStr || 'Date'}</Text>
                      <Text style={{color: '#3fba6e', fontSize: 12, fontWeight: 'bold', textAlign: 'center'}}>{isStealthMode ? '₹**,***' : `₹${item.val1Str || '0.00'}`}</Text>
                    </View>
                  );
                },
              }}
            />
          ) : (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><Text style={{color: '#888', fontStyle: 'italic'}}>Not enough bank history to chart.</Text></View>
          )}
        </View>

        <Text style={[styles.balanceLabel, { marginBottom: 15, marginTop: 15 }]}>BANK TRANSACTION LEDGER</Text>

        {reversedTransactions.length > 0 ? (
          reversedTransactions.map((tx, i) => {
            const isCredit = tx.type === 'Credit' || tx.type === 'Deposit';
            const iconName = isCredit ? 'arrow-down-circle' : 'arrow-up-circle';
            const iconColor = isCredit ? '#3fba6e' : '#D4339A';

            return (
              <View key={i} style={styles.stockCard}>
                <View style={[styles.balanceRow, { marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name={iconName} size={20} color={iconColor} style={{ marginRight: 8 }} />
                    <Text style={styles.stockTicker}>{tx.action}</Text>
                  </View>
                  <Text style={styles.stockSub}>{tx.date}</Text>
                </View>

                <View style={styles.balanceRow}>
                  <View style={{ flex: 1, alignItems: 'flex-start' }}>
                    <Text style={styles.balanceLabel}>SOURCE / DEST</Text>
                    <Text style={[styles.stockValue, { fontSize: 13, marginTop: 4 }]}>{tx.source}</Text>
                  </View>
                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <Text style={styles.balanceLabel}>AMOUNT</Text>
                    <Text style={{ color: iconColor, fontWeight: 'bold', fontSize: 15, marginTop: 4 }}>
                      {isCredit ? '+' : '-'}{displayCur(tx.amount)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.balanceRow, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: '#2A2A36' }]}>
                  <Text style={styles.balanceLabel}>RUNNING BALANCE</Text>
                  {/* 🔄 CHANGED: Replaced tx.runningBalance with your new key fallback chain */}
                  <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 13 }}>
                    {displayCur(tx.fundRunningBalance || tx.actualRunningBalance || tx.runningBalance)}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <Text style={{ color: '#888', fontStyle: 'italic', textAlign: 'center', marginTop: 20 }}>No bank transactions found.</Text>
        )}

      </ScrollView>
      <BottomNav navigation={navigation} activeRoute="FundTracker" />
    </SafeAreaView>
  );
}
