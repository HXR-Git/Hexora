import React, { useState } from 'react';
import { Text, View, TouchableOpacity, ActivityIndicator, Alert, TextInput, StyleSheet } from 'react-native';
import { styles } from '../styles';
import { formatCur, formatPct, API_URL } from '../utils/helpers';

const localStyles = StyleSheet.create({
  miniInput: { backgroundColor: '#0D0D12', color: '#FFF', fontSize: 13, borderWidth: 1, borderColor: '#444', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, marginTop: 6, textAlign: 'center' },
  miniButton: { backgroundColor: '#4270d4', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginTop: 22 },
  miniButtonText: { color: '#0D0D12', fontSize: 11, fontWeight: 'bold', letterSpacing: 0.5 }
});

export default function SwingHoldingCard({ stock }) {
  const [sl, setSl] = useState(stock.stopLoss ? String(stock.stopLoss) : '');
  const [tgt, setTgt] = useState(stock.target ? String(stock.target) : '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UpdateHolding', ticker: stock.ticker, stopLoss: sl.trim() === '' ? '' : parseFloat(sl) || 0, target: tgt.trim() === '' ? '' : parseFloat(tgt) || 0 })
      });
      const result = await res.json();
      if (result.status === 'Success') Alert.alert("Saved!", `SL and Target for ${stock.ticker.replace(/^(NSE:|BSE:|MUTF_IN:)/, '')} updated.`);
      else Alert.alert("Error", result.message);
    } catch (e) { Alert.alert("Network Error", "Failed to connect to Google Sheets."); }
    setSaving(false);
  };

  const stockProfit = (stock.totalPL || 0) >= 0;
  const avg = parseFloat(stock.avgPrice) || 0;
  const slNum = parseFloat(sl) || 0;
  const tgtNum = parseFloat(tgt) || 0;

  let rrText = "-";
  let rrColor = "#888";
  if (avg > 0 && slNum > 0 && tgtNum > 0) {
    if (tgtNum > avg && avg > slNum) {
      const risk = avg - slNum;
      const reward = tgtNum - avg;
      const ratio = reward / risk;
      rrText = `1 : ${ratio.toFixed(2)}`;
      rrColor = ratio >= 2 ? '#3fba6e' : (ratio >= 1 ? '#ba953f' : '#ba3fae');
    } else {
      rrText = "Inv";
      rrColor = '#ba3fae';
    }
  }

  return (
    <View style={styles.stockCard}>
      <View style={[styles.balanceRow, {marginBottom: 12, borderBottomWidth: 1, borderColor: '#333344', paddingBottom: 10}]}>
        <Text style={styles.stockTicker} numberOfLines={1} adjustsFontSizeToFit>{(stock.ticker || '').replace(/^(NSE:|BSE:|MUTF_IN:)/, '')}</Text>
        <Text style={styles.stockSub}>Qty: {stock.units || 0}   |   Avg: {formatCur(avg)}</Text>
      </View>
      <View style={styles.balanceRow}>
        <View style={{flex: 1, alignItems: 'flex-start'}}><Text style={styles.balanceLabel}>INVESTED</Text><Text style={styles.stockValue}>{formatCur(stock.invested)}</Text></View>
        <View style={{flex: 1, alignItems: 'center'}}><Text style={styles.balanceLabel}>CURRENT</Text><Text style={styles.stockValue}>{formatCur(stock.currentValue)}</Text></View>
        <View style={{flex: 1, alignItems: 'flex-end'}}><Text style={styles.balanceLabel}>RETURN</Text><Text style={{color: stockProfit ? '#3fba6e' : '#ba3fae', fontWeight: 'bold', fontSize: 13, textAlign: 'right', marginTop: 4}}>
          {stockProfit ? '+' : ''}{formatCur(stock.totalPL)}
          {"\n"}({formatPct(stock.plPercent)})
        </Text></View>
      </View>

      <View style={{flexDirection: 'row', marginTop: 15, paddingTop: 10, borderTopWidth: 1, borderColor: '#333344', alignItems: 'center', justifyContent: 'space-between'}}>
        <View style={{flex: 1, marginRight: 8}}><Text style={[styles.balanceLabel, {textAlign: 'center'}]}>STOP LOSS</Text><TextInput style={localStyles.miniInput} value={sl} onChangeText={setSl} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#555" /></View>
        <View style={{flex: 1, marginRight: 8}}><Text style={[styles.balanceLabel, {textAlign: 'center'}]}>TARGET</Text><TextInput style={localStyles.miniInput} value={tgt} onChangeText={setTgt} keyboardType="numeric" placeholder="0.00" placeholderTextColor="#555" /></View>
        <View style={{flex: 1, alignItems: 'center', marginRight: 8}}><Text style={styles.balanceLabel}>R:R RATIO</Text><Text style={{color: rrColor, fontSize: 14, fontWeight: 'bold', marginTop: 15}}>{rrText}</Text></View>
        <TouchableOpacity onPress={handleSave} style={localStyles.miniButton} disabled={saving}>{saving ? <ActivityIndicator size="small" color="#0D0D12" /> : <Text style={localStyles.miniButtonText}>SAVE</Text>}</TouchableOpacity>
      </View>
    </View>
  );
}
