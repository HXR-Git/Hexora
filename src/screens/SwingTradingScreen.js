import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Text, View, ActivityIndicator, ScrollView, TouchableOpacity, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { LineChart, BarChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import BottomNav from '../components/BottomNav';
import { API_URL, safeChartWidth, dynamicLineThickness, chartInitSpace, chartEndSpace, constructChartPayload, formatCur, formatPct, getRelativeTime } from '../utils/helpers';
import SwingHoldingCard from '../components/SwingHoldingCard';

export default function SwingTradingScreen({ navigation }) {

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
  const [indRange, setIndRange] = useState('1M');

  // 🟢 FEATURE 4: GLOBAL STEALTH MODE
  const [isStealthMode, setIsStealthMode] = useState(false);
  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);
  const displayPct = (val) => isStealthMode ? '**.*%' : formatPct(val);

  useEffect(() => {
    fetch(`${API_URL}?tab=Swing`)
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
      fetch(`${API_URL}?stockHistory=${encodeURIComponent(selectedTicker)}&type=Swing`)
        .then(res => res.json())
        .then(result => { if (result.status === "Success") { setIndividualStockHistory(result.stockHistory); setIndZoomFactor(1); }})
        .finally(() => setFetchingStock(false));
    }
  }, [selectedTicker]);

  if (loading) return <SafeAreaView style={[styles.tabContainer, {justifyContent: 'center'}]}><ActivityIndicator size="large" color="#4270d4" /><Text style={{color: '#888', marginTop: 15}}>Syncing Swing Trades...</Text></SafeAreaView>;
  if (!data) return <SafeAreaView style={styles.tabContainer}><Text style={{color: '#FFF'}}>No Swing data found.</Text></SafeAreaView>;

  const summary = data?.summary || {};
  const swingMetrics = data?.swingMetrics || {};
  const holdingsData = data?.holdings || [];
  const realizedData = data?.realized || [];

  const isProfit = (summary.totalPL || 0) >= 0;

  let lastClose = 0; let rawInd = individualStockHistory?.length > 1 ? individualStockHistory.map(h => { let val = parseFloat(h.closePrice); if (!isNaN(val) && val > 0) lastClose = val; else val = lastClose; return { value: val, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 1, dateFull: 'D2'}];
  let lastAvg = 0; let rawAvg = individualStockHistory?.length > 1 ? individualStockHistory.map(h => { let val = parseFloat(h.avgBuyPrice); if (!isNaN(val) && val > 0) lastAvg = val; else val = lastAvg; return { value: val, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 0, dateFull: 'D2'}];
  const indChart = constructChartPayload(rawInd, rawAvg, indRange, true);
  const activeIndSpacing = indChart.baseSpacing * indZoomFactor;

  const tradeReturnBarData = realizedData.map((trade) => {
    const val = parseFloat(trade.realizedPLAmount) || 0;
    const pct = parseFloat(trade.realizedPLPct) * 100 || 0;
    const isPos = val >= 0;

    return {
      value: pct,
      frontColor: isPos ? '#3fba6e' : '#ba3fae',
      label: (trade.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '').substring(0, 6),
      topLabelComponent: () => (
        <Text style={{
          color: isPos ? '#3fba6e' : '#ba3fae',
          fontSize: 9,
          fontWeight: 'bold',
          marginBottom: isPos ? 4 : 0,
          marginTop: isPos ? 0 : 4,
          textAlign: 'center',
          width: 60,
          marginLeft: -16
        }}>
          {isPos && !isStealthMode ? '+' : ''}{displayCur(val)}
        </Text>
      ),
      tradeDetails: trade
    };
  });

  let maxAbsPct = 5;
  tradeReturnBarData.forEach(d => {
    if (Math.abs(d.value) > maxAbsPct) {
      maxAbsPct = Math.abs(d.value);
    }
  });
  maxAbsPct = Math.ceil(maxAbsPct * 1.2);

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
          <Text style={[styles.balanceLabel, { marginBottom: 0 }]}>SWING PERFORMANCE</Text>
          <TouchableOpacity onPress={() => setIsStealthMode(!isStealthMode)} style={{ padding: 5 }}>
            <Ionicons name={isStealthMode ? "eye-off-outline" : "eye-outline"} size={20} color="#888899" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View><Text style={styles.balanceLabel}>TOTAL INVESTED</Text><Text style={styles.summaryValue}>{displayCur(summary.invested)}</Text></View>
            <View style={{alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>CURRENT VALUE</Text><Text style={styles.summaryValue}>{displayCur(summary.currentValue)}</Text></View>
          </View>
          <View style={[styles.balanceRow, {marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344'}]}>
            <View><Text style={styles.balanceLabel}>TOTAL P/L</Text><Text style={[styles.summaryValue, {color: isProfit ? '#3fba6e' : '#ba3fae'}]}>{displayCur(summary.totalPL)}</Text></View>
            <View style={{alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>RETURN</Text><Text style={[styles.summaryValue, {color: isProfit ? '#3fba6e' : '#ba3fae'}]}>{displayPct(summary.plPercent)}</Text></View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>TRADE ANALYTICS</Text>
        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>WIN RATE</Text><Text style={styles.summaryValue}>{displayPct(swingMetrics.winRate)}</Text></View>
            <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>AVG RETURN</Text><Text style={[styles.summaryValue, {color: (swingMetrics.avgReturn || 0) >= 0 ? '#3fba6e' : '#ba3fae'}]}>{displayPct(swingMetrics.avgReturn)}</Text></View>
            <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>EXPECTANCY</Text><Text style={[styles.summaryValue, {color: (swingMetrics.expectancy || 0) >= 0 ? '#3fba6e' : '#ba3fae'}]}>{displayCur(swingMetrics.expectancy)}</Text></View>
          </View>
          <View style={[styles.balanceRow, {marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344'}]}>
            <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>PROFIT FACTOR</Text><Text style={styles.summaryValue}>{isStealthMode ? '**.*' : Number(swingMetrics.profitFactor || 0).toFixed(2)}</Text></View>
            <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>RISK PER TRADE</Text><Text style={styles.summaryValue}>{displayPct(swingMetrics.riskPerTrade)}</Text></View>
          </View>
        </View>

        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>SWING STOCK RETURNS</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['1W', '1M', '3M', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setIndRange(r); setIndZoomFactor(1); }} style={[styles.rangeBtn, indRange === r && {backgroundColor: '#4270d4'}]}>
                  <Text style={[styles.rangeBtnText, indRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#4270d4'}]}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#4270d4'}]}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 100}]}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 10 }}>
            <View style={[styles.pickerContainer, {marginBottom: 20, marginTop: 0, width: 160, height: 45, justifyContent: 'center'}]}>
              <Picker selectedValue={selectedTicker} onValueChange={(val) => setSelectedTicker(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor="#4270d4">
                {holdingsData.map((h, i) => (
                  <Picker.Item key={i} label={(h.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')} value={h.ticker} color={Platform.OS === 'android' ? '#FFF' : undefined} />
                ))}
              </Picker>
            </View>
          </View>

          {fetchingStock ? (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><ActivityIndicator size="large" color="#4270d4" /><Text style={{color: '#888', marginTop: 15, fontSize: 12}}>Fetching latest data...</Text></View>
          ) : individualStockHistory && individualStockHistory.length > 1 ? (
            <LineChart
              data={indChart.finalData1} data2={indChart.finalData2} height={180} width={safeChartWidth} scrollToEnd={true} initialSpacing={chartInitSpace} endSpacing={chartEndSpace} spacing={activeIndSpacing} yAxisOffset={0} yAxisLabelTexts={indChart.labels} stepValue={indChart.stepVal} maxValue={indChart.maxVal} noOfSections={4} color1="#9442d4" color2="#FF9900" thickness={dynamicLineThickness} thickness2={dynamicLineThickness} hideDataPoints={true} hideDataPoints2={true} yAxisTextStyle={{color: '#888', fontSize: 10}} yAxisColor="#333344" xAxisColor="#333344"
              xAxisThickness={0} yAxisThickness={0} hideRules={false} rulesColor="#2A2A35" isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160, pointerStripColor: 'rgba(255,255,255,0.3)', pointerStripWidth: 2, pointerColor: 'transparent', pointer2Color: 'transparent', radius: 0, pointerLabelWidth: 125, pointerLabelHeight: 95,
                activatePointersOnLongPress: false, autoAdjustPointerLabelPosition: true, shiftPointerLabelX: -62, shiftPointerLabelY: -40,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  return (
                    <View style={{height: 95, width: 125, justifyContent: 'center', backgroundColor: '#1E1E2A', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#9442d4', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center'}}>{item.dateStr || 'Date'}</Text>
                      <Text style={{color: '#9442d4', fontSize: 10, fontWeight: 'bold'}}>Price: {isStealthMode ? '₹**,***' : `₹${item.val1Str || '0.00'}`}</Text>
                      <Text style={{color: '#FF9900', fontSize: 10, fontWeight: 'bold'}}>Avg: {isStealthMode ? '₹**,***' : `₹${item.val2Str || '0.00'}`}</Text>
                      <Text style={{color: item.retColor || '#FFF', fontSize: 10, fontWeight: 'bold', marginTop: 4}}>Ret: {isStealthMode ? '**.*%' : `${item.retStr || '0.00%'}`}</Text>
                    </View>
                  );
                },
              }}
            />
          ) : (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}>
              <Text style={{color: '#888', fontStyle: 'italic'}}>No historical chart data found for {(selectedTicker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}.</Text>
            </View>
          )}
          <View style={{flexDirection: 'row', justifyContent: 'center', marginTop: 25}}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginRight: 20}}><View style={{height: 10, width: 10, backgroundColor: '#9442d4', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Daily Price</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'center'}}><View style={{height: 10, width: 10, backgroundColor: '#FF9900', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Avg Buy Price</Text></View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10}]}>INDIVIDUAL TRADE RETURNS</Text>
        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 20, overflow: 'visible', paddingLeft: 0, zIndex: 100}]}>
          {tradeReturnBarData.length > 0 ? (
            <BarChart
              data={tradeReturnBarData}
              width={safeChartWidth}
              height={180}
              barWidth={28}
              spacing={20}
              initialSpacing={20}
              endSpacing={60}
              noOfSections={4}
              maxValue={maxAbsPct}
              mostNegativeValue={-maxAbsPct}
              yAxisLabelSuffix="%"
              yAxisTextStyle={{ color: '#888', fontSize: 10 }}
              xAxisLabelTextStyle={{ color: '#888', fontSize: 9, rotation: -45, marginTop: 4 }}
              yAxisColor="#333344"
              xAxisColor="#333344"
              xAxisThickness={0}
              yAxisThickness={0}
              rulesColor="#2A2A35"
              showReferenceLine1
              referenceLine1Position={0}
              referenceLine1Config={{ color: '#888', thickness: 1 }}
              isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160, pointerStripColor: 'rgba(255,255,255,0.3)', pointerStripWidth: 2, pointerColor: 'transparent', radius: 0, pointerLabelWidth: 140, pointerLabelHeight: 110,
                activatePointersOnLongPress: false, autoAdjustPointerLabelPosition: true, shiftPointerLabelX: -70, shiftPointerLabelY: -40,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  const trade = item.tradeDetails || {};
                  const pct = parseFloat(trade.realizedPLPct) * 100 || 0;
                  const amt = parseFloat(trade.realizedPLAmount) || 0;
                  const isPos = amt >= 0;
                  const tColor = isPos ? '#3fba6e' : '#ba3fae';
                  return (
                    <View style={{height: 110, width: 140, justifyContent: 'center', backgroundColor: '#1E1E2A', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#4270d4', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6, zIndex: 999}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center'}}>{trade.date || 'Date'}</Text>
                      <Text style={{color: '#4270d4', fontSize: 10, fontWeight: 'bold'}}>{(trade.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text>
                      <Text style={{color: '#FFF', fontSize: 10, fontWeight: 'bold', marginTop: 2}}>Qty: {trade.qty || 0} | Sell: {displayCur(trade.sellPrice)}</Text>
                      <Text style={{color: tColor, fontSize: 10, fontWeight: 'bold', marginTop: 6}}>P/L: {displayCur(amt)}</Text>
                      <Text style={{color: tColor, fontSize: 10, fontWeight: 'bold'}}>Return: {displayPct(pct/100)}</Text>
                    </View>
                  );
                },
              }}
            />
          ) : (
            <Text style={{ color: '#888', fontStyle: 'italic', textAlign: 'center' }}>No historical trades available to chart.</Text>
          )}
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>SWING HOLDINGS</Text>
        {holdingsData.length > 0 ? (
          holdingsData.map((stock, i) => (
            // 🟢 Passing displayCur forces the child card to mask its values!
            <SwingHoldingCard key={i} stock={stock} formatCur={displayCur} formatPct={displayPct} API_URL={API_URL} />
          ))
        ) : (
          <Text style={{color: '#888', fontStyle: 'italic', marginBottom: 20}}>No active swing holdings.</Text>
        )}

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>REALIZED P/L</Text>
        {realizedData.length > 0 ? (
          realizedData.map((trade, i) => {
            const tradeProfit = parseFloat(trade.realizedPLAmount || 0) >= 0;
            const dateDisplay = getRelativeTime(trade.date);
            const dateColor = dateDisplay === 'Today' ? '#3fba6e' : '#888899';
            const isBold = dateDisplay === 'Today';

            return (
              <View key={i} style={styles.stockCard}>
                <View style={[styles.balanceRow, {marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10}]}>
                  <Text style={styles.stockTicker} numberOfLines={1} adjustsFontSizeToFit>{String(trade.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text>
                  <Text style={[styles.stockSub, { color: dateColor, fontWeight: isBold ? 'bold' : 'normal' }]}>{dateDisplay}</Text>
                </View>
                <View style={styles.balanceRow}>
                  <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>QTY SOLD</Text><Text style={styles.stockValue}>{parseFloat(trade.qty || 0).toFixed(3)}</Text></View>
                  <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>REALIZED P/L</Text><Text style={{color: tradeProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, textAlign: 'right', marginTop: 4}}>{tradeProfit && !isStealthMode ? '+' : ''}{displayCur(trade.realizedPLAmount)}{"\n"}({displayPct(trade.realizedPLPct)})</Text></View>
                </View>
              </View>
            );
          })
        ) : (<Text style={{color: '#888', fontStyle: 'italic', marginBottom: 20}}>No realized trades yet.</Text>)}
      </ScrollView>

      <BottomNav navigation={navigation} activeRoute="SwingTrading" />
    </SafeAreaView>
  );
}
