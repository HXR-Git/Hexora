import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Text, View, ActivityIndicator, ScrollView, TouchableOpacity, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { LineChart, PieChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import BottomNav from '../components/BottomNav';
import { API_URL, safeChartWidth, dynamicLineThickness, chartInitSpace, chartEndSpace, constructChartPayload, formatCur, formatPct } from '../utils/helpers';

export default function MutualFundsScreen({ navigation }) {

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
  const [selectedTicker, setSelectedTicker] = useState('');
  const [individualStockHistory, setIndividualStockHistory] = useState([]);
  const [fetchingStock, setFetchingStock] = useState(false);

  const [indZoomFactor, setIndZoomFactor] = useState(1);
  const [indRange, setIndRange] = useState('All Time');

  // 🟢 FEATURE 4: GLOBAL STEALTH MODE
  const [isStealthMode, setIsStealthMode] = useState(false);
  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);
  const displayPct = (val) => isStealthMode ? '**.*%' : formatPct(val);

  useEffect(() => {
    fetch(`${API_URL}?tab=MutualFunds`)
      .then(res => res.text())
      .then(text => {
        try {
          const result = JSON.parse(text);
          if (result.status === "Success") {
            setData(result);
            if (result.holdings && result.holdings.length > 0) setSelectedTicker(result.holdings[0].ticker);
          }
        } catch(e) {}
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedTicker) {
      setFetchingStock(true);
      fetch(`${API_URL}?stockHistory=${encodeURIComponent(selectedTicker)}&type=MutualFund`)
        .then(res => res.json())
        .then(result => {
          if (result.status === "Success") {
            setIndividualStockHistory(result.stockHistory);
            setIndZoomFactor(1);
          }
        })
        .finally(() => setFetchingStock(false));
    }
  }, [selectedTicker]);

  if (loading) return <SafeAreaView style={[styles.tabContainer, {justifyContent: 'center'}]}><ActivityIndicator size="large" color="#ba953f" /><Text style={{color: '#888', marginTop: 15}}>Syncing Mutual Funds...</Text></SafeAreaView>;
  if (!data) return <SafeAreaView style={styles.tabContainer}><Text style={{color: '#FFF'}}>No data found.</Text></SafeAreaView>;

  const summary = data?.summary || {};
  const mfMetrics = data?.mfMetrics || {};
  const holdingsData = data?.holdings || [];

  const isProfit = (parseFloat(summary.totalPL) || 0) >= 0;

  let lastClose = 0;
  let rawInd = individualStockHistory?.length > 1 ? individualStockHistory.map(h => {
    let val = parseFloat(h.closePrice);
    if (!isNaN(val) && val > 0) lastClose = val; else val = lastClose;
    return { value: val, dateFull: h.date };
  }) : [{value: 0, dateFull: 'N/A'}, {value: 1, dateFull: 'N/A'}];

  let lastAvg = 0;
  let rawAvg = individualStockHistory?.length > 1 ? individualStockHistory.map(h => {
    let val = parseFloat(h.avgBuyPrice);
    if (!isNaN(val) && val > 0) lastAvg = val; else val = lastAvg;
    return { value: val, dateFull: h.date };
  }) : [{value: 0, dateFull: 'N/A'}, {value: 0, dateFull: 'N/A'}];

  const indChart = constructChartPayload(rawInd, rawAvg, indRange, true);
  const activeIndSpacing = indChart.baseSpacing * indZoomFactor;

  const totalVal = holdingsData.reduce((s, h) => s + (parseFloat(h.currentValue) || 0), 0);
  const colors = ["#ba953f", "#3fba6e", "#4270d4", "#9442d4", "#3f9692"];

  let pieChartData = holdingsData.map((stock, idx) => {
    const val = parseFloat(stock.currentValue) || 0;
    const pct = totalVal > 0 ? Math.round((val / totalVal) * 100) : 0;
    return {
      value: val,
      color: colors[idx % colors.length],
      text: pct > 3 && !isStealthMode ? `${pct}%` : '',
      textColor: '#FFFFFF',
      stockName: (stock.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '').substring(0,15)
    };
  }).filter(item => item.value > 0);

  const getColor = (val) => (parseFloat(val) >= 0 ? '#3fba6e' : '#ba3fae');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A24' }}>

      <TouchableOpacity activeOpacity={0.9} onPress={handlePanicTap} style={{ width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 12, backgroundColor: '#1A1A24' }}>
        <Image source={require('../../assets/logo.png')} style={{ width: 28, height: 28, marginRight: 8 }} resizeMode="contain" />
        <Text style={{ color: '#FFFFFF', fontSize: 24, fontWeight: '800', letterSpacing: 3, textTransform: 'uppercase', includeFontPadding: false, textAlignVertical: 'center', marginTop: -3 }}>
          HE<Text style={{ color: '#D4339A' }}>X</Text>ORA
        </Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>

        {/* 🟢 STEALTH MODE TOGGLE */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 5 }}>
          <Text style={[styles.balanceLabel, { marginBottom: 0 }]}>FUND PERFORMANCE</Text>
          <TouchableOpacity onPress={() => setIsStealthMode(!isStealthMode)} style={{ padding: 5 }}>
            <Ionicons name={isStealthMode ? "eye-off-outline" : "eye-outline"} size={20} color="#888899" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View><Text style={styles.balanceLabel}>TOTAL INVESTED</Text><Text style={styles.summaryValue}>{displayCur(summary.invested)}</Text></View>
            <View style={{alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>CURRENT VALUE</Text><Text style={[styles.summaryValue, {color: '#ba953f', fontSize: 24}]}>{displayCur(summary.currentValue)}</Text></View>
          </View>
          <View style={[styles.balanceRow, {marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344'}]}>
            <View><Text style={styles.balanceLabel}>TOTAL P/L</Text><Text style={[styles.summaryValue, {color: getColor(summary.totalPL)}]}>{isProfit && !isStealthMode ? '+' : ''}{displayCur(summary.totalPL)}</Text></View>
            <View style={{alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>RETURN</Text><Text style={[styles.summaryValue, {color: getColor(summary.totalPL)}]}>{displayPct(summary.plPercent)}</Text></View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>ADVANCED METRICS (1Y)</Text>
        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>XIRR</Text><Text style={[styles.summaryValue, {color: getColor(mfMetrics.xirr)}]}>{displayPct(mfMetrics.xirr)}</Text></View>
            <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>CAGR</Text><Text style={[styles.summaryValue, {color: getColor(mfMetrics.cagr)}]}>{displayPct(mfMetrics.cagr)}</Text></View>
            <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>NIFTY 50</Text><Text style={[styles.summaryValue, {color: getColor(mfMetrics.nifty50_1Y)}]}>{displayPct(mfMetrics.nifty50_1Y)}</Text></View>
          </View>
          <View style={[styles.balanceRow, {marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344'}]}>
            <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>NIFTY 500</Text><Text style={[styles.summaryValue, {color: getColor(mfMetrics.nifty500_1Y)}]}>{displayPct(mfMetrics.nifty500_1Y)}</Text></View>
            <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>TOTAL MARKET</Text><Text style={[styles.summaryValue, {color: getColor(mfMetrics.totalMarket_1Y)}]}>{displayPct(mfMetrics.totalMarket_1Y)}</Text></View>
          </View>
        </View>

        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>INDIVIDUAL FUND RETURNS</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['6M', '1Yr', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setIndRange(r); setIndZoomFactor(1); }} style={[styles.rangeBtn, indRange === r && {backgroundColor: '#ba953f'}]}>
                  <Text style={[styles.rangeBtnText, indRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#ba953f'}]}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#ba953f'}]}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 90}]}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 10 }}>
            <View style={[styles.pickerContainer, {marginBottom: 20, marginTop: 0, width: 220, height: Platform.OS === 'android' ? 50 : undefined, justifyContent: 'center'}]}>
              <Picker selectedValue={selectedTicker} onValueChange={(val) => setSelectedTicker(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor="#ba953f">
                {holdingsData.map((h, i) => (
                  <Picker.Item key={i} label={(h.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '').substring(0,25)} value={h.ticker} color={Platform.OS === 'android' ? '#FFF' : undefined} />
                ))}
              </Picker>
            </View>
          </View>

          {fetchingStock ? (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><ActivityIndicator size="large" color="#ba953f" /><Text style={{color: '#888', marginTop: 15, fontSize: 12}}>Fetching latest data...</Text></View>
          ) : individualStockHistory && individualStockHistory.length > 1 ? (
            <LineChart
              data={indChart.finalData1} data2={indChart.finalData2} height={180} width={safeChartWidth} scrollToEnd={true} initialSpacing={chartInitSpace} endSpacing={chartEndSpace} spacing={activeIndSpacing} yAxisOffset={0} yAxisLabelTexts={indChart.labels} stepValue={indChart.stepVal} maxValue={indChart.maxVal} noOfSections={4} color="#ba953f" color2="#4270d4" thickness={dynamicLineThickness} thickness2={dynamicLineThickness} hideDataPoints={true} hideDataPoints2={true} yAxisTextStyle={{color: '#888', fontSize: 10}} yAxisColor="#333344" xAxisColor="#333344" xAxisThickness={0} yAxisThickness={0} hideRules={false} rulesColor="#2A2A35" isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160, pointerStripColor: 'rgba(255,255,255,0.3)', pointerStripWidth: 2, pointerColor: 'transparent', pointer2Color: 'transparent', radius: 0, pointerLabelWidth: 125, pointerLabelHeight: 95,
                activatePointersOnLongPress: false, autoAdjustPointerLabelPosition: true, shiftPointerLabelX: -62, shiftPointerLabelY: -40,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  return (
                    <View style={{height: 95, width: 125, justifyContent: 'center', backgroundColor: '#1A1A24', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#ba953f', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center'}}>{item.dateStr || 'Date'}</Text>
                      <Text style={{color: '#ba953f', fontSize: 10, fontWeight: 'bold'}}>NAV: {isStealthMode ? '₹**,***' : `₹${item.val1Str || '0.00'}`}</Text>
                      <Text style={{color: '#4270d4', fontSize: 10, fontWeight: 'bold'}}>Avg NAV: {isStealthMode ? '₹**,***' : `₹${item.val2Str || '0.00'}`}</Text>
                      <Text style={{color: item.retColor || '#FFF', fontSize: 10, fontWeight: 'bold', marginTop: 4}}>Ret: {isStealthMode ? '**.*%' : `${item.retStr || '0.00%'}`}</Text>
                    </View>
                  );
                },
              }}
            />
          ) : (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><Ionicons name="stats-chart" size={32} color="#333344" style={{marginBottom: 10}} /><Text style={{color: '#888', fontStyle: 'italic'}}>No historical NAV data found.</Text></View>
          )}
          <View style={{flexDirection: 'row', justifyContent: 'center', marginTop: 25}}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginRight: 20}}><View style={{height: 10, width: 10, backgroundColor: '#ba953f', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Daily NAV</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'center'}}><View style={{height: 10, width: 10, backgroundColor: '#4270d4', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Avg Buy NAV</Text></View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10}]}>ASSET ALLOCATION</Text>
        <View style={[styles.summaryCard, {alignItems: 'center', paddingVertical: 25, zIndex: 1}]}>
          {pieChartData.length > 0 ? (
            <>
              <PieChart data={pieChartData} isThreeD={true} shadow={true} shadowColor="#000" shadowWidth={25} tiltAngle="55deg" showText={true} textColor="#FFFFFF" textSize={14} fontWeight="bold" radius={110} focusOnPress toggleFocusOnPress />
              <View style={{flexDirection: 'row', flexWrap: 'wrap', marginTop: 40, justifyContent: 'center'}}>
                {pieChartData.map((p, i) => (
                  <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 8, marginBottom: 10}}><View style={{height: 12, width: 12, backgroundColor: p.color, borderRadius: 6, marginRight: 5}} /><Text style={{color: '#FFF', fontSize: 12, fontWeight: 'bold'}}>{p.stockName}</Text></View>
                ))}
              </View>
            </>
          ) : (<Text style={{color: '#888', fontStyle: 'italic'}}>No holdings found.</Text>)}
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>HOLDINGS</Text>
        {holdingsData.map((stock, i) => {
          const stockPL = parseFloat(stock.totalPL) || 0;
          const stockProfit = stockPL >= 0;
          const avg = parseFloat(stock.avgPrice) || 0;
          return (
            <View key={i} style={[styles.stockCard, { borderColor: '#ba953f' }]}>
              <View style={{marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10}}>
                <Text style={[styles.stockTicker, {fontSize: 14, marginBottom: 6}]} numberOfLines={2}>{(stock.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text>
                <Text style={[styles.stockSub, {textAlign: 'right'}]}>Qty: {parseFloat(stock.units || 0).toFixed(3)}   |   Avg: {displayCur(avg)}</Text>
              </View>
              <View style={styles.balanceRow}>
                <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>INVESTED</Text><Text style={styles.stockValue}>{displayCur(stock.invested)}</Text></View>
                <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>CURRENT</Text><Text style={styles.stockValue}>{displayCur(stock.currentValue)}</Text></View>
                <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>P/L</Text><Text style={{color: stockProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, textAlign: 'right', marginTop: 4}}>{stockProfit && !isStealthMode ? '+' : ''}{displayCur(stockPL)}{"\n"}({displayPct(stock.plPercent)})</Text></View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <BottomNav navigation={navigation} activeRoute="MutualFunds" />
    </SafeAreaView>
  );
}
