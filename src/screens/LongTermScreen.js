import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Text, View, ActivityIndicator, ScrollView, TouchableOpacity, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Picker } from '@react-native-picker/picker';
import { LineChart, PieChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { styles } from '../styles';
import BottomNav from '../components/BottomNav';
import { API_URL, safeChartWidth, dynamicLineThickness, chartInitSpace, chartEndSpace, constructChartPayload, formatCur, formatPct, generateMonteCarloProjection } from '../utils/helpers';

export default function LongTermScreen({ navigation }) {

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
  const [portZoomFactor, setPortZoomFactor] = useState(1);
  const [indZoomFactor, setIndZoomFactor] = useState(1);
  const [portRange, setPortRange] = useState('All Time');
  const [indRange, setIndRange] = useState('All Time');

  // 🟢 FEATURE 4: GLOBAL STEALTH MODE
  const [isStealthMode, setIsStealthMode] = useState(false);
  const displayCur = (val) => isStealthMode ? '₹**,***.**' : formatCur(val);
  const displayPct = (val) => isStealthMode ? '**.*%' : formatPct(val);

  useEffect(() => {
    fetch(`${API_URL}?tab=LongTerm`)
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
      fetch(`${API_URL}?stockHistory=${encodeURIComponent(selectedTicker)}`)
        .then(res => res.json())
        .then(result => { if (result.status === "Success") { setIndividualStockHistory(result.stockHistory); setIndZoomFactor(1); }})
        .finally(() => setFetchingStock(false));
    }
  }, [selectedTicker]);

  const summary = data?.summary || {};

  const monteCarlo = useMemo(() => {
    return generateMonteCarloProjection(summary.currentValue || 0, 10000, 0.15, 0.20);
  }, [summary.currentValue]);

  if (loading) return <SafeAreaView style={[styles.tabContainer, {justifyContent: 'center'}]}><ActivityIndicator size="large" color="#3fba6e" /><Text style={{color: '#888', marginTop: 15}}>Syncing with Google Sheets...</Text></SafeAreaView>;
  if (!data) return <SafeAreaView style={styles.tabContainer}><Text style={{color: '#FFF'}}>No data found.</Text></SafeAreaView>;

  const isProfit = (summary.totalPL || 0) >= 0;
  const historyData = data?.history || [];
  const holdingsData = data?.holdings || [];
  const realizedData = data?.realized || [];

  let ptValid = 0; let rawPt = historyData.length > 1 ? historyData.map(h => { let val = parseFloat(h.portfolioReturn); if (!isNaN(val)) ptValid = val; else val = ptValid; return { value: val * 100, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 2, dateFull: 'D2'}];
  let niftyValid = 0; let rawNifty = historyData.length > 1 ? historyData.map(h => { let val = parseFloat(h.niftyReturn); if (!isNaN(val)) niftyValid = val; else val = niftyValid; return { value: val * 100, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 1, dateFull: 'D2'}];

  const portChart = constructChartPayload(rawPt, rawNifty, portRange, false);
  const activePortSpacing = portChart.baseSpacing * portZoomFactor;

  let lastClose = 0; let rawInd = individualStockHistory?.length > 1 ? individualStockHistory.map(h => { let val = parseFloat(h.closePrice); if (!isNaN(val) && val > 0) lastClose = val; else val = lastClose; return { value: val, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 1, dateFull: 'D2'}];
  let lastAvg = 0; let rawAvg = individualStockHistory?.length > 1 ? individualStockHistory.map(h => { let val = parseFloat(h.avgBuyPrice); if (!isNaN(val) && val > 0) lastAvg = val; else val = lastAvg; return { value: val, dateFull: h.date }; }) : [{value: 0, dateFull: 'D1'}, {value: 0, dateFull: 'D2'}];
  const indChart = constructChartPayload(rawInd, rawAvg, indRange, true);
  const activeIndSpacing = indChart.baseSpacing * indZoomFactor;

  const totalVal = holdingsData.reduce((s, h) => s + (parseFloat(h.currentValue) || 0), 0);
  const colors = ["#3fba6e", "#4270d4", "#FF9900", "#ba3fae", "#9442d4", "#ba953f", "#FF1493"];
  let pieChartData = holdingsData.map((stock, idx) => {
    const val = parseFloat(stock.currentValue) || 0;
    const pct = totalVal > 0 ? Math.round((val / totalVal) * 100) : 0;
    return {
      value: val,
      color: colors[idx % colors.length],
      text: pct > 3 && !isStealthMode ? `${pct}%` : '',
      textColor: '#FFFFFF',
      stockName: (stock.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '').substring(0,12)
    };
  }).filter(item => item.value > 0);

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
          <Text style={[styles.balanceLabel, { marginBottom: 0 }]}>PERFORMANCE METRIC</Text>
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

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>MONTE CARLO PROJECTION (10 YRS)</Text>
        <View style={styles.summaryCard}>
          <Text style={{color: '#888899', fontSize: 10, marginBottom: 15, fontStyle: 'italic', textAlign: 'center'}}>Generated via 500 algorithmic variance simulations</Text>
          <View style={styles.balanceRow}>
            <View style={{flex: 1, alignItems: 'flex-start'}}>
              <Text style={styles.balanceLabel}>WORST CASE</Text>
              <Text style={[styles.summaryValue, {color: '#ba3fae', fontSize: 13, marginTop: 4}]}>{displayCur(monteCarlo.worst)}</Text>
            </View>
            <View style={{flex: 1, alignItems: 'center'}}>
              <Text style={styles.balanceLabel}>EXPECTED</Text>
              <Text style={[styles.summaryValue, {color: '#4270d4', fontSize: 15, marginTop: 4}]}>{displayCur(monteCarlo.expected)}</Text>
            </View>
            <View style={{flex: 1, alignItems: 'flex-end'}}>
              <Text style={styles.balanceLabel}>BEST CASE</Text>
              <Text style={[styles.summaryValue, {color: '#3fba6e', fontSize: 13, marginTop: 4}]}>{displayCur(monteCarlo.best)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>PORTFOLIO VS NIFTY 50 (1D)</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['6M', '1Yr', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setPortRange(r); setPortZoomFactor(1); }} style={[styles.rangeBtn, portRange === r && {backgroundColor: '#3fba6e'}]}>
                  <Text style={[styles.rangeBtnText, portRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setPortZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setPortZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 60, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 100}]}>
          {historyData && historyData.length > 1 ? (
            <LineChart
              data={portChart.finalData1} data2={portChart.finalData2} height={180} width={safeChartWidth} scrollToEnd={true} initialSpacing={chartInitSpace} endSpacing={chartEndSpace} spacing={activePortSpacing} yAxisOffset={0} yAxisLabelTexts={portChart.labels} stepValue={portChart.stepVal} maxValue={portChart.maxVal} noOfSections={4} color1="#3fba6e" color2="#4270d4" thickness={dynamicLineThickness} thickness2={dynamicLineThickness} hideDataPoints={true} hideDataPoints2={true} yAxisTextStyle={{color: '#888', fontSize: 10}}
              xAxisThickness={0} yAxisThickness={0} hideRules={false} rulesColor="#2A2A35" isAnimated={false}
              pointerConfig={{
                pointerStripHeight: 160, pointerStripColor: 'rgba(255,255,255,0.3)', pointerStripWidth: 2, pointerColor: 'transparent', pointer2Color: 'transparent', radius: 0, pointerLabelWidth: 120, pointerLabelHeight: 80,
                activatePointersOnLongPress: false, autoAdjustPointerLabelPosition: true, shiftPointerLabelX: -60, shiftPointerLabelY: -40,
                pointerLabelComponent: items => {
                  const item = items[0] || {};
                  return (
                    <View style={{height: 80, width: 120, justifyContent: 'center', backgroundColor: '#1E1E2A', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#3fba6e', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 5, elevation: 6}}>
                      <Text style={{color: 'white', fontSize: 10, fontWeight: 'bold', marginBottom: 4, textAlign: 'center'}}>{item.dateStr || 'Date'}</Text>
                      <Text style={{color: '#3fba6e', fontSize: 10, fontWeight: 'bold'}}>Port: {isStealthMode ? '**.*%' : `${item.val1Str || '0.00'}%`}</Text>
                      <Text style={{color: '#4270d4', fontSize: 10, fontWeight: 'bold'}}>Nifty: {isStealthMode ? '**.*%' : `${item.val2Str || '0.00'}%`}</Text>
                    </View>
                  );
                },
              }}
            />
          ) : (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><Text style={{color: '#888', fontStyle: 'italic'}}>Not enough portfolio history to chart.</Text></View>
          )}
          <View style={{flexDirection: 'row', justifyContent: 'center', marginTop: 25}}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginRight: 20}}><View style={{height: 10, width: 10, backgroundColor: '#3fba6e', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>Portfolio</Text></View>
            <View style={{flexDirection: 'row', alignItems: 'center'}}><View style={{height: 10, width: 10, backgroundColor: '#4270d4', borderRadius: 5, marginRight: 5}}/><Text style={{color: '#FFF', fontSize: 12}}>NIFTY 50</Text></View>
          </View>
        </View>

        <View style={styles.chartHeaderContainer}>
          <Text style={styles.balanceLabel}>INDIVIDUAL STOCK RETURNS</Text>
          <View style={styles.chartControlsRow}>
            <View style={styles.rangeSelectorContainer}>
              {['6M', '1Yr', 'All Time'].map(r => (
                <TouchableOpacity key={r} onPress={() => { setIndRange(r); setIndZoomFactor(1); }} style={[styles.rangeBtn, indRange === r && {backgroundColor: '#3fba6e'}]}>
                  <Text style={[styles.rangeBtnText, indRange === r && {color: '#0D0D12'}]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{flexDirection: 'row'}}>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.max(0.2, z / 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>-</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setIndZoomFactor(z => Math.min(10, z * 1.5))} style={styles.zoomBtn}><Text style={styles.zoomText}>+</Text></TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={[styles.summaryCard, {paddingTop: 15, paddingBottom: 30, paddingLeft: 0, paddingRight: 10, overflow: 'visible', zIndex: 90}]}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 10 }}>
            <View style={[styles.pickerContainer, {marginBottom: 20, marginTop: 0, width: 160, height: 45, justifyContent: 'center'}]}>
              <Picker selectedValue={selectedTicker} onValueChange={(val) => setSelectedTicker(val)} style={styles.pickerText} itemStyle={styles.pickerItem} dropdownIconColor="#3fba6e">
                {holdingsData.map((h, i) => (
                  <Picker.Item key={i} label={(h.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')} value={h.ticker} color={Platform.OS === 'android' ? '#FFF' : undefined} />
                ))}
              </Picker>
            </View>
          </View>
          {fetchingStock ? (
            <View style={{height: 180, justifyContent: 'center', alignItems: 'center'}}><ActivityIndicator size="large" color="#9442d4" /><Text style={{color: '#888', marginTop: 15, fontSize: 12}}>Fetching latest data...</Text></View>
          ) : individualStockHistory && individualStockHistory.length > 1 ? (
            <LineChart
              data={indChart.finalData1} data2={indChart.finalData2} height={180} width={safeChartWidth} scrollToEnd={true} initialSpacing={chartInitSpace} endSpacing={chartEndSpace} spacing={activeIndSpacing} yAxisOffset={0} yAxisLabelTexts={indChart.labels} stepValue={indChart.stepVal} maxValue={indChart.maxVal} noOfSections={4} color1="#9442d4" color2="#FF9900" thickness={dynamicLineThickness} thickness2={dynamicLineThickness} hideDataPoints={true} hideDataPoints2={true} yAxisTextStyle={{color: '#888', fontSize: 10}}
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

        <Text style={[styles.balanceLabel, {marginBottom: 10}]}>ASSET ALLOCATION</Text>
        <View style={[styles.summaryCard, {alignItems: 'center', paddingVertical: 25, zIndex: 1}]}>
          {pieChartData.length > 0 ? (
            <>
              <PieChart data={pieChartData} isThreeD={true} shadow={true} shadowColor="#000" shadowWidth={25} tiltAngle="55deg" showText={true} textColor="#FFFFFF" textSize={14} fontWeight="bold" radius={110} focusOnPress toggleFocusOnPress />
              <View style={{flexDirection: 'row', flexWrap: 'wrap', marginTop: 40, justifyContent: 'center'}}>
                {pieChartData.map((p, i) => (
                  <View key={i} style={{flexDirection: 'row', alignItems: 'center', marginHorizontal: 8, marginBottom: 10}}><View style={{height: 12, width: 12, backgroundColor: p.color, borderRadius: 6, marginRight: 5}} /><Text style={{color: '#FFF', fontSize: 13, fontWeight: 'bold'}}>{p.stockName}</Text></View>
                ))}
              </View>
            </>
          ) : (<Text style={{color: '#888', fontStyle: 'italic'}}>No holdings found.</Text>)}
        </View>

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>HOLDINGS</Text>
        {holdingsData.map((stock, i) => {
          const stockProfit = (stock.totalPL || 0) >= 0;
          const avg = parseFloat(stock.avgPrice) || 0;
          return (
            <View key={i} style={styles.stockCard}>
              <View style={[styles.balanceRow, {marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10}]}><Text style={[styles.stockTicker, {fontSize: 14}]} numberOfLines={1} adjustsFontSizeToFit>{(stock.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text><Text style={styles.stockSub}>Qty: {parseFloat(stock.units || 0).toFixed(3)}   |   Avg: {displayCur(avg)}</Text></View>
              <View style={styles.balanceRow}>
                <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>INVESTED</Text><Text style={styles.stockValue}>{displayCur(stock.invested)}</Text></View>
                <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>CURRENT</Text><Text style={styles.stockValue}>{displayCur(stock.currentValue)}</Text></View>
                <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>RETURN</Text><Text style={{color: stockProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, textAlign: 'right', marginTop: 4}}>{stockProfit && !isStealthMode ? '+' : ''}{displayCur(stock.totalPL)}{"\n"}({displayPct(stock.plPercent)})</Text></View>
              </View>
            </View>
          );
        })}

        <Text style={[styles.balanceLabel, {marginBottom: 10, marginTop: 10}]}>REALIZED P/L</Text>
        {realizedData.length > 0 ? (
          realizedData.map((trade, i) => {
            const tradeProfit = parseFloat(trade.realizedPLAmount || 0) >= 0;
            return (
              <View key={i} style={styles.stockCard}>
                <View style={[styles.balanceRow, {marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10}]}><Text style={[styles.stockTicker, {fontSize: 14}]} numberOfLines={1} adjustsFontSizeToFit>{String(trade.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text><Text style={styles.stockSub}>{trade.date || 'Date'}</Text></View>
                <View style={styles.balanceRow}>
                  <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>QTY SOLD</Text><Text style={styles.stockValue}>{parseFloat(trade.qty || 0).toFixed(3)}</Text></View>
                  <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>REALIZED P/L</Text><Text style={{color: tradeProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, textAlign: 'right', marginTop: 4}}>{tradeProfit && !isStealthMode ? '+' : ''}{displayCur(trade.realizedPLAmount)}{"\n"}({displayPct(trade.realizedPLPct)})</Text></View>
                </View>
              </View>
            );
          })
        ) : (<Text style={{color: '#888', fontStyle: 'italic', marginBottom: 20}}>No realized trades yet.</Text>)}

      </ScrollView>

      <BottomNav navigation={navigation} activeRoute="LongTerm" />

    </SafeAreaView>
  );
}
