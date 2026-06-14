import { StyleSheet, Dimensions, Platform } from 'react-native';

const { width } = Dimensions.get('window');
const isTablet = width > 600;

export const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D12', paddingTop: Platform.OS === 'android' ? 25 : 0 },
  scrollContainer: { paddingVertical: 20, paddingBottom: 40 },
  tabContainer: { flex: 1, backgroundColor: '#0D0D12', alignItems: 'center' },
  tabContainerScroll: { flex: 1, backgroundColor: '#0D0D12' },

  globalHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#1A1A24', borderBottomWidth: 1, borderBottomColor: '#333344' },
  logoText: { color: '#FFF', fontSize: 20, fontWeight: 'bold', marginLeft: 10, letterSpacing: 1 },

  // ==========================================
  // HOME SCREEN (FULL SCREEN VERTICAL STACK)
  // ==========================================
  homeContainer: {
    flex: 1,
    backgroundColor: '#0D0D12',
    padding: 20, // Clean, even padding around the screen
  },
  menuBlock: {
    flex: 1, // FIX: This automatically stretches the block to fill available height!
    backgroundColor: '#1A1A24',
    paddingHorizontal: 25,
    borderRadius: 16,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6
  },
  menuBlockTitle: {
    color: '#FFF',
    fontSize: isTablet ? 26 : 20, // Slightly increased for the massive blocks
    fontWeight: '600',
    letterSpacing: 0.5
  },

  // ==========================================
  // DASHBOARD & CARDS
  // ==========================================
  dashboardCard: { backgroundColor: '#1A1A24', borderRadius: 15, padding: 20, marginBottom: 25, borderWidth: 1, borderColor: '#333344', width: '100%' },
  dashboardHeader: { color: '#888', fontSize: 12, fontWeight: 'bold', letterSpacing: 1.5, marginBottom: 15, textAlign: 'center' },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  metricBox: { alignItems: 'center', flex: 1 },
  balanceLabel: { color: '#888', fontSize: isTablet ? 12 : 10, fontWeight: 'bold', letterSpacing: 1, marginBottom: 5 },
  balanceValue: { color: '#FFF', fontSize: isTablet ? 20 : 16, fontWeight: 'bold' },

  label: { color: '#888', fontSize: 12, fontWeight: 'bold', marginTop: 15, marginBottom: 5, letterSpacing: 1 },
  input: { backgroundColor: '#1A1A24', color: '#FFF', fontSize: 16, borderWidth: 1, borderColor: '#333344', borderRadius: 8, paddingHorizontal: 15, paddingVertical: Platform.OS === 'ios' ? 15 : 12, marginTop: 5, width: '100%' },
  inputText: { color: '#FFF', fontSize: 16 },

  pickerContainer: { backgroundColor: '#1A1A24', borderWidth: 1, borderColor: '#333344', borderRadius: 8, marginTop: 5, overflow: 'hidden', width: '100%', height: Platform.OS === 'android' ? 50 : undefined },
  pickerText: { color: '#FFF', width: '100%' },
  pickerItem: { color: '#FFF', backgroundColor: '#1A1A24', fontSize: 15, height: Platform.OS === 'ios' ? 100 : undefined },

  tickerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5, width: '100%' },
  fetchButton: { backgroundColor: '#333344', paddingHorizontal: 15, paddingVertical: Platform.OS === 'ios' ? 15 : 12, borderRadius: 8, marginLeft: 10, justifyContent: 'center' },
  fetchButtonText: { color: '#3fba6e', fontWeight: 'bold', fontSize: 14 },
  livePriceText: { color: '#888', fontSize: 12, marginTop: 8, fontStyle: 'italic' },

  button: { backgroundColor: '#3fba6e', paddingVertical: 18, borderRadius: 8, alignItems: 'center', marginTop: 35, shadowColor: '#3fba6e', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 8, width: '100%' },
  buttonText: { color: '#0D0D12', fontSize: 16, fontWeight: 'bold', letterSpacing: 2 },

  summaryCard: { backgroundColor: '#1A1A24', borderRadius: 12, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: '#333344', width: '100%' },
  summaryValue: { color: '#FFF', fontSize: isTablet ? 22 : 18, fontWeight: 'bold' },

  stockCard: { backgroundColor: '#1A1A24', borderRadius: 12, padding: 15, marginBottom: 15, borderLeftWidth: 4, borderColor: '#4270d4', width: '100%' },
  stockTicker: { color: '#FFF', fontSize: isTablet ? 20 : 16, fontWeight: 'bold' },
  stockSub: { color: '#888', fontSize: 12 },
  stockValue: { color: '#FFF', fontSize: 14, fontWeight: 'bold', marginTop: 4 },

  chartHeaderContainer: { flexDirection: 'column', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, marginTop: 20, width: '100%' },
  chartControlsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginTop: 10 },
  rangeSelectorContainer: { flexDirection: 'row', backgroundColor: '#1A1A24', borderRadius: 8, borderWidth: 1, borderColor: '#333344', overflow: 'hidden' },
  rangeBtn: { paddingHorizontal: isTablet ? 15 : 10, paddingVertical: 6, borderRightWidth: 1, borderColor: '#333344' },
  rangeBtnText: { color: '#888', fontSize: 12, fontWeight: 'bold' },
  zoomBtn: { backgroundColor: '#1A1A24', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#333344', marginLeft: 5 },
  zoomText: { color: '#3fba6e', fontSize: 16, fontWeight: 'bold' },
});
