import { Dimensions } from 'react-native';

export const API_URL = process.env.EXPO_PUBLIC_API_URL;
export const screenWidth = Dimensions.get("window").width;
export const safeChartWidth = screenWidth - 70;
export const dynamicLineThickness = screenWidth > 600 ? 3 : 2;
export const chartInitSpace = 10;
export const chartEndSpace = 10;
export const availableChartSpace = safeChartWidth - chartInitSpace - chartEndSpace;

export const parseDate = (dStr) => {
  if (!dStr) return new Date(0);
  const parts = String(dStr).split('-');
  if (parts.length === 3) {
    if (parts[0].length === 4) return new Date(parts[0], parts[1] - 1, parts[2]);
    return new Date(parts[2], parts[1] - 1, parts[0]);
  }
  return new Date(dStr);
};

export const getVisiblePointsCount = (dataArr, range) => {
  if (range === 'All Time') return dataArr.length;
  const latestDateStr = dataArr[dataArr.length - 1]?.dateFull;
  if (!latestDateStr || latestDateStr === 'D1' || latestDateStr === 'D2' || latestDateStr === 'N/A') return dataArr.length;

  let d = new Date();
  const parsed = parseDate(latestDateStr);
  if (!isNaN(parsed.getTime()) && parsed.getTime() > 0) d = parsed;

  if (range === '1W') d.setDate(d.getDate() - 7);
  else if (range === '1M') d.setMonth(d.getMonth() - 1);
  else if (range === '3M') d.setMonth(d.getMonth() - 3);
  else if (range === '6M') d.setMonth(d.getMonth() - 6);
  else if (range === '1Yr') d.setFullYear(d.getFullYear() - 1);

  const cutoff = d;
  let count = 0;
  for (let i = dataArr.length - 1; i >= 0; i--) {
    if (parseDate(dataArr[i].dateFull) >= cutoff) count++;
    else break;
  }
  return Math.max(3, count);
};

export const calcPerfectBounds = (arr1, arr2) => {
  const vals = [...arr1, ...arr2].filter(v => typeof v === 'number' && !isNaN(v));
  let min = vals.length ? Math.min(...vals) : 0;
  let max = vals.length ? Math.max(...vals) : 10;

  const diff = max - min;
  const safeDiff = diff === 0 ? 10 : diff;

  const floor = min - safeDiff * 0.1;
  const ceil = max + safeDiff * 0.1;
  const displayRange = ceil - floor;
  const stepVal = displayRange / 4;

  const labels = [];
  for (let i = 0; i <= 4; i++) {
    let val = floor + stepVal * i;
    labels.push(Math.abs(val) >= 100 ? val.toFixed(0) : val.toFixed(2));
  }

  const maxVal = stepVal * 4;
  return { floor, stepVal, maxVal, labels };
};

// 🟢 Chart Payload construction now slices the data to fit the duration
export const constructChartPayload = (raw1, raw2, rangeFilter, isStock) => {
  const visibleCount = getVisiblePointsCount(raw1, rangeFilter);

  // Slice the data to focus only on the chosen timeframe
  const sliced1 = raw1.slice(-visibleCount);
  const sliced2 = raw2.slice(-visibleCount);

  // Calculate bounds based on the SLICED data only
  const bounds = calcPerfectBounds(sliced1.map(d=>d.value), sliced2.map(d=>d.value));

  const finalData1 = sliced1.map((d, i) => {
    const v1 = d.value;
    const v2 = sliced2[i]?.value || 0;
    let retStr = null, retColor = null;
    if (isStock) {
      const retNum = v2 > 0 ? ((v1 - v2) / v2) * 100 : 0;
      retStr = (retNum >= 0 ? '+' : '') + retNum.toFixed(2) + '%';
      retColor = retNum >= 0 ? '#3fba6e' : '#ba3fae';
    }
    return {
      value: Number(Math.max(0, v1 - bounds.floor).toFixed(2)),
      dateStr: d.dateFull || 'Date',
      val1Str: v1.toFixed(2),
      val2Str: v2.toFixed(2),
      retStr, retColor
    };
  });

  const finalData2 = sliced2.map(d => ({
    value: Number(Math.max(0, d.value - bounds.floor).toFixed(2))
  }));

  const baseSpacing = Math.max(3, availableChartSpace / Math.max(finalData1.length - 1, 1));

  return { finalData1, finalData2, labels: bounds.labels, stepVal: bounds.stepVal, maxVal: bounds.maxVal, baseSpacing };
};

export const formatCur = (num) => '₹' + parseFloat(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const formatPct = (num) => (parseFloat(num || 0) > 0 ? '+' : '') + (parseFloat(num || 0) * 100).toFixed(2) + '%';

export const generateMonteCarloProjection = (currentValue, monthlyContribution = 10000, annualReturn = 0.15, volatility = 0.20) => {
  const startVal = currentValue > 0 ? currentValue : 100000;
  const years = 10;
  const months = years * 12;
  const monthlyReturn = annualReturn / 12;
  const monthlyVol = volatility / Math.sqrt(12);

  const endValues = [];

  for (let i = 0; i < 500; i++) {
    let simValue = startVal;
    for (let m = 0; m < months; m++) {
      const u1 = Math.max(Math.random(), 0.000001);
      const u2 = Math.random();
      const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);

      const randomReturn = monthlyReturn + z0 * monthlyVol;
      simValue = simValue * (1 + randomReturn) + monthlyContribution;
    }
    endValues.push(simValue);
  }

  endValues.sort((a, b) => a - b);
  return {
    worst: endValues[Math.floor(endValues.length * 0.10)],
    expected: endValues[Math.floor(endValues.length * 0.50)],
    best: endValues[Math.floor(endValues.length * 0.90)]
  };
};

export const generateSmartInsights = (transactions, avgIncome) => {
  if (!transactions || transactions.length === 0) return ["Start logging transactions to generate AI insights."];

  const insights = [];
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  let currentMonthSpend = 0;
  let lastMonthSpend = 0;
  const categorySpend = {};

  transactions.forEach(tx => {
    if (tx.type !== 'Expense') return;
    const parsed = parseDate(tx.date);
    const amt = Number(tx.amount) || 0;

    if (parsed.getMonth() === currentMonth && parsed.getFullYear() === currentYear) {
      currentMonthSpend += amt;
      categorySpend[tx.category] = (categorySpend[tx.category] || 0) + amt;
    } else if (parsed.getMonth() === (currentMonth - 1 + 12) % 12) {
      lastMonthSpend += amt;
    }
  });

  if (currentMonthSpend > lastMonthSpend && lastMonthSpend > 0) {
    const increase = ((currentMonthSpend - lastMonthSpend) / lastMonthSpend * 100).toFixed(1);
    insights.push(`⚠️ Velocity Alert: You are burning cash ${increase}% faster this month compared to your previous cycle.`);
  }

  if (categorySpend['Food & Dining'] > (avgIncome * 0.15) && avgIncome > 0) {
    insights.push(`💡 Capital Leak: You spent ${formatCur(categorySpend['Food & Dining'])} on dining. Routing 20% of this to equities covers a new SIP.`);
  }

  if (insights.length === 0) {
    insights.push(`✅ System Check: Your capital allocation is perfectly optimized and within standard historical parameters.`);
  }

  return insights;
};

export const getRelativeTime = (dateStr) => {
  if (!dateStr) return '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const targetDate = parseDate(dateStr);
  if (isNaN(targetDate.getTime())) return dateStr;
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = today - targetDate;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return `${diffDays} days ago`;

  return dateStr;
};
