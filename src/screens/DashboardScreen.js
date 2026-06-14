import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Text, View, ActivityIndicator, ScrollView, TouchableOpacity, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PieChart, LineChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import BottomNav from '../components/BottomNav';
import {
  API_URL, formatCur, formatPct, screenWidth, safeChartWidth,
  dynamicLineThickness, chartInitSpace, chartEndSpace, availableChartSpace,
  getVisiblePointsCount
} from '../utils/helpers';

export default function DashboardScreen({ navigation }) {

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

  const [dashZoomFactor, setDashZoomFactor] = useState(1);
  const [dashRange, setDashRange] = useState('All Time');

  // 🟢 FEATURE 4: GLOBAL STEALTH MODE
  const [isStealthMode, setIsStealthMode] = useState(false);
  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);
  const displayPct = (val) => isStealthMode ? '**.*%' : formatPct(val);

  useEffect(() => {
    fetch(`${API_URL}?tab=Dashboard`)
      .then(res => res.text())
      .then(text => {
        try {
          const result = JSON.parse(text);
          if (result.status === "Success") setData(result);
        } catch (e) {}
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={[styles.tabContainer, {justifyContent: 'center'}]}>
        <ActivityIndicator size="large" color="#3fba6e" />
        <Text style={{color: '#888', marginTop: 15}}>Syncing Macro Dashboard...</Text>
      </SafeAreaView>
    );
  }

  if (!data) return <SafeAreaView style={[styles.tabContainer, {justifyContent: 'center'}]}><Text style={{color: '#888', fontStyle: 'italic'}}>No Dashboard Data Found.</Text></SafeAreaView>;

  const summary = data?.summary || {};
  const indices = data?.indices || [];
  const strategies = data?.strategies || [];
  const masterHistory = data?.masterHistory || [];

  const totalPLNum = parseFloat(summary.totalPL) || 0;
  const isProfit = totalPLNum >= 0;

  const stratColors = ['#9442d4', '#ba953f', '#4270d4', '#3fba6e'];
  const totalStrat = strategies.reduce((s, item) => s + (parseFloat(item.current) || 0), 0);
  const strategyPieData = strategies.map((s, i) => ({
    value: parseFloat(s.current) || 0,
    color: stratColors[i % stratColors.length],
    stockName: s.name,
    text: totalStrat > 0 && !isStealthMode ? `${Math.round(((parseFloat(s.current) || 0)/totalStrat)*100)}%` : ''
  })).filter(item => item.value > 0);

  const safeValue = (val) => isNaN(val) ? 0 : Number(val);

  let rawLT = [], rawSwing = [], rawMF = [];
  const hasValidHistory = masterHistory && masterHistory.length > 0;

  if (hasValidHistory) {
    rawLT = masterHistory.map(h => ({ value: safeValue(h.longTerm) * 100, dateFull: h.date || 'Date' }));
    rawSwing = masterHistory.map(h => ({ value: safeValue(h.swing) * 100, dateFull: h.date || 'Date' }));
    rawMF = masterHistory.map(h => ({ value: safeValue(h.mutualFunds) * 100, dateFull: h.date || 'Date' }));
  } else {
    rawLT = [{value: 0, dateFull: 'N/A'}, {value: 0, dateFull: 'N/A'}];
    rawSwing = [{value: 0, dateFull: 'N/A'}, {value: 0, dateFull: 'N/A'}];
    rawMF = [{value: 0, dateFull: 'N/A'}, {value: 0, dateFull: 'N/A'}];
  }

  const allVals = [...rawLT, ...rawSwing, ...rawMF].map(d => d.value).filter(v => !isNaN(v));
  let min = allVals.length ? Math.min(...allVals) : 0;
  let max = allVals.length ? Math.max(...allVals) : 10;

  const diff = max - min;
  const safeDiff = diff === 0 ? 10 : diff;
  const floor = min - safeDiff * 0.1;
  const ceil = max + safeDiff * 0.1;
  const stepVal = (ceil - floor) / 4;

  const labels = [];
  for (let i = 0; i <= 4; i++) {
      let val = floor + stepVal * i;
      labels.push(val.toFixed(1));
  }
  const maxVal = stepVal * 4;

  const createChartData = (targetArray) => {
    return targetArray.map((d, i) => ({
      value: Number(Math.max(0, d.value - floor).toFixed(2)),
      dateStr: d.dateFull,
      origLT: rawLT[i] ? rawLT[i].value.toFixed(2) : '0.00',
      origSwing: rawSwing[i] ? rawSwing[i].value.toFixed(2) : '0.00',
      origMF: rawMF[i] ? rawMF[i].value.toFixed(2) : '0.00'
    }));
  };

  const data1 = createChartData(rawLT);
  const data2 = createChartData(rawSwing);
  const data3 = createChartData(rawMF);

  const visibleCount = getVisiblePointsCount(rawLT, dashRange);
  const activeSpacing = Math.max(3, availableChartSpace / Math.max(visibleCount - 1, 1)) * dashZoomFactor;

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
          <Text style={[styles.balanceLabel, { marginBottom: 0 }]}>OVERALL PORTFOLIO OVERVIEW</Text>
          <TouchableOpacity onPress={() => setIsStealthMode(!isStealthMode)} style={{ padding: 5 }}>
            <Ionicons name={isStealthMode ? "eye-off-outline" : "eye-outline"} size={20} color="#888899" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.balanceRow}>
            <View>
              <Text style={styles.balanceLabel}>NET PORTFOLIO VALUE</Text>
              <Text style={[styles.summaryValue, {fontSize: 26, color: '#4270d4'}]}>{displayCur(summary.portfolioValue)}</Text>
            </View>
          </View>
          <View style={[styles.balanceRow, {marginTop: 20, paddingTop: 15, borderTopWidth: 1, borderColor: '#333344'}]}>
            <View>
              <Text style={styles.balanceLabel}>TOTAL P/L</Text>
              <Text style={[styles.summaryValue, {color: isProfit ? '#3fba6e' : '#ba3fae'}]}>
                {isProfit && !isStealthMode ? '+' : ''}{displayCur(summary.totalPL)}
                <Text style={{fontSize: 14}}> ({displayPct(summary.totalReturn)})</Text>
              </Text>
            </View>
            <View style={{alignItems: 'flex-end'}}>
              <Text style={styles.balanceLabel}>UNINVESTED CASH</Text>
              <Text style={styles.summaryValue}>{displayCur(summary.availableCash)}</Text>
            </View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>MARKET BENCHMARKS</Text>
        <View style={[styles.summaryCard, {padding: 15}]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'column', minWidth: screenWidth - 40 }}>
              <View style={[styles.balanceRow, { paddingBottom: 10, borderBottomWidth: 1, borderColor: '#333344', justifyContent: 'flex-start' }]}>
                <Text style={[styles.balanceLabel, { width: 100 }]}>INDEX</Text>
                <Text style={[styles.balanceLabel, { width: 70, textAlign: 'center' }]}>1D</Text>
                <Text style={[styles.balanceLabel, { width: 70, textAlign: 'center' }]}>3M</Text>
                <Text style={[styles.balanceLabel, { width: 70, textAlign: 'center' }]}>6M</Text>
                <Text style={[styles.balanceLabel, { width: 70, textAlign: 'center' }]}>1Y</Text>
                <Text style={[styles.balanceLabel, { width: 70, textAlign: 'center' }]}>5Y</Text>
              </View>
              {indices && indices.map((idx, i) => (
                <View key={i} style={[styles.balanceRow, { paddingVertical: 12, borderBottomWidth: i === indices.length - 1 ? 0 : 1, borderColor: '#333344', justifyContent: 'flex-start' }]}>
                  <Text style={[styles.stockTicker, { width: 100, fontSize: 14 }]} numberOfLines={1} adjustsFontSizeToFit>{idx.name}</Text>
                  <Text style={[{ width: 70, textAlign: 'center', fontWeight: 'bold', fontSize: 12 }, { color: parseFloat(idx.d1) >= 0 ? '#3fba6e' : '#ba3fae' }]}>{displayPct(idx.d1)}</Text>
                  <Text style={[{ width: 70, textAlign: 'center', fontWeight: 'bold', fontSize: 12 }, { color: parseFloat(idx.m3) >= 0 ? '#3fba6e' : '#ba3fae' }]}>{displayPct(idx.m3)}</Text>
                  <Text style={[{ width: 70, textAlign: 'center', fontWeight: 'bold', fontSize: 12 }, { color: parseFloat(idx.m6) >= 0 ? '#3fba6e' : '#ba3fae' }]}>{typeof idx.m6 === 'number' ? displayPct(idx.m6) : 'N/A'}</Text>
                  <Text style={[{ width: 70, textAlign: 'center', fontWeight: 'bold', fontSize: 12 }, { color: parseFloat(idx.y1) >= 0 ? '#3fba6e' : '#ba3fae' }]}>{displayPct(idx.y1)}</Text>
                  <Text style={[{ width: 70, textAlign: 'center', fontWeight: 'bold', fontSize: 12 }, { color: parseFloat(idx.y5) >= 0 ? '#3fba6e' : '#ba3fae' }]}>{displayPct(idx.y5)}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>ALLOCATION</Text>
        <View style={[styles.summaryCard, {alignItems: 'center', paddingVertical: 25, zIndex: 1}]}>
          {strategyPieData.length > 0 ? (
            <>
              <PieChart data={strategyPieData} isThreeD={true} shadow={true} shadowColor="#000" shadowWidth={25} tiltAngle="55deg" showText={true} textColor="#FFFFFF" textSize={14} fontWeight="bold" radius={110} focusOnPress toggleFocusOnPress />
              <View style={{flexDirection: 'row', flexWrap: 'wrap', marginTop: 40, justifyContent: 'center'}}>
                {strategyPieData.map((p, i) => (
                  <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 8, marginBottom: 10}}>
                    <View style={{height: 12, width: 12, backgroundColor: p.color, borderRadius: 6, marginRight: 5}} />
                    <Text style={{color: '#FFF', fontSize: 13, fontWeight: 'bold'}}>{p.stockName}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (<Text style={{color: '#888', fontStyle: 'italic'}}>No strategy data.</Text>)}
        </View>

        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>PERFORMANCE TIMELINE</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['6M', '1Yr', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setDashRange(r); setDashZoomFactor(1); }} style={[styles.rangeBtn, dashRange === r && {backgroundColor: '#9442d4'}]}>
                  <Text style={[styles.rangeBtnText, dashRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setDashZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#9442d4'}]}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setDashZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={[styles.zoomText, {color: '#9442d4'}]}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 100}]}>
          {!hasValidHistory ? (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}>
              <Ionicons name="alert-circle-outline" size={32} color="#ba3fae" style={{marginBottom: 10}} />
              <Text style={{color: '#ba3fae', fontWeight: 'bold', marginBottom: 5}}>API Data Missing</Text>
              <Text style={{color: '#888', fontSize: 12, textAlign: 'center'}}>Please open Google Apps Script and click{"\n"}Deploy {'>'} New Version</Text>
            </View>
          ) : (
            <LineChart
              data={data1} data2={data2} data3={data3} height={180} width={safeChartWidth} scrollToEnd={true} initialSpacing={chartInitSpace} endSpacing={chartEndSpace} spacing={activeSpacing} yAxisOffset={0} yAxisLabelTexts={labels} stepValue={stepVal} maxValue={maxVal} noOfSections={4} color="#3fba6e" color2="#4270d4" color3="#ba953f" thickness={dynamicLineThickness} thickness2={dynamicLineThickness} thickness3={dynamicLineThickness} hideDataPoints={true} hideDataPoints2={true} hideDataPoints3={true} yAxisTextStyle={{color: '#888', fontSize: 10}} yAxisColor="#333344" xAxisColor="#333344" xAxisThickness={0} yAxisThickness={0} hideRules={false} rulesColor="#2A2A35" isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160, pointerStripColor: 'rgba(255,255,255,0.3)', pointerStripWidth: 2, pointerColor: 'transparent', pointer2Color: 'transparent', pointer3Color: 'transparent', radius: 0, pointerLabelWidth: 120, pointerLabelHeight: 100, activatePointersOnLongPress: false, autoAdjustPointerLabelPosition: true, shiftPointerLabelX: -60, shiftPointerLabelY: -40,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  return (
                    <View style={{height: 100, width: 120, justifyContent: 'center', backgroundColor: '#1E1E2A', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#4270d4', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 6, textAlign: 'center'}}>{item.dateStr || 'Date'}</Text>
                      <Text style={{color: '#3fba6e', fontSize: 10, fontWeight: 'bold'}}>L-Term: {isStealthMode ? '**.*%' : `${item.origLT || '0.00'}%`}</Text>
                      <Text style={{color: '#4270d4', fontSize: 10, fontWeight: 'bold'}}>Swing: {isStealthMode ? '**.*%' : `${item.origSwing || '0.00'}%`}</Text>
                      <Text style={{color: '#ba953f', fontSize: 10, fontWeight: 'bold'}}>M-Fund: {isStealthMode ? '**.*%' : `${item.origMF || '0.00'}%`}</Text>
                    </View>
                  );
                },
              }}
            />
          )}

          <View style={{flexDirection: 'row', justifyContent: 'center', marginTop: 25, flexWrap: 'wrap'}}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 10}}><View style={{height: 10, width: 10, backgroundColor: '#3fba6e', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Long Term</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 10}}><View style={{height: 10, width: 10, backgroundColor: '#4270d4', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Swing</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 10}}><View style={{height: 10, width: 10, backgroundColor: '#ba953f', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Mutual Fund</Text></View>
          </View>
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>BREAKDOWN</Text>
        {strategies && strategies.map((strat, i) => {
          const stratPL = parseFloat(strat.pl) || 0;
          const stratInvested = parseFloat(strat.invested) || 0;
          const stratProfit = stratPL >= 0;
          const stratPct = stratInvested > 0 ? (stratPL / stratInvested) * 100 : 0;
          return (
            <View key={i} style={styles.stockCard}>
              <Text style={styles.stockTicker} numberOfLines={1} adjustsFontSizeToFit>{strat.name}</Text>
              <View style={[styles.balanceRow, {marginTop: 10}]}>
                <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>INVESTED</Text><Text style={styles.stockValue}>{displayCur(strat.invested)}</Text></View>
                <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>CURRENT</Text><Text style={styles.stockValue}>{displayCur(strat.current)}</Text></View>
                <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>P/L</Text>
                  <Text style={{color: stratProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, marginTop: 4, textAlign: 'right'}}>
                    {stratProfit && !isStealthMode ? '+' : ''}{displayCur(stratPL)}{"\n"}({stratProfit && !isStealthMode ? '+' : ''}{displayPct(stratPct/100)})
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

      </ScrollView>
      <BottomNav navigation={navigation} activeRoute="Dashboard" />
    </SafeAreaView>
  );
}
