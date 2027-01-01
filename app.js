(() => {
  'use strict';

  const STORAGE_KEY = 'hk_ledger_state_v1';
  const THEME_KEY = 'hk_ledger_theme_v1';
  const AUTO_BACKUP_SNAPSHOTS_KEY = 'hk_ledger_autobackup_snapshots_v1';
  const FIRST_VISIT_PROMPTED_KEY = 'hk_ledger_autobackup_prompted_v1';
  const AUTO_BACKUP_INTERVAL_MS = 30 * 60 * 1000;
  const DEFAULT_PRIVACY_SETTINGS = {
    hideAllAmounts: false,
    hideHomeNetWorth: false,
    hideHomeCashflow: false,
  };
  const DEFAULT_BACKUP_SETTINGS = {
    autoBackupEnabled: true,
    intervalMinutes: 30,
    lastBackupAt: null,
    lastBackupFileName: '',
  };
  let uiMaskAmounts = false;

  const CURRENCIES = {
    HKD: { code: 'HKD', name: '港幣', symbol: 'HK$', primary: true },
    CNY: { code: 'CNY', name: '人民幣', symbol: '¥', primary: true },
    USD: { code: 'USD', name: '美元', symbol: 'US$', primary: true },
    JPY: { code: 'JPY', name: '日圓', symbol: 'JP¥', primary: false },
    TWD: { code: 'TWD', name: '新台幣', symbol: 'NT$', primary: false },
    GBP: { code: 'GBP', name: '英鎊', symbol: '£', primary: false },
    EUR: { code: 'EUR', name: '歐元', symbol: '€', primary: false },
  };

  const CURRENCY_ORDER = ['HKD', 'CNY', 'USD', 'JPY', 'TWD', 'GBP', 'EUR'];

  const DEFAULT_RATES_TO_HKD = {
    HKD: 1,
    CNY: 1.08,
    USD: 7.8,
    JPY: 0.052,
    TWD: 0.24,
    GBP: 9.9,
    EUR: 8.45,
  };

  const DEFAULT_FX_AUTO_SETTINGS = {
    autoUpdateEnabled: true,
    lastUpdatedDate: '',
    lastUpdatedAt: null,
    source: '',
  };

  const DEFAULT_CRYPTO_AUTO_SETTINGS = {
    autoUpdateEnabled: true,
    lastUpdatedDate: '',
    lastUpdatedAt: null,
    source: '',
  };

  const COINGECKO_SYMBOL_MAP = {
    BTC: 'bitcoin',
    ETH: 'ethereum',
    SOL: 'solana',
    USDT: 'tether',
    USDC: 'usd-coin',
    BNB: 'binancecoin',
    XRP: 'ripple',
    ADA: 'cardano',
    DOGE: 'dogecoin',
    DOT: 'polkadot',
    AVAX: 'avalanche-2',
    LINK: 'chainlink',
    LTC: 'litecoin',
    TRX: 'tron',
    TON: 'the-open-network',
    SUI: 'sui',
    UNI: 'uniswap',
    ARB: 'arbitrum',
    OP: 'optimism',
    POL: 'matic-network',
    MATIC: 'matic-network',
  };

  const DEFAULT_INCOME_CATEGORIES = [
    { id: 'salary', name: '薪金', group: '收入分類' },
    { id: 'remuneration', name: '酬勞', group: '收入分類' },
    { id: 'rent', name: '租金', group: '收入分類' },
    { id: 'deposit_interest', name: '定期利息／被動收入', group: '收入分類' },
    { id: 'other_income', name: '其他', group: '收入分類' },
  ];

  const DEFAULT_EXPENSE_CATEGORIES = [
    { id: 'credit_card', name: '信用卡還款', group: '日常開支與固定帳單' },
    { id: 'water', name: '水費', group: '日常開支與固定帳單' },
    { id: 'electricity', name: '電費', group: '日常開支與固定帳單' },
    { id: 'gas', name: '煤氣費', group: '日常開支與固定帳單' },
    { id: 'broadband', name: '寬頻費', group: '日常開支與固定帳單' },
    { id: 'mobile', name: '手機費', group: '日常開支與固定帳單' },
    { id: 'food', name: '餐飲', group: '日常消費及其他' },
    { id: 'transport', name: '交通', group: '日常消費及其他' },
    { id: 'shopping', name: '日用品／購物', group: '日常消費及其他' },
    { id: 'housing', name: '住屋／管理費', group: '日常消費及其他' },
    { id: 'medical', name: '醫療／保險', group: '日常消費及其他' },
    { id: 'entertainment', name: '娛樂', group: '日常消費及其他' },
    { id: 'tuition', name: '學費', group: '日常消費及其他' },
    { id: 'hobby_class', name: '興趣班費用', group: '日常消費及其他' },
    { id: 'tutoring', name: '補習／教材費', group: '日常消費及其他' },
    { id: 'allowance', name: '家用／零用錢', group: '日常消費及其他' },
    { id: 'other_expense', name: '其他支出', group: '日常消費及其他' },
  ];

  const DEFAULT_PEOPLE = [
    { id: 'self', name: '自己' },
    { id: 'wife', name: '老婆' },
    { id: 'daughter', name: '女兒' },
    { id: 'mother', name: '母親' },
    { id: 'family', name: '家庭' },
  ];

  const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];
  const VALID_FREQUENCIES = ['daily', 'weekly', 'monthly', 'monthly_multi', 'interval', 'yearly'];
  const VALID_UNITS = ['day', 'week', 'month', 'year'];
  const VALID_END_TYPES = ['until_date', 'count', 'never'];
  const UNIT_LABELS = { day: '天', week: '週', month: '個月', year: '年' };

  const PASSIVE_INCOME_TYPES = [
    { id: 'time_deposit', name: '定期存款' },
    { id: 'bond', name: '債券／票據' },
    { id: 'dividend', name: '股息／基金' },
    { id: 'other', name: '其他被動收入' },
  ];

  const DEFAULT_REMINDER_SETTINGS = {
    billLeadDays: 7,
    depositLeadDays: 14,
  };

  const ASSET_TYPES = [
    { id: 'liquid', name: '流動資金' },
    { id: 'stock', name: '股票' },
    { id: 'property', name: '房產' },
    { id: 'other', name: '其他資產' },
  ];

  const STOCK_MARKETS = [
    { id: 'HK', name: '港股 (HK)', defaultCurrency: 'HKD' },
    { id: 'US', name: '美股 (US)', defaultCurrency: 'USD' },
    { id: 'CN', name: 'A股 (CN)', defaultCurrency: 'CNY' },
    { id: 'OTHER', name: '其他市場', defaultCurrency: 'HKD' },
  ];

  const LIQUID_ACCOUNT_TYPES = [
    { id: 'savings', name: '銀行儲蓄／活期' },
    { id: 'checking', name: '支票／往來戶口' },
    { id: 'broker_cash', name: '證券戶口現金' },
    { id: 'wallet', name: '電子錢包／八達通' },
    { id: 'cash', name: '實體現金' },
  ];

  const OTHER_ASSET_CATEGORIES = [
    { id: 'vehicle', name: '車輛' },
    { id: 'luxury', name: '手錶／珠寶／貴重品' },
    { id: 'gold', name: '黃金／貴金屬' },
    { id: 'crypto', name: '加密貨幣' },
    { id: 'mpf', name: '強積金／退休金' },
    { id: 'insurance', name: '保單現金價值' },
    { id: 'other', name: '其他' },
  ];

  const DEFAULT_ASSET_SETTINGS = {
    includeActiveDeposits: true,
  };

  const PROPERTY_USAGES = [
    { id: 'self_use', name: '自住' },
    { id: 'rental', name: '出租' },
  ];

  const PROPERTY_CF_FREQUENCIES = [
    { id: 'monthly', name: '每月' },
    { id: 'quarterly', name: '每季' },
    { id: 'yearly', name: '每年' },
    { id: 'one_off', name: '一次性' },
  ];

  // =========================================================
  // Pure Date, Money & Recurrence Helpers (Node-testable)
  // =========================================================

  function formatLocalDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseLocalDate(dateStr) {
    if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return null;
    }
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
      return null;
    }
    return dt;
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function diffCalendarDays(dateAStr, dateBStr) {
    const a = parseLocalDate(dateAStr);
    const b = parseLocalDate(dateBStr);
    if (!a || !b) return 0;
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((utcA - utcB) / 86400000);
  }

  function addDays(dateStr, delta) {
    const dt = parseLocalDate(dateStr);
    if (!dt) return dateStr;
    dt.setDate(dt.getDate() + delta);
    return formatLocalDate(dt);
  }

  function addMonthsClamped(baseYear, baseMonthIndex, anchorDay, monthsToAdd) {
    const target = new Date(baseYear, baseMonthIndex + monthsToAdd, 1);
    const y = target.getFullYear();
    const m = target.getMonth();
    const dim = daysInMonth(y, m);
    return formatLocalDate(new Date(y, m, Math.min(anchorDay, dim)));
  }

  function addYearsClamped(baseYear, baseMonthIndex, anchorDay, yearsToAdd) {
    const y = baseYear + yearsToAdd;
    const dim = daysInMonth(y, baseMonthIndex);
    return formatLocalDate(new Date(y, baseMonthIndex, Math.min(anchorDay, dim)));
  }

  function addMonthsToDateStr(dateStr, months) {
    const dt = parseLocalDate(dateStr);
    if (!dt) return dateStr;
    return addMonthsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), months);
  }

  function formatDateHeading(dateStr) {
    const dt = parseLocalDate(dateStr);
    if (!dt) return dateStr;
    return `${dt.getFullYear()}年${dt.getMonth() + 1}月${dt.getDate()}日 星期${WEEKDAYS_ZH[dt.getDay()]}`;
  }

  function formatMonthLabel(year, monthIndex) {
    return `${year}年 ${monthIndex + 1}月`;
  }

  function getMonthKey(dateStr) {
    return typeof dateStr === 'string' && dateStr.length >= 7 ? dateStr.slice(0, 7) : '';
  }

  function normalizeMonthDays(rawDays) {
    if (!Array.isArray(rawDays)) return [];
    const seen = new Set();
    for (const v of rawDays) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0 && n <= 31) seen.add(n);
    }
    return Array.from(seen).sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : a - b));
  }

  function parseAmountToCents(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/,/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
    const [intPart, decPart = ''] = cleaned.split('.');
    const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
    if (!Number.isSafeInteger(cents) || cents <= 0) return null;
    return cents;
  }

  function parseAmountToCentsAllowZero(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/,/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
    const [intPart, decPart = ''] = cleaned.split('.');
    const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
    if (!Number.isSafeInteger(cents) || cents < 0) return null;
    return cents;
  }

  function formatNumberFromCents(cents) {
    return new Intl.NumberFormat('zh-HK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Math.abs(cents) / 100);
  }

  function formatMaskedMoney(currency) {
    const info = CURRENCIES[currency] || { symbol: currency + ' ' };
    return `${info.symbol} ••••••`;
  }

  function formatLocalDateTime(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatFilenameTimestamp(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  const MAX_NET_WORTH_HISTORY_DAYS = 3650;
  const NET_WORTH_CHART_RANGES = [
    { id: '1w', label: '一週', days: 7 },
    { id: '1m', label: '一個月', days: 30 },
    { id: 'all', label: '由開始使用起', days: null },
  ];

  function normalizeNetWorthHistory(rawList) {
    if (!Array.isArray(rawList)) return [];
    const map = new Map();
    for (const entry of rawList) {
      if (!entry || !parseLocalDate(entry.date)) continue;
      const net = Number(entry.netWorthHkdCents);
      if (!Number.isSafeInteger(net)) continue;
      const gross = Number(entry.grossTotalHkdCents);
      const liab = Number(entry.liabilitiesHkdCents);
      map.set(entry.date, {
        date: entry.date,
        netWorthHkdCents: net,
        grossTotalHkdCents: Number.isSafeInteger(gross) && gross >= 0 ? gross : Math.max(0, net),
        liabilitiesHkdCents: Number.isSafeInteger(liab) && liab >= 0 ? liab : 0,
      });
    }
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-MAX_NET_WORTH_HISTORY_DAYS);
  }

  function upsertNetWorthSnapshot(history, dateStr, agg) {
    const list = normalizeNetWorthHistory(history);
    if (!parseLocalDate(dateStr) || !agg || typeof agg !== 'object') return list;
    const net = Number(agg.netWorthHkdCents);
    if (!Number.isSafeInteger(net)) return list;
    const gross = Number(agg.grossTotalHkdCents);
    const liab = Number(agg.liabilitiesHkdCents);
    const next = list.filter((e) => e.date !== dateStr);
    next.push({
      date: dateStr,
      netWorthHkdCents: net,
      grossTotalHkdCents: Number.isSafeInteger(gross) && gross >= 0 ? gross : Math.max(0, net),
      liabilitiesHkdCents: Number.isSafeInteger(liab) && liab >= 0 ? liab : 0,
    });
    return next.sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_NET_WORTH_HISTORY_DAYS);
  }

  function calculateNetWorthDailyDelta(currentNetWorthHkdCents, history, todayDateStr, stockDailyChangeHkdCents = 0) {
    const cur = Number.isSafeInteger(currentNetWorthHkdCents) ? currentNetWorthHkdCents : 0;
    const list = normalizeNetWorthHistory(history);
    let prev = null;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].date < todayDateStr) {
        prev = list[i];
        break;
      }
    }
    if (prev) {
      const deltaHkdCents = cur - prev.netWorthHkdCents;
      const deltaPct = prev.netWorthHkdCents > 0 ? (deltaHkdCents / prev.netWorthHkdCents) * 100 : null;
      const direction = deltaHkdCents > 0 ? 'up' : deltaHkdCents < 0 ? 'down' : 'flat';
      return {
        deltaHkdCents,
        deltaPct,
        direction,
        baselineDate: prev.date,
        baselineNetWorthHkdCents: prev.netWorthHkdCents,
        source: 'snapshot',
      };
    }
    if (Number.isSafeInteger(stockDailyChangeHkdCents) && stockDailyChangeHkdCents !== 0) {
      const prevNet = cur - stockDailyChangeHkdCents;
      const deltaPct = prevNet > 0 ? (stockDailyChangeHkdCents / prevNet) * 100 : null;
      return {
        deltaHkdCents: stockDailyChangeHkdCents,
        deltaPct,
        direction: stockDailyChangeHkdCents > 0 ? 'up' : 'down',
        baselineDate: '',
        baselineNetWorthHkdCents: prevNet,
        source: 'stock_daily',
      };
    }
    return {
      deltaHkdCents: 0,
      deltaPct: 0,
      direction: 'flat',
      baselineDate: '',
      baselineNetWorthHkdCents: cur,
      source: 'baseline',
    };
  }

  function formatCompactHkd(cents, { masked = false } = {}) {
    if (masked || uiMaskAmounts) return '••••';
    const val = (Number(cents) || 0) / 100;
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val);
    if (abs >= 1000000) {
      return `${sign}HK$${(abs / 1000000).toFixed(abs >= 10000000 ? 1 : 2)}M`;
    }
    if (abs >= 1000) {
      return `${sign}HK$${(abs / 1000).toFixed(abs >= 100000 ? 0 : 1)}K`;
    }
    return `${sign}HK$${Math.round(abs)}`;
  }

  function buildNetWorthSeries(history, range = 'all', todayDateStr = formatLocalDate(new Date()), currentAgg = null, appStartDate = '') {
    const safeToday = parseLocalDate(todayDateStr) ? todayDateStr : formatLocalDate(new Date());
    const rangeMeta = NET_WORTH_CHART_RANGES.find((r) => r.id === range) || NET_WORTH_CHART_RANGES[2];
    let merged = normalizeNetWorthHistory(history);
    if (
      currentAgg &&
      typeof currentAgg === 'object' &&
      (merged.length > 0 || currentAgg.grossTotalHkdCents > 0 || currentAgg.liabilitiesHkdCents > 0 || currentAgg.netWorthHkdCents !== 0)
    ) {
      merged = upsertNetWorthSnapshot(merged, safeToday, currentAgg);
    }
    merged = merged.filter((p) => p.date <= safeToday);
    const resolvedAppStart = parseLocalDate(appStartDate)
      ? appStartDate
      : merged.length > 0
      ? merged[0].date
      : safeToday;

    let points = [];
    if (rangeMeta.id === 'all') {
      points = merged.map((p) => ({ ...p, isAnchor: false, carriedFrom: '' }));
    } else {
      const cutoff = addDays(safeToday, -rangeMeta.days);
      const inRange = merged
        .filter((p) => p.date >= cutoff)
        .map((p) => ({ ...p, isAnchor: false, carriedFrom: '' }));
      let prior = null;
      for (let i = merged.length - 1; i >= 0; i--) {
        if (merged[i].date < cutoff) {
          prior = merged[i];
          break;
        }
      }
      if (prior && (inRange.length === 0 || inRange[0].date > cutoff)) {
        inRange.unshift({ ...prior, date: cutoff, isAnchor: true, carriedFrom: prior.date });
      }
      points = inRange;
    }

    if (points.length === 0) {
      return {
        range: rangeMeta.id,
        rangeLabel: rangeMeta.label,
        points: [],
        startDate: '',
        endDate: '',
        startCents: 0,
        endCents: 0,
        changeCents: 0,
        changePct: null,
        direction: 'flat',
        minCents: 0,
        maxCents: 0,
        minDate: '',
        maxDate: '',
        spanDays: 0,
        snapshotCount: 0,
        hasEnoughPoints: false,
        appStartDate: resolvedAppStart,
      };
    }

    const first = points[0];
    const last = points[points.length - 1];
    let minP = first;
    let maxP = first;
    for (const p of points) {
      if (p.netWorthHkdCents < minP.netWorthHkdCents) minP = p;
      if (p.netWorthHkdCents > maxP.netWorthHkdCents) maxP = p;
    }
    const changeCents = last.netWorthHkdCents - first.netWorthHkdCents;
    const changePct = first.netWorthHkdCents > 0 ? (changeCents / first.netWorthHkdCents) * 100 : null;
    const direction = changeCents > 0 ? 'up' : changeCents < 0 ? 'down' : 'flat';
    const spanDays = Math.max(0, diffCalendarDays(last.date, first.date));
    const snapshotCount = points.filter((p) => !p.isAnchor).length;

    return {
      range: rangeMeta.id,
      rangeLabel: rangeMeta.label,
      points,
      startDate: first.date,
      endDate: last.date,
      startCents: first.netWorthHkdCents,
      endCents: last.netWorthHkdCents,
      changeCents,
      changePct,
      direction,
      minCents: minP.netWorthHkdCents,
      maxCents: maxP.netWorthHkdCents,
      minDate: minP.date,
      maxDate: maxP.date,
      spanDays,
      snapshotCount,
      hasEnoughPoints: points.length >= 2,
      appStartDate: resolvedAppStart,
    };
  }

  function computeNetWorthChartGeometry(points, { width = 720, height = 228, padLeft = 74, padRight = 18, padTop = 18, padBottom = 30 } = {}) {
    const plotW = Math.max(10, width - padLeft - padRight);
    const plotH = Math.max(10, height - padTop - padBottom);
    const bottomY = padTop + plotH;
    if (!Array.isArray(points) || points.length === 0) {
      return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, yMin: 0, yMax: 0, yTicks: [], baselineY: bottomY, coords: [], linePath: '', areaPath: '', xTicks: [] };
    }

    let rawMin = points[0].netWorthHkdCents;
    let rawMax = points[0].netWorthHkdCents;
    for (const p of points) {
      if (p.netWorthHkdCents < rawMin) rawMin = p.netWorthHkdCents;
      if (p.netWorthHkdCents > rawMax) rawMax = p.netWorthHkdCents;
    }
    let yMin = rawMin;
    let yMax = rawMax;
    if (rawMin === rawMax) {
      const pad = Math.max(Math.round(Math.abs(rawMax) * 0.02), 100000);
      yMin = rawMin - pad;
      yMax = rawMax + pad;
    } else {
      const pad = (rawMax - rawMin) * 0.12;
      yMin = rawMin - pad;
      yMax = rawMax + pad;
    }
    const ySpan = Math.max(1, yMax - yMin);
    const toY = (val) => Number((padTop + ((yMax - val) / ySpan) * plotH).toFixed(2));

    const totalDays = points.length >= 2 ? Math.max(1, diffCalendarDays(points[points.length - 1].date, points[0].date)) : 1;
    const coords = points.map((p, idx) => {
      const x = points.length === 1
        ? Number((padLeft + plotW / 2).toFixed(2))
        : Number((padLeft + (diffCalendarDays(p.date, points[0].date) / totalDays) * plotW).toFixed(2));
      const y = toY(p.netWorthHkdCents);
      return { x, y, point: p, index: idx };
    });

    const yTicks = [];
    for (let i = 0; i < 4; i++) {
      const ratio = i / 3;
      const valueCents = Math.round(yMax - ratio * ySpan);
      yTicks.push({ valueCents, y: Number((padTop + ratio * plotH).toFixed(2)) });
    }

    const baselineY = coords[0].y;
    const linePath = coords.length >= 2
      ? coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
      : '';
    const areaPath = coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${bottomY} L ${coords[0].x} ${bottomY} Z`
      : '';

    const fmtX = (dateStr) => (totalDays > 180 ? `${dateStr.slice(2, 4)}/${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}` : `${dateStr.slice(5, 7)}/${dateStr.slice(8, 10)}`);
    const xTicks = [];
    if (coords.length === 1) {
      xTicks.push({ x: coords[0].x, date: coords[0].point.date, label: fmtX(coords[0].point.date), anchor: 'middle' });
    } else {
      const tickCount = Math.min(5, coords.length);
      const pickedIndices = [];
      for (let i = 0; i < tickCount; i++) {
        const idx = Math.round((i / (tickCount - 1)) * (coords.length - 1));
        if (!pickedIndices.includes(idx)) pickedIndices.push(idx);
      }
      let lastX = -Infinity;
      for (let i = 0; i < pickedIndices.length; i++) {
        const c = coords[pickedIndices[i]];
        const isFirst = i === 0;
        const isLast = i === pickedIndices.length - 1;
        if (!isFirst && !isLast && c.x - lastX < 70) continue;
        if (isLast && xTicks.length > 0 && c.x - xTicks[xTicks.length - 1].x < 56 && xTicks.length > 1) {
          xTicks.pop();
        }
        xTicks.push({
          x: c.x,
          date: c.point.date,
          label: fmtX(c.point.date),
          anchor: isFirst ? 'start' : isLast ? 'end' : 'middle',
        });
        lastX = c.x;
      }
    }

    return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, yMin, yMax, yTicks, baselineY, coords, linePath, areaPath, xTicks };
  }

  function normalizeFxRateHistory(rawHistory) {
    if (!rawHistory || typeof rawHistory !== 'object' || Array.isArray(rawHistory)) return {};
    const validDates = Object.keys(rawHistory)
      .filter((d) => Boolean(parseLocalDate(d)))
      .sort()
      .slice(-365);
    const out = {};
    for (const dateStr of validDates) {
      const row = rawHistory[dateStr];
      if (!row || typeof row !== 'object') continue;
      const cleaned = { HKD: 1 };
      let hasAny = false;
      for (const code of CURRENCY_ORDER) {
        if (code === 'HKD') continue;
        const v = Number(row[code]);
        if (Number.isFinite(v) && v > 0) {
          cleaned[code] = Math.round(v * 1e6) / 1e6;
          hasAny = true;
        }
      }
      if (hasAny) out[dateStr] = cleaned;
    }
    return out;
  }

  function upsertFxRateSnapshot(history, dateStr, ratesObj) {
    const base = normalizeFxRateHistory(history);
    if (!parseLocalDate(dateStr) || !ratesObj || typeof ratesObj !== 'object') return base;
    const cleaned = { HKD: 1 };
    let hasAny = false;
    for (const code of CURRENCY_ORDER) {
      if (code === 'HKD') continue;
      const v = Number(ratesObj[code]);
      if (Number.isFinite(v) && v > 0) {
        cleaned[code] = Math.round(v * 1e6) / 1e6;
        hasAny = true;
      }
    }
    if (!hasAny) return base;
    base[dateStr] = cleaned;
    return normalizeFxRateHistory(base);
  }

  function resolveFxRateForDate(currency, dateStr, fxRateHistory = null, fallbackRates = DEFAULT_RATES_TO_HKD) {
    if (!currency || currency === 'HKD') return 1;
    if (fxRateHistory && dateStr && fxRateHistory[dateStr]) {
      const histVal = Number(fxRateHistory[dateStr][currency]);
      if (Number.isFinite(histVal) && histVal > 0) return Math.round(histVal * 1e6) / 1e6;
    }
    const fb = Number(fallbackRates && fallbackRates[currency]);
    if (Number.isFinite(fb) && fb > 0) return Math.round(fb * 1e6) / 1e6;
    return DEFAULT_RATES_TO_HKD[currency] || 1;
  }

  function getEffectiveTxFxRate(tx, ratesToHKD = DEFAULT_RATES_TO_HKD, fxRateHistory = null) {
    if (!tx || !tx.currency || tx.currency === 'HKD') {
      return { rate: 1, isLocked: false, source: 'hkd' };
    }
    const locked = Number(tx.fxRateToHKD);
    if (Number.isFinite(locked) && locked > 0) {
      return { rate: Math.round(locked * 1e6) / 1e6, isLocked: true, source: 'tx_locked' };
    }
    if (fxRateHistory && tx.date && fxRateHistory[tx.date]) {
      const histVal = Number(fxRateHistory[tx.date][tx.currency]);
      if (Number.isFinite(histVal) && histVal > 0) {
        return { rate: Math.round(histVal * 1e6) / 1e6, isLocked: true, source: 'date_history' };
      }
    }
    return {
      rate: resolveFxRateForDate(tx.currency, '', null, ratesToHKD),
      isLocked: false,
      source: 'current',
    };
  }

  function toTxHkdCents(tx, ratesToHKD = DEFAULT_RATES_TO_HKD, fxRateHistory = null) {
    if (!tx || tx.amountCents === null || tx.amountCents === undefined) return 0;
    if (tx.currency === 'HKD') return tx.amountCents;
    const { rate } = getEffectiveTxFxRate(tx, ratesToHKD, fxRateHistory);
    return Math.round(tx.amountCents * rate);
  }

  function parseOpenErApiRates(json) {
    if (!json || json.result !== 'success' || !json.rates || typeof json.rates !== 'object') return null;
    const rates = { HKD: 1 };
    for (const code of CURRENCY_ORDER) {
      if (code === 'HKD') continue;
      const perHkd = Number(json.rates[code]);
      if (Number.isFinite(perHkd) && perHkd > 0) {
        rates[code] = Math.round((1 / perHkd) * 1e6) / 1e6;
      }
    }
    if (!(rates.USD > 0 && rates.CNY > 0)) return null;
    let date = '';
    if (typeof json.time_last_update_utc === 'string' && json.time_last_update_utc) {
      const parsed = new Date(json.time_last_update_utc);
      if (!Number.isNaN(parsed.getTime())) date = formatLocalDate(parsed);
    }
    return { rates, date };
  }

  function parseFawazCurrencyRates(json) {
    if (!json || !json.hkd || typeof json.hkd !== 'object') return null;
    const rates = { HKD: 1 };
    for (const code of CURRENCY_ORDER) {
      if (code === 'HKD') continue;
      const perHkd = Number(json.hkd[code.toLowerCase()]);
      if (Number.isFinite(perHkd) && perHkd > 0) {
        rates[code] = Math.round((1 / perHkd) * 1e6) / 1e6;
      }
    }
    if (!(rates.USD > 0 && rates.CNY > 0)) return null;
    return { rates, date: parseLocalDate(json.date) ? json.date : '' };
  }

  function getMonthlyAssetIncomeItems(stateObj, year, monthIndex) {
    if (!stateObj || typeof stateObj !== 'object') return [];
    const mStart = formatLocalDate(new Date(year, monthIndex, 1));
    const mEnd = formatLocalDate(new Date(year, monthIndex, daysInMonth(year, monthIndex)));
    const ratesToHKD = stateObj.ratesToHKD || DEFAULT_RATES_TO_HKD;
    const ruleIdSet = new Set((stateObj.recurringRules || []).map((r) => r.id));
    const items = [];

    for (const asset of stateObj.assets || []) {
      if (!asset || typeof asset !== 'object') continue;
      if (asset.assetType === 'property') {
        for (const cf of normalizePropertyCashflows(asset.propertyCashflows)) {
          if (cf.type !== 'income' || cf.frequency === 'one_off') continue;
          if (cf.linkedRuleId && ruleIdSet.has(cf.linkedRuleId)) continue;
          const monthlyCents =
            cf.frequency === 'monthly'
              ? cf.amountCents
              : cf.frequency === 'quarterly'
              ? Math.round(cf.amountCents / 3)
              : Math.round(cf.amountCents / 12);
          if (!Number.isSafeInteger(monthlyCents) || monthlyCents <= 0) continue;
          items.push({
            sourceType: 'property_income',
            assetId: asset.id,
            label: `${asset.name} · ${cf.name}`,
            currency: asset.currency,
            amountCents: monthlyCents,
            hkdCents: toHkdCents(monthlyCents, asset.currency, ratesToHKD),
          });
        }
      } else if (asset.assetType === 'other' && asset.otherCategory === 'crypto') {
        const cm = calculateCryptoStakingMetrics(asset);
        if (cm && cm.isStaking && cm.apyPct > 0 && cm.monthlyInterestCents > 0) {
          items.push({
            sourceType: 'crypto_staking',
            assetId: asset.id,
            label: `${asset.name}（${cm.symbol} 質押月息）`,
            currency: asset.currency,
            amountCents: cm.monthlyInterestCents,
            hkdCents: toHkdCents(cm.monthlyInterestCents, asset.currency, ratesToHKD),
          });
        }
      }
    }

    for (const dep of stateObj.passiveIncomes || []) {
      if (!dep || dep.settled) continue;
      if (!dep.endDate || dep.endDate < mStart || dep.endDate > mEnd) continue;
      const dm = calculateDepositMetrics(dep);
      if (dm && dm.valid && dm.interestCents > 0) {
        items.push({
          sourceType: 'deposit_maturity',
          assetId: dep.id,
          label: `${dep.institution}（本月到期定存利息）`,
          currency: dep.currency,
          amountCents: dm.interestCents,
          hkdCents: toHkdCents(dm.interestCents, dep.currency, ratesToHKD),
        });
      }
    }

    return items;
  }

  function getMonthlyCashflowSummary(stateObj, year, monthIndex, opts = { includeAssetIncome: true }) {
    const mStart = formatLocalDate(new Date(year, monthIndex, 1));
    const mEnd = formatLocalDate(new Date(year, monthIndex, daysInMonth(year, monthIndex)));
    const ratesToHKD = (stateObj && stateObj.ratesToHKD) || DEFAULT_RATES_TO_HKD;
    const fxRateHistory = (stateObj && stateObj.fxRateHistory) || null;
    const txs = getTransactionsInRange(stateObj || {}, mStart, mEnd);
    const baseAgg = aggregateByCurrency(txs, ratesToHKD, fxRateHistory);

    const includeAssetIncome = !opts || opts.includeAssetIncome !== false;
    const assetIncomeItems = includeAssetIncome ? getMonthlyAssetIncomeItems(stateObj, year, monthIndex) : [];

    const incomeMap = {};
    const expenseMap = {};
    const netMap = {};
    const assetIncomeMap = {};
    const activeCurrencies = new Set(baseAgg.activeCurrencies);

    for (const it of baseAgg.incomeByCurrency) {
      incomeMap[it.currency] = (incomeMap[it.currency] || 0) + it.cents;
      netMap[it.currency] = (netMap[it.currency] || 0) + it.cents;
    }
    for (const it of baseAgg.expenseByCurrency) {
      expenseMap[it.currency] = (expenseMap[it.currency] || 0) + it.cents;
      netMap[it.currency] = (netMap[it.currency] || 0) - it.cents;
    }

    let assetIncomeHkdCents = 0;
    for (const ai of assetIncomeItems) {
      incomeMap[ai.currency] = (incomeMap[ai.currency] || 0) + ai.amountCents;
      netMap[ai.currency] = (netMap[ai.currency] || 0) + ai.amountCents;
      assetIncomeMap[ai.currency] = (assetIncomeMap[ai.currency] || 0) + ai.amountCents;
      assetIncomeHkdCents += ai.hkdCents;
      activeCurrencies.add(ai.currency);
    }

    const orderSort = (a, b) => {
      const ia = CURRENCY_ORDER.indexOf(a);
      const ib = CURRENCY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    };
    const toList = (map) =>
      Object.keys(map)
        .filter((c) => map[c] !== 0)
        .sort(orderSort)
        .map((currency) => ({ currency, cents: map[currency] }));

    const allCurrencies = Array.from(activeCurrencies).sort(orderSort);
    const incomeHkdCents = baseAgg.incomeHkdCents + assetIncomeHkdCents;
    const expenseHkdCents = baseAgg.expenseHkdCents;

    return {
      year,
      monthIndex,
      mStart,
      mEnd,
      incomeByCurrency: toList(incomeMap),
      expenseByCurrency: toList(expenseMap),
      netByCurrency: toList(netMap),
      incomeHkdCents,
      expenseHkdCents,
      netHkdCents: incomeHkdCents - expenseHkdCents,
      ledgerIncomeHkdCents: baseAgg.incomeHkdCents,
      ledgerExpenseHkdCents: baseAgg.expenseHkdCents,
      assetIncomeByCurrency: toList(assetIncomeMap),
      assetIncomeHkdCents,
      assetIncomeItems,
      activeCurrencies: allCurrencies,
      isMultiCurrency: allCurrencies.length > 1 || (allCurrencies.length === 1 && allCurrencies[0] !== 'HKD'),
      pendingCount: baseAgg.pendingCount,
    };
  }

  function getMonthlyCashflowExpense(stateObj, year, monthIndex) {
    const mStart = formatLocalDate(new Date(year, monthIndex, 1));
    const mEnd = formatLocalDate(new Date(year, monthIndex, daysInMonth(year, monthIndex)));
    const txs = getTransactionsInRange(stateObj, mStart, mEnd);
    const agg = aggregateByCurrency(
      txs,
      (stateObj && stateObj.ratesToHKD) || DEFAULT_RATES_TO_HKD,
      (stateObj && stateObj.fxRateHistory) || null
    );
    return {
      year,
      monthIndex,
      mStart,
      mEnd,
      expenseByCurrency: agg.expenseByCurrency,
      expenseHkdCents: agg.expenseHkdCents,
      isMultiCurrency: agg.isMultiCurrency,
      pendingCount: agg.pendingCount,
    };
  }

  function buildBackupPayload(stateObj, nowDate = new Date()) {
    return {
      version: 9,
      exportedAt: formatLocalDateTime(nowDate),
      ...stateObj,
    };
  }

  function formatMoney(cents, currency, opts = {}) {
    if ((opts && opts.masked) || (uiMaskAmounts && !(opts && opts.raw))) {
      return formatMaskedMoney(currency);
    }
    const info = CURRENCIES[currency] || { symbol: currency + ' ' };
    const formatted = formatNumberFromCents(cents);
    let sign = '';
    if (opts.signed) {
      if (cents > 0) sign = '+';
      else if (cents < 0) sign = '-';
    } else if (cents < 0) {
      sign = '-';
    }
    return `${sign}${info.symbol} ${formatted}`;
  }

  function toHkdCents(amountCents, currency, ratesToHKD) {
    if (currency === 'HKD') return amountCents;
    const rate = Number(ratesToHKD && ratesToHKD[currency]);
    if (!Number.isFinite(rate) || rate <= 0) return amountCents;
    return Math.round(amountCents * rate);
  }

  function isExcludedFromTotals(tx) {
    return Boolean(tx.isPendingAmount || tx.amountCents === null || tx.amountCents === undefined || tx.excludeFromTotals);
  }

  function aggregateByCurrency(transactions, ratesToHKD = DEFAULT_RATES_TO_HKD, fxRateHistory = null) {
    const incomeMap = {};
    const expenseMap = {};
    const netMap = {};
    let incomeHkdCents = 0;
    let expenseHkdCents = 0;
    let pendingCount = 0;
    let unpaidCount = 0;
    const activeCurrencies = new Set();

    for (const tx of transactions) {
      if (tx.isPendingAmount) pendingCount += 1;
      else if (tx.isRecurring && tx.type === 'expense' && tx.billStatus === 'unpaid') unpaidCount += 1;

      if (isExcludedFromTotals(tx)) continue;

      const curr = tx.currency;
      const amt = tx.amountCents;
      activeCurrencies.add(curr);
      const hkdVal = toTxHkdCents(tx, ratesToHKD, fxRateHistory);
      if (tx.type === 'income') {
        incomeMap[curr] = (incomeMap[curr] || 0) + amt;
        netMap[curr] = (netMap[curr] || 0) + amt;
        incomeHkdCents += hkdVal;
      } else {
        expenseMap[curr] = (expenseMap[curr] || 0) + amt;
        netMap[curr] = (netMap[curr] || 0) - amt;
        expenseHkdCents += hkdVal;
      }
    }

    const orderSort = (a, b) => {
      const ia = CURRENCY_ORDER.indexOf(a);
      const ib = CURRENCY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    };

    const toList = (map) =>
      Object.keys(map)
        .filter((c) => map[c] !== 0)
        .sort(orderSort)
        .map((currency) => ({ currency, cents: map[currency] }));

    const allCurrencies = Array.from(activeCurrencies).sort(orderSort);

    return {
      incomeByCurrency: toList(incomeMap),
      expenseByCurrency: toList(expenseMap),
      netByCurrency: toList(netMap),
      incomeHkdCents,
      expenseHkdCents,
      netHkdCents: incomeHkdCents - expenseHkdCents,
      activeCurrencies: allCurrencies,
      isMultiCurrency: allCurrencies.length > 1 || (allCurrencies.length === 1 && allCurrencies[0] !== 'HKD'),
      pendingCount,
      unpaidCount,
    };
  }

  function getCalendarCells(year, monthIndex) {
    const firstDay = new Date(year, monthIndex, 1);
    const startWeekday = firstDay.getDay();
    const dim = daysInMonth(year, monthIndex);
    const totalCells = Math.ceil((startWeekday + dim) / 7) * 7;
    const cells = [];

    for (let i = 0; i < totalCells; i++) {
      const dt = new Date(year, monthIndex, 1 - startWeekday + i);
      cells.push({
        date: formatLocalDate(dt),
        day: dt.getDate(),
        inCurrentMonth: dt.getMonth() === monthIndex,
      });
    }
    return cells;
  }

  function expandRecurringRule(rule, rangeStartStr, rangeEndStr) {
    if (!rule || !rule.recurrence) return [];
    const startDt = parseLocalDate(rule.startDate);
    if (!startDt || !parseLocalDate(rangeStartStr) || !parseLocalDate(rangeEndStr)) return [];
    if (rangeStartStr > rangeEndStr) return [];

    const rec = rule.recurrence;
    const freq = rec.frequency;
    if (!VALID_FREQUENCIES.includes(freq)) return [];

    const endType = VALID_END_TYPES.includes(rec.endType) ? rec.endType : 'never';
    const maxCount = endType === 'count' ? Math.max(1, Math.floor(Number(rec.maxCount) || 0)) : Infinity;
    let effectiveEnd = rangeEndStr;

    if (endType === 'until_date') {
      if (!parseLocalDate(rec.endDate) || rec.endDate < rule.startDate) return [];
      if (rec.endDate < effectiveEnd) effectiveEnd = rec.endDate;
    }

    if (effectiveEnd < rule.startDate || effectiveEnd < rangeStartStr) return [];

    const excluded = new Set(Array.isArray(rule.excludedDates) ? rule.excludedDates : []);
    const occMap = rule.occurrences && typeof rule.occurrences === 'object' ? rule.occurrences : {};
    const isVariableAmount = Boolean(rule.isVariableAmount);
    const excludeFromTotals = Boolean(rule.excludeFromTotals);
    const baseY = startDt.getFullYear();
    const baseM = startDt.getMonth();
    const anchorDay = startDt.getDate();
    const MAX_EMITTED = 5000;
    const MAX_MONTHS = 2400;
    const out = [];

    const makeOcc = (occDate) => {
      const occ = occMap[occDate] || null;
      const hasOverride = Boolean(occ && Number.isSafeInteger(occ.amountCents) && occ.amountCents >= 0);
      const isPendingAmount = isVariableAmount && !hasOverride;
      const amountCents = hasOverride ? occ.amountCents : isVariableAmount ? null : rule.amountCents;
      const currency = (occ && CURRENCIES[occ.currency] ? occ.currency : rule.currency) || rule.currency;
      const note = occ && typeof occ.note === 'string' && occ.note.trim() ? occ.note.trim() : rule.note || '';
      const paid = Boolean(occ && occ.paid);
      const billStatus = isPendingAmount ? 'pending_amount' : paid ? 'paid' : 'unpaid';
      const occFx = occ && Number.isFinite(Number(occ.fxRateToHKD)) && Number(occ.fxRateToHKD) > 0
        ? Math.round(Number(occ.fxRateToHKD) * 1e6) / 1e6
        : null;

      return {
        id: `${rule.id}__${occDate}`,
        ruleId: rule.id,
        isRecurring: true,
        isVariableAmount,
        excludeFromTotals,
        isPendingAmount,
        paid,
        billStatus,
        hasOccurrenceOverride: hasOverride,
        occurrenceDate: occDate,
        date: occDate,
        type: rule.type,
        currency,
        amountCents,
        fxRateToHKD: currency === 'HKD' ? null : occFx,
        categoryId: rule.categoryId,
        personId: rule.personId || '',
        note,
        baseNote: rule.note || '',
        recurrence: rule.recurrence,
        startDate: rule.startDate,
        createdAt: rule.createdAt || 0,
      };
    };

    const unit = VALID_UNITS.includes(rec.intervalUnit) ? rec.intervalUnit : 'month';
    const interval = Math.max(1, Math.floor(Number(rec.interval) || 1));

    if (freq === 'daily' || freq === 'weekly' || (freq === 'interval' && (unit === 'day' || unit === 'week'))) {
      const stepDays = freq === 'daily' ? 1 : freq === 'weekly' ? 7 : unit === 'day' ? interval : interval * 7;
      let idx = 0;
      if (rangeStartStr > rule.startDate) {
        idx = Math.ceil(diffCalendarDays(rangeStartStr, rule.startDate) / stepDays);
      }
      while (out.length < MAX_EMITTED) {
        if (idx + 1 > maxCount) break;
        const occDate = addDays(rule.startDate, idx * stepDays);
        if (occDate > effectiveEnd) break;
        if (occDate >= rangeStartStr && !excluded.has(occDate)) {
          out.push(makeOcc(occDate));
        }
        idx += 1;
      }
      return out;
    }

    if (freq === 'monthly_multi') {
      const mDays = normalizeMonthDays(rec.monthDays);
      if (mDays.length === 0) return [];
      let slotCount = 0;
      for (let mOffset = 0; mOffset < MAX_MONTHS && out.length < MAX_EMITTED; mOffset++) {
        const ref = new Date(baseY, baseM + mOffset, 1);
        const y = ref.getFullYear();
        const m = ref.getMonth();
        const dim = daysInMonth(y, m);
        if (formatLocalDate(new Date(y, m, 1)) > effectiveEnd) break;

        const resolvedDays = Array.from(new Set(mDays.map((d) => (d === 0 ? dim : Math.min(d, dim))))).sort((a, b) => a - b);
        for (const dayNum of resolvedDays) {
          const occDate = formatLocalDate(new Date(y, m, dayNum));
          if (occDate < rule.startDate) continue;
          slotCount += 1;
          if (slotCount > maxCount || occDate > effectiveEnd) return out;
          if (occDate >= rangeStartStr && !excluded.has(occDate)) {
            out.push(makeOcc(occDate));
            if (out.length >= MAX_EMITTED) return out;
          }
        }
      }
      return out;
    }

    const monthStep = freq === 'monthly' ? 1 : freq === 'yearly' ? 12 : unit === 'month' ? interval : interval * 12;
    let slotCount = 0;
    for (let k = 0; k < MAX_MONTHS && out.length < MAX_EMITTED; k++) {
      const monthsAdd = k * monthStep;
      if (monthsAdd > MAX_MONTHS * 2) break;
      const occDate =
        freq === 'yearly' || (freq === 'interval' && unit === 'year')
          ? addYearsClamped(baseY, baseM, anchorDay, k * (freq === 'yearly' ? 1 : interval))
          : addMonthsClamped(baseY, baseM, anchorDay, monthsAdd);
      slotCount += 1;
      if (slotCount > maxCount || occDate > effectiveEnd) break;
      if (occDate >= rangeStartStr && !excluded.has(occDate)) {
        out.push(makeOcc(occDate));
      }
    }
    return out;
  }

  function getTransactionsInRange(stateObj, rangeStartStr, rangeEndStr) {
    const manual = (stateObj.transactions || []).filter((tx) => tx.date >= rangeStartStr && tx.date <= rangeEndStr);
    const expanded = [];
    for (const rule of stateObj.recurringRules || []) {
      const items = expandRecurringRule(rule, rangeStartStr, rangeEndStr);
      for (const it of items) expanded.push(it);
    }
    return [...manual, ...expanded];
  }

  function getFirstOccurrenceOnOrAfter(rule, fromDateStr, horizonYears = 5) {
    const fromDt = parseLocalDate(fromDateStr);
    if (!fromDt) return null;
    const endHorizon = addYearsClamped(fromDt.getFullYear(), fromDt.getMonth(), fromDt.getDate(), horizonYears);
    const occs = expandRecurringRule(rule, fromDateStr, endHorizon);
    return occs.length > 0 ? occs[0].date : null;
  }

  function getNextOccurrenceOnOrAfter(rule, fromDateStr) {
    return getFirstOccurrenceOnOrAfter(rule, fromDateStr < rule.startDate ? rule.startDate : fromDateStr, 5);
  }

  function formatMonthDaysText(monthDays) {
    return normalizeMonthDays(monthDays).map((d) => (d === 0 ? '月底' : `${d} 日`)).join('、');
  }

  function formatRecurrenceRuleShort(rec, startDate) {
    if (!rec) return '';
    const dt = parseLocalDate(startDate);
    switch (rec.frequency) {
      case 'daily':
        return '每日一次';
      case 'weekly':
        return dt ? `每週一次（逢星期${WEEKDAYS_ZH[dt.getDay()]}）` : '每週一次';
      case 'monthly':
        return dt ? `每月一次（逢 ${dt.getDate()} 日）` : '每月一次';
      case 'monthly_multi': {
        const norm = normalizeMonthDays(rec.monthDays);
        return `每月 ${norm.length} 次（逢 ${formatMonthDaysText(norm)}）`;
      }
      case 'interval': {
        const n = Math.max(1, Math.floor(Number(rec.interval) || 1));
        return `每隔 ${n} ${UNIT_LABELS[rec.intervalUnit] || '個月'}一次`;
      }
      case 'yearly':
        return dt ? `每年一次（${dt.getMonth() + 1}月${dt.getDate()}日）` : '每年一次';
      default:
        return '';
    }
  }

  function formatEndConditionText(rec) {
    if (!rec) return '';
    if (rec.endType === 'until_date' && rec.endDate) return `至 ${rec.endDate}`;
    if (rec.endType === 'count' && rec.maxCount) return `共 ${rec.maxCount} 次`;
    return '持續有效';
  }

  function formatRecurrenceSummary(rec, startDate) {
    const base = formatRecurrenceRuleShort(rec, startDate);
    return base ? `${base} · ${formatEndConditionText(rec)}` : '';
  }

  function validateRecurrenceInput(startDate, rec) {
    if (!parseLocalDate(startDate)) return { valid: false, error: '請選擇有效的開始日期。' };
    if (!rec || !VALID_FREQUENCIES.includes(rec.frequency)) return { valid: false, error: '重複頻率設定無效。' };
    if (rec.frequency === 'monthly_multi' && normalizeMonthDays(rec.monthDays).length === 0) {
      return { valid: false, error: '請至少選擇 1 個每月重複日期。' };
    }
    if (rec.frequency === 'interval') {
      const n = Number(rec.interval);
      if (!Number.isInteger(n) || n < 1 || n > 365) return { valid: false, error: '重複間隔必須為 1 至 365 的整數。' };
      if (!VALID_UNITS.includes(rec.intervalUnit)) return { valid: false, error: '間隔單位無效。' };
    }
    if (rec.endType === 'until_date') {
      if (!parseLocalDate(rec.endDate)) return { valid: false, error: '請選擇有效的結束日期。' };
      if (rec.endDate < startDate) return { valid: false, error: '結束日期不可早於開始日期。' };
    } else if (rec.endType === 'count') {
      const mc = Number(rec.maxCount);
      if (!Number.isInteger(mc) || mc < 2 || mc > 999) return { valid: false, error: '重複次數必須為 2 至 999 的整數。' };
    } else if (rec.endType !== 'never') {
      return { valid: false, error: '結束條件無效。' };
    }
    return { valid: true };
  }

  function computeRecurrencePreview(startDate, rec) {
    const check = validateRecurrenceInput(startDate, rec);
    if (!check.valid) return { valid: false, text: check.error, count: 0, firstDate: null, lastDate: null };
    const baseText = formatRecurrenceRuleShort(rec, startDate);
    const startDt = parseLocalDate(startDate);
    const tempRule = { id: 'preview', startDate, recurrence: rec, excludedDates: [], occurrences: {} };
    if (rec.endType === 'never') {
      const firstDate = getFirstOccurrenceOnOrAfter(tempRule, startDate, 5);
      return { valid: true, text: `${baseText}，由 ${firstDate || startDate} 起持續有效（無結束日期）`, count: null, firstDate, lastDate: null };
    }
    const horizon =
      rec.endType === 'until_date'
        ? rec.endDate
        : addYearsClamped(startDt.getFullYear(), startDt.getMonth(), startDt.getDate(), 100);
    const occs = expandRecurringRule(tempRule, startDate, horizon);
    if (occs.length === 0) {
      return { valid: false, text: '此日期範圍內不會產生任何紀錄，請調整結束日期或重複日期。', count: 0, firstDate: null, lastDate: null };
    }
    const firstDate = occs[0].date;
    const lastDate = occs[occs.length - 1].date;
    const endDesc =
      rec.endType === 'until_date'
        ? `由 ${firstDate} 至 ${rec.endDate}（共 ${occs.length} 次，最後一期 ${lastDate}）`
        : `由 ${firstDate} 起共 ${occs.length} 次（最後一期 ${lastDate}）`;
    return { valid: true, text: `${baseText}，${endDesc}`, count: occs.length, firstDate, lastDate };
  }

  function escapeCsvField(val) {
    const s = String(val ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function getBillStatusLabel(tx) {
    if (!tx.isRecurring) return '—';
    let label = '';
    if (tx.isPendingAmount) label = '待填金額';
    else if (tx.paid) label = tx.type === 'income' ? '已收' : tx.amountCents === 0 ? '本期免繳' : '已繳';
    else label = tx.type === 'income' ? '待收' : '待繳';
    if (tx.excludeFromTotals) label += '（不計入總計）';
    return label;
  }

  function generateCsv(transactions, categoryLookupFn, ratesToHKD = DEFAULT_RATES_TO_HKD, personLookupFn = null, fxRateHistory = null) {
    const header = ['日期', '類型', '分類', '對象', '貨幣', '金額', '折算港幣(參考)', '記帳匯率', '固定性', '繳費狀態', '備註'];
    const sorted = [...transactions].sort((a, b) =>
      a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : b.date.localeCompare(a.date)
    );
    const rows = [header.map(escapeCsvField).join(',')];

    for (const tx of sorted) {
      const typeLabel = tx.type === 'income' ? '收入' : '支出';
      const catName = categoryLookupFn(tx.categoryId, tx.type);
      const isPending = tx.isPendingAmount || tx.amountCents === null;
      const amountDecimal = isPending ? '待填' : (tx.amountCents / 100).toFixed(2);
      const hkdRefDecimal =
        isPending ? '' : (toTxHkdCents(tx, ratesToHKD, fxRateHistory) / 100).toFixed(2);
      const fxRateCol =
        isPending ? '' : tx.currency === 'HKD' ? '1' : String(getEffectiveTxFxRate(tx, ratesToHKD, fxRateHistory).rate);
      const recCol = tx.isRecurring
        ? `固定（${formatRecurrenceRuleShort(tx.recurrence, tx.startDate || tx.date)}）`
        : '單次';
      const personName = personLookupFn && tx.personId ? personLookupFn(tx.personId) : '';
      rows.push(
        [tx.date, typeLabel, catName, personName, tx.currency, amountDecimal, hkdRefDecimal, fxRateCol, recCol, getBillStatusLabel(tx), tx.note || '']
          .map(escapeCsvField)
          .join(',')
      );
    }
    return '\uFEFF' + rows.join('\r\n');
  }

  function validateRecurringRuleObj(item, index) {
    if (!item || typeof item !== 'object') return { valid: false, error: `第 ${index + 1} 項固定規則格式無效。` };
    if (item.type !== 'income' && item.type !== 'expense') return { valid: false, error: `第 ${index + 1} 項固定規則類型無效。` };
    if (!CURRENCIES[item.currency]) return { valid: false, error: `第 ${index + 1} 項固定規則貨幣 (${item.currency}) 不支援。` };

    const isVariableAmount = Boolean(item.isVariableAmount);
    const excludeFromTotals = Boolean(item.excludeFromTotals);
    const cents = Number(item.amountCents);
    if (isVariableAmount) {
      if (!Number.isSafeInteger(cents) || cents < 0) {
        return { valid: false, error: `第 ${index + 1} 項固定規則金額無效。` };
      }
    } else if (!Number.isSafeInteger(cents) || cents <= 0) {
      return { valid: false, error: `第 ${index + 1} 項固定規則金額無效。` };
    }

    if (!parseLocalDate(item.startDate)) return { valid: false, error: `第 ${index + 1} 項固定規則開始日期無效。` };
    const rec = item.recurrence;
    const recCheck = validateRecurrenceInput(item.startDate, rec);
    if (!recCheck.valid) return { valid: false, error: `第 ${index + 1} 項固定規則：${recCheck.error}` };

    const excludedDates = Array.isArray(item.excludedDates)
      ? Array.from(new Set(item.excludedDates.filter((d) => Boolean(parseLocalDate(d))))).sort()
      : [];

    const occurrences = {};
    if (item.occurrences && typeof item.occurrences === 'object') {
      for (const [dateKey, val] of Object.entries(item.occurrences)) {
        if (!parseLocalDate(dateKey) || !val || typeof val !== 'object') continue;
        const occCents = Number(val.amountCents);
        if (!Number.isSafeInteger(occCents) || occCents < 0) continue;
        const occCurr = CURRENCIES[val.currency] ? val.currency : item.currency;
        const occFxRaw = Number(val.fxRateToHKD);
        const occFx = occCurr !== 'HKD' && Number.isFinite(occFxRaw) && occFxRaw > 0
          ? Math.round(occFxRaw * 1e6) / 1e6
          : null;
        occurrences[dateKey] = {
          amountCents: occCents,
          currency: occCurr,
          ...(occFx !== null ? { fxRateToHKD: occFx } : {}),
          note: typeof val.note === 'string' ? val.note.slice(0, 120) : '',
          paid: Boolean(val.paid),
          paidAt: Number.isFinite(Number(val.paidAt)) ? Number(val.paidAt) : null,
        };
      }
    }

    return {
      valid: true,
      rule: {
        id: typeof item.id === 'string' && item.id ? item.id : `rec_${Date.now()}_${index}`,
        type: item.type,
        currency: item.currency,
        amountCents: cents,
        isVariableAmount,
        excludeFromTotals,
        categoryId:
          typeof item.categoryId === 'string' && item.categoryId
            ? item.categoryId
            : item.type === 'income'
            ? 'other_income'
            : 'other_expense',
        personId: typeof item.personId === 'string' ? item.personId : '',
        note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
        startDate: item.startDate,
        recurrence: {
          frequency: rec.frequency,
          interval: rec.frequency === 'interval' ? Math.max(1, Math.floor(Number(rec.interval))) : 1,
          intervalUnit: rec.frequency === 'interval' ? rec.intervalUnit : 'month',
          monthDays: rec.frequency === 'monthly_multi' ? normalizeMonthDays(rec.monthDays) : [],
          endType: rec.endType,
          endDate: rec.endType === 'until_date' ? rec.endDate : null,
          maxCount: rec.endType === 'count' ? Math.max(2, Math.floor(Number(rec.maxCount))) : null,
        },
        excludedDates,
        occurrences,
        createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
      },
    };
  }

  function parseRatePercent(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/%$/, '').replace(/,/g, '').trim();
    if (!/^\d+(\.\d{1,4})?$/.test(cleaned)) return null;
    const val = Number(cleaned);
    if (!Number.isFinite(val) || val < 0 || val > 100) return null;
    return val;
  }

  function getPassiveTypeName(typeId) {
    const found = PASSIVE_INCOME_TYPES.find((t) => t.id === typeId);
    return found ? found.name : '定期存款';
  }

  function calculateDepositMetrics(dep, refDateStr = '') {
    if (!dep || !parseLocalDate(dep.startDate) || !parseLocalDate(dep.endDate)) return { valid: false };
    const days = diffCalendarDays(dep.endDate, dep.startDate);
    if (days <= 0) return { valid: false };
    const principalCents = Number(dep.principalCents);
    const rate = Number(dep.annualRatePercent);
    if (!Number.isSafeInteger(principalCents) || principalCents <= 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      return { valid: false };
    }
    const basis = dep.dayCountBasis === 360 ? 360 : 365;
    const interestCents = Math.round((principalCents * rate * days) / (100 * basis));
    const maturityCents = principalCents + interestCents;

    const out = { valid: true, days, basis, interestCents, maturityCents };
    if (refDateStr && parseLocalDate(refDateStr)) {
      const daysRemaining = diffCalendarDays(dep.endDate, refDateStr);
      const elapsedDays = Math.min(days, Math.max(0, diffCalendarDays(refDateStr, dep.startDate)));
      const progressPct = Math.round((elapsedDays / days) * 1000) / 10;
      const accruedInterestCents = Math.round((principalCents * rate * elapsedDays) / (100 * basis));
      out.daysRemaining = daysRemaining;
      out.elapsedDays = elapsedDays;
      out.progressPct = progressPct;
      out.accruedInterestCents = accruedInterestCents;
    }
    return out;
  }

  function getDepositStatus(dep, refDateStr, defaultLeadDays = DEFAULT_REMINDER_SETTINGS.depositLeadDays) {
    const leadDays =
      Number.isInteger(dep.remindDaysBefore) && dep.remindDaysBefore >= 0
        ? dep.remindDaysBefore
        : defaultLeadDays;
    const daysRemaining = diffCalendarDays(dep.endDate, refDateStr);
    if (dep.settled) {
      return { status: 'settled', label: '已到期完結', urgent: false, daysRemaining };
    }
    if (daysRemaining < 0) {
      return { status: 'matured_pending', label: `已到期 ${Math.abs(daysRemaining)} 天`, urgent: true, daysRemaining };
    }
    if (daysRemaining === 0) {
      return { status: 'due_today', label: '今日到期', urgent: true, daysRemaining: 0 };
    }
    if (daysRemaining <= leadDays) {
      return { status: 'maturing_soon', label: `${daysRemaining} 天後到期`, urgent: true, daysRemaining };
    }
    if (dep.startDate > refDateStr) {
      return { status: 'upcoming', label: '尚未起息', urgent: false, daysRemaining };
    }
    return { status: 'active', label: `進行中 · 餘 ${daysRemaining} 天`, urgent: false, daysRemaining };
  }

  function getMonthlyBillReminderSummary(stateObj, year, monthIndex, refDateStr, billLeadDays = DEFAULT_REMINDER_SETTINGS.billLeadDays) {
    const mStart = formatLocalDate(new Date(year, monthIndex, 1));
    const mEnd = formatLocalDate(new Date(year, monthIndex, daysInMonth(year, monthIndex)));
    const allBills = [];
    for (const rule of (stateObj && stateObj.recurringRules) || []) {
      if (rule.type !== 'expense') continue;
      for (const occ of expandRecurringRule(rule, mStart, mEnd)) {
        const isPaid = !occ.isPendingAmount && Boolean(occ.paid);
        const daysUntilDue = diffCalendarDays(occ.date, refDateStr);
        let urgency = 'upcoming';
        if (isPaid) urgency = 'paid';
        else if (daysUntilDue < 0) urgency = 'overdue';
        else if (daysUntilDue === 0) urgency = 'due_today';
        else if (daysUntilDue <= billLeadDays) urgency = 'due_soon';
        allBills.push({ ...occ, daysUntilDue, urgency, isPaid });
      }
    }
    allBills.sort((a, b) => (a.date === b.date ? (a.note || '').localeCompare(b.note || '') : a.date.localeCompare(b.date)));

    const unpaidBills = allBills.filter((b) => !b.isPaid);
    const paidBills = allBills.filter((b) => b.isPaid);
    const overdueCount = unpaidBills.filter((b) => b.urgency === 'overdue').length;
    const dueTodayCount = unpaidBills.filter((b) => b.urgency === 'due_today').length;
    const dueSoonCount = unpaidBills.filter((b) => b.urgency === 'due_soon').length;
    const pendingAmountCount = unpaidBills.filter((b) => b.isPendingAmount).length;
    const unpaidTotals = aggregateByCurrency(unpaidBills, (stateObj && stateObj.ratesToHKD) || DEFAULT_RATES_TO_HKD);

    return {
      allBills,
      unpaidBills,
      paidBills,
      overdueCount,
      dueTodayCount,
      dueSoonCount,
      pendingAmountCount,
      unpaidTotals,
    };
  }

  function getExpiringDepositsSummary(stateObj, refDateStr, defaultLeadDays = DEFAULT_REMINDER_SETTINGS.depositLeadDays) {
    const list = (stateObj && stateObj.passiveIncomes) || [];
    const items = [];
    const urgentItems = [];
    let maturedPendingCount = 0;
    let dueTodayCount = 0;
    let maturingSoonCount = 0;
    let activeCount = 0;
    let settledCount = 0;

    for (const dep of list) {
      const metrics = calculateDepositMetrics(dep, refDateStr);
      const st = getDepositStatus(dep, refDateStr, defaultLeadDays);
      const enriched = { dep, metrics, ...st };
      items.push(enriched);
      if (st.status === 'settled') settledCount += 1;
      else activeCount += 1;

      if (st.urgent) {
        urgentItems.push(enriched);
        if (st.status === 'matured_pending') maturedPendingCount += 1;
        else if (st.status === 'due_today') dueTodayCount += 1;
        else if (st.status === 'maturing_soon') maturingSoonCount += 1;
      }
    }

    urgentItems.sort((a, b) => a.dep.endDate.localeCompare(b.dep.endDate));
    return {
      items,
      urgentItems,
      maturedPendingCount,
      dueTodayCount,
      maturingSoonCount,
      activeCount,
      settledCount,
    };
  }

  function aggregatePassiveIncomes(passiveIncomes, ratesToHKD = DEFAULT_RATES_TO_HKD, refDateStr = '', defaultLeadDays = DEFAULT_REMINDER_SETTINGS.depositLeadDays) {
    const principalMap = {};
    const interestMap = {};
    const maturityMap = {};
    let principalHkdCents = 0;
    let interestHkdCents = 0;
    let maturityHkdCents = 0;
    let settledInterestHkdCents = 0;
    let activeCount = 0;
    let nearestMaturity = null;
    const activeCurrencies = new Set();

    for (const dep of passiveIncomes || []) {
      const metrics = calculateDepositMetrics(dep, refDateStr);
      if (!metrics.valid) continue;
      if (dep.settled) {
        const actualInt = Number.isSafeInteger(dep.settledInterestCents) && dep.settledInterestCents >= 0
          ? dep.settledInterestCents
          : metrics.interestCents;
        settledInterestHkdCents += toHkdCents(actualInt, dep.currency, ratesToHKD);
        continue;
      }
      activeCount += 1;
      const c = dep.currency;
      activeCurrencies.add(c);
      principalMap[c] = (principalMap[c] || 0) + dep.principalCents;
      interestMap[c] = (interestMap[c] || 0) + metrics.interestCents;
      maturityMap[c] = (maturityMap[c] || 0) + metrics.maturityCents;
      principalHkdCents += toHkdCents(dep.principalCents, c, ratesToHKD);
      interestHkdCents += toHkdCents(metrics.interestCents, c, ratesToHKD);
      maturityHkdCents += toHkdCents(metrics.maturityCents, c, ratesToHKD);

      if (!nearestMaturity || dep.endDate < nearestMaturity.dep.endDate) {
        const st = refDateStr ? getDepositStatus(dep, refDateStr, defaultLeadDays) : null;
        nearestMaturity = { dep, metrics, status: st };
      }
    }

    const orderSort = (a, b) => {
      const ia = CURRENCY_ORDER.indexOf(a);
      const ib = CURRENCY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    };
    const toList = (map) =>
      Object.keys(map)
        .filter((c) => map[c] !== 0)
        .sort(orderSort)
        .map((currency) => ({ currency, cents: map[currency] }));

    const allCurr = Array.from(activeCurrencies).sort(orderSort);
    return {
      principalByCurrency: toList(principalMap),
      interestByCurrency: toList(interestMap),
      maturityByCurrency: toList(maturityMap),
      principalHkdCents,
      interestHkdCents,
      maturityHkdCents,
      settledInterestHkdCents,
      activeCount,
      nearestMaturity,
      activeCurrencies: allCurr,
      isMultiCurrency: allCurr.length > 1 || (allCurr.length === 1 && allCurr[0] !== 'HKD'),
    };
  }

  function generatePassiveCsv(passiveIncomes, ratesToHKD = DEFAULT_RATES_TO_HKD, personLookupFn = null, refDateStr = '', defaultLeadDays = DEFAULT_REMINDER_SETTINGS.depositLeadDays) {
    const header = ['銀行／機構', '類型', '狀態', '開始日期', '結束日期', '存期(天)', '計息基準', '年利率(%)', '貨幣', '本金', '預計利息', '到期後金額', '到期前提醒(天)', '對象', '備註'];
    const sorted = [...(passiveIncomes || [])].sort((a, b) => a.endDate.localeCompare(b.endDate));
    const rows = [header.map(escapeCsvField).join(',')];

    for (const dep of sorted) {
      const m = calculateDepositMetrics(dep, refDateStr);
      if (!m.valid) continue;
      const st = refDateStr ? getDepositStatus(dep, refDateStr, defaultLeadDays).label : (dep.settled ? '已到期完結' : '進行中');
      const pName = personLookupFn && dep.personId ? personLookupFn(dep.personId) : '';
      rows.push(
        [
          dep.institution,
          getPassiveTypeName(dep.passiveType),
          st,
          dep.startDate,
          dep.endDate,
          String(m.days),
          String(m.basis),
          String(dep.annualRatePercent),
          dep.currency,
          (dep.principalCents / 100).toFixed(2),
          (m.interestCents / 100).toFixed(2),
          (m.maturityCents / 100).toFixed(2),
          String(dep.remindDaysBefore ?? defaultLeadDays),
          pName,
          dep.note || '',
        ]
          .map(escapeCsvField)
          .join(',')
      );
    }
    return '\uFEFF' + rows.join('\r\n');
  }

  function validatePassiveIncomeObj(item, index) {
    if (!item || typeof item !== 'object') return { valid: false, error: `第 ${index + 1} 筆定存／被動收入格式無效。` };
    const validTypes = PASSIVE_INCOME_TYPES.map((t) => t.id);
    const passiveType = validTypes.includes(item.passiveType) ? item.passiveType : 'time_deposit';
    const institution = typeof item.institution === 'string' ? item.institution.trim().slice(0, 40) : '';
    if (!institution) return { valid: false, error: `第 ${index + 1} 筆定存缺少銀行／機構名稱。` };
    if (!CURRENCIES[item.currency]) return { valid: false, error: `第 ${index + 1} 筆定存貨幣 (${item.currency}) 不支援。` };

    const principalCents = Number(item.principalCents);
    if (!Number.isSafeInteger(principalCents) || principalCents <= 0) {
      return { valid: false, error: `第 ${index + 1} 筆定存本金金額無效。` };
    }
    const rate = Number(item.annualRatePercent);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      return { valid: false, error: `第 ${index + 1} 筆定存年利率無效。` };
    }
    if (!parseLocalDate(item.startDate)) return { valid: false, error: `第 ${index + 1} 筆定存開始日期無效。` };
    if (!parseLocalDate(item.endDate)) return { valid: false, error: `第 ${index + 1} 筆定存結束日期無效。` };
    if (item.endDate <= item.startDate) return { valid: false, error: `第 ${index + 1} 筆定存結束日期必須晚於開始日期。` };

    const dayCountBasis = Number(item.dayCountBasis) === 360 ? 360 : 365;
    const rawRemind = Number(item.remindDaysBefore);
    const remindDaysBefore =
      Number.isInteger(rawRemind) && rawRemind >= 0 && rawRemind <= 365
        ? rawRemind
        : DEFAULT_REMINDER_SETTINGS.depositLeadDays;

    const settledInt =
      item.settledInterestCents !== null && item.settledInterestCents !== undefined && Number.isSafeInteger(Number(item.settledInterestCents)) && Number(item.settledInterestCents) >= 0
        ? Number(item.settledInterestCents)
        : null;

    return {
      valid: true,
      item: {
        id: typeof item.id === 'string' && item.id ? item.id : `dep_${Date.now()}_${index}`,
        passiveType,
        institution,
        currency: item.currency,
        principalCents,
        annualRatePercent: Math.round(rate * 10000) / 10000,
        startDate: item.startDate,
        endDate: item.endDate,
        dayCountBasis,
        remindDaysBefore,
        personId: typeof item.personId === 'string' ? item.personId : '',
        note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
        settled: Boolean(item.settled),
        settledAt: Number.isFinite(Number(item.settledAt)) ? Number(item.settledAt) : null,
        settledInterestCents: settledInt,
        linkedTransactionId: typeof item.linkedTransactionId === 'string' && item.linkedTransactionId ? item.linkedTransactionId : null,
        createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
      },
    };
  }

  function parsePositiveDecimal(raw, maxDecimals = 4) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/,/g, '');
    const re = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
    if (!re.test(cleaned)) return null;
    const val = Number(cleaned);
    return Number.isFinite(val) && val > 0 ? val : null;
  }

  function parseNonNegativeDecimal(raw, maxDecimals = 4) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/,/g, '');
    const re = new RegExp(`^\\d+(\\.\\d{1,${maxDecimals}})?$`);
    if (!re.test(cleaned)) return null;
    const val = Number(cleaned);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }

  function getAssetTypeName(typeId) {
    const found = ASSET_TYPES.find((t) => t.id === typeId);
    return found ? found.name : '資產';
  }

  function getLiquidAccountTypeName(id) {
    const found = LIQUID_ACCOUNT_TYPES.find((t) => t.id === id);
    return found ? found.name : '其他帳戶';
  }

  function getOtherAssetCategoryName(id) {
    const found = OTHER_ASSET_CATEGORIES.find((t) => t.id === id);
    return found ? found.name : '其他';
  }

  function getStockMarketName(id) {
    const found = STOCK_MARKETS.find((t) => t.id === id);
    return found ? found.name : '其他市場';
  }

  function normalizePriceHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const map = new Map();
    for (const entry of rawHistory) {
      if (!entry || !parseLocalDate(entry.date)) continue;
      const p = Number(entry.price);
      if (!Number.isFinite(p) || p < 0) continue;
      map.set(entry.date, Math.round(p * 10000) / 10000);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-60)
      .map(([date, price]) => ({ date, price }));
  }

  function normalizeValuationHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const map = new Map();
    for (const entry of rawHistory) {
      if (!entry || !parseLocalDate(entry.date)) continue;
      const valueCents = Number(entry.valueCents);
      if (!Number.isSafeInteger(valueCents) || valueCents <= 0) continue;
      const source = typeof entry.source === 'string' ? entry.source.trim().slice(0, 40) : '';
      map.set(entry.date, { date: entry.date, valueCents, source });
    }
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-60);
  }

  function getPropertyUsageName(usageId) {
    return usageId === 'rental' ? '出租' : '自住';
  }

  function getPropCfFreqName(freqId) {
    const found = PROPERTY_CF_FREQUENCIES.find((f) => f.id === freqId);
    return found ? found.name : '每月';
  }

  function normalizePropertyCashflows(rawList) {
    if (!Array.isArray(rawList)) return [];
    const validFreqs = PROPERTY_CF_FREQUENCIES.map((f) => f.id);
    const out = [];
    for (let i = 0; i < rawList.length; i++) {
      const it = rawList[i];
      if (!it || typeof it !== 'object') continue;
      if (it.type !== 'income' && it.type !== 'expense') continue;
      const name = typeof it.name === 'string' ? it.name.trim().slice(0, 40) : '';
      const amountCents = Number(it.amountCents);
      if (!name || !Number.isSafeInteger(amountCents) || amountCents <= 0) continue;
      const frequency = validFreqs.includes(it.frequency) ? it.frequency : 'monthly';
      out.push({
        id: typeof it.id === 'string' && it.id ? it.id : `pcf_${Date.now()}_${i}`,
        type: it.type,
        name,
        amountCents,
        frequency,
        note: typeof it.note === 'string' ? it.note.slice(0, 80) : '',
        linkedRuleId: typeof it.linkedRuleId === 'string' && it.linkedRuleId ? it.linkedRuleId : null,
      });
    }
    return out;
  }

  function calculatePropertyCashflows(asset) {
    const items = normalizePropertyCashflows(asset && asset.propertyCashflows);
    let monthlyIncomeCents = 0;
    let monthlyExpenseCents = 0;
    let annualIncomeCents = 0;
    let annualExpenseCents = 0;
    let oneOffIncomeCents = 0;
    let oneOffExpenseCents = 0;

    for (const cf of items) {
      if (cf.frequency === 'one_off') {
        if (cf.type === 'income') oneOffIncomeCents += cf.amountCents;
        else oneOffExpenseCents += cf.amountCents;
        continue;
      }
      const multAnnual = cf.frequency === 'monthly' ? 12 : cf.frequency === 'quarterly' ? 4 : 1;
      const monthlyEq =
        cf.frequency === 'monthly'
          ? cf.amountCents
          : cf.frequency === 'quarterly'
          ? Math.round(cf.amountCents / 3)
          : Math.round(cf.amountCents / 12);
      if (cf.type === 'income') {
        annualIncomeCents += cf.amountCents * multAnnual;
        monthlyIncomeCents += monthlyEq;
      } else {
        annualExpenseCents += cf.amountCents * multAnnual;
        monthlyExpenseCents += monthlyEq;
      }
    }

    const monthlyNetCents = monthlyIncomeCents - monthlyExpenseCents;
    const annualNetCents = annualIncomeCents - annualExpenseCents;
    const currentValueCents = Number(asset && asset.currentValueCents) || 0;
    const costCents = Number(asset && asset.costCents) || 0;
    const grossYieldPct = currentValueCents > 0 && annualIncomeCents > 0 ? (annualIncomeCents / currentValueCents) * 100 : null;
    const netYieldPct = currentValueCents > 0 && annualIncomeCents > 0 ? (annualNetCents / currentValueCents) * 100 : null;
    const costYieldPct = costCents > 0 && annualIncomeCents > 0 ? (annualIncomeCents / costCents) * 100 : null;

    return {
      itemCount: items.length,
      monthlyIncomeCents,
      monthlyExpenseCents,
      monthlyNetCents,
      annualIncomeCents,
      annualExpenseCents,
      annualNetCents,
      oneOffIncomeCents,
      oneOffExpenseCents,
      grossYieldPct,
      netYieldPct,
      costYieldPct,
    };
  }

  function parseCryptoApyPercent(raw) {
    if (raw === null || raw === undefined) return null;
    const cleaned = String(raw).trim().replace(/%$/, '').replace(/,/g, '').trim();
    if (!/^\d+(\.\d{1,4})?$/.test(cleaned)) return null;
    const val = Number(cleaned);
    if (!Number.isFinite(val) || val < 0 || val > 1000) return null;
    return val;
  }

  function formatCryptoQty(qty) {
    const n = Number(qty);
    if (!Number.isFinite(n) || n <= 0) return '0';
    const abs = Math.abs(n);
    const dec = abs < 0.001 ? 8 : abs < 100 ? 6 : 4;
    return new Intl.NumberFormat('zh-HK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dec,
    }).format(n);
  }

  function calculateCryptoPeriodInterest(quantity, currentValueCents, apyPct, days) {
    const qty = Number(quantity);
    const valCents = Number(currentValueCents);
    const apy = Number(apyPct);
    const d = Number(days);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(apy) || apy <= 0 || !Number.isFinite(d) || d <= 0) {
      const safeVal = Number.isFinite(valCents) && valCents > 0 ? Math.round(valCents) : 0;
      const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 0;
      return { days: Number.isFinite(d) && d > 0 ? d : 0, rewardQty: 0, interestCents: 0, totalQtyAfter: safeQty, totalValueAfterCents: safeVal };
    }
    const safeVal = Number.isFinite(valCents) && valCents > 0 ? valCents : 0;
    const rate = apy / 100;
    const factor = rate * (d / 365);
    const rewardQty = Math.round(qty * factor * 1e8) / 1e8;
    const interestCents = Math.round(safeVal * factor);
    return {
      days: d,
      rewardQty,
      interestCents,
      totalQtyAfter: Math.round(qty * (1 + factor) * 1e8) / 1e8,
      totalValueAfterCents: Math.round(safeVal) + interestCents,
    };
  }

  function normalizeCryptoPriceHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    const map = new Map();
    for (const entry of rawHistory) {
      if (!entry || !parseLocalDate(entry.date)) continue;
      const p = Number(entry.price);
      if (!Number.isFinite(p) || p < 0) continue;
      map.set(entry.date, Math.round(p * 1e6) / 1e6);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-60)
      .map(([date, price]) => ({ date, price }));
  }

  function applyCryptoPriceUpdate(asset, newUnitPrice, priceDateStr, source = '每日自動更新') {
    if (!asset || typeof asset !== 'object') return asset;
    const price = Number(newUnitPrice);
    const qty = Number(asset.cryptoQuantity);
    if (!Number.isFinite(price) || price <= 0 || !parseLocalDate(priceDateStr) || !Number.isFinite(qty) || qty <= 0) {
      return asset;
    }
    const rounded = Math.round(price * 1e6) / 1e6;
    const existing = normalizeCryptoPriceHistory(asset.cryptoPriceHistory);
    const map = new Map(existing.map((h) => [h.date, h.price]));
    if (
      asset.cryptoPriceDate &&
      parseLocalDate(asset.cryptoPriceDate) &&
      !map.has(asset.cryptoPriceDate) &&
      Number.isFinite(Number(asset.cryptoUnitPrice)) &&
      Number(asset.cryptoUnitPrice) > 0
    ) {
      map.set(asset.cryptoPriceDate, Math.round(Number(asset.cryptoUnitPrice) * 1e6) / 1e6);
    }
    map.set(priceDateStr, rounded);
    const nextHistory = Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-60)
      .map(([date, p]) => ({ date, price: p }));
    const latest = nextHistory[nextHistory.length - 1];
    const effectivePrice = latest ? latest.price : rounded;
    const effectiveDate = latest ? latest.date : priceDateStr;
    const cleanSource = typeof source === 'string' ? source.trim().slice(0, 40) : '';
    const nextSource = priceDateStr >= effectiveDate ? cleanSource : (asset.cryptoPriceSource || cleanSource);
    return {
      ...asset,
      cryptoUnitPrice: effectivePrice,
      cryptoPriceDate: effectiveDate,
      cryptoPriceSource: nextSource,
      cryptoPriceHistory: nextHistory,
      currentValueCents: Math.max(1, Math.round(qty * effectivePrice * 100)),
      updatedAt: Date.now(),
    };
  }

  function extractFawazCryptoPrices(json, symbols, targetCurrency = 'USD', ratesToHKD = DEFAULT_RATES_TO_HKD) {
    const out = {};
    if (!json || !json.hkd || typeof json.hkd !== 'object' || !Array.isArray(symbols)) return out;
    const currKey = String(targetCurrency || 'USD').toLowerCase();
    const targetPerHkd = currKey === 'hkd' ? 1 : Number(json.hkd[currKey]);
    const fallbackHkdRate = Number(ratesToHKD && ratesToHKD[targetCurrency]) || DEFAULT_RATES_TO_HKD[targetCurrency] || 1;
    for (const rawSym of symbols) {
      const sym = String(rawSym || '').trim().toUpperCase();
      if (!sym || out[sym] !== undefined) continue;
      const coinPerHkd = Number(json.hkd[sym.toLowerCase()]);
      if (!Number.isFinite(coinPerHkd) || coinPerHkd <= 0) continue;
      let unitPrice = 0;
      if (currKey === 'hkd') {
        unitPrice = 1 / coinPerHkd;
      } else if (Number.isFinite(targetPerHkd) && targetPerHkd > 0) {
        unitPrice = targetPerHkd / coinPerHkd;
      } else {
        unitPrice = (1 / coinPerHkd) / fallbackHkdRate;
      }
      if (Number.isFinite(unitPrice) && unitPrice > 0) {
        out[sym] = Math.round(unitPrice * 1e6) / 1e6;
      }
    }
    return out;
  }

  function extractCoinGeckoCryptoPrices(json, symbol, targetCurrency = 'USD') {
    if (!json || typeof json !== 'object' || !symbol) return null;
    const cgId = COINGECKO_SYMBOL_MAP[String(symbol).trim().toUpperCase()];
    if (!cgId || !json[cgId] || typeof json[cgId] !== 'object') return null;
    const val = Number(json[cgId][String(targetCurrency || 'USD').toLowerCase()]);
    if (!Number.isFinite(val) || val <= 0) return null;
    return Math.round(val * 1e6) / 1e6;
  }

  function calculateCryptoStakingMetrics(asset, refDateStr = '') {
    if (!asset || asset.assetType !== 'other' || asset.otherCategory !== 'crypto') return null;
    const symbol = String(asset.cryptoSymbol || '').trim().toUpperCase();
    const quantity = Number(asset.cryptoQuantity) > 0 ? Number(asset.cryptoQuantity) : 0;
    const isStaking = Boolean(asset.isStaking);
    const apyPct = isStaking && Number.isFinite(Number(asset.stakingApyPct)) && Number(asset.stakingApyPct) > 0 ? Number(asset.stakingApyPct) : 0;
    const currentValueCents = Number.isSafeInteger(asset.currentValueCents) && asset.currentValueCents >= 0 ? asset.currentValueCents : 0;
    const costCents = Number.isSafeInteger(asset.costCents) && asset.costCents > 0 ? asset.costCents : null;
    const avgBuyPrice = costCents && quantity > 0 ? (costCents / 100) / quantity : null;
    const currentUnitPrice =
      Number.isFinite(Number(asset.cryptoUnitPrice)) && Number(asset.cryptoUnitPrice) > 0
        ? Number(asset.cryptoUnitPrice)
        : currentValueCents > 0 && quantity > 0
        ? (currentValueCents / 100) / quantity
        : null;

    const history = normalizeCryptoPriceHistory(asset.cryptoPriceHistory);
    let prevUnitPrice = null;
    let prevPriceDate = null;
    let dailyChangeCents = null;
    let dailyChangePct = null;
    if (history.length >= 2 && quantity > 0) {
      const prev = history[history.length - 2];
      const latest = history[history.length - 1];
      const latestPrice = currentUnitPrice !== null && latest.date === asset.cryptoPriceDate ? currentUnitPrice : latest.price;
      prevUnitPrice = prev.price;
      prevPriceDate = prev.date;
      dailyChangeCents = Math.round((latestPrice - prev.price) * quantity * 100);
      dailyChangePct = prev.price > 0 ? ((latestPrice - prev.price) / prev.price) * 100 : null;
    }

    if (isStaking && apyPct > 0 && quantity > 0) {
      const rate = apyPct / 100;
      const annualRewardQty = Math.round(quantity * rate * 1e8) / 1e8;
      const monthlyRewardQty = Math.round((quantity * rate / 12) * 1e8) / 1e8;
      const dailyRewardQty = Math.round((quantity * rate / 365) * 1e8) / 1e8;
      const annualInterestCents = Math.round(currentValueCents * rate);
      const monthlyInterestCents = Math.round((currentValueCents * rate) / 12);
      const dailyInterestCents = Math.round((currentValueCents * rate) / 365);
      const qtyAfter1Year = Math.round((quantity + annualRewardQty) * 1e8) / 1e8;
      const valueAfter1YearCents = currentValueCents + annualInterestCents;
      let stakingDays = null;
      let accruedRewardQty = null;
      let accruedInterestCents = null;
      if (asset.stakingStartDate && parseLocalDate(asset.stakingStartDate) && refDateStr && parseLocalDate(refDateStr)) {
        stakingDays = Math.max(0, diffCalendarDays(refDateStr, asset.stakingStartDate));
        accruedRewardQty = Math.round(quantity * rate * (stakingDays / 365) * 1e8) / 1e8;
        accruedInterestCents = Math.round(currentValueCents * rate * (stakingDays / 365));
      }
      return {
        symbol,
        quantity,
        isStaking,
        apyPct,
        avgBuyPrice,
        currentUnitPrice,
        prevUnitPrice,
        prevPriceDate,
        dailyChangeCents,
        dailyChangePct,
        annualRewardQty,
        monthlyRewardQty,
        dailyRewardQty,
        annualInterestCents,
        monthlyInterestCents,
        dailyInterestCents,
        qtyAfter1Year,
        valueAfter1YearCents,
        stakingDays,
        accruedRewardQty,
        accruedInterestCents,
      };
    }

    return {
      symbol,
      quantity,
      isStaking,
      apyPct: 0,
      avgBuyPrice,
      currentUnitPrice,
      prevUnitPrice,
      prevPriceDate,
      dailyChangeCents,
      dailyChangePct,
      annualRewardQty: 0,
      monthlyRewardQty: 0,
      dailyRewardQty: 0,
      annualInterestCents: 0,
      monthlyInterestCents: 0,
      dailyInterestCents: 0,
      qtyAfter1Year: quantity,
      valueAfter1YearCents: currentValueCents,
      stakingDays: null,
      accruedRewardQty: null,
      accruedInterestCents: null,
    };
  }

  function calculateAssetMetrics(asset, refDateStr = '') {
    if (!asset || typeof asset !== 'object') {
      return { grossValueCents: 0, liabilityCents: 0, netValueCents: 0, costCents: 0, pnlCents: null, pnlPct: null, hasCostBasis: false };
    }
    if (asset.assetType === 'liquid') {
      const val = Number.isSafeInteger(asset.currentValueCents) && asset.currentValueCents >= 0 ? asset.currentValueCents : 0;
      return { grossValueCents: val, liabilityCents: 0, netValueCents: val, costCents: val, pnlCents: 0, pnlPct: null, hasCostBasis: false };
    }
    if (asset.assetType === 'stock') {
      const shares = Number(asset.shares) || 0;
      const buyPrice = Number(asset.buyPrice) || 0;
      const closePrice = Number(asset.closePrice) || 0;
      const feesCents = Number.isSafeInteger(asset.feesCents) && asset.feesCents >= 0 ? asset.feesCents : 0;
      const costCents = Math.round(shares * buyPrice * 100) + feesCents;
      const grossValueCents = Math.round(shares * closePrice * 100);
      const pnlCents = grossValueCents - costCents;
      const pnlPct = costCents > 0 ? (pnlCents / costCents) * 100 : null;
      const history = normalizePriceHistory(asset.priceHistory);
      let prevClosePrice = null;
      let prevCloseDate = null;
      let dailyChangePerShare = null;
      let dailyChangeCents = null;
      let dailyChangePct = null;
      if (history.length >= 2) {
        const prev = history[history.length - 2];
        prevClosePrice = prev.price;
        prevCloseDate = prev.date;
        dailyChangePerShare = Math.round((closePrice - prev.price) * 10000) / 10000;
        dailyChangeCents = Math.round((closePrice - prev.price) * shares * 100);
        dailyChangePct = prev.price > 0 ? ((closePrice - prev.price) / prev.price) * 100 : null;
      }
      return {
        grossValueCents,
        liabilityCents: 0,
        netValueCents: grossValueCents,
        costCents,
        pnlCents,
        pnlPct,
        hasCostBasis: true,
        prevClosePrice,
        prevCloseDate,
        dailyChangePerShare,
        dailyChangeCents,
        dailyChangePct,
      };
    }
    if (asset.assetType === 'property') {
      const costCents = Number.isSafeInteger(asset.costCents) && asset.costCents > 0 ? asset.costCents : 0;
      const grossValueCents = Number.isSafeInteger(asset.currentValueCents) && asset.currentValueCents >= 0 ? asset.currentValueCents : 0;
      const liabilityCents = Number.isSafeInteger(asset.mortgageCents) && asset.mortgageCents >= 0 ? asset.mortgageCents : 0;
      const netValueCents = grossValueCents - liabilityCents;
      const pnlCents = grossValueCents - costCents;
      const pnlPct = costCents > 0 ? (pnlCents / costCents) * 100 : null;
      const history = normalizeValuationHistory(asset.valuationHistory);
      let prevValuationCents = null;
      let prevValuationDate = null;
      let valuationChangeCents = null;
      let valuationChangePct = null;
      if (history.length >= 2) {
        const prev = history[history.length - 2];
        prevValuationCents = prev.valueCents;
        prevValuationDate = prev.date;
        valuationChangeCents = grossValueCents - prev.valueCents;
        valuationChangePct = prev.valueCents > 0 ? (valuationChangeCents / prev.valueCents) * 100 : null;
      }
      return {
        grossValueCents,
        liabilityCents,
        netValueCents,
        costCents,
        pnlCents,
        pnlPct,
        hasCostBasis: true,
        prevValuationCents,
        prevValuationDate,
        valuationChangeCents,
        valuationChangePct,
        cashflows: calculatePropertyCashflows(asset),
      };
    }
    // other
    const grossValueCents = Number.isSafeInteger(asset.currentValueCents) && asset.currentValueCents >= 0 ? asset.currentValueCents : 0;
    const hasCostBasis = Number.isSafeInteger(asset.costCents) && asset.costCents > 0;
    const costCents = hasCostBasis ? asset.costCents : null;
    const pnlCents = hasCostBasis ? grossValueCents - costCents : null;
    const pnlPct = hasCostBasis ? (pnlCents / costCents) * 100 : null;
    const crypto = asset.otherCategory === 'crypto' ? calculateCryptoStakingMetrics(asset, refDateStr) : null;
    return { grossValueCents, liabilityCents: 0, netValueCents: grossValueCents, costCents, pnlCents, pnlPct, hasCostBasis, crypto };
  }

  function applyStockClosePriceUpdate(asset, newPrice, priceDateStr) {
    const rounded = Math.round(Number(newPrice) * 10000) / 10000;
    const existing = normalizePriceHistory(asset.priceHistory);
    const map = new Map(existing.map((h) => [h.date, h.price]));
    if (asset.closePriceDate && parseLocalDate(asset.closePriceDate) && !map.has(asset.closePriceDate)) {
      map.set(asset.closePriceDate, Math.round(Number(asset.closePrice) * 10000) / 10000);
    }
    map.set(priceDateStr, rounded);
    const nextHistory = Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-60)
      .map(([date, price]) => ({ date, price }));
    const latest = nextHistory[nextHistory.length - 1];
    return {
      ...asset,
      closePrice: latest ? latest.price : rounded,
      closePriceDate: latest ? latest.date : priceDateStr,
      priceHistory: nextHistory,
      updatedAt: Date.now(),
    };
  }

  function applyPropertyValuationUpdate(asset, newValueCents, valuationDateStr, valuationSource = '', newMortgageCents = null) {
    const valCents = Math.round(Number(newValueCents));
    const source = typeof valuationSource === 'string' ? valuationSource.trim().slice(0, 40) : '';
    const existing = normalizeValuationHistory(asset.valuationHistory);
    const map = new Map(existing.map((h) => [h.date, h]));
    if (
      asset.valuationDate &&
      parseLocalDate(asset.valuationDate) &&
      !map.has(asset.valuationDate) &&
      Number.isSafeInteger(asset.currentValueCents) &&
      asset.currentValueCents > 0
    ) {
      map.set(asset.valuationDate, {
        date: asset.valuationDate,
        valueCents: asset.currentValueCents,
        source: typeof asset.valuationSource === 'string' ? asset.valuationSource.trim().slice(0, 40) : '',
      });
    }
    if (valuationDateStr && parseLocalDate(valuationDateStr) && Number.isSafeInteger(valCents) && valCents > 0) {
      map.set(valuationDateStr, { date: valuationDateStr, valueCents: valCents, source });
    }
    const nextHistory = Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-60);
    const latest = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null;
    const nextMortgage =
      newMortgageCents !== null && newMortgageCents !== undefined && Number.isSafeInteger(newMortgageCents) && newMortgageCents >= 0
        ? newMortgageCents
        : Number.isSafeInteger(asset.mortgageCents) && asset.mortgageCents >= 0
        ? asset.mortgageCents
        : 0;

    return {
      ...asset,
      currentValueCents: latest ? latest.valueCents : valCents,
      valuationDate: latest ? latest.date : (valuationDateStr || ''),
      valuationSource: latest ? latest.source : source,
      valuationHistory: nextHistory,
      mortgageCents: nextMortgage,
      updatedAt: Date.now(),
    };
  }

  function parseBulkStockQuotesText(rawText) {
    const out = {};
    if (typeof rawText !== 'string') return out;
    for (const line of rawText.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const m = trimmed.match(/^([A-Za-z0-9._-]+)[\s,:]+(?:HK\$|US\$|\$|¥|JP¥|NT\$|£|€)?\s*([\d,]+(?:\.\d{1,4})?)$/);
      if (!m) continue;
      const price = parseNonNegativeDecimal(m[2], 4);
      if (price === null) continue;
      out[m[1].toUpperCase()] = price;
    }
    return out;
  }

  function aggregateAssets(assets, passiveIncomes = [], ratesToHKD = DEFAULT_RATES_TO_HKD, opts = DEFAULT_ASSET_SETTINGS) {
    const includeActiveDeposits = opts ? opts.includeActiveDeposits !== false : true;
    let grossTotalHkdCents = 0;
    let liabilitiesHkdCents = 0;
    let liquidInBankHkdCents = 0;
    let liquidNonBankHkdCents = 0;
    let activeDepositsHkdCents = 0;
    let activeDepositsCount = 0;
    let stockValueHkdCents = 0;
    let stockCostHkdCents = 0;
    let stockPnlHkdCents = 0;
    let stockDailyChangeHkdCents = 0;
    let propertyValueHkdCents = 0;
    let propertyCostHkdCents = 0;
    let propertyMortgageHkdCents = 0;
    let propertyNetHkdCents = 0;
    let propertyPnlHkdCents = 0;
    let otherTotalHkdCents = 0;
    let otherPnlHkdCents = 0;
    let cryptoTotalHkdCents = 0;
    let cryptoDailyChangeHkdCents = 0;
    let cryptoStakingCount = 0;
    let cryptoAnnualStakingHkdCents = 0;
    let cryptoMonthlyStakingHkdCents = 0;
    let totalPnlHkdCents = 0;
    let latestStockCloseDate = '';
    let latestCryptoPriceDate = '';
    const grossByCurrencyMap = {};

    for (const asset of assets || []) {
      const m = calculateAssetMetrics(asset);
      const grossHkd = toHkdCents(m.grossValueCents, asset.currency, ratesToHKD);
      const liabHkd = toHkdCents(m.liabilityCents, asset.currency, ratesToHKD);
      grossTotalHkdCents += grossHkd;
      liabilitiesHkdCents += liabHkd;
      grossByCurrencyMap[asset.currency] = (grossByCurrencyMap[asset.currency] || 0) + m.grossValueCents;

      if (asset.assetType === 'liquid') {
        if (asset.inBank) liquidInBankHkdCents += grossHkd;
        else liquidNonBankHkdCents += grossHkd;
      } else if (asset.assetType === 'stock') {
        stockValueHkdCents += grossHkd;
        stockCostHkdCents += toHkdCents(m.costCents, asset.currency, ratesToHKD);
        const sPnl = toHkdCents(m.pnlCents, asset.currency, ratesToHKD);
        stockPnlHkdCents += sPnl;
        totalPnlHkdCents += sPnl;
        if (m.dailyChangeCents !== null) {
          stockDailyChangeHkdCents += toHkdCents(m.dailyChangeCents, asset.currency, ratesToHKD);
        }
        if (asset.closePriceDate && asset.closePriceDate > latestStockCloseDate) {
          latestStockCloseDate = asset.closePriceDate;
        }
      } else if (asset.assetType === 'property') {
        propertyValueHkdCents += grossHkd;
        propertyCostHkdCents += toHkdCents(m.costCents, asset.currency, ratesToHKD);
        propertyMortgageHkdCents += liabHkd;
        propertyNetHkdCents += grossHkd - liabHkd;
        const pPnl = toHkdCents(m.pnlCents, asset.currency, ratesToHKD);
        propertyPnlHkdCents += pPnl;
        totalPnlHkdCents += pPnl;
      } else {
        otherTotalHkdCents += grossHkd;
        if (m.hasCostBasis && m.pnlCents !== null) {
          const oPnl = toHkdCents(m.pnlCents, asset.currency, ratesToHKD);
          otherPnlHkdCents += oPnl;
          totalPnlHkdCents += oPnl;
        }
        if (asset.otherCategory === 'crypto') {
          cryptoTotalHkdCents += grossHkd;
          if (m.crypto && m.crypto.dailyChangeCents !== null) {
            cryptoDailyChangeHkdCents += toHkdCents(m.crypto.dailyChangeCents, asset.currency, ratesToHKD);
          }
          if (asset.cryptoPriceDate && asset.cryptoPriceDate > latestCryptoPriceDate) {
            latestCryptoPriceDate = asset.cryptoPriceDate;
          }
          if (m.crypto && m.crypto.isStaking && m.crypto.apyPct > 0) {
            cryptoStakingCount += 1;
            cryptoAnnualStakingHkdCents += toHkdCents(m.crypto.annualInterestCents, asset.currency, ratesToHKD);
            cryptoMonthlyStakingHkdCents += toHkdCents(m.crypto.monthlyInterestCents, asset.currency, ratesToHKD);
          }
        }
      }
    }

    if (includeActiveDeposits) {
      for (const dep of passiveIncomes || []) {
        if (!dep || dep.settled) continue;
        const pCents = Number(dep.principalCents);
        if (!Number.isSafeInteger(pCents) || pCents <= 0) continue;
        activeDepositsCount += 1;
        activeDepositsHkdCents += toHkdCents(pCents, dep.currency, ratesToHKD);
        grossTotalHkdCents += toHkdCents(pCents, dep.currency, ratesToHKD);
        grossByCurrencyMap[dep.currency] = (grossByCurrencyMap[dep.currency] || 0) + pCents;
      }
    }

    const orderSort = (a, b) => {
      const ia = CURRENCY_ORDER.indexOf(a);
      const ib = CURRENCY_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    };
    const grossByCurrency = Object.keys(grossByCurrencyMap)
      .filter((c) => grossByCurrencyMap[c] !== 0)
      .sort(orderSort)
      .map((currency) => ({ currency, cents: grossByCurrencyMap[currency] }));

    const rawBuckets = [
      { key: 'liquid_bank', label: '銀行流動資金', cents: liquidInBankHkdCents, barClass: 'asset-liquid' },
      { key: 'liquid_nonbank', label: '非銀行現金／錢包', cents: liquidNonBankHkdCents, barClass: 'asset-liquid' },
      { key: 'time_deposit', label: '定期存款（自動同步）', cents: activeDepositsHkdCents, barClass: 'asset-deposit' },
      { key: 'stock', label: '股票投資', cents: stockValueHkdCents, barClass: 'asset-stock' },
      { key: 'property', label: '房產總值', cents: propertyValueHkdCents, barClass: 'asset-property' },
      { key: 'other', label: '其他資產', cents: otherTotalHkdCents, barClass: 'asset-other' },
    ];
    const allocation = rawBuckets
      .filter((b) => b.cents > 0)
      .sort((a, b) => b.cents - a.cents)
      .map((b) => ({
        ...b,
        pct: grossTotalHkdCents > 0 ? Math.round((b.cents / grossTotalHkdCents) * 1000) / 10 : 0,
      }));

    return {
      grossTotalHkdCents,
      liabilitiesHkdCents,
      netWorthHkdCents: grossTotalHkdCents - liabilitiesHkdCents,
      totalPnlHkdCents,
      liquidTotalHkdCents: liquidInBankHkdCents + liquidNonBankHkdCents,
      liquidInBankHkdCents,
      liquidNonBankHkdCents,
      activeDepositsHkdCents,
      activeDepositsCount,
      stockValueHkdCents,
      stockCostHkdCents,
      stockPnlHkdCents,
      stockDailyChangeHkdCents,
      propertyValueHkdCents,
      propertyCostHkdCents,
      propertyMortgageHkdCents,
      propertyNetHkdCents,
      propertyPnlHkdCents,
      otherTotalHkdCents,
      otherPnlHkdCents,
      cryptoTotalHkdCents,
      cryptoDailyChangeHkdCents,
      dailyMarketChangeHkdCents: stockDailyChangeHkdCents + cryptoDailyChangeHkdCents,
      cryptoStakingCount,
      cryptoAnnualStakingHkdCents,
      cryptoMonthlyStakingHkdCents,
      latestStockCloseDate,
      latestCryptoPriceDate,
      grossByCurrency,
      allocation,
    };
  }

  function validateAssetObj(item, index) {
    if (!item || typeof item !== 'object') return { valid: false, error: `第 ${index + 1} 項資產格式無效。` };
    if (!ASSET_TYPES.some((t) => t.id === item.assetType)) return { valid: false, error: `第 ${index + 1} 項資產類別無效。` };
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 50) : '';
    if (!name) return { valid: false, error: `第 ${index + 1} 項資產缺少名稱。` };
    if (!CURRENCIES[item.currency]) return { valid: false, error: `第 ${index + 1} 項資產貨幣 (${item.currency}) 不支援。` };

    const base = {
      id: typeof item.id === 'string' && item.id ? item.id : `asset_${Date.now()}_${index}`,
      assetType: item.assetType,
      name,
      currency: item.currency,
      personId: typeof item.personId === 'string' ? item.personId : '',
      note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
      createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
      updatedAt: Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : Date.now(),
    };

    if (item.assetType === 'liquid') {
      const cv = Number(item.currentValueCents);
      if (!Number.isSafeInteger(cv) || cv < 0) return { valid: false, error: `第 ${index + 1} 項流動資金結餘無效。` };
      const validAcc = LIQUID_ACCOUNT_TYPES.map((a) => a.id);
      return {
        valid: true,
        item: {
          ...base,
          inBank: Boolean(item.inBank),
          bankName: typeof item.bankName === 'string' ? item.bankName.trim().slice(0, 40) : '',
          accountType: validAcc.includes(item.accountType) ? item.accountType : (item.inBank ? 'savings' : 'cash'),
          currentValueCents: cv,
        },
      };
    }

    if (item.assetType === 'stock') {
      const symbol = typeof item.symbol === 'string' ? item.symbol.trim().toUpperCase().slice(0, 20) : '';
      if (!symbol) return { valid: false, error: `第 ${index + 1} 項股票缺少代號。` };
      const validMarkets = STOCK_MARKETS.map((m) => m.id);
      const market = validMarkets.includes(item.market) ? item.market : 'HK';
      if (!parseLocalDate(item.buyDate)) return { valid: false, error: `第 ${index + 1} 項股票買入日期無效。` };
      const shares = Number(item.shares);
      if (!Number.isFinite(shares) || shares <= 0) return { valid: false, error: `第 ${index + 1} 項股票股數必須大於 0。` };
      const buyPrice = Number(item.buyPrice);
      if (!Number.isFinite(buyPrice) || buyPrice <= 0) return { valid: false, error: `第 ${index + 1} 項股票買入價必須大於 0。` };
      const feesCents = item.feesCents !== undefined && item.feesCents !== null ? Number(item.feesCents) : 0;
      if (!Number.isSafeInteger(feesCents) || feesCents < 0) return { valid: false, error: `第 ${index + 1} 項股票手續費無效。` };
      const closePrice = Number(item.closePrice);
      if (!Number.isFinite(closePrice) || closePrice < 0) return { valid: false, error: `第 ${index + 1} 項股票收市價無效。` };
      const closePriceDate = parseLocalDate(item.closePriceDate) ? item.closePriceDate : item.buyDate;
      const priceHistory = normalizePriceHistory(item.priceHistory);
      if (priceHistory.length === 0) priceHistory.push({ date: closePriceDate, price: Math.round(closePrice * 10000) / 10000 });
      return {
        valid: true,
        item: {
          ...base,
          symbol,
          market,
          buyDate: item.buyDate,
          shares: Math.round(shares * 10000) / 10000,
          buyPrice: Math.round(buyPrice * 10000) / 10000,
          feesCents,
          closePrice: Math.round(closePrice * 10000) / 10000,
          closePriceDate,
          priceHistory,
        },
      };
    }

    if (item.assetType === 'property') {
      const costCents = Number(item.costCents);
      const cv = Number(item.currentValueCents);
      const mort = item.mortgageCents !== undefined && item.mortgageCents !== null ? Number(item.mortgageCents) : 0;
      if (!Number.isSafeInteger(costCents) || costCents <= 0) return { valid: false, error: `第 ${index + 1} 項房產買入成本必須大於 0。` };
      if (!Number.isSafeInteger(cv) || cv <= 0) return { valid: false, error: `第 ${index + 1} 項房產估算總值必須大於 0。` };
      if (!Number.isSafeInteger(mort) || mort < 0) return { valid: false, error: `第 ${index + 1} 項房產尚欠按揭金額無效。` };
      const valuationDate = typeof item.valuationDate === 'string' && parseLocalDate(item.valuationDate) ? item.valuationDate : '';
      const valuationSource = typeof item.valuationSource === 'string' ? item.valuationSource.trim().slice(0, 40) : '';
      const valuationHistory = normalizeValuationHistory(item.valuationHistory);
      if (valuationHistory.length === 0 && valuationDate) {
        valuationHistory.push({ date: valuationDate, valueCents: cv, source: valuationSource });
      }
      return {
        valid: true,
        item: {
          ...base,
          buyDate: typeof item.buyDate === 'string' && parseLocalDate(item.buyDate) ? item.buyDate : '',
          costCents,
          currentValueCents: cv,
          mortgageCents: mort,
          valuationDate,
          valuationSource,
          valuationHistory,
          propertyUsage: item.propertyUsage === 'rental' ? 'rental' : 'self_use',
          propertyCashflows: normalizePropertyCashflows(item.propertyCashflows),
        },
      };
    }

    // other
    const cv = Number(item.currentValueCents);
    if (!Number.isSafeInteger(cv) || cv <= 0) return { valid: false, error: `第 ${index + 1} 項其他資產估值必須大於 0。` };
    const rawCost = item.costCents !== null && item.costCents !== undefined ? Number(item.costCents) : null;
    const costCents = rawCost !== null && Number.isSafeInteger(rawCost) && rawCost > 0 ? rawCost : null;
    const validOther = OTHER_ASSET_CATEGORIES.map((c) => c.id);
    const otherCategory = validOther.includes(item.otherCategory) ? item.otherCategory : 'other';
    if (otherCategory === 'crypto') {
      const cryptoSymbol = typeof item.cryptoSymbol === 'string' ? item.cryptoSymbol.trim().toUpperCase().slice(0, 20) : '';
      if (!cryptoSymbol) return { valid: false, error: `第 ${index + 1} 項加密貨幣缺少幣種代號。` };
      const q = Number(item.cryptoQuantity);
      if (!Number.isFinite(q) || q <= 0) return { valid: false, error: `第 ${index + 1} 項加密貨幣數量必須大於 0。` };
      const isStaking = Boolean(item.isStaking);
      let stakingApyPct = 0;
      if (isStaking) {
        const apy = Number(item.stakingApyPct);
        if (!Number.isFinite(apy) || apy <= 0 || apy > 1000) return { valid: false, error: `第 ${index + 1} 項加密貨幣質押 APY 必須介乎 0.0001% 至 1000%。` };
        stakingApyPct = Math.round(apy * 10000) / 10000;
      }
      const stakingStartDate = typeof item.stakingStartDate === 'string' && parseLocalDate(item.stakingStartDate) ? item.stakingStartDate : '';
      const rawUnitPrice = Number(item.cryptoUnitPrice);
      const cryptoUnitPrice = Number.isFinite(rawUnitPrice) && rawUnitPrice > 0 ? Math.round(rawUnitPrice * 1e6) / 1e6 : null;
      const cryptoPriceDate = typeof item.cryptoPriceDate === 'string' && parseLocalDate(item.cryptoPriceDate) ? item.cryptoPriceDate : '';
      const cryptoPriceSource = typeof item.cryptoPriceSource === 'string' ? item.cryptoPriceSource.trim().slice(0, 40) : '';
      const cryptoPriceHistory = normalizeCryptoPriceHistory(item.cryptoPriceHistory);
      return {
        valid: true,
        item: {
          ...base,
          otherCategory: 'crypto',
          buyDate: typeof item.buyDate === 'string' && parseLocalDate(item.buyDate) ? item.buyDate : '',
          costCents,
          currentValueCents: cv,
          cryptoSymbol,
          cryptoQuantity: Math.round(q * 1e8) / 1e8,
          isStaking,
          stakingApyPct,
          stakingStartDate,
          ...(cryptoUnitPrice !== null ? { cryptoUnitPrice } : {}),
          ...(cryptoPriceDate ? { cryptoPriceDate } : {}),
          ...(cryptoPriceSource ? { cryptoPriceSource } : {}),
          ...(cryptoPriceHistory.length > 0 ? { cryptoPriceHistory } : {}),
        },
      };
    }
    return {
      valid: true,
      item: {
        ...base,
        otherCategory,
        buyDate: typeof item.buyDate === 'string' && parseLocalDate(item.buyDate) ? item.buyDate : '',
        costCents,
        currentValueCents: cv,
      },
    };
  }

  function generateAssetsCsv(assets, passiveIncomes = [], ratesToHKD = DEFAULT_RATES_TO_HKD, personLookupFn = null, opts = DEFAULT_ASSET_SETTINGS) {
    const header = ['資產類別', '名稱', '銀行／代號／細項', '是否銀行', '買入日期', '股數／數量', '買入價／成本', '收市價／現值', '收市／估值日期', '尚欠按揭', '淨值', '未實現盈虧', '盈虧率(%)', '貨幣', '折算港幣(參考)', '對象', '備註'];
    const rows = [header.map(escapeCsvField).join(',')];

    for (const a of assets || []) {
      const m = calculateAssetMetrics(a);
      const pName = personLookupFn && a.personId ? personLookupFn(a.personId) : '';
      const netHkd = (toHkdCents(m.netValueCents, a.currency, ratesToHKD) / 100).toFixed(2);
      const pnlStr = m.hasCostBasis && m.pnlCents !== null ? (m.pnlCents / 100).toFixed(2) : '';
      const pnlPctStr = m.hasCostBasis && m.pnlPct !== null ? m.pnlPct.toFixed(2) : '';

      let detail = '';
      let isBankStr = '';
      let buyDate = '';
      let sharesStr = '';
      let costStr = '';
      let valueStr = '';
      let closeDate = '';
      let mortStr = '';

      if (a.assetType === 'liquid') {
        detail = [a.bankName, getLiquidAccountTypeName(a.accountType)].filter(Boolean).join(' · ');
        isBankStr = a.inBank ? '是' : '否';
        valueStr = (a.currentValueCents / 100).toFixed(2);
      } else if (a.assetType === 'stock') {
        detail = `${a.symbol} (${a.market})`;
        buyDate = a.buyDate;
        sharesStr = String(a.shares);
        costStr = String(a.buyPrice);
        valueStr = String(a.closePrice);
        closeDate = a.closePriceDate || '';
      } else if (a.assetType === 'property') {
        const usageName = getPropertyUsageName(a.propertyUsage);
        const cf = m.cashflows;
        const cfPart = cf && cf.itemCount > 0 ? `月淨 ${cf.monthlyNetCents >= 0 ? '+' : '-'}${(Math.abs(cf.monthlyNetCents) / 100).toFixed(2)}` : '';
        detail = [usageName, a.valuationSource || '房地產', cfPart].filter(Boolean).join(' · ');
        buyDate = a.buyDate || '';
        costStr = (a.costCents / 100).toFixed(2);
        valueStr = (a.currentValueCents / 100).toFixed(2);
        closeDate = a.valuationDate || '';
        mortStr = a.mortgageCents > 0 ? (a.mortgageCents / 100).toFixed(2) : '0.00';
      } else {
        if (a.otherCategory === 'crypto' && m.crypto) {
          const c = m.crypto;
          const stakeStr = c.isStaking
            ? `質押中 APY ${c.apyPct}% · 年息 +${formatCryptoQty(c.annualRewardQty)} ${c.symbol} (+${(c.annualInterestCents / 100).toFixed(2)})`
            : '未質押';
          detail = `加密貨幣 · ${c.symbol} · ${stakeStr}`;
          sharesStr = String(a.cryptoQuantity);
          closeDate = c.isStaking && a.stakingStartDate ? a.stakingStartDate : '';
        } else {
          detail = getOtherAssetCategoryName(a.otherCategory);
        }
        buyDate = a.buyDate || '';
        costStr = m.hasCostBasis ? (a.costCents / 100).toFixed(2) : '';
        valueStr = (a.currentValueCents / 100).toFixed(2);
      }

      rows.push(
        [
          getAssetTypeName(a.assetType),
          a.name,
          detail,
          isBankStr,
          buyDate,
          sharesStr,
          costStr,
          valueStr,
          closeDate,
          mortStr,
          (m.netValueCents / 100).toFixed(2),
          pnlStr,
          pnlPctStr,
          a.currency,
          netHkd,
          pName,
          a.note || '',
        ]
          .map(escapeCsvField)
          .join(',')
      );
    }

    if (opts && opts.includeActiveDeposits !== false) {
      for (const dep of passiveIncomes || []) {
        if (!dep || dep.settled) continue;
        const pName = personLookupFn && dep.personId ? personLookupFn(dep.personId) : '';
        rows.push(
          [
            '定期存款（自動同步）',
            dep.institution,
            getPassiveTypeName(dep.passiveType),
            '是',
            dep.startDate,
            '',
            (dep.principalCents / 100).toFixed(2),
            (dep.principalCents / 100).toFixed(2),
            dep.endDate,
            '',
            (dep.principalCents / 100).toFixed(2),
            '',
            '',
            dep.currency,
            (toHkdCents(dep.principalCents, dep.currency, ratesToHKD) / 100).toFixed(2),
            pName,
            dep.note || '',
          ]
            .map(escapeCsvField)
            .join(',')
        );
      }
    }

    return '\uFEFF' + rows.join('\r\n');
  }

  function validateImportedState(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') return { valid: false, error: 'JSON 檔案格式無效。' };
    if (!Array.isArray(rawObj.transactions)) return { valid: false, error: '缺少有效的 transactions 陣列。' };

    const cleanedTx = [];
    for (let i = 0; i < rawObj.transactions.length; i++) {
      const item = rawObj.transactions[i];
      if (!item || typeof item !== 'object') return { valid: false, error: `第 ${i + 1} 筆紀錄格式無效。` };
      if (item.type !== 'income' && item.type !== 'expense') return { valid: false, error: `第 ${i + 1} 筆紀錄類型無效。` };
      if (!parseLocalDate(item.date)) return { valid: false, error: `第 ${i + 1} 筆紀錄日期無效。` };
      if (!CURRENCIES[item.currency]) return { valid: false, error: `第 ${i + 1} 筆紀錄貨幣 (${item.currency}) 不支援。` };
      const cents = Number(item.amountCents);
      if (!Number.isSafeInteger(cents) || cents <= 0) return { valid: false, error: `第 ${i + 1} 筆紀錄金額無效。` };
      const txFxRaw = Number(item.fxRateToHKD);
      const txFx = item.currency !== 'HKD' && Number.isFinite(txFxRaw) && txFxRaw > 0
        ? Math.round(txFxRaw * 1e6) / 1e6
        : null;
      cleanedTx.push({
        id: typeof item.id === 'string' && item.id ? item.id : `tx_${Date.now()}_${i}`,
        type: item.type,
        date: item.date,
        currency: item.currency,
        amountCents: cents,
        ...(txFx !== null ? { fxRateToHKD: txFx } : {}),
        categoryId:
          typeof item.categoryId === 'string' && item.categoryId
            ? item.categoryId
            : item.type === 'income'
            ? 'other_income'
            : 'other_expense',
        personId: typeof item.personId === 'string' ? item.personId : '',
        note: typeof item.note === 'string' ? item.note.slice(0, 120) : '',
        createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
      });
    }

    const cleanedRules = [];
    if (rawObj.recurringRules !== undefined) {
      if (!Array.isArray(rawObj.recurringRules)) return { valid: false, error: 'recurringRules 必須為陣列。' };
      for (let i = 0; i < rawObj.recurringRules.length; i++) {
        const res = validateRecurringRuleObj(rawObj.recurringRules[i], i);
        if (!res.valid) return res;
        cleanedRules.push(res.rule);
      }
    }

    const customCategories = { income: [], expense: [] };
    if (rawObj.customCategories && typeof rawObj.customCategories === 'object') {
      for (const t of ['income', 'expense']) {
        if (Array.isArray(rawObj.customCategories[t])) {
          customCategories[t] = rawObj.customCategories[t]
            .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string' && c.name.trim())
            .map((c) => ({ id: c.id, name: c.name.trim().slice(0, 16), group: '自訂分類' }));
        }
      }
    }

    const customPeople = [];
    if (Array.isArray(rawObj.customPeople)) {
      const seenIds = new Set();
      for (const p of rawObj.customPeople) {
        if (p && typeof p.id === 'string' && p.id && typeof p.name === 'string' && p.name.trim() && !seenIds.has(p.id)) {
          seenIds.add(p.id);
          customPeople.push({ id: p.id, name: p.name.trim().slice(0, 12) });
        }
      }
    }

    const cleanedPassive = [];
    if (rawObj.passiveIncomes !== undefined) {
      if (!Array.isArray(rawObj.passiveIncomes)) return { valid: false, error: 'passiveIncomes 必須為陣列。' };
      for (let i = 0; i < rawObj.passiveIncomes.length; i++) {
        const res = validatePassiveIncomeObj(rawObj.passiveIncomes[i], i);
        if (!res.valid) return res;
        cleanedPassive.push(res.item);
      }
    }

    const rawRS = rawObj.reminderSettings && typeof rawObj.reminderSettings === 'object' ? rawObj.reminderSettings : {};
    const billLead = Number(rawRS.billLeadDays);
    const depLead = Number(rawRS.depositLeadDays);
    const reminderSettings = {
      billLeadDays: Number.isInteger(billLead) && billLead >= 0 && billLead <= 31 ? billLead : DEFAULT_REMINDER_SETTINGS.billLeadDays,
      depositLeadDays: Number.isInteger(depLead) && depLead >= 0 && depLead <= 90 ? depLead : DEFAULT_REMINDER_SETTINGS.depositLeadDays,
    };

    const ratesToHKD = { ...DEFAULT_RATES_TO_HKD };
    if (rawObj.ratesToHKD && typeof rawObj.ratesToHKD === 'object') {
      for (const code of Object.keys(DEFAULT_RATES_TO_HKD)) {
        if (code === 'HKD') { ratesToHKD.HKD = 1; continue; }
        const v = Number(rawObj.ratesToHKD[code]);
        if (Number.isFinite(v) && v > 0) ratesToHKD[code] = v;
      }
    }

    const cleanedAssets = [];
    if (rawObj.assets !== undefined) {
      if (!Array.isArray(rawObj.assets)) return { valid: false, error: 'assets 必須為陣列。' };
      for (let i = 0; i < rawObj.assets.length; i++) {
        const res = validateAssetObj(rawObj.assets[i], i);
        if (!res.valid) return res;
        cleanedAssets.push(res.item);
      }
    }

    const rawAS = rawObj.assetSettings && typeof rawObj.assetSettings === 'object' ? rawObj.assetSettings : {};
    const assetSettings = {
      includeActiveDeposits: rawAS.includeActiveDeposits !== false,
    };

    const netWorthHistory = normalizeNetWorthHistory(rawObj.netWorthHistory);
    const appStartDate =
      typeof rawObj.appStartDate === 'string' && parseLocalDate(rawObj.appStartDate)
        ? rawObj.appStartDate
        : netWorthHistory.length > 0
        ? netWorthHistory[0].date
        : '';
    const rawPS = rawObj.privacySettings && typeof rawObj.privacySettings === 'object' ? rawObj.privacySettings : {};
    const privacySettings = {
      hideAllAmounts: Boolean(rawPS.hideAllAmounts),
      hideHomeNetWorth: Boolean(rawPS.hideHomeNetWorth),
      hideHomeCashflow: Boolean(rawPS.hideHomeCashflow),
    };
    const rawBS = rawObj.backupSettings && typeof rawObj.backupSettings === 'object' ? rawObj.backupSettings : {};
    const backupSettings = {
      autoBackupEnabled: rawBS.autoBackupEnabled !== false,
      intervalMinutes: 30,
      lastBackupAt: rawBS.lastBackupAt !== null && rawBS.lastBackupAt !== undefined && Number.isFinite(Number(rawBS.lastBackupAt)) ? Number(rawBS.lastBackupAt) : null,
      lastBackupFileName: typeof rawBS.lastBackupFileName === 'string' ? rawBS.lastBackupFileName.slice(0, 80) : '',
    };

    const fxRateHistory = normalizeFxRateHistory(rawObj.fxRateHistory);
    const rawFXS = rawObj.fxAutoSettings && typeof rawObj.fxAutoSettings === 'object' ? rawObj.fxAutoSettings : {};
    const fxAutoSettings = {
      autoUpdateEnabled: rawFXS.autoUpdateEnabled !== false,
      lastUpdatedDate: typeof rawFXS.lastUpdatedDate === 'string' && parseLocalDate(rawFXS.lastUpdatedDate) ? rawFXS.lastUpdatedDate : '',
      lastUpdatedAt: rawFXS.lastUpdatedAt !== null && rawFXS.lastUpdatedAt !== undefined && Number.isFinite(Number(rawFXS.lastUpdatedAt)) ? Number(rawFXS.lastUpdatedAt) : null,
      source: typeof rawFXS.source === 'string' ? rawFXS.source.slice(0, 40) : '',
    };
    const rawCAS = rawObj.cryptoAutoSettings && typeof rawObj.cryptoAutoSettings === 'object' ? rawObj.cryptoAutoSettings : {};
    const cryptoAutoSettings = {
      autoUpdateEnabled: rawCAS.autoUpdateEnabled !== false,
      lastUpdatedDate: typeof rawCAS.lastUpdatedDate === 'string' && parseLocalDate(rawCAS.lastUpdatedDate) ? rawCAS.lastUpdatedDate : '',
      lastUpdatedAt: rawCAS.lastUpdatedAt !== null && rawCAS.lastUpdatedAt !== undefined && Number.isFinite(Number(rawCAS.lastUpdatedAt)) ? Number(rawCAS.lastUpdatedAt) : null,
      source: typeof rawCAS.source === 'string' ? rawCAS.source.slice(0, 40) : '',
    };

    return {
      valid: true,
      data: {
        transactions: cleanedTx,
        recurringRules: cleanedRules,
        passiveIncomes: cleanedPassive,
        assets: cleanedAssets,
        netWorthHistory,
        appStartDate,
        fxRateHistory,
        fxAutoSettings,
        cryptoAutoSettings,
        summaryIncludeAssetIncome: rawObj.summaryIncludeAssetIncome !== false,
        customCategories,
        customPeople,
        reminderSettings,
        assetSettings,
        privacySettings,
        backupSettings,
        ratesToHKD,
        showHKDEquivalent: rawObj.showHKDEquivalent !== false,
      },
    };
  }

  function buildCreditCardPresetRules(anchorDateStr, { excludeFromTotals = false } = {}) {
    const dt = parseLocalDate(anchorDateStr) || new Date();
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const dim = daysInMonth(y, m);
    const d = (dayNum) => formatLocalDate(new Date(y, m, Math.min(Math.max(1, dayNum), dim)));
    const now = Date.now();

    const specs = [
      { note: '匯豐EveryMile信用卡', day: 5 },
      { note: '匯豐easy信用卡', day: 8 },
      { note: '匯豐Red信用卡', day: 12 },
      { note: '恒生MMPower World信用卡', day: 20 },
    ];

    return specs.map((spec, idx) => ({
      id: `card_${now}_${idx}`,
      type: 'expense',
      currency: 'HKD',
      amountCents: 0,
      isVariableAmount: true,
      excludeFromTotals: Boolean(excludeFromTotals),
      categoryId: 'credit_card',
      note: spec.note,
      startDate: d(spec.day),
      recurrence: {
        frequency: 'monthly',
        interval: 1,
        intervalUnit: 'month',
        monthDays: [],
        endType: 'never',
        endDate: null,
        maxCount: null,
      },
      excludedDates: [],
      occurrences: {},
      createdAt: now - (specs.length - idx) * 1000,
    }));
  }

  function buildDemoData(anchorDateStr) {
    const dt = parseLocalDate(anchorDateStr) || new Date();
    const y = dt.getFullYear();
    const m = dt.getMonth();
    const dim = daysInMonth(y, m);
    const d = (dayNum) => formatLocalDate(new Date(y, m, Math.min(Math.max(1, dayNum), dim)));
    const eoy = `${y}-12-31`;
    const halfYear = addMonthsClamped(y, m, 15, 6);
    const todayNum = dt.getDate();
    const now = Date.now();

    const singleRaw = [
      { type: 'expense', date: d(1), currency: 'HKD', amountCents: 16850, categoryId: 'water', personId: 'family', note: '水務署水費' },
      { type: 'expense', date: d(Math.max(1, todayNum - 1)), currency: 'HKD', amountCents: 23540, categoryId: 'gas', personId: 'family', note: '煤氣費' },
      { type: 'expense', date: d(3), currency: 'HKD', amountCents: 120000, categoryId: 'hobby_class', personId: 'daughter', note: '鋼琴興趣班' },
      { type: 'expense', date: d(4), currency: 'HKD', amountCents: 12500, categoryId: 'food', personId: 'family', note: '茶餐廳午市' },
      { type: 'expense', date: d(6), currency: 'CNY', amountCents: 21500, categoryId: 'shopping', personId: 'wife', note: '深圳日用品採購' },
      { type: 'expense', date: d(8), currency: 'HKD', amountCents: 38000, categoryId: 'transport', personId: 'self', note: '八達通增值' },
      { type: 'income', date: d(12), currency: 'CNY', amountCents: 180000, categoryId: 'other_income', personId: 'self', note: '退款／兼職收入' },
      { type: 'expense', date: d(15), currency: 'USD', amountCents: 2990, categoryId: 'entertainment', personId: 'self', note: '雲端及串流訂閱' },
    ];

    const transactions = singleRaw.map((item, idx) => ({
      id: `demo_${now}_${idx}`,
      ...item,
      ...(item.currency !== 'HKD' ? { fxRateToHKD: DEFAULT_RATES_TO_HKD[item.currency] } : {}),
      createdAt: now - (singleRaw.length - idx) * 1000,
    }));

    const recurringRaw = [
      {
        type: 'income', currency: 'HKD', amountCents: 3200000, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'salary', note: '正職月薪', startDate: d(1),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null },
        occurrences: { [d(1)]: { amountCents: 3200000, currency: 'HKD', note: '', paid: true, paidAt: now } },
      },
      {
        type: 'income', currency: 'HKD', amountCents: 1250000, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'rent', note: '單位租金收入', startDate: d(5),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'until_date', endDate: eoy, maxCount: null },
        occurrences: {},
      },
      {
        type: 'income', currency: 'USD', amountCents: 32500, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'remuneration', note: '海外顧問半月酬勞', startDate: d(1),
        recurrence: { frequency: 'monthly_multi', interval: 1, intervalUnit: 'month', monthDays: [1, 15], endType: 'until_date', endDate: halfYear, maxCount: null },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'HKD', amountCents: 19800, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'broadband', note: '家居光纖寬頻月費', startDate: d(10),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'count', endDate: null, maxCount: 24 },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'HKD', amountCents: 0, isVariableAmount: true, excludeFromTotals: false,
        categoryId: 'electricity', note: '中電電費帳單', startDate: d(todayNum),
        recurrence: { frequency: 'interval', interval: 2, intervalUnit: 'month', monthDays: [], endType: 'until_date', endDate: eoy, maxCount: null },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'HKD', amountCents: 0, isVariableAmount: true, excludeFromTotals: false,
        categoryId: 'credit_card', note: '匯豐Red信用卡', startDate: d(12),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'CNY', amountCents: 8800, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'mobile', personId: 'self', note: '內地電話卡月費', startDate: d(1),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'HKD', amountCents: 280000, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'tuition', personId: 'daughter', note: '學校學費', startDate: d(2),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'until_date', endDate: eoy, maxCount: null },
        occurrences: {},
      },
      {
        type: 'expense', currency: 'HKD', amountCents: 500000, isVariableAmount: false, excludeFromTotals: false,
        categoryId: 'allowance', personId: 'mother', note: '母親家用', startDate: d(1),
        recurrence: { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null },
        occurrences: {},
      },
    ];

    const recurringRules = recurringRaw.map((item, idx) => ({
      id: `demo_rec_${now}_${idx}`,
      ...item,
      excludedDates: [],
      createdAt: now - (recurringRaw.length - idx) * 1000,
    }));

    const passiveRaw = [
      {
        passiveType: 'time_deposit',
        institution: 'HSBC',
        currency: 'HKD',
        principalCents: 51157500,
        annualRatePercent: 3.15,
        startDate: addDays(anchorDateStr, -32),
        endDate: addDays(anchorDateStr, 59),
        dayCountBasis: 365,
        remindDaysBefore: 14,
        personId: 'family',
        note: '港幣 3 個月新資金定存',
      },
      {
        passiveType: 'time_deposit',
        institution: '中銀香港',
        currency: 'HKD',
        principalCents: 20000000,
        annualRatePercent: 3.4,
        startDate: addDays(anchorDateStr, -86),
        endDate: addDays(anchorDateStr, 5),
        dayCountBasis: 365,
        remindDaysBefore: 14,
        personId: 'self',
        note: '到期前提醒範例',
      },
      {
        passiveType: 'time_deposit',
        institution: 'ZA Bank',
        currency: 'USD',
        principalCents: 1000000,
        annualRatePercent: 4.2,
        startDate: addDays(anchorDateStr, -15),
        endDate: addDays(anchorDateStr, 75),
        dayCountBasis: 360,
        remindDaysBefore: 14,
        personId: 'wife',
        note: '美元 3 個月定期（360天制）',
      },
    ];

    const passiveIncomes = passiveRaw.map((item, idx) => ({
      id: `demo_dep_${now}_${idx}`,
      ...item,
      settled: false,
      settledAt: null,
      settledInterestCents: null,
      linkedTransactionId: null,
      createdAt: now - (passiveRaw.length - idx) * 1000,
    }));

    const prevDay = addDays(anchorDateStr, -1);
    const assetsRaw = [
      {
        assetType: 'liquid',
        name: '匯豐活期儲蓄戶口',
        currency: 'HKD',
        personId: 'family',
        inBank: true,
        bankName: 'HSBC',
        accountType: 'savings',
        currentValueCents: 18500000,
        note: '日常備用現金',
      },
      {
        assetType: 'liquid',
        name: '現金與八達通',
        currency: 'HKD',
        personId: 'self',
        inBank: false,
        bankName: '',
        accountType: 'cash',
        currentValueCents: 1200000,
        note: '銀包及電子錢包',
      },
      {
        assetType: 'stock',
        name: '匯豐控股',
        currency: 'HKD',
        personId: 'family',
        symbol: '0005.HK',
        market: 'HK',
        buyDate: addDays(anchorDateStr, -180),
        shares: 2000,
        buyPrice: 68.5,
        feesCents: 45000,
        closePrice: 78.2,
        closePriceDate: anchorDateStr,
        priceHistory: [
          { date: prevDay, price: 77.6 },
          { date: anchorDateStr, price: 78.2 },
        ],
        note: '長線收息股',
      },
      {
        assetType: 'stock',
        name: 'Vanguard S&P 500 ETF',
        currency: 'USD',
        personId: 'self',
        symbol: 'VOO',
        market: 'US',
        buyDate: addDays(anchorDateStr, -240),
        shares: 20,
        buyPrice: 465,
        feesCents: 1000,
        closePrice: 542.3,
        closePriceDate: anchorDateStr,
        priceHistory: [
          { date: prevDay, price: 539.1 },
          { date: anchorDateStr, price: 542.3 },
        ],
        note: '美股指數核心配置',
      },
      {
        assetType: 'property',
        name: '沙田兩房自住單位',
        currency: 'HKD',
        personId: 'family',
        buyDate: '2021-06-15',
        costCents: 680000000,
        currentValueCents: 720000000,
        mortgageCents: 310000000,
        valuationDate: anchorDateStr,
        valuationSource: '匯豐估價',
        valuationHistory: [
          { date: addDays(anchorDateStr, -90), valueCents: 705000000, source: '匯豐估價' },
          { date: anchorDateStr, valueCents: 720000000, source: '匯豐估價' },
        ],
        propertyUsage: 'self_use',
        propertyCashflows: [
          { id: `demo_pcf_${now}_0`, type: 'expense', name: '按揭月供', amountCents: 1480000, frequency: 'monthly', note: '', linkedRuleId: null },
          { id: `demo_pcf_${now}_1`, type: 'expense', name: '屋苑管理費', amountCents: 215000, frequency: 'monthly', note: '', linkedRuleId: null },
          { id: `demo_pcf_${now}_2`, type: 'expense', name: '差餉及地租', amountCents: 180000, frequency: 'quarterly', note: '', linkedRuleId: null },
        ],
        note: '銀行網上估價參考',
      },
      {
        assetType: 'other',
        name: '電動私家車',
        currency: 'HKD',
        personId: 'family',
        otherCategory: 'vehicle',
        buyDate: '2024-03-10',
        costCents: 28000000,
        currentValueCents: 19500000,
        note: '按二手市場估值折舊',
      },
      {
        assetType: 'other',
        name: '名錶與實金收藏',
        currency: 'HKD',
        personId: 'wife',
        otherCategory: 'luxury',
        buyDate: '2023-11-01',
        costCents: 9500000,
        currentValueCents: 11200000,
        note: '保值貴重品',
      },
      {
        assetType: 'other',
        name: '以太幣質押帳戶',
        currency: 'USD',
        personId: 'self',
        otherCategory: 'crypto',
        cryptoSymbol: 'ETH',
        cryptoQuantity: 2.5,
        buyDate: addDays(anchorDateStr, -120),
        costCents: 750000,
        currentValueCents: 850000,
        cryptoUnitPrice: 3400,
        cryptoPriceDate: anchorDateStr,
        cryptoPriceSource: '示範報價',
        cryptoPriceHistory: [
          { date: prevDay, price: 3320 },
          { date: anchorDateStr, price: 3400 },
        ],
        isStaking: true,
        stakingApyPct: 3.8,
        stakingStartDate: addDays(anchorDateStr, -60),
        note: '交易所活期質押（按目前 APY 估算利息）',
      },
    ];

    const assets = assetsRaw.map((item, idx) => ({
      id: `demo_asset_${now}_${idx}`,
      ...item,
      createdAt: now - (assetsRaw.length - idx) * 1000,
      updatedAt: now - (assetsRaw.length - idx) * 1000,
    }));

    const demoAssetAgg = aggregateAssets(assets, passiveIncomes, DEFAULT_RATES_TO_HKD, DEFAULT_ASSET_SETTINGS);
    const prevDayNet = demoAssetAgg.netWorthHkdCents - demoAssetAgg.dailyMarketChangeHkdCents;
    const demoLiab = demoAssetAgg.liabilitiesHkdCents;
    const netWorthHistory = [];
    for (let offset = -44; offset <= -2; offset++) {
      const progress = (offset + 44) / 43;
      const factor = -0.042 * (1 - progress) + 0.0085 * Math.sin(offset * 0.42) + 0.004 * Math.cos(offset * 0.85);
      const net = Math.round(prevDayNet * (1 + factor));
      netWorthHistory.push({
        date: addDays(anchorDateStr, offset),
        netWorthHkdCents: net,
        grossTotalHkdCents: net + demoLiab,
        liabilitiesHkdCents: demoLiab,
      });
    }
    netWorthHistory.push(
      {
        date: prevDay,
        netWorthHkdCents: prevDayNet,
        grossTotalHkdCents: demoAssetAgg.grossTotalHkdCents - demoAssetAgg.dailyMarketChangeHkdCents,
        liabilitiesHkdCents: demoLiab,
      },
      {
        date: anchorDateStr,
        netWorthHkdCents: demoAssetAgg.netWorthHkdCents,
        grossTotalHkdCents: demoAssetAgg.grossTotalHkdCents,
        liabilitiesHkdCents: demoLiab,
      }
    );

    const fxRateHistory = {
      [prevDay]: { ...DEFAULT_RATES_TO_HKD },
      [anchorDateStr]: { ...DEFAULT_RATES_TO_HKD },
    };

    return { transactions, recurringRules, passiveIncomes, assets, netWorthHistory, appStartDate: addDays(anchorDateStr, -44), fxRateHistory };
  }

  function buildDemoTransactions(anchorDateStr) {
    return buildDemoData(anchorDateStr).transactions;
  }

  function getRuleStatus(rule, refDateStr) {
    if (rule.startDate > refDateStr) {
      const nextDate = getNextOccurrenceOnOrAfter(rule, rule.startDate);
      return nextDate ? { status: 'upcoming', label: '尚未開始', nextDate } : { status: 'ended', label: '已結束', nextDate: null };
    }
    const nextDate = getNextOccurrenceOnOrAfter(rule, refDateStr);
    if (!nextDate) return { status: 'ended', label: '已結束', nextDate: null };
    return { status: 'active', label: '進行中', nextDate };
  }

  function getAllScopeBounds(stateObj, anchorDateStr, customStart, customEnd) {
    const anchorDt = parseLocalDate(anchorDateStr) || new Date();
    const defaultEnd = `${anchorDt.getFullYear()}-12-31`;
    let minStart = anchorDateStr;
    for (const tx of stateObj.transactions || []) if (tx.date < minStart) minStart = tx.date;
    for (const rule of stateObj.recurringRules || []) if (rule.startDate < minStart) minStart = rule.startDate;

    const startBound = customStart || minStart;
    const finiteHorizon = addYearsClamped(anchorDt.getFullYear(), anchorDt.getMonth(), anchorDt.getDate(), 5);
    const hasNever = (stateObj.recurringRules || []).some((r) => r.recurrence.endType === 'never');

    const expanded = [];
    for (const rule of stateObj.recurringRules || []) {
      let ruleEnd = customEnd;
      if (!ruleEnd) {
        if (rule.recurrence.endType === 'until_date' && rule.recurrence.endDate) {
          ruleEnd = rule.recurrence.endDate < finiteHorizon ? rule.recurrence.endDate : finiteHorizon;
        } else if (rule.recurrence.endType === 'count') {
          ruleEnd = finiteHorizon;
        } else {
          ruleEnd = defaultEnd;
        }
      }
      if (ruleEnd >= startBound) {
        for (const it of expandRecurringRule(rule, startBound, ruleEnd)) expanded.push(it);
      }
    }

    const manual = (stateObj.transactions || []).filter((tx) => {
      if (tx.date < startBound) return false;
      if (customEnd && tx.date > customEnd) return false;
      return true;
    });

    return { items: [...manual, ...expanded], hasNever, defaultEnd };
  }

  // Export for Node tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      formatLocalDate,
      parseLocalDate,
      daysInMonth,
      diffCalendarDays,
      addDays,
      addMonthsClamped,
      addYearsClamped,
      parseAmountToCents,
      parseAmountToCentsAllowZero,
      formatMoney,
      toHkdCents,
      aggregateByCurrency,
      getCalendarCells,
      expandRecurringRule,
      getTransactionsInRange,
      formatRecurrenceSummary,
      computeRecurrencePreview,
      getNextOccurrenceOnOrAfter,
      escapeCsvField,
      generateCsv,
      validateImportedState,
      buildCreditCardPresetRules,
      buildDemoData,
      buildDemoTransactions,
      DEFAULT_RATES_TO_HKD,
      DEFAULT_INCOME_CATEGORIES,
      DEFAULT_EXPENSE_CATEGORIES,
      DEFAULT_PEOPLE,
      PASSIVE_INCOME_TYPES,
      DEFAULT_REMINDER_SETTINGS,
      parseRatePercent,
      calculateDepositMetrics,
      getDepositStatus,
      getMonthlyBillReminderSummary,
      getExpiringDepositsSummary,
      aggregatePassiveIncomes,
      generatePassiveCsv,
      ASSET_TYPES,
      STOCK_MARKETS,
      LIQUID_ACCOUNT_TYPES,
      OTHER_ASSET_CATEGORIES,
      DEFAULT_ASSET_SETTINGS,
      parsePositiveDecimal,
      parseNonNegativeDecimal,
      calculateAssetMetrics,
      applyStockClosePriceUpdate,
      applyPropertyValuationUpdate,
      PROPERTY_USAGES,
      PROPERTY_CF_FREQUENCIES,
      calculatePropertyCashflows,
      parseCryptoApyPercent,
      formatCryptoQty,
      calculateCryptoStakingMetrics,
      calculateCryptoPeriodInterest,
      parseBulkStockQuotesText,
      aggregateAssets,
      generateAssetsCsv,
      DEFAULT_PRIVACY_SETTINGS,
      DEFAULT_BACKUP_SETTINGS,
      formatMaskedMoney,
      formatLocalDateTime,
      formatFilenameTimestamp,
      normalizeNetWorthHistory,
      upsertNetWorthSnapshot,
      calculateNetWorthDailyDelta,
      getMonthlyCashflowExpense,
      buildBackupPayload,
      DEFAULT_FX_AUTO_SETTINGS,
      DEFAULT_CRYPTO_AUTO_SETTINGS,
      COINGECKO_SYMBOL_MAP,
      normalizeFxRateHistory,
      upsertFxRateSnapshot,
      resolveFxRateForDate,
      getEffectiveTxFxRate,
      toTxHkdCents,
      parseOpenErApiRates,
      parseFawazCurrencyRates,
      getMonthlyAssetIncomeItems,
      getMonthlyCashflowSummary,
      normalizeCryptoPriceHistory,
      applyCryptoPriceUpdate,
      extractFawazCryptoPrices,
      extractCoinGeckoCryptoPrices,
      MAX_NET_WORTH_HISTORY_DAYS,
      NET_WORTH_CHART_RANGES,
      formatCompactHkd,
      buildNetWorthSeries,
      computeNetWorthChartGeometry,
    };
  }

  if (typeof document === 'undefined') {
    return;
  }

  // =========================================================
  // Browser App State
  // =========================================================

  const todayStr = formatLocalDate(new Date());
  const todayDateObj = parseLocalDate(todayStr);

  const defaultState = () => ({
    transactions: [],
    recurringRules: [],
    passiveIncomes: [],
    assets: [],
    netWorthHistory: [],
    appStartDate: todayStr,
    fxRateHistory: {},
    fxAutoSettings: { ...DEFAULT_FX_AUTO_SETTINGS },
    cryptoAutoSettings: { ...DEFAULT_CRYPTO_AUTO_SETTINGS },
    summaryIncludeAssetIncome: true,
    customCategories: { income: [], expense: [] },
    customPeople: [],
    reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
    assetSettings: { ...DEFAULT_ASSET_SETTINGS },
    privacySettings: { ...DEFAULT_PRIVACY_SETTINGS },
    backupSettings: { ...DEFAULT_BACKUP_SETTINGS },
    ratesToHKD: { ...DEFAULT_RATES_TO_HKD },
    showHKDEquivalent: true,
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const res = validateImportedState(JSON.parse(raw));
      return res.valid ? res.data : defaultState();
    } catch {
      return defaultState();
    }
  }

  let state = loadState();

  const ui = {
    activeTab: 'daily',
    selectedDate: todayStr,
    calYear: todayDateObj.getFullYear(),
    calMonth: todayDateObj.getMonth(),
    billsYear: todayDateObj.getFullYear(),
    billsMonth: todayDateObj.getMonth(),
    formType: 'expense',
    formCurrency: 'HKD',
    formCategoryId: 'credit_card',
    formPersonId: '',
    editingId: null,
    editingRuleId: null,
    recFreq: 'none',
    recMonthDays: [1, 15],
    recInterval: 2,
    recIntervalUnit: 'month',
    recEndType: 'until_date',
    recEndDate: addYearsClamped(todayDateObj.getFullYear(), todayDateObj.getMonth(), todayDateObj.getDate(), 1),
    recMaxCount: 12,
    recVariableAmount: false,
    recExcludeTotals: false,
    dailyFilterType: 'all',
    dailyFilterCurrency: 'ALL',
    dailyFilterPerson: 'ALL',
    confirmDeleteId: null,
    confirmDeleteRuleId: null,
    pendingRecAction: null,
    pendingFillBill: null, // { ruleId, date }
    recFilterType: 'all',
    summaryScope: 'month',
    summaryYear: todayDateObj.getFullYear(),
    summaryMonth: todayDateObj.getMonth(),
    searchQuery: '',
    searchType: 'all',
    searchCategory: 'ALL',
    searchPerson: 'ALL',
    searchCurrency: 'ALL',
    searchStart: '',
    searchEnd: '',
    billsFilter: 'all',
    passiveFilter: 'all',
    passiveFormOpen: false,
    editingPassiveId: null,
    confirmDeletePassiveId: null,
    pendingSettleDepositId: null,
    assetFilter: 'all',
    assetFormType: 'liquid',
    assetFormOpen: false,
    editingAssetId: null,
    confirmDeleteAssetId: null,
    pendingValuationAssetId: null,
    formPropUsage: 'self_use',
    pendingPropCfAssetId: null,
    editingPropCfItemId: null,
    formCryptoStaking: false,
    pendingCryptoAssetId: null,
    modalCryptoStaking: false,
    lastAssetsNetWorthCents: null,
    assetChartRange: 'all',
  };

  let toastTimer = null;
  let autoBackupFileHandle = null;
  let autoBackupTimerId = null;

  function isAmountsHidden() {
    return Boolean(state.privacySettings && state.privacySettings.hideAllAmounts);
  }

  function dispCryptoQty(qty) {
    return uiMaskAmounts ? '••••' : formatCryptoQty(qty);
  }

  function syncPrivacyUi() {
    uiMaskAmounts = isAmountsHidden();
    const eyeOpen = document.getElementById('icon-eye-open');
    const eyeOff = document.getElementById('icon-eye-off');
    const lbl = document.getElementById('privacy-toggle-label');
    const btn = document.getElementById('btn-privacy-toggle');
    const mob = document.getElementById('mobile-btn-privacy');
    if (eyeOpen) eyeOpen.hidden = uiMaskAmounts;
    if (eyeOff) eyeOff.hidden = !uiMaskAmounts;
    if (lbl) lbl.textContent = uiMaskAmounts ? '顯示銀碼' : '隱藏銀碼';
    if (btn) {
      btn.classList.toggle('is-privacy-active', uiMaskAmounts);
      btn.setAttribute('aria-pressed', String(uiMaskAmounts));
      btn.title = uiMaskAmounts ? '顯示所有銀碼' : '一鍵隱藏所有銀碼';
    }
    if (mob) mob.textContent = uiMaskAmounts ? '顯示所有銀碼' : '隱藏所有銀碼';
    if (document.body) document.body.classList.toggle('privacy-masked', uiMaskAmounts);
  }

  function toggleGlobalPrivacy() {
    if (!state.privacySettings) state.privacySettings = { ...DEFAULT_PRIVACY_SETTINGS };
    state.privacySettings.hideAllAmounts = !state.privacySettings.hideAllAmounts;
    syncPrivacyUi();
    saveState();
    renderCurrentView();
    if (ui.assetFormOpen) renderAssetCalcPreview();
    if (ui.passiveFormOpen) renderPassiveCalcPreview();
    showToast(state.privacySettings.hideAllAmounts ? '已隱藏所有銀碼（不影響原始資料與匯出備份）' : '已恢復顯示所有銀碼');
  }

  function syncTodayNetWorthSnapshot() {
    const curToday = formatLocalDate(new Date());
    const hasAssets = Array.isArray(state.assets) && state.assets.length > 0;
    const includeDeps = state.assetSettings ? state.assetSettings.includeActiveDeposits !== false : true;
    const hasActiveDeps = includeDeps && (state.passiveIncomes || []).some((d) => !d.settled && Number(d.principalCents) > 0);
    if (!hasAssets && !hasActiveDeps && (!state.netWorthHistory || state.netWorthHistory.length === 0)) return;
    const agg = aggregateAssets(state.assets || [], state.passiveIncomes || [], state.ratesToHKD, state.assetSettings);
    state.netWorthHistory = upsertNetWorthSnapshot(state.netWorthHistory, curToday, agg);
    if (!state.appStartDate || !parseLocalDate(state.appStartDate)) {
      state.appStartDate = (state.netWorthHistory && state.netWorthHistory[0] && state.netWorthHistory[0].date) || curToday;
    }
  }

  function saveState() {
    try {
      syncTodayNetWorthSnapshot();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('儲存失敗：瀏覽器儲存空間不足');
    }
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function getCategoriesForType(type) {
    const base = type === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
    return [...base, ...(state.customCategories[type] || [])];
  }

  function getCategoryName(categoryId, type) {
    const list = type ? getCategoriesForType(type) : [...getCategoriesForType('income'), ...getCategoriesForType('expense')];
    const found = list.find((c) => c.id === categoryId);
    return found ? found.name : categoryId;
  }

  function getPeopleList() {
    return [...DEFAULT_PEOPLE, ...(state.customPeople || [])];
  }

  function getPersonName(personId) {
    if (!personId) return '';
    const found = getPeopleList().find((p) => p.id === personId);
    return found ? found.name : '';
  }

  function populatePersonFilterSelect(selectEl) {
    if (!selectEl) return;
    const prev = selectEl.value;
    selectEl.textContent = '';
    const addOpt = (value, label) => {
      const o = createEl('option', '', label);
      o.value = value;
      selectEl.appendChild(o);
    };
    addOpt('ALL', '全部對象');
    for (const p of getPeopleList()) addOpt(p.id, p.name);
    addOpt('NONE', '未標記');
    const exists = Array.from(selectEl.options).some((o) => o.value === prev);
    selectEl.value = exists ? prev : 'ALL';
  }

  function matchesPersonFilter(personId, filterVal) {
    if (!filterVal || filterVal === 'ALL') return true;
    if (filterVal === 'NONE') return !personId;
    return personId === filterVal;
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  // =========================================================
  // Theme Handling
  // =========================================================

  function applyTheme(theme) {
    if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    const sun = document.getElementById('icon-sun');
    const moon = document.getElementById('icon-moon');
    if (sun && moon) { sun.hidden = theme === 'dark'; moon.hidden = theme !== 'dark'; }
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch { /* ignore */ }
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  }

  // =========================================================
  // Recurrence Form Rendering
  // =========================================================

  function currentFormRecurrenceObj() {
    return {
      frequency: ui.recFreq,
      interval: Math.max(1, Math.floor(Number(ui.recInterval) || 1)),
      intervalUnit: ui.recIntervalUnit,
      monthDays: normalizeMonthDays(ui.recMonthDays),
      endType: ui.recEndType,
      endDate: ui.recEndType === 'until_date' ? ui.recEndDate : null,
      maxCount: ui.recEndType === 'count' ? Math.floor(Number(ui.recMaxCount) || 0) : null,
    };
  }

  function renderRecDayPicker() {
    const grid = document.getElementById('rec-day-grid');
    grid.textContent = '';
    const activeSet = new Set(normalizeMonthDays(ui.recMonthDays));
    for (let d = 1; d <= 31; d++) {
      const btn = createEl('button', `day-pick-btn${activeSet.has(d) ? ' is-active' : ''}`, String(d));
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(activeSet.has(d)));
      btn.addEventListener('click', () => toggleMonthDay(d));
      grid.appendChild(btn);
    }
    const lastBtn = createEl('button', `day-pick-btn is-month-end${activeSet.has(0) ? ' is-active' : ''}`, '月底');
    lastBtn.type = 'button';
    lastBtn.setAttribute('aria-pressed', String(activeSet.has(0)));
    lastBtn.addEventListener('click', () => toggleMonthDay(0));
    grid.appendChild(lastBtn);
    document.getElementById('rec-monthly-count-label').textContent = `已選每月 ${activeSet.size} 次`;
  }

  function toggleMonthDay(dayVal) {
    const set = new Set(ui.recMonthDays);
    if (set.has(dayVal)) set.delete(dayVal);
    else set.add(dayVal);
    ui.recMonthDays = normalizeMonthDays(Array.from(set));
    renderRecDayPicker();
    renderRecurrencePreview();
  }

  function renderRecurrencePreview() {
    const previewEl = document.getElementById('rec-preview-text');
    if (ui.recFreq === 'none') { previewEl.textContent = ''; return; }
    const startDate = document.getElementById('tx-date').value || ui.selectedDate;
    const res = computeRecurrencePreview(startDate, currentFormRecurrenceObj());
    const extras = [];
    if (ui.recVariableAmount) extras.push('浮動金額（待填）');
    if (ui.recExcludeTotals) extras.push('僅提醒不計入總計');
    previewEl.textContent = extras.length > 0 && res.valid ? `${res.text}｜${extras.join(' · ')}` : res.text;
  }

  function syncAmountInputMode() {
    const amountInput = document.getElementById('tx-amount');
    const varHint = document.getElementById('amount-variable-hint');
    const isVar = ui.recFreq !== 'none' && ui.recVariableAmount;
    amountInput.disabled = isVar;
    amountInput.required = !isVar;
    if (isVar) {
      amountInput.value = '';
      amountInput.placeholder = '每期金額浮動（出單後於到期日填寫）';
    } else {
      amountInput.placeholder = '0.00';
    }
    varHint.hidden = !isVar;
    updateAmountHint();
  }

  function renderRecurrenceControls() {
    const freqSel = document.getElementById('tx-recurrence-freq');
    const box = document.getElementById('recurrence-options-box');
    const multiGroup = document.getElementById('rec-monthly-multi-group');
    const intervalGroup = document.getElementById('rec-interval-group');
    const dateLabel = document.getElementById('tx-date-label');

    freqSel.value = ui.recFreq;
    const isRec = ui.recFreq !== 'none';
    box.hidden = !isRec;
    dateLabel.textContent = isRec ? '開始日期' : '日期';

    if (isRec) {
      multiGroup.hidden = ui.recFreq !== 'monthly_multi';
      intervalGroup.hidden = ui.recFreq !== 'interval';
      if (ui.recFreq === 'monthly_multi') renderRecDayPicker();
      if (ui.recFreq === 'interval') {
        document.getElementById('rec-interval-num').value = String(ui.recInterval);
        document.getElementById('rec-interval-unit').value = ui.recIntervalUnit;
      }

      document.getElementById('rec-end-until').classList.toggle('is-active', ui.recEndType === 'until_date');
      document.getElementById('rec-end-until').setAttribute('aria-pressed', String(ui.recEndType === 'until_date'));
      document.getElementById('rec-end-count').classList.toggle('is-active', ui.recEndType === 'count');
      document.getElementById('rec-end-count').setAttribute('aria-pressed', String(ui.recEndType === 'count'));
      document.getElementById('rec-end-never').classList.toggle('is-active', ui.recEndType === 'never');
      document.getElementById('rec-end-never').setAttribute('aria-pressed', String(ui.recEndType === 'never'));

      document.getElementById('rec-end-date-wrap').hidden = ui.recEndType !== 'until_date';
      document.getElementById('rec-end-count-wrap').hidden = ui.recEndType !== 'count';
      document.getElementById('rec-end-never-wrap').hidden = ui.recEndType !== 'never';

      if (ui.recEndType === 'until_date') {
        if (!ui.recEndDate) {
          const dt = parseLocalDate(document.getElementById('tx-date').value || ui.selectedDate) || new Date();
          ui.recEndDate = addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1);
        }
        document.getElementById('rec-end-date').value = ui.recEndDate;
      }
      if (ui.recEndType === 'count') {
        document.getElementById('rec-max-count').value = String(ui.recMaxCount);
      }

      document.getElementById('rec-variable-amount').checked = ui.recVariableAmount;
      document.getElementById('rec-exclude-totals').checked = ui.recExcludeTotals;
      renderRecurrencePreview();
    }

    syncAmountInputMode();
  }

  // =========================================================
  // Rendering Views
  // =========================================================

  function renderKpiValues(container, list, hkdRefCents, kind, isMultiCurrency) {
    container.textContent = '';
    if (list.length === 0) {
      const row = createEl('div', 'kpi-amount-row primary-row tabular');
      row.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
      row.appendChild(createEl('span', '', formatMoney(0, 'HKD')));
      container.appendChild(row);
      return;
    }

    list.forEach((item, idx) => {
      let colorClass = '';
      if (kind === 'income') colorClass = 'is-income';
      else if (kind === 'expense') colorClass = 'is-expense';
      else if (kind === 'net') colorClass = item.cents > 0 ? 'is-income' : item.cents < 0 ? 'is-expense' : '';

      const row = createEl('div', `kpi-amount-row tabular ${idx === 0 ? 'primary-row' : ''} ${colorClass}`.trim());
      row.appendChild(createEl('span', 'kpi-curr-tag', item.currency));
      row.appendChild(createEl('span', '', formatMoney(item.cents, item.currency, { signed: kind === 'net' })));
      container.appendChild(row);
    });

    if (state.showHKDEquivalent && isMultiCurrency) {
      container.appendChild(
        createEl('div', 'kpi-hkd-ref tabular', `折算參考 ≈ ${formatMoney(hkdRefCents, 'HKD', { signed: kind === 'net' })}`)
      );
    }
  }

  function updateRecurringTabBadge() {
    const activeCount = state.recurringRules.filter((r) => getRuleStatus(r, todayStr).status !== 'ended').length;
    document.getElementById('recurring-tab-count').textContent = String(activeCount);
    const depActiveCount = (state.passiveIncomes || []).filter((d) => !d.settled).length;
    const pTabCount = document.getElementById('passive-tab-count');
    if (pTabCount) pTabCount.textContent = String(depActiveCount);
    const aTabCount = document.getElementById('assets-tab-count');
    if (aTabCount) aTabCount.textContent = String((state.assets || []).length);
  }

  function formatUnpaidAmountShort(agg) {
    const parts = agg.expenseByCurrency.map((it) => formatMoney(it.cents, it.currency));
    if (parts.length === 0) return '';
    if (state.showHKDEquivalent && agg.isMultiCurrency) {
      return `≈ ${formatMoney(agg.expenseHkdCents, 'HKD')}`;
    }
    return parts.join('、');
  }

  function renderReminderCenter() {
    const center = document.getElementById('reminder-center');
    const billBtn = document.getElementById('alert-monthly-bills');
    const depBtn = document.getElementById('alert-deposit-maturity');
    const recDot = document.getElementById('recurring-alert-dot');
    const passDot = document.getElementById('passive-alert-dot');
    if (!center || !billBtn || !depBtn) return;

    const billLead = state.reminderSettings ? state.reminderSettings.billLeadDays : DEFAULT_REMINDER_SETTINGS.billLeadDays;
    const depLead = state.reminderSettings ? state.reminderSettings.depositLeadDays : DEFAULT_REMINDER_SETTINGS.depositLeadDays;

    const billSummary = getMonthlyBillReminderSummary(
      state,
      todayDateObj.getFullYear(),
      todayDateObj.getMonth(),
      todayStr,
      billLead
    );
    const unpaidCount = billSummary.unpaidBills.length;
    const hasUrgentBill = billSummary.overdueCount > 0 || billSummary.dueTodayCount > 0;
    if (recDot) recDot.hidden = !(unpaidCount > 0 && (hasUrgentBill || billSummary.dueSoonCount > 0 || billSummary.pendingAmountCount > 0));

    if (unpaidCount > 0) {
      const tags = [];
      if (billSummary.overdueCount > 0) tags.push(`已逾期 ${billSummary.overdueCount} 筆`);
      if (billSummary.dueTodayCount > 0) tags.push(`今日到期 ${billSummary.dueTodayCount} 筆`);
      if (billSummary.dueSoonCount > 0) tags.push(`${billLead} 天內到期 ${billSummary.dueSoonCount} 筆`);
      if (billSummary.pendingAmountCount > 0) tags.push(`待填金額 ${billSummary.pendingAmountCount} 筆`);
      const totalStr = formatUnpaidAmountShort(billSummary.unpaidTotals);
      const detail = [tags.join(' · '), totalStr ? `已知待繳 ${totalStr}` : ''].filter(Boolean).join('｜');
      billBtn.textContent = '';
      billBtn.className = `reminder-strip is-bills${hasUrgentBill ? ' is-urgent' : ''}`;
      billBtn.appendChild(
        createEl(
          'span',
          'reminder-strip-main tabular',
          `本月尚有 ${unpaidCount} 筆待繳支出${detail ? `（${detail}）` : ''}`
        )
      );
      billBtn.appendChild(createEl('span', 'reminder-strip-cta', '前往處理 →'));
      billBtn.hidden = false;
    } else {
      billBtn.hidden = true;
    }

    const depSummary = getExpiringDepositsSummary(state, todayStr, depLead);
    const urgentDepCount = depSummary.urgentItems.length;
    const hasOverdueDep = depSummary.maturedPendingCount > 0 || depSummary.dueTodayCount > 0;
    if (passDot) passDot.hidden = urgentDepCount === 0;

    if (urgentDepCount > 0) {
      const nearest = depSummary.urgentItems[0];
      const parts = [];
      if (depSummary.maturedPendingCount > 0) parts.push(`已到期未處理 ${depSummary.maturedPendingCount} 筆`);
      if (depSummary.dueTodayCount > 0) parts.push(`今日到期 ${depSummary.dueTodayCount} 筆`);
      if (depSummary.maturingSoonCount > 0) parts.push(`即將到期 ${depSummary.maturingSoonCount} 筆`);
      const nearestDesc = nearest
        ? `最近：${nearest.dep.institution}（${nearest.dep.endDate}，${nearest.label}，預計本息 ${formatMoney(nearest.metrics.maturityCents, nearest.dep.currency)}）`
        : '';
      depBtn.textContent = '';
      depBtn.className = `reminder-strip is-deposit${hasOverdueDep ? ' is-urgent' : ''}`;
      depBtn.appendChild(
        createEl(
          'span',
          'reminder-strip-main tabular',
          `定期存款提醒：${parts.join(' · ')}${nearestDesc ? `｜${nearestDesc}` : ''}`
        )
      );
      depBtn.appendChild(createEl('span', 'reminder-strip-cta', '查看定存 →'));
      depBtn.hidden = false;
    } else {
      depBtn.hidden = true;
    }

    center.hidden = billBtn.hidden && depBtn.hidden;
  }

  function renderCalendar() {
    const label = document.getElementById('calendar-month-label');
    const grid = document.getElementById('calendar-grid');
    const countEl = document.getElementById('calendar-month-count');
    label.textContent = formatMonthLabel(ui.calYear, ui.calMonth);

    const cells = getCalendarCells(ui.calYear, ui.calMonth);
    const visibleTx = getTransactionsInRange(state, cells[0].date, cells[cells.length - 1].date);

    const activity = {};
    const ensureAct = (dStr) => {
      if (!activity[dStr]) activity[dStr] = { income: 0, expense: 0, pending: 0, maturity: 0 };
      return activity[dStr];
    };
    for (const tx of visibleTx) {
      const act = ensureAct(tx.date);
      if (tx.isPendingAmount || (tx.isRecurring && tx.type === 'expense' && !tx.paid)) {
        act.pending += 1;
      }
      if (tx.type === 'income') act.income += 1;
      else act.expense += 1;
    }

    const rangeStart = cells[0].date;
    const rangeEnd = cells[cells.length - 1].date;
    for (const dep of state.passiveIncomes || []) {
      if (!dep.settled && dep.endDate >= rangeStart && dep.endDate <= rangeEnd) {
        ensureAct(dep.endDate).maturity += 1;
      }
    }

    const monthKey = `${ui.calYear}-${String(ui.calMonth + 1).padStart(2, '0')}`;
    const monthItems = visibleTx.filter((tx) => getMonthKey(tx.date) === monthKey);
    countEl.textContent = `本月 ${monthItems.length} 筆`;

    // Show non-current month unpaid banner only (current month is covered globally by #reminder-center)
    const isViewingCurrentMonth =
      ui.calYear === todayDateObj.getFullYear() && ui.calMonth === todayDateObj.getMonth();
    const monthUnpaid = monthItems.filter(
      (tx) => tx.isRecurring && tx.type === 'expense' && (tx.isPendingAmount || !tx.paid)
    );
    const banner = document.getElementById('daily-pending-banner');
    if (!isViewingCurrentMonth && monthUnpaid.length > 0) {
      banner.textContent = '';
      banner.appendChild(
        createEl('span', '', `${ui.calYear}年${ui.calMonth + 1}月尚有 ${monthUnpaid.length} 筆待繳／待填固定支出`)
      );
      banner.appendChild(createEl('span', '', '前往集中處理 →'));
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }

    grid.textContent = '';
    for (const cell of cells) {
      const btn = createEl('button', 'cal-day');
      btn.type = 'button';
      if (!cell.inCurrentMonth) btn.classList.add('is-outside');
      if (cell.date === todayStr) btn.classList.add('is-today');
      if (cell.date === ui.selectedDate) btn.classList.add('is-selected');

      const info = activity[cell.date];
      const ariaParts = [formatDateHeading(cell.date)];
      if (info) {
        if (info.income) ariaParts.push(`收入 ${info.income} 筆`);
        if (info.expense) ariaParts.push(`支出 ${info.expense} 筆`);
        if (info.pending) ariaParts.push(`待填／待繳 ${info.pending} 筆`);
        if (info.maturity) ariaParts.push(`定存到期 ${info.maturity} 筆`);
      } else {
        ariaParts.push('無紀錄');
      }
      btn.setAttribute('aria-label', ariaParts.join('，'));
      btn.title = ariaParts.join('，');
      btn.dataset.date = cell.date;

      btn.appendChild(createEl('span', 'cal-num', String(cell.day)));
      const dots = createEl('span', 'cal-dots');
      if (info && info.income > 0) dots.appendChild(createEl('i', 'dot dot-income'));
      if (info && info.expense > 0) dots.appendChild(createEl('i', 'dot dot-expense'));
      if (info && info.pending > 0) dots.appendChild(createEl('i', 'dot dot-pending'));
      if (info && info.maturity > 0) dots.appendChild(createEl('i', 'dot dot-maturity'));
      btn.appendChild(dots);

      btn.addEventListener('click', () => selectDate(cell.date, { syncFormDate: !ui.editingId && !ui.editingRuleId }));
      grid.appendChild(btn);
    }
  }

  function renderCategoryChips() {
    const container = document.getElementById('category-groups');
    container.textContent = '';
    const cats = getCategoriesForType(ui.formType);
    if (!cats.some((c) => c.id === ui.formCategoryId)) ui.formCategoryId = cats[0].id;

    const groups = new Map();
    for (const cat of cats) {
      const gName = cat.group || '其他';
      if (!groups.has(gName)) groups.set(gName, []);
      groups.get(gName).push(cat);
    }

    for (const [gName, items] of groups.entries()) {
      const groupWrap = createEl('div', 'cat-group');
      if (groups.size > 1 || gName === '自訂分類') {
        groupWrap.appendChild(createEl('p', 'cat-group-title', gName));
      }
      const chipsWrap = createEl('div', 'cat-chips');
      for (const cat of items) {
        const btn = createEl('button', `cat-chip${cat.id === ui.formCategoryId ? ' is-active' : ''}`, cat.name);
        btn.type = 'button';
        btn.dataset.catId = cat.id;
        btn.setAttribute('aria-pressed', String(cat.id === ui.formCategoryId));
        btn.addEventListener('click', () => {
          ui.formCategoryId = cat.id;
          renderCategoryChips();
        });
        chipsWrap.appendChild(btn);
      }
      groupWrap.appendChild(chipsWrap);
      container.appendChild(groupWrap);
    }
  }

  function renderFormState() {
    const formTitle = document.getElementById('form-title');
    const cancelEditBtn = document.getElementById('btn-cancel-edit');
    const submitBtn = document.getElementById('tx-submit');
    const typeExp = document.getElementById('type-expense');
    const typeInc = document.getElementById('type-income');

    const isEditingAny = Boolean(ui.editingId || ui.editingRuleId);
    if (ui.editingRuleId) {
      formTitle.textContent = '編輯固定收支';
      submitBtn.textContent = '更新固定設定';
    } else if (ui.editingId) {
      formTitle.textContent = '編輯記帳';
      submitBtn.textContent = '更新記帳';
    } else {
      formTitle.textContent = ui.recFreq !== 'none' ? '新增固定收支' : '新增記帳';
      submitBtn.textContent = ui.recFreq !== 'none' ? '儲存固定收支' : '儲存記帳';
    }
    cancelEditBtn.hidden = !isEditingAny;

    typeExp.className = `type-btn${ui.formType === 'expense' ? ' is-active-expense' : ''}`;
    typeExp.setAttribute('aria-pressed', String(ui.formType === 'expense'));
    typeInc.className = `type-btn${ui.formType === 'income' ? ' is-active-income' : ''}`;
    typeInc.setAttribute('aria-pressed', String(ui.formType === 'income'));

    document.querySelectorAll('.currency-pill').forEach((btn) => {
      const active = btn.dataset.currency === ui.formCurrency;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const moreSelect = document.getElementById('tx-currency-more');
    const isPrimary = CURRENCIES[ui.formCurrency] && CURRENCIES[ui.formCurrency].primary;
    moreSelect.value = isPrimary ? '' : ui.formCurrency;
    moreSelect.classList.toggle('is-active', !isPrimary);

    document.getElementById('amount-prefix').textContent = (CURRENCIES[ui.formCurrency] || CURRENCIES.HKD).symbol;

    const personLabel = document.getElementById('tx-person-label');
    if (personLabel) personLabel.textContent = ui.formType === 'expense' ? '對象（花在誰身上）' : '對象／成員';

    renderRecurrenceControls();
    renderCategoryChips();
    renderPersonChips();
  }

  function renderPersonChips() {
    const container = document.getElementById('person-chips');
    if (!container) return;
    container.textContent = '';
    const allChoices = [{ id: '', name: '不標記' }, ...getPeopleList()];
    if (ui.formPersonId && !allChoices.some((p) => p.id === ui.formPersonId)) {
      ui.formPersonId = '';
    }
    for (const p of allChoices) {
      const active = ui.formPersonId === p.id;
      const btn = createEl('button', `cat-chip${active ? ' is-active' : ''}`, p.name);
      btn.type = 'button';
      btn.dataset.personId = p.id;
      btn.setAttribute('aria-pressed', String(active));
      btn.addEventListener('click', () => {
        ui.formPersonId = p.id;
        renderPersonChips();
      });
      container.appendChild(btn);
    }
  }

  function updateAmountHint() {
    const hintEl = document.getElementById('amount-hkd-hint');
    if (ui.recFreq !== 'none' && ui.recVariableAmount) {
      hintEl.hidden = true;
      return;
    }
    const amountRaw = document.getElementById('tx-amount').value;
    if (ui.formCurrency === 'HKD' || !state.showHKDEquivalent) {
      hintEl.hidden = true;
      return;
    }
    const cents = parseAmountToCents(amountRaw);
    if (!cents) { hintEl.hidden = true; return; }
    const dateVal = document.getElementById('tx-date').value || todayStr;
    const editingTx = ui.editingId ? state.transactions.find((t) => t.id === ui.editingId) : null;
    const keepLocked = editingTx && editingTx.date === dateVal && editingTx.currency === ui.formCurrency && Number(editingTx.fxRateToHKD) > 0;
    const rate = keepLocked
      ? Number(editingTx.fxRateToHKD)
      : resolveFxRateForDate(ui.formCurrency, dateVal, state.fxRateHistory, state.ratesToHKD);
    const hasHist = Boolean(state.fxRateHistory && state.fxRateHistory[dateVal] && state.fxRateHistory[dateVal][ui.formCurrency] > 0);
    const label = keepLocked
      ? `沿用記帳匯率 ${rate}`
      : hasHist
      ? `鎖定 ${dateVal} 匯率 ${rate}`
      : `將鎖定 ${dateVal} 參考匯率 ${rate}`;
    hintEl.textContent = `${label}，折算 ≈ ${formatMoney(Math.round(cents * rate), 'HKD')}`;
    hintEl.hidden = false;
  }

  function populateCurrencyFilterSelect(selectEl, extraCurrencies) {
    const prev = selectEl.value;
    const baseOptions = [
      { value: 'ALL', label: '全部貨幣' },
      { value: 'HKD', label: 'HKD 港幣' },
      { value: 'CNY', label: 'CNY 人民幣' },
      { value: 'USD', label: 'USD 美元' },
    ];
    for (const c of extraCurrencies) {
      if (!CURRENCIES[c] || CURRENCIES[c].primary) continue;
      baseOptions.push({ value: c, label: `${c} ${CURRENCIES[c].name}` });
    }
    selectEl.textContent = '';
    for (const opt of baseOptions) {
      const o = createEl('option', '', opt.label);
      o.value = opt.value;
      selectEl.appendChild(o);
    }
    selectEl.value = baseOptions.some((o) => o.value === prev) ? prev : 'ALL';
  }

  function toggleBillPaid(ruleId, occDate) {
    const rule = state.recurringRules.find((r) => r.id === ruleId);
    if (!rule) return;
    if (!rule.occurrences || typeof rule.occurrences !== 'object') rule.occurrences = {};
    const existing = rule.occurrences[occDate];
    if (existing) {
      existing.paid = !existing.paid;
      existing.paidAt = existing.paid ? Date.now() : null;
      if (existing.currency !== 'HKD' && !(Number(existing.fxRateToHKD) > 0)) {
        existing.fxRateToHKD = resolveFxRateForDate(existing.currency, occDate, state.fxRateHistory, state.ratesToHKD);
      }
    } else {
      const fx = rule.currency !== 'HKD'
        ? resolveFxRateForDate(rule.currency, occDate, state.fxRateHistory, state.ratesToHKD)
        : null;
      rule.occurrences[occDate] = {
        amountCents: rule.amountCents,
        currency: rule.currency,
        ...(fx !== null ? { fxRateToHKD: fx } : {}),
        note: '',
        paid: true,
        paidAt: Date.now(),
      };
    }
    saveState();
    renderCurrentView();
    const isPaidNow = rule.occurrences[occDate].paid;
    showToast(
      rule.type === 'income'
        ? isPaidNow ? '已標記為已收' : '已改回待收'
        : isPaidNow ? '已標記為已繳' : '已改回待繳'
    );
  }

  function renderTransactionRow(tx, { showDateBadge = false } = {}) {
    const row = createEl('div', 'tx-row');
    row.dataset.txId = tx.id;

    const left = createEl('div', 'tx-left');
    left.appendChild(createEl('span', `tx-type-bar ${tx.type}`));

    const info = createEl('div', 'tx-info');
    const topLine = createEl('div', 'tx-top-line');
    topLine.appendChild(createEl('span', `tx-cat-badge ${tx.type}`, getCategoryName(tx.categoryId, tx.type)));
    const pName = getPersonName(tx.personId);
    if (pName) {
      topLine.appendChild(createEl('span', 'person-badge', pName));
    }
    if (tx.isRecurring) {
      const recBadge = createEl('span', 'rec-badge', '固定');
      recBadge.title = formatRecurrenceSummary(tx.recurrence, tx.startDate);
      topLine.appendChild(recBadge);
      if (tx.excludeFromTotals) {
        topLine.appendChild(createEl('span', 'tag-remind', '僅提醒'));
      }
      if (!tx.isPendingAmount && tx.amountCents === 0) {
        topLine.appendChild(createEl('span', 'tag-waived', '本期免繳'));
      }
    }
    if (showDateBadge) {
      const dateBtn = createEl('button', 'tx-date-link', tx.date);
      dateBtn.type = 'button';
      dateBtn.title = `跳往 ${tx.date} 當日明細`;
      dateBtn.addEventListener('click', () => {
        switchTab('daily');
        selectDate(tx.date, { syncFormDate: !ui.editingId && !ui.editingRuleId });
      });
      topLine.appendChild(dateBtn);
    }
    info.appendChild(topLine);

    const noteText = tx.note && tx.note.trim() ? tx.note.trim() : `${getCategoryName(tx.categoryId, tx.type)}紀錄`;
    info.appendChild(createEl('p', `tx-note-text${tx.note && tx.note.trim() ? '' : ' muted'}`, noteText));
    if (tx.isRecurring) {
      info.appendChild(createEl('p', 'rec-meta-text', formatRecurrenceSummary(tx.recurrence, tx.startDate)));
    }
    left.appendChild(info);

    const right = createEl('div', 'tx-right');
    const amountCol = createEl('div', 'tx-amount-col');

    if (tx.isPendingAmount) {
      amountCol.appendChild(createEl('div', 'tx-amount pending', '待填金額'));
      const subMeta = createEl('div', 'tx-sub-meta');
      subMeta.appendChild(createEl('span', 'curr-badge', tx.currency));
      subMeta.appendChild(createEl('span', '', '尚未入帳統計'));
      amountCol.appendChild(subMeta);
    } else {
      const signedCents = tx.type === 'income' ? tx.amountCents : -tx.amountCents;
      amountCol.appendChild(
        createEl('div', `tx-amount ${tx.type}`, formatMoney(signedCents, tx.currency, { signed: true }))
      );
      const subMeta = createEl('div', 'tx-sub-meta');
      subMeta.appendChild(createEl('span', 'curr-badge', tx.currency));
      if (tx.currency !== 'HKD' && state.showHKDEquivalent) {
        const rateInfo = getEffectiveTxFxRate(tx, state.ratesToHKD, state.fxRateHistory);
        const hkdCents = toTxHkdCents(tx, state.ratesToHKD, state.fxRateHistory);
        const rateSpan = createEl(
          'span',
          'fx-lock-tag tabular',
          `≈ ${formatMoney(hkdCents, 'HKD')}（${rateInfo.isLocked ? '當日匯率' : '參考匯率'} ${rateInfo.rate}）`
        );
        rateSpan.title = rateInfo.isLocked ? '此筆外幣帳目已鎖定記帳當日匯率，不受日後匯率更新影響' : '此筆舊紀錄未鎖定當日匯率，暫按目前參考匯率折算';
        subMeta.appendChild(rateSpan);
      }
      if (tx.isRecurring) {
        const statusBtn = createEl(
          'button',
          `bill-status-btn ${tx.paid ? 'is-paid' : 'is-unpaid'}`,
          tx.paid ? (tx.type === 'income' ? '✓ 已收' : '✓ 已繳') : (tx.type === 'income' ? '○ 待收' : '○ 待繳')
        );
        statusBtn.type = 'button';
        statusBtn.title = '點擊切換繳費／收款狀態';
        statusBtn.addEventListener('click', () => toggleBillPaid(tx.ruleId, tx.occurrenceDate));
        subMeta.appendChild(statusBtn);
      }
      amountCol.appendChild(subMeta);
    }

    const actions = createEl('div', 'tx-actions');
    if (tx.isRecurring) {
      if (tx.isPendingAmount) {
        const fillBtn = createEl('button', 'fill-bill-btn', '填寫金額');
        fillBtn.type = 'button';
        fillBtn.addEventListener('click', () => openFillBillModal(tx.ruleId, tx.occurrenceDate));
        actions.appendChild(fillBtn);
      } else if (tx.isVariableAmount) {
        const modBtn = createEl('button', 'row-btn', '改金額');
        modBtn.type = 'button';
        modBtn.addEventListener('click', () => openFillBillModal(tx.ruleId, tx.occurrenceDate));
        actions.appendChild(modBtn);
      }
      const editBtn = createEl('button', 'row-btn', '編輯');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => openRecEditModal(tx.ruleId, tx.occurrenceDate));
      const delBtn = createEl('button', 'row-btn danger', '刪除');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => openRecDeleteModal(tx.ruleId, tx.occurrenceDate));
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
    } else if (ui.confirmDeleteId === tx.id) {
      const confirmWrap = createEl('div', 'inline-confirm');
      const yesBtn = createEl('button', 'btn-danger', '確認刪除');
      yesBtn.type = 'button';
      yesBtn.addEventListener('click', () => deleteTransaction(tx.id));
      const noBtn = createEl('button', 'row-btn', '取消');
      noBtn.type = 'button';
      noBtn.addEventListener('click', () => { ui.confirmDeleteId = null; renderCurrentView(); });
      confirmWrap.appendChild(yesBtn);
      confirmWrap.appendChild(noBtn);
      actions.appendChild(confirmWrap);
    } else {
      const editBtn = createEl('button', 'row-btn', '編輯');
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => startEditTransaction(tx.id));
      const delBtn = createEl('button', 'row-btn danger', '刪除');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => { ui.confirmDeleteId = tx.id; renderCurrentView(); });
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
    }

    right.appendChild(amountCol);
    right.appendChild(actions);
    row.appendChild(left);
    row.appendChild(right);
    return row;
  }

  function buildForbesDeltaBadge(delta, { compact = false } = {}) {
    const dir = delta && delta.direction ? delta.direction : 'flat';
    const badge = createEl('div', `forbes-delta-badge is-${dir}${compact ? ' is-compact' : ''} tabular`);
    const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '━';
    const moneyText = formatMoney(delta ? delta.deltaHkdCents : 0, 'HKD', { signed: dir !== 'flat' });
    const pctText = delta && delta.deltaPct !== null && Number.isFinite(delta.deltaPct)
      ? (uiMaskAmounts ? ' (••••%)' : ` (${delta.deltaPct > 0 ? '+' : ''}${delta.deltaPct.toFixed(2)}%)`)
      : '';
    badge.appendChild(createEl('span', '', `${arrow} ${moneyText}${pctText}`));
    if (!compact) {
      let meta = '';
      if (dir === 'up') meta = `今日上升${delta.baselineDate ? ` · 較 ${delta.baselineDate}` : ' · 今日市場變動'}`;
      else if (dir === 'down') meta = `今日下跌${delta.baselineDate ? ` · 較 ${delta.baselineDate}` : ' · 今日市場變動'}`;
      else meta = delta && delta.source === 'baseline' ? '今日基準已建立，明日起自動追蹤跳動' : '今日持平';
      badge.appendChild(createEl('span', 'forbes-delta-meta', meta));
    } else if (dir !== 'flat') {
      badge.appendChild(createEl('span', 'forbes-delta-meta', dir === 'up' ? '今日上升' : '今日下跌'));
    }
    return badge;
  }

  function renderHomeOverviewStrip() {
    const nwBox = document.getElementById('home-networth-value');
    const cfBox = document.getElementById('home-cashflow-value');
    const nwBtn = document.getElementById('btn-toggle-home-networth');
    const cfBtn = document.getElementById('btn-toggle-home-cashflow');
    const cfTag = document.getElementById('home-cashflow-month-tag');
    const cfDot = document.getElementById('home-cashflow-dot');
    if (!nwBox || !cfBox) return;

    const ps = state.privacySettings || DEFAULT_PRIVACY_SETTINGS;
    const hideNw = isAmountsHidden() || Boolean(ps.hideHomeNetWorth);
    const hideCf = isAmountsHidden() || Boolean(ps.hideHomeCashflow);

    if (nwBtn) {
      nwBtn.textContent = hideNw ? '顯示' : '隱藏';
      nwBtn.setAttribute('aria-pressed', String(hideNw));
    }
    nwBox.textContent = '';
    if (hideNw) {
      const r = createEl('div', 'kpi-amount-row primary-row tabular');
      r.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
      r.appendChild(createEl('span', '', formatMaskedMoney('HKD')));
      nwBox.appendChild(r);
      nwBox.appendChild(createEl('div', 'kpi-hkd-ref', isAmountsHidden() ? '已開啟全局隱藏銀碼' : '已隱藏淨資產總值'));
    } else {
      const includeDeps = state.assetSettings ? state.assetSettings.includeActiveDeposits !== false : true;
      const agg = aggregateAssets(state.assets || [], state.passiveIncomes || [], state.ratesToHKD, { includeActiveDeposits: includeDeps });
      const delta = calculateNetWorthDailyDelta(agg.netWorthHkdCents, state.netWorthHistory, todayStr, agg.dailyMarketChangeHkdCents);
      const r = createEl('div', 'kpi-amount-row primary-row tabular');
      r.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
      r.appendChild(createEl('span', '', formatMoney(agg.netWorthHkdCents, 'HKD')));
      nwBox.appendChild(r);
      nwBox.appendChild(buildForbesDeltaBadge(delta, { compact: true }));
    }

    const cfYear = todayDateObj.getFullYear();
    const cfMonth = todayDateObj.getMonth();
    const cf = getMonthlyCashflowSummary(state, cfYear, cfMonth, { includeAssetIncome: true });
    if (cfDot) cfDot.className = `dot ${cf.netHkdCents < 0 ? 'dot-expense' : 'dot-income'}`;
    if (cfTag) {
      cfTag.textContent = cf.assetIncomeHkdCents > 0
        ? `${cfYear}年${cfMonth + 1}月 · 期內淨結餘（含資產收入）`
        : `${cfYear}年${cfMonth + 1}月 · 期內淨結餘`;
    }
    if (cfBtn) {
      cfBtn.textContent = hideCf ? '顯示' : '隱藏';
      cfBtn.setAttribute('aria-pressed', String(hideCf));
    }
    cfBox.textContent = '';
    if (hideCf) {
      const r = createEl('div', 'kpi-amount-row primary-row tabular');
      r.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
      r.appendChild(createEl('span', '', '••••••'));
      cfBox.appendChild(r);
      cfBox.appendChild(createEl('div', 'kpi-hkd-ref', isAmountsHidden() ? '已開啟全局隱藏銀碼' : '已隱藏本月現金流'));
    } else {
      renderKpiValues(cfBox, cf.netByCurrency, cf.netHkdCents, 'net', cf.isMultiCurrency);
      cfBox.appendChild(createEl('div', 'home-cf-subline tabular', `收入 ${formatMoney(cf.incomeHkdCents, 'HKD')}｜支出 ${formatMoney(cf.expenseHkdCents, 'HKD')}`));
      if (cf.assetIncomeHkdCents > 0) {
        const srcSet = [];
        if (cf.assetIncomeItems.some((i) => i.sourceType === 'property_income')) srcSet.push('租金');
        if (cf.assetIncomeItems.some((i) => i.sourceType === 'crypto_staking')) srcSet.push('質押');
        if (cf.assetIncomeItems.some((i) => i.sourceType === 'deposit_maturity')) srcSet.push('定存');
        cfBox.appendChild(createEl('div', 'home-cf-subline tabular', `含未同步資產收入 +${formatMoney(cf.assetIncomeHkdCents, 'HKD')}${srcSet.length > 0 ? `（${srcSet.join('／')}）` : ''}`));
      }
      if (cf.pendingCount > 0) {
        cfBox.appendChild(createEl('div', 'kpi-hkd-ref', `尚有 ${cf.pendingCount} 筆待填金額未計入`));
      }
    }
  }

  function renderDailyView() {
    renderHomeOverviewStrip();
    document.getElementById('selected-date-heading').textContent = formatDateHeading(ui.selectedDate);
    document.getElementById('input-date-jump').value = ui.selectedDate;

    const matBanner = document.getElementById('daily-maturity-banner');
    if (matBanner) {
      const maturingToday = (state.passiveIncomes || []).filter(
        (d) => !d.settled && d.endDate === ui.selectedDate
      );
      if (maturingToday.length > 0) {
        const desc = maturingToday
          .map((d) => {
            const m = calculateDepositMetrics(d, todayStr);
            if (!m.valid) return d.institution;
            return `${d.institution}（利息 ${formatMoney(m.interestCents, d.currency)}，本息 ${formatMoney(m.maturityCents, d.currency)}）`;
          })
          .join('、');
        matBanner.textContent = '';
        matBanner.appendChild(createEl('span', 'tabular', `當日定存到期：${desc}`));
        matBanner.appendChild(createEl('span', '', '前往被動收入處理 →'));
        matBanner.hidden = false;
      } else {
        matBanner.hidden = true;
      }
    }

    const dayTxAll = getTransactionsInRange(state, ui.selectedDate, ui.selectedDate).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    const dayAgg = aggregateByCurrency(dayTxAll, state.ratesToHKD, state.fxRateHistory);
    renderKpiValues(document.getElementById('daily-income-totals'), dayAgg.incomeByCurrency, dayAgg.incomeHkdCents, 'income', dayAgg.isMultiCurrency);
    renderKpiValues(document.getElementById('daily-expense-totals'), dayAgg.expenseByCurrency, dayAgg.expenseHkdCents, 'expense', dayAgg.isMultiCurrency);
    renderKpiValues(document.getElementById('daily-net-totals'), dayAgg.netByCurrency, dayAgg.netHkdCents, 'net', dayAgg.isMultiCurrency);

    populateCurrencyFilterSelect(document.getElementById('daily-filter-currency'), dayAgg.activeCurrencies);
    const dailyPersonSel = document.getElementById('daily-filter-person');
    populatePersonFilterSelect(dailyPersonSel);
    ui.dailyFilterPerson = dailyPersonSel.value;

    const filtered = dayTxAll.filter((tx) => {
      if (ui.dailyFilterType !== 'all' && tx.type !== ui.dailyFilterType) return false;
      if (ui.dailyFilterCurrency !== 'ALL' && tx.currency !== ui.dailyFilterCurrency) return false;
      if (!matchesPersonFilter(tx.personId, ui.dailyFilterPerson)) return false;
      return true;
    });

    document.getElementById('daily-count-badge').textContent = `${filtered.length} 筆`;
    document.querySelectorAll('[data-daily-type]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dailyType === ui.dailyFilterType);
    });

    const listEl = document.getElementById('daily-tx-list');
    listEl.textContent = '';

    if (filtered.length === 0) {
      const empty = createEl('div', 'empty-state');
      const hasAnyOnDay = dayTxAll.length > 0;
      empty.appendChild(createEl('p', 'empty-state-title', hasAnyOnDay ? '沒有符合篩選條件的紀錄' : `${ui.selectedDate} 暫無收支紀錄`));
      empty.appendChild(
        createEl(
          'p',
          'empty-state-desc',
          hasAnyOnDay
            ? '試試切換類型或貨幣篩選條件。'
            : '你可以在表單新增當日單次／固定收支，或在「固定收支」分頁一鍵匯入 4 張信用卡排程。'
        )
      );
      if (!hasAnyOnDay && state.transactions.length === 0 && state.recurringRules.length === 0 && (state.passiveIncomes || []).length === 0) {
        const actions = createEl('div', 'empty-state-actions');
        const demoBtn = createEl('button', 'btn-secondary compact', '載入示範資料');
        demoBtn.type = 'button';
        demoBtn.addEventListener('click', handleDemoRequest);
        actions.appendChild(demoBtn);
        empty.appendChild(actions);
      }
      listEl.appendChild(empty);
      return;
    }

    for (const tx of filtered) listEl.appendChild(renderTransactionRow(tx));
  }

  function renderCategoryBreakdown(containerId, noteId, txs, type, extraAssetItems = []) {
    const container = document.getElementById(containerId);
    const noteEl = document.getElementById(noteId);
    container.textContent = '';

    const filtered = txs.filter((tx) => tx.type === type && !isExcludedFromTotals(tx));
    const extras = type === 'income' && Array.isArray(extraAssetItems) ? extraAssetItems : [];
    if (filtered.length === 0 && extras.length === 0) {
      noteEl.textContent = '無紀錄';
      container.appendChild(createEl('p', 'subtle-note', type === 'expense' ? '期內暫無已確定支出紀錄。' : '期內暫無已確定收入紀錄。'));
      return;
    }

    const currenciesUsed = Array.from(new Set([...filtered.map((t) => t.currency), ...extras.map((e) => e.currency)]));
    const singleCurrency = currenciesUsed.length === 1 ? currenciesUsed[0] : null;
    noteEl.textContent = singleCurrency ? `以 ${singleCurrency} 計算` : '折算港幣參考';

    const byCat = new Map();
    let total = 0;

    for (const tx of filtered) {
      const val = singleCurrency ? tx.amountCents : toTxHkdCents(tx, state.ratesToHKD, state.fxRateHistory);
      total += val;
      const entry = byCat.get(tx.categoryId) || { id: tx.categoryId, label: getCategoryName(tx.categoryId, type), count: 0, total: 0 };
      entry.count += 1;
      entry.total += val;
      byCat.set(tx.categoryId, entry);
    }

    for (const ai of extras) {
      const val = singleCurrency ? ai.amountCents : ai.hkdCents;
      total += val;
      const catKey = ai.sourceType === 'property_income' ? 'asset_rent' : ai.sourceType === 'crypto_staking' ? 'asset_staking' : 'asset_deposit';
      const catLabel = ai.sourceType === 'property_income'
        ? '房產租金收入（未同步資產）'
        : ai.sourceType === 'crypto_staking'
        ? '加密貨幣質押月息（預估）'
        : '本月到期定存利息（未結算）';
      const entry = byCat.get(catKey) || { id: catKey, label: catLabel, count: 0, total: 0 };
      entry.count += 1;
      entry.total += val;
      byCat.set(catKey, entry);
    }

    const displayCurr = singleCurrency || 'HKD';
    for (const item of Array.from(byCat.values()).sort((a, b) => b.total - a.total)) {
      const pct = total > 0 ? Math.round((item.total / total) * 1000) / 10 : 0;
      const wrap = createEl('div', 'breakdown-item');
      const head = createEl('div', 'breakdown-item-head');
      const catSpan = createEl('span', 'breakdown-cat', item.label);
      catSpan.appendChild(createEl('span', 'breakdown-count tabular', `${item.count} 筆`));
      const valSpan = createEl('span', 'breakdown-value tabular', formatMoney(item.total, displayCurr));
      valSpan.appendChild(createEl('span', 'breakdown-pct', `${pct.toFixed(1)}%`));
      head.appendChild(catSpan);
      head.appendChild(valSpan);
      const track = createEl('div', 'bar-track');
      const fill = createEl('div', `bar-fill ${type}`);
      fill.style.width = `${Math.max(2, pct)}%`;
      track.appendChild(fill);
      wrap.appendChild(head);
      wrap.appendChild(track);
      container.appendChild(wrap);
    }
  }

  function populateSearchCategoryOptions() {
    const sel = document.getElementById('search-category');
    const prev = ui.searchCategory;
    sel.textContent = '';
    const allOpt = createEl('option', '', '全部分類');
    allOpt.value = 'ALL';
    sel.appendChild(allOpt);
    const addGroup = (label, cats) => {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const c of cats) {
        const o = createEl('option', '', c.name);
        o.value = c.id;
        og.appendChild(o);
      }
      sel.appendChild(og);
    };
    addGroup('收入分類', getCategoriesForType('income'));
    addGroup('支出分類', getCategoriesForType('expense'));
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : 'ALL';
    ui.searchCategory = sel.value;
  }

  function renderSummaryView() {
    document.getElementById('scope-month').classList.toggle('is-active', ui.summaryScope === 'month');
    document.getElementById('scope-all').classList.toggle('is-active', ui.summaryScope === 'all');
    document.getElementById('summary-month-stepper').hidden = ui.summaryScope !== 'month';
    document.getElementById('summary-month-label').textContent = formatMonthLabel(ui.summaryYear, ui.summaryMonth);
    document.getElementById('toggle-hkd-ref').checked = state.showHKDEquivalent;
    const includeAssetChk = document.getElementById('toggle-summary-include-asset-income');
    const includeAssetIncome = state.summaryIncludeAssetIncome !== false;
    if (includeAssetChk) {
      includeAssetChk.checked = includeAssetIncome;
      includeAssetChk.disabled = ui.summaryScope !== 'month';
    }

    const noteBanner = document.getElementById('summary-all-rec-note');
    let scopedTx = [];
    const notes = [];
    let agg = null;
    let extraAssetIncomeItems = [];

    if (ui.summaryScope === 'month') {
      const mStart = formatLocalDate(new Date(ui.summaryYear, ui.summaryMonth, 1));
      const mEnd = formatLocalDate(new Date(ui.summaryYear, ui.summaryMonth, daysInMonth(ui.summaryYear, ui.summaryMonth)));
      scopedTx = getTransactionsInRange(state, mStart, mEnd);
      const mCf = getMonthlyCashflowSummary(state, ui.summaryYear, ui.summaryMonth, { includeAssetIncome });
      agg = mCf;
      extraAssetIncomeItems = mCf.assetIncomeItems || [];
      if (extraAssetIncomeItems.length > 0) {
        const previewLabels = extraAssetIncomeItems.slice(0, 3).map((i) => i.label).join('、');
        const more = extraAssetIncomeItems.length > 3 ? ` 等 ${extraAssetIncomeItems.length} 項` : '';
        notes.push(`本月已自動計入未同步資產收入 +${formatMoney(mCf.assetIncomeHkdCents, 'HKD')}（${previewLabels}${more}）；已同步至固定收支的項目不會重複計算。`);
      }
    } else {
      const scopeRes = getAllScopeBounds(state, ui.selectedDate > todayStr ? ui.selectedDate : todayStr, ui.searchStart, ui.searchEnd);
      scopedTx = scopeRes.items;
      agg = aggregateByCurrency(scopedTx, state.ratesToHKD, state.fxRateHistory);
      if (scopeRes.hasNever && !ui.searchEnd) {
        notes.push(`無結束日期的固定項目已展開至 ${scopeRes.defaultEnd}；切換「按月檢視」可瀏覽任意未來月份。`);
      }
    }

    if (agg.pendingCount > 0) {
      notes.push(`期內尚有 ${agg.pendingCount} 筆「待填金額」的浮動帳單未計入總計。`);
    }
    if (notes.length > 0) {
      noteBanner.textContent = `註：${notes.join(' ')}`;
      noteBanner.hidden = false;
    } else {
      noteBanner.hidden = true;
    }

    renderKpiValues(document.getElementById('summary-income-totals'), agg.incomeByCurrency, agg.incomeHkdCents, 'income', agg.isMultiCurrency);
    renderKpiValues(document.getElementById('summary-expense-totals'), agg.expenseByCurrency, agg.expenseHkdCents, 'expense', agg.isMultiCurrency);
    renderKpiValues(document.getElementById('summary-net-totals'), agg.netByCurrency, agg.netHkdCents, 'net', agg.isMultiCurrency);
    renderCategoryBreakdown('expense-breakdown-list', 'expense-breakdown-note', scopedTx, 'expense');
    renderCategoryBreakdown('income-breakdown-list', 'income-breakdown-note', scopedTx, 'income', extraAssetIncomeItems);
    renderPersonBreakdown(scopedTx);

    populateSearchCategoryOptions();
    populateCurrencyFilterSelect(document.getElementById('search-currency'), agg.activeCurrencies);
    const searchPersonSel = document.getElementById('search-person');
    populatePersonFilterSelect(searchPersonSel);
    ui.searchPerson = searchPersonSel.value;

    const q = ui.searchQuery.trim().toLowerCase();
    const filtered = scopedTx
      .filter((tx) => {
        if (ui.searchType !== 'all' && tx.type !== ui.searchType) return false;
        if (ui.searchCategory !== 'ALL' && tx.categoryId !== ui.searchCategory) return false;
        if (!matchesPersonFilter(tx.personId, ui.searchPerson)) return false;
        if (ui.searchCurrency !== 'ALL' && tx.currency !== ui.searchCurrency) return false;
        if (ui.searchStart && tx.date < ui.searchStart) return false;
        if (ui.searchEnd && tx.date > ui.searchEnd) return false;
        if (q) {
          const catName = getCategoryName(tx.categoryId, tx.type).toLowerCase();
          const pName = getPersonName(tx.personId).toLowerCase();
          const note = (tx.note || '').toLowerCase();
          if (!catName.includes(q) && !pName.includes(q) && !note.includes(q) && !tx.date.includes(q) && !tx.currency.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : b.date.localeCompare(a.date)));

    document.getElementById('summary-count-badge').textContent = `${filtered.length} 筆`;
    const listEl = document.getElementById('summary-tx-list');
    listEl.textContent = '';

    if (filtered.length === 0) {
      const empty = createEl('div', 'empty-state');
      empty.appendChild(createEl('p', 'empty-state-title', '沒有符合條件的帳目'));
      empty.appendChild(createEl('p', 'empty-state-desc', '可調整搜尋關鍵字、日期範圍或切換統計月份。'));
      listEl.appendChild(empty);
      return;
    }

    for (const tx of filtered) listEl.appendChild(renderTransactionRow(tx, { showDateBadge: true }));
  }

  function renderPersonBreakdown(txs) {
    const container = document.getElementById('person-breakdown-list');
    const noteEl = document.getElementById('person-breakdown-note');
    if (!container || !noteEl) return;
    container.textContent = '';

    const filtered = txs.filter((tx) => tx.type === 'expense' && !isExcludedFromTotals(tx));
    if (filtered.length === 0) {
      noteEl.textContent = '無紀錄';
      container.appendChild(createEl('p', 'subtle-note', '期內暫無已確定支出紀錄。'));
      return;
    }

    const currenciesUsed = Array.from(new Set(filtered.map((t) => t.currency)));
    const singleCurrency = currenciesUsed.length === 1 ? currenciesUsed[0] : null;
    noteEl.textContent = singleCurrency ? `以 ${singleCurrency} 計算` : '折算港幣參考';

    const byPerson = new Map();
    let total = 0;

    for (const tx of filtered) {
      const val = singleCurrency ? tx.amountCents : toTxHkdCents(tx, state.ratesToHKD, state.fxRateHistory);
      total += val;
      const key = tx.personId && getPersonName(tx.personId) ? tx.personId : '__none__';
      const entry = byPerson.get(key) || { key, label: key === '__none__' ? '未標記' : getPersonName(key), count: 0, total: 0 };
      entry.count += 1;
      entry.total += val;
      byPerson.set(key, entry);
    }

    const displayCurr = singleCurrency || 'HKD';
    for (const item of Array.from(byPerson.values()).sort((a, b) => b.total - a.total)) {
      const pct = total > 0 ? Math.round((item.total / total) * 1000) / 10 : 0;
      const wrap = createEl('div', 'breakdown-item');
      const head = createEl('div', 'breakdown-item-head');
      const pSpan = createEl('span', 'breakdown-cat', item.label);
      pSpan.appendChild(createEl('span', 'breakdown-count tabular', `${item.count} 筆`));
      const valSpan = createEl('span', 'breakdown-value tabular', formatMoney(item.total, displayCurr));
      valSpan.appendChild(createEl('span', 'breakdown-pct', `${pct.toFixed(1)}%`));
      head.appendChild(pSpan);
      head.appendChild(valSpan);
      const track = createEl('div', 'bar-track');
      const fill = createEl('div', 'bar-fill person');
      fill.style.width = `${Math.max(2, pct)}%`;
      track.appendChild(fill);
      wrap.appendChild(head);
      wrap.appendChild(track);
      container.appendChild(wrap);
    }
  }

  function getUrgencyPillMeta(tx) {
    if (tx.isPaid) return { cls: 'is-paid', text: '已繳' };
    if (tx.urgency === 'overdue') return { cls: 'is-overdue', text: `已逾期 ${Math.abs(tx.daysUntilDue)} 天` };
    if (tx.urgency === 'due_today') return { cls: 'is-due-today', text: '今日到期' };
    if (tx.urgency === 'due_soon') return { cls: 'is-due-soon', text: `${tx.daysUntilDue} 天後到期` };
    return { cls: 'is-upcoming', text: `${tx.daysUntilDue} 天後` };
  }

  function renderMonthlyBillsChecklist() {
    document.getElementById('monthly-bills-month-label').textContent = formatMonthLabel(ui.billsYear, ui.billsMonth);
    const billLead = state.reminderSettings ? state.reminderSettings.billLeadDays : DEFAULT_REMINDER_SETTINGS.billLeadDays;
    const leadSel = document.getElementById('bill-reminder-days');
    if (leadSel) leadSel.value = String(billLead);

    document.querySelectorAll('[data-bills-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.billsFilter === ui.billsFilter);
    });

    const summary = getMonthlyBillReminderSummary(state, ui.billsYear, ui.billsMonth, todayStr, billLead);
    const allItems = summary.allBills;
    const unpaidNum = summary.unpaidBills.length;

    document.getElementById('monthly-bills-count').textContent =
      allItems.length === 0 ? '0 筆' : unpaidNum > 0 ? `待繳 ${unpaidNum} / ${allItems.length}` : `已全部繳清 (${allItems.length})`;

    const summaryBar = document.getElementById('monthly-bills-summary');
    if (summaryBar) {
      if (allItems.length > 0) {
        summaryBar.textContent = '';
        const counts = createEl('div', 'bills-summary-counts');
        counts.appendChild(createEl('span', '', `待繳 ${unpaidNum} 筆`));
        if (summary.overdueCount > 0) counts.appendChild(createEl('span', 'urgency-pill is-overdue', `已逾期 ${summary.overdueCount}`));
        if (summary.dueTodayCount > 0) counts.appendChild(createEl('span', 'urgency-pill is-due-today', `今日到期 ${summary.dueTodayCount}`));
        if (summary.dueSoonCount > 0) counts.appendChild(createEl('span', 'urgency-pill is-due-soon', `即將到期 ${summary.dueSoonCount}`));
        if (summary.pendingAmountCount > 0) counts.appendChild(createEl('span', 'tag-remind', `待填金額 ${summary.pendingAmountCount}`));
        counts.appendChild(createEl('span', '', `已繳 ${summary.paidBills.length} 筆`));
        summaryBar.appendChild(counts);
        const totalTxt = formatUnpaidAmountShort(summary.unpaidTotals);
        if (totalTxt) {
          summaryBar.appendChild(createEl('span', 'bills-summary-total', `已知待繳合計：${totalTxt}`));
        }
        summaryBar.hidden = false;
      } else {
        summaryBar.hidden = true;
      }
    }

    const items =
      ui.billsFilter === 'unpaid'
        ? summary.unpaidBills
        : ui.billsFilter === 'paid'
        ? summary.paidBills
        : allItems;

    const listEl = document.getElementById('monthly-bills-list');
    listEl.textContent = '';

    if (items.length === 0) {
      const msg =
        allItems.length === 0
          ? '本月沒有任何固定支出或浮動帳單。你可按上方「+ 新增每月待繳支出」或「+ 匯入 4 張信用卡」快速建立排程。'
          : ui.billsFilter === 'unpaid'
          ? '本月所有固定支出皆已繳清！'
          : '本月暫無已繳紀錄。';
      const empty = createEl('p', 'subtle-note', msg);
      empty.style.padding = '12px 0 4px';
      listEl.appendChild(empty);
      return;
    }

    for (const tx of items) {
      const row = createEl('div', 'bill-check-row');
      const left = createEl('div', 'bill-check-left');

      const dateBtn = createEl('button', 'bill-check-date', tx.date);
      dateBtn.type = 'button';
      dateBtn.title = `跳往 ${tx.date} 當日明細`;
      dateBtn.addEventListener('click', () => {
        switchTab('daily');
        selectDate(tx.date, { syncFormDate: !ui.editingId && !ui.editingRuleId });
      });
      left.appendChild(dateBtn);

      const uMeta = getUrgencyPillMeta(tx);
      left.appendChild(createEl('span', `urgency-pill ${uMeta.cls}`, uMeta.text));

      left.appendChild(createEl('span', `tx-cat-badge ${tx.type}`, getCategoryName(tx.categoryId, tx.type)));
      const bpName = getPersonName(tx.personId);
      if (bpName) left.appendChild(createEl('span', 'person-badge', bpName));
      left.appendChild(createEl('span', 'bill-check-name', tx.note || getCategoryName(tx.categoryId, tx.type)));
      if (tx.excludeFromTotals) left.appendChild(createEl('span', 'tag-remind', '僅提醒'));
      if (!tx.isPendingAmount && tx.amountCents === 0) left.appendChild(createEl('span', 'tag-waived', '本期免繳'));

      const right = createEl('div', 'bill-check-right');
      if (tx.isPendingAmount) {
        right.appendChild(createEl('span', 'tx-amount pending tabular', '待填金額'));
        const fillBtn = createEl('button', 'fill-bill-btn', '填寫金額');
        fillBtn.type = 'button';
        fillBtn.addEventListener('click', () => openFillBillModal(tx.ruleId, tx.occurrenceDate));
        right.appendChild(fillBtn);
      } else {
        right.appendChild(createEl('span', `tx-amount ${tx.type} tabular`, formatMoney(tx.amountCents, tx.currency)));
        const stBtn = createEl(
          'button',
          `bill-status-btn ${tx.paid ? 'is-paid' : 'is-unpaid'}`,
          tx.paid ? '✓ 已繳' : '○ 待繳'
        );
        stBtn.type = 'button';
        stBtn.addEventListener('click', () => toggleBillPaid(tx.ruleId, tx.occurrenceDate));
        right.appendChild(stBtn);

        const modBtn = createEl('button', 'row-btn', '改金額');
        modBtn.type = 'button';
        modBtn.addEventListener('click', () => openFillBillModal(tx.ruleId, tx.occurrenceDate));
        right.appendChild(modBtn);
      }

      row.appendChild(left);
      row.appendChild(right);
      listEl.appendChild(row);
    }
  }

  function renderRecurringView() {
    renderMonthlyBillsChecklist();

    let activeCount = 0;
    let upcomingCount = 0;
    let endedCount = 0;

    const enriched = state.recurringRules.map((rule) => {
      const st = getRuleStatus(rule, todayStr);
      if (st.status === 'active') activeCount += 1;
      else if (st.status === 'upcoming') upcomingCount += 1;
      else endedCount += 1;
      return { rule, ...st };
    });

    document.getElementById('rec-stats-active').textContent = `進行中 ${activeCount}`;
    document.getElementById('rec-stats-upcoming').textContent = `尚未開始 ${upcomingCount}`;
    document.getElementById('rec-stats-ended').textContent = `已結束 ${endedCount}`;

    document.querySelectorAll('[data-rec-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.recFilter === ui.recFilterType);
    });

    const filtered = enriched
      .filter((item) => ui.recFilterType === 'all' || item.rule.type === ui.recFilterType)
      .sort((a, b) => {
        const rank = { active: 0, upcoming: 1, ended: 2 };
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return (b.rule.createdAt || 0) - (a.rule.createdAt || 0);
      });

    const listEl = document.getElementById('recurring-rules-list');
    listEl.textContent = '';

    if (filtered.length === 0) {
      const empty = createEl('div', 'empty-state');
      empty.style.borderTop = '0';
      empty.appendChild(createEl('p', 'empty-state-title', state.recurringRules.length > 0 ? '沒有符合篩選條件的固定項目' : '暫未設定任何固定收入或開支'));
      empty.appendChild(createEl('p', 'empty-state-desc', '可按「+ 匯入 4 張信用卡」建立到期還款提醒，或新增薪金、租金、水電煤等固定項目。'));
      const actions = createEl('div', 'empty-state-actions');
      const cardBtn = createEl('button', 'btn-secondary compact', '+ 匯入 4 張信用卡');
      cardBtn.type = 'button';
      cardBtn.addEventListener('click', () => openModal('modal-card-preset'));
      actions.appendChild(cardBtn);
      const addBtn = createEl('button', 'btn-primary compact-btn', '+ 新增固定收支');
      addBtn.type = 'button';
      addBtn.addEventListener('click', openNewRecurringForm);
      actions.appendChild(addBtn);
      empty.appendChild(actions);
      listEl.appendChild(empty);
      return;
    }

    for (const { rule, status, label, nextDate } of filtered) {
      const card = createEl('article', `rec-rule-card${status === 'ended' ? ' is-ended' : ''}`);
      const main = createEl('div', 'rec-rule-main');
      const titleLine = createEl('div', 'rec-rule-title-line');
      titleLine.appendChild(createEl('span', `tx-cat-badge ${rule.type}`, getCategoryName(rule.categoryId, rule.type)));
      const rpName = getPersonName(rule.personId);
      if (rpName) titleLine.appendChild(createEl('span', 'person-badge', rpName));
      titleLine.appendChild(createEl('span', `status-pill is-${status}`, label));
      if (rule.isVariableAmount) titleLine.appendChild(createEl('span', 'rec-badge', '浮動金額'));
      if (rule.excludeFromTotals) titleLine.appendChild(createEl('span', 'tag-remind', '僅提醒'));
      if (rule.excludedDates && rule.excludedDates.length > 0) {
        titleLine.appendChild(createEl('span', 'subtle-note tabular', `已跳過 ${rule.excludedDates.length} 天`));
      }
      main.appendChild(titleLine);

      main.appendChild(createEl('h3', 'rec-rule-note', (rule.note && rule.note.trim()) || getCategoryName(rule.categoryId, rule.type)));
      main.appendChild(createEl('p', 'rec-rule-schedule', formatRecurrenceRuleShort(rule.recurrence, rule.startDate)));
      main.appendChild(createEl('p', 'rec-rule-dates', `開始：${rule.startDate}｜結束：${formatEndConditionText(rule.recurrence)}${nextDate ? `｜下一次：${nextDate}` : '｜無後續排程'}`));

      const side = createEl('div', 'rec-rule-side');
      const amountCol = createEl('div', 'tx-amount-col');
      if (rule.isVariableAmount) {
        amountCol.appendChild(createEl('div', 'tx-amount pending', '浮動金額（待填）'));
        const subMeta = createEl('div', 'tx-sub-meta');
        subMeta.appendChild(createEl('span', 'curr-badge', rule.currency));
        amountCol.appendChild(subMeta);
      } else {
        const signed = rule.type === 'income' ? rule.amountCents : -rule.amountCents;
        amountCol.appendChild(createEl('div', `tx-amount ${rule.type}`, formatMoney(signed, rule.currency, { signed: true })));
        const subMeta = createEl('div', 'tx-sub-meta');
        subMeta.appendChild(createEl('span', 'curr-badge', rule.currency));
        if (rule.currency !== 'HKD' && state.showHKDEquivalent) {
          subMeta.appendChild(createEl('span', '', `≈ ${formatMoney(toHkdCents(rule.amountCents, rule.currency, state.ratesToHKD), 'HKD')}`));
        }
        amountCol.appendChild(subMeta);
      }

      const actions = createEl('div', 'rec-rule-actions');
      if (ui.confirmDeleteRuleId === rule.id) {
        const yesBtn = createEl('button', 'btn-danger', '確認刪除');
        yesBtn.type = 'button';
        yesBtn.addEventListener('click', () => { ui.confirmDeleteRuleId = null; deleteRecurringRule(rule.id); });
        const noBtn = createEl('button', 'row-btn', '取消');
        noBtn.type = 'button';
        noBtn.addEventListener('click', () => { ui.confirmDeleteRuleId = null; renderRecurringView(); });
        actions.appendChild(yesBtn);
        actions.appendChild(noBtn);
      } else {
        const editBtn = createEl('button', 'row-btn', '編輯設定');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => startEditRecurringRule(rule.id));
        const jumpBtn = createEl('button', 'row-btn', '跳往檢視');
        jumpBtn.type = 'button';
        jumpBtn.addEventListener('click', () => {
          switchTab('daily');
          selectDate(nextDate || rule.startDate, { syncFormDate: !ui.editingId && !ui.editingRuleId });
        });
        actions.appendChild(editBtn);
        actions.appendChild(jumpBtn);
        if (status !== 'ended' && rule.startDate <= todayStr) {
          const endTodayBtn = createEl('button', 'row-btn', '設為今日結束');
          endTodayBtn.type = 'button';
          endTodayBtn.addEventListener('click', () => {
            rule.recurrence.endType = 'until_date';
            rule.recurrence.endDate = todayStr;
            rule.recurrence.maxCount = null;
            saveState();
            renderCurrentView();
            showToast('已將結束日期設為今日');
          });
          actions.appendChild(endTodayBtn);
        }
        const delBtn = createEl('button', 'row-btn danger', '刪除');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => { ui.confirmDeleteRuleId = rule.id; renderRecurringView(); });
        actions.appendChild(delBtn);
      }

      side.appendChild(amountCol);
      side.appendChild(actions);
      card.appendChild(main);
      card.appendChild(side);
      listEl.appendChild(card);
    }
  }

  // =========================================================
  // Passive Income / Time Deposits View & Actions
  // =========================================================

  function populatePassivePersonSelect() {
    const sel = document.getElementById('passive-person');
    if (!sel) return;
    const prev = sel.value;
    sel.textContent = '';
    const noneOpt = createEl('option', '', '不標記');
    noneOpt.value = '';
    sel.appendChild(noneOpt);
    for (const p of getPeopleList()) {
      const o = createEl('option', '', p.name);
      o.value = p.id;
      sel.appendChild(o);
    }
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : '';
  }

  function renderPassiveCalcPreview() {
    const daysEl = document.getElementById('calc-days');
    const formulaEl = document.getElementById('calc-formula');
    const intEl = document.getElementById('calc-interest');
    const matEl = document.getElementById('calc-maturity');
    const hkdEl = document.getElementById('calc-hkd-hint');
    if (!daysEl || !formulaEl || !intEl || !matEl || !hkdEl) return;

    const startDate = document.getElementById('passive-start-date').value;
    const endDate = document.getElementById('passive-end-date').value;
    const currency = document.getElementById('passive-currency').value || 'HKD';
    const principalCents = parseAmountToCents(document.getElementById('passive-principal').value);
    const rate = parseRatePercent(document.getElementById('passive-rate').value);
    const basis = Number(document.getElementById('passive-day-basis').value) === 360 ? 360 : 365;

    const days = parseLocalDate(startDate) && parseLocalDate(endDate) ? diffCalendarDays(endDate, startDate) : 0;
    daysEl.textContent = days > 0 ? `${days} 天` : '請確認日期';

    if (!principalCents || rate === null || days <= 0) {
      formulaEl.textContent = `本金 × 利率 × 天數 ÷ ${basis}`;
      intEl.textContent = '—';
      matEl.textContent = '—';
      hkdEl.hidden = true;
      return;
    }

    const metrics = calculateDepositMetrics({
      startDate,
      endDate,
      principalCents,
      annualRatePercent: rate,
      dayCountBasis: basis,
    });
    formulaEl.textContent = `${rate}% × ${days} ÷ ${basis}`;
    intEl.textContent = formatMoney(metrics.interestCents, currency);
    matEl.textContent = formatMoney(metrics.maturityCents, currency);

    if (currency !== 'HKD' && state.showHKDEquivalent) {
      hkdEl.textContent = `按參考匯率折算：利息 ≈ ${formatMoney(toHkdCents(metrics.interestCents, currency, state.ratesToHKD), 'HKD')}｜到期本息 ≈ ${formatMoney(toHkdCents(metrics.maturityCents, currency, state.ratesToHKD), 'HKD')}`;
      hkdEl.hidden = false;
    } else {
      hkdEl.hidden = true;
    }
  }

  function openNewPassiveForm(prefill = null) {
    ui.editingPassiveId = null;
    ui.passiveFormOpen = true;
    const panel = document.getElementById('passive-form-panel');
    document.getElementById('passive-form-title').textContent = prefill ? '續期新定期存款' : '新增定期存款 / 被動收入';
    document.getElementById('passive-submit').textContent = '儲存定存紀錄';
    document.getElementById('passive-form-error').hidden = true;
    populatePassivePersonSelect();

    const defaultLead = state.reminderSettings ? state.reminderSettings.depositLeadDays : DEFAULT_REMINDER_SETTINGS.depositLeadDays;
    document.getElementById('passive-institution').value = prefill ? prefill.institution : '';
    document.getElementById('passive-type').value = prefill ? prefill.passiveType : 'time_deposit';
    document.getElementById('passive-person').value = prefill ? (prefill.personId || '') : '';
    const startVal = prefill ? prefill.startDate : todayStr;
    document.getElementById('passive-start-date').value = startVal;
    document.getElementById('passive-end-date').value = prefill ? prefill.endDate : addMonthsToDateStr(startVal, 3);
    document.getElementById('passive-currency').value = prefill ? prefill.currency : 'HKD';
    document.getElementById('passive-principal').value = prefill ? (prefill.principalCents / 100).toFixed(2) : '';
    document.getElementById('passive-rate').value = prefill ? String(prefill.annualRatePercent) : '';
    document.getElementById('passive-day-basis').value = prefill ? String(prefill.dayCountBasis) : '365';
    document.getElementById('passive-remind-days').value = String(prefill ? prefill.remindDaysBefore : defaultLead);
    document.getElementById('passive-note').value = prefill ? (prefill.note || '') : '';

    panel.hidden = false;
    renderPassiveCalcPreview();
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('passive-institution').focus();
  }

  function closePassiveForm() {
    ui.passiveFormOpen = false;
    ui.editingPassiveId = null;
    const panel = document.getElementById('passive-form-panel');
    if (panel) panel.hidden = true;
  }

  function startEditPassive(id) {
    const dep = (state.passiveIncomes || []).find((d) => d.id === id);
    if (!dep) return;
    ui.editingPassiveId = dep.id;
    ui.passiveFormOpen = true;
    populatePassivePersonSelect();

    document.getElementById('passive-form-title').textContent = '編輯定期存款 / 被動收入';
    document.getElementById('passive-submit').textContent = '更新定存紀錄';
    document.getElementById('passive-form-error').hidden = true;

    document.getElementById('passive-institution').value = dep.institution;
    document.getElementById('passive-type').value = dep.passiveType;
    document.getElementById('passive-person').value = dep.personId || '';
    document.getElementById('passive-start-date').value = dep.startDate;
    document.getElementById('passive-end-date').value = dep.endDate;
    document.getElementById('passive-currency').value = dep.currency;
    document.getElementById('passive-principal').value = (dep.principalCents / 100).toFixed(2);
    document.getElementById('passive-rate').value = String(dep.annualRatePercent);
    document.getElementById('passive-day-basis').value = String(dep.dayCountBasis);
    document.getElementById('passive-remind-days').value = String(dep.remindDaysBefore);
    document.getElementById('passive-note').value = dep.note || '';

    const panel = document.getElementById('passive-form-panel');
    panel.hidden = false;
    renderPassiveCalcPreview();
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function startRenewDeposit(dep) {
    const m = calculateDepositMetrics(dep, todayStr);
    const prevDays = m.valid ? m.days : 90;
    const newStart = dep.endDate >= todayStr ? dep.endDate : todayStr;
    const newEnd = addDays(newStart, prevDays);
    const newPrincipal = m.valid ? m.maturityCents : dep.principalCents;
    openNewPassiveForm({
      institution: dep.institution,
      passiveType: dep.passiveType,
      personId: dep.personId || '',
      startDate: newStart,
      endDate: newEnd,
      currency: dep.currency,
      principalCents: newPrincipal,
      annualRatePercent: dep.annualRatePercent,
      dayCountBasis: dep.dayCountBasis,
      remindDaysBefore: dep.remindDaysBefore,
      note: `續期自 ${dep.endDate} 到期定存`,
    });
  }

  function handlePassiveFormSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('passive-form-error');
    errEl.hidden = true;
    const showErr = (msg) => { errEl.textContent = msg; errEl.hidden = false; };

    const institution = document.getElementById('passive-institution').value.trim();
    if (!institution) { showErr('請輸入銀行／機構名稱（如：HSBC）。'); return; }
    const startDate = document.getElementById('passive-start-date').value;
    const endDate = document.getElementById('passive-end-date').value;
    if (!parseLocalDate(startDate) || !parseLocalDate(endDate)) { showErr('請選擇有效的開始及結束日期。'); return; }
    if (endDate <= startDate) { showErr('結束日期必須晚於開始日期。'); return; }

    const principalCents = parseAmountToCents(document.getElementById('passive-principal').value);
    if (!principalCents) { showErr('請輸入大於 0 的有效本金金額（最多兩位小數）。'); return; }

    const rate = parseRatePercent(document.getElementById('passive-rate').value);
    if (rate === null) { showErr('請輸入有效的年利率（0 至 100%，最多四位小數）。'); return; }

    const remindRaw = Number(document.getElementById('passive-remind-days').value);
    const remindDaysBefore = Number.isInteger(remindRaw) && remindRaw >= 0 && remindRaw <= 365 ? remindRaw : DEFAULT_REMINDER_SETTINGS.depositLeadDays;

    const payload = {
      passiveType: document.getElementById('passive-type').value || 'time_deposit',
      institution: institution.slice(0, 40),
      currency: document.getElementById('passive-currency').value || 'HKD',
      principalCents,
      annualRatePercent: rate,
      startDate,
      endDate,
      dayCountBasis: Number(document.getElementById('passive-day-basis').value) === 360 ? 360 : 365,
      remindDaysBefore,
      personId: document.getElementById('passive-person').value || '',
      note: document.getElementById('passive-note').value.trim().slice(0, 120),
    };

    if (!Array.isArray(state.passiveIncomes)) state.passiveIncomes = [];

    if (ui.editingPassiveId) {
      const idx = state.passiveIncomes.findIndex((d) => d.id === ui.editingPassiveId);
      if (idx !== -1) {
        state.passiveIncomes[idx] = { ...state.passiveIncomes[idx], ...payload };
      }
      showToast(`已更新 ${payload.institution} 定存紀錄`);
    } else {
      state.passiveIncomes.push({
        id: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
        settled: false,
        settledAt: null,
        settledInterestCents: null,
        linkedTransactionId: null,
        createdAt: Date.now(),
      });
      const m = calculateDepositMetrics(payload);
      showToast(`已新增 ${payload.institution} 定存（預計利息 ${formatMoney(m.interestCents, payload.currency)}）`);
    }

    saveState();
    closePassiveForm();
    renderCurrentView();
  }

  function openSettleDepositModal(id) {
    const dep = (state.passiveIncomes || []).find((d) => d.id === id);
    if (!dep) return;
    const m = calculateDepositMetrics(dep, todayStr);
    if (!m.valid) return;
    ui.pendingSettleDepositId = dep.id;

    const sumEl = document.getElementById('settle-deposit-summary');
    sumEl.textContent = '';
    const line1 = createEl('div', '');
    line1.appendChild(createEl('strong', '', dep.institution));
    line1.appendChild(document.createTextNode(`（${getPassiveTypeName(dep.passiveType)}）`));
    sumEl.appendChild(line1);
    sumEl.appendChild(createEl('div', '', `存期：${dep.startDate} → ${dep.endDate}（共 ${m.days} 天，${dep.annualRatePercent}% / ${m.basis}天制）`));
    sumEl.appendChild(createEl('div', '', `本金：${formatMoney(dep.principalCents, dep.currency)}｜預計利息：${formatMoney(m.interestCents, dep.currency)}｜到期本息：${formatMoney(m.maturityCents, dep.currency)}`));

    document.getElementById('settle-interest-prefix').textContent = (CURRENCIES[dep.currency] || CURRENCIES.HKD).symbol;
    document.getElementById('settle-actual-interest').value = (m.interestCents / 100).toFixed(2);
    const alreadyLinked = Boolean(dep.linkedTransactionId);
    const recChk = document.getElementById('settle-record-income');
    recChk.checked = !alreadyLinked;
    recChk.disabled = alreadyLinked;
    document.getElementById('settle-record-income-label').textContent = alreadyLinked
      ? '此定存利息已記入收入帳目（避免重複計算）'
      : '同時將利息記入收入帳目（分類：定期利息／被動收入）';
    document.getElementById('settle-deposit-error').hidden = true;
    openModal('modal-settle-deposit');
  }

  function confirmSettleDeposit({ renewAfter = false } = {}) {
    const depId = ui.pendingSettleDepositId;
    const dep = (state.passiveIncomes || []).find((d) => d.id === depId);
    if (!dep) return;
    const errEl = document.getElementById('settle-deposit-error');
    errEl.hidden = true;

    const actualCents = parseAmountToCentsAllowZero(document.getElementById('settle-actual-interest').value);
    if (actualCents === null) {
      errEl.textContent = '請輸入有效的實際利息金額（最多兩位小數）。';
      errEl.hidden = false;
      return;
    }

    const shouldRecordIncome = document.getElementById('settle-record-income').checked && !dep.linkedTransactionId && actualCents > 0;
    if (shouldRecordIncome) {
      const txId = `tx_int_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const txFx = dep.currency !== 'HKD'
        ? resolveFxRateForDate(dep.currency, dep.endDate, state.fxRateHistory, state.ratesToHKD)
        : null;
      state.transactions.push({
        id: txId,
        type: 'income',
        date: dep.endDate,
        currency: dep.currency,
        amountCents: actualCents,
        ...(txFx !== null ? { fxRateToHKD: txFx } : {}),
        categoryId: 'deposit_interest',
        personId: dep.personId || '',
        note: `${dep.institution} 定存利息（${dep.startDate}–${dep.endDate}，${dep.annualRatePercent}%）`,
        createdAt: Date.now(),
      });
      dep.linkedTransactionId = txId;
    }

    dep.settled = true;
    dep.settledAt = Date.now();
    dep.settledInterestCents = actualCents;
    ui.pendingSettleDepositId = null;

    saveState();
    closeModal('modal-settle-deposit');
    renderCurrentView();
    showToast(`已完成 ${dep.institution} 到期結算${shouldRecordIncome ? '並記入利息收入' : ''}`);

    if (renewAfter) {
      startRenewDeposit(dep);
    }
  }

  function reopenDeposit(id) {
    const dep = (state.passiveIncomes || []).find((d) => d.id === id);
    if (!dep) return;
    dep.settled = false;
    dep.settledAt = null;
    saveState();
    renderCurrentView();
    showToast(`已將 ${dep.institution} 恢復為進行中`);
  }

  function deletePassiveIncome(id) {
    state.passiveIncomes = (state.passiveIncomes || []).filter((d) => d.id !== id);
    ui.confirmDeletePassiveId = null;
    if (ui.editingPassiveId === id) closePassiveForm();
    saveState();
    renderCurrentView();
    showToast('已刪除定存／被動收入紀錄');
  }

  function handleExportPassiveCsv() {
    const list = state.passiveIncomes || [];
    if (list.length === 0) {
      showToast('目前沒有定期存款紀錄可供匯出');
      return;
    }
    const lead = state.reminderSettings ? state.reminderSettings.depositLeadDays : DEFAULT_REMINDER_SETTINGS.depositLeadDays;
    triggerDownload(
      generatePassiveCsv(list, state.ratesToHKD, getPersonName, todayStr, lead),
      `time_deposits_${todayStr}.csv`,
      'text/csv;charset=utf-8'
    );
    showToast(`已匯出 ${list.length} 筆定期存款 CSV`);
  }

  function renderPassiveView() {
    const depLead = state.reminderSettings ? state.reminderSettings.depositLeadDays : DEFAULT_REMINDER_SETTINGS.depositLeadDays;
    const leadSel = document.getElementById('passive-default-remind-days');
    if (leadSel) leadSel.value = String(depLead);

    const summary = getExpiringDepositsSummary(state, todayStr, depLead);
    const agg = aggregatePassiveIncomes(state.passiveIncomes || [], state.ratesToHKD, todayStr, depLead);

    document.getElementById('passive-stats-active').textContent = `進行中 ${summary.activeCount}`;
    document.getElementById('passive-stats-soon').textContent = `即將／已到期 ${summary.urgentItems.length}`;
    document.getElementById('passive-stats-settled').textContent = `已完結 ${summary.settledCount}`;

    document.querySelectorAll('[data-passive-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.passiveFilter === ui.passiveFilter);
    });

    renderKpiValues(document.getElementById('passive-kpi-principal'), agg.principalByCurrency, agg.principalHkdCents, 'net', agg.isMultiCurrency);
    renderKpiValues(document.getElementById('passive-kpi-interest'), agg.interestByCurrency, agg.interestHkdCents, 'income', agg.isMultiCurrency);
    renderKpiValues(document.getElementById('passive-kpi-maturity'), agg.maturityByCurrency, agg.maturityHkdCents, 'income', agg.isMultiCurrency);

    const alertsPanel = document.getElementById('passive-alerts-panel');
    const alertsList = document.getElementById('passive-alerts-list');
    alertsList.textContent = '';
    if (summary.urgentItems.length > 0) {
      for (const entry of summary.urgentItems) {
        const { dep, metrics, status, label } = entry;
        const row = createEl('div', 'maturity-alert-row');
        const info = createEl('div', 'maturity-alert-info');
        const t = createEl('div', 'maturity-alert-title');
        t.appendChild(createEl('span', `deposit-status-dot is-${status}`));
        t.appendChild(createEl('span', '', dep.institution));
        t.appendChild(createEl('span', `urgency-pill ${status === 'maturing_soon' ? 'is-due-soon' : 'is-overdue'}`, label));
        info.appendChild(t);
        info.appendChild(
          createEl(
            'div',
            'maturity-alert-meta tabular',
            `到期日：${dep.endDate}｜本金 ${formatMoney(dep.principalCents, dep.currency)} · 預計利息 ${formatMoney(metrics.interestCents, dep.currency)} · 到期本息 ${formatMoney(metrics.maturityCents, dep.currency)}`
          )
        );
        const btns = createEl('div', 'deposit-actions');
        const settleBtn = createEl('button', 'btn-primary compact-btn', '到期結算');
        settleBtn.type = 'button';
        settleBtn.addEventListener('click', () => openSettleDepositModal(dep.id));
        const renewBtn = createEl('button', 'btn-secondary compact-btn', '續期新定存');
        renewBtn.type = 'button';
        renewBtn.addEventListener('click', () => startRenewDeposit(dep));
        btns.appendChild(settleBtn);
        btns.appendChild(renewBtn);
        row.appendChild(info);
        row.appendChild(btns);
        alertsList.appendChild(row);
      }
      alertsPanel.hidden = false;
    } else {
      alertsPanel.hidden = true;
    }

    const filtered = summary.items
      .filter((entry) => {
        if (ui.passiveFilter === 'active') return entry.status !== 'settled';
        if (ui.passiveFilter === 'urgent') return entry.urgent;
        if (ui.passiveFilter === 'settled') return entry.status === 'settled';
        return true;
      })
      .sort((a, b) => {
        const rank = { matured_pending: 0, due_today: 1, maturing_soon: 2, active: 3, upcoming: 4, settled: 5 };
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return a.dep.endDate.localeCompare(b.dep.endDate);
      });

    document.getElementById('passive-count-badge').textContent = `${filtered.length} 筆`;
    const container = document.getElementById('passive-list-container');
    container.textContent = '';

    if (filtered.length === 0) {
      const empty = createEl('div', 'empty-state');
      empty.style.borderTop = '0';
      empty.appendChild(
        createEl(
          'p',
          'empty-state-title',
          (state.passiveIncomes || []).length > 0 ? '沒有符合篩選條件的定存紀錄' : '暫未記錄任何定期存款或被動收入'
        )
      );
      empty.appendChild(
        createEl(
          'p',
          'empty-state-desc',
          '輸入銀行、開始日、結束日、利率及本金，系統會自動計算利息、到期金額並在到期前提醒你。'
        )
      );
      const actions = createEl('div', 'empty-state-actions');
      const addBtn = createEl('button', 'btn-primary compact-btn', '+ 新增定期存款');
      addBtn.type = 'button';
      addBtn.addEventListener('click', () => openNewPassiveForm());
      actions.appendChild(addBtn);
      empty.appendChild(actions);
      container.appendChild(empty);
      return;
    }

    const table = createEl('table', 'passive-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    [
      { label: '銀行／機構', num: false },
      { label: '開始日期', num: false },
      { label: '結束日期 / 存期', num: false },
      { label: '年利率', num: true },
      { label: '本金', num: true },
      { label: '預計利息', num: true },
      { label: '到期後金額', num: true },
      { label: '操作', num: true },
    ].forEach((col) => {
      const th = createEl('th', col.num ? 'num-col' : '', col.label);
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (const entry of filtered) {
      const { dep, metrics, status, label, urgent } = entry;
      if (!metrics.valid) continue;
      const tr = document.createElement('tr');
      if (dep.settled) tr.className = 'is-settled';

      // Institution & status
      const tdInst = document.createElement('td');
      const wrap = createEl('div', 'deposit-inst-cell');
      const top = createEl('div', 'deposit-inst-top');
      top.appendChild(createEl('span', `deposit-status-dot is-${status}`));
      top.appendChild(createEl('strong', '', dep.institution));
      top.appendChild(createEl('span', 'curr-badge', dep.currency));
      const pName = getPersonName(dep.personId);
      if (pName) top.appendChild(createEl('span', 'person-badge', pName));
      wrap.appendChild(top);
      const pillCls = dep.settled
        ? 'is-paid'
        : status === 'matured_pending' || status === 'due_today'
        ? 'is-overdue'
        : status === 'maturing_soon'
        ? 'is-due-soon'
        : 'is-upcoming';
      const statusRow = createEl('div', 'deposit-inst-top');
      statusRow.appendChild(createEl('span', `urgency-pill ${pillCls}`, label));
      if (dep.passiveType !== 'time_deposit') statusRow.appendChild(createEl('span', 'tag-remind', getPassiveTypeName(dep.passiveType)));
      wrap.appendChild(statusRow);
      if (dep.note) wrap.appendChild(createEl('span', 'deposit-note-sub', dep.note));
      tdInst.appendChild(wrap);
      tr.appendChild(tdInst);

      // Start date
      tr.appendChild(createEl('td', 'tabular', dep.startDate));

      // End date + days + progress
      const tdEnd = document.createElement('td', '');
      tdEnd.appendChild(createEl('div', 'tabular', dep.endDate));
      tdEnd.appendChild(createEl('div', 'deposit-note-sub tabular', `${metrics.days} 天 · ${metrics.basis}天制`));
      const track = createEl('div', 'deposit-progress-track');
      const fill = createEl('div', `deposit-progress-fill${dep.settled ? ' is-done' : urgent ? ' is-urgent' : ''}`);
      fill.style.width = `${dep.settled ? 100 : Math.min(100, Math.max(0, metrics.progressPct || 0))}%`;
      track.appendChild(fill);
      tdEnd.appendChild(track);
      tr.appendChild(tdEnd);

      // Rate
      tr.appendChild(createEl('td', 'num-col', `${Number(dep.annualRatePercent).toFixed(2)}%`));

      // Principal
      tr.appendChild(createEl('td', 'num-col', formatMoney(dep.principalCents, dep.currency)));

      // Interest
      const intCents = dep.settled && Number.isSafeInteger(dep.settledInterestCents) ? dep.settledInterestCents : metrics.interestCents;
      const tdInt = createEl('td', 'num-col', formatMoney(intCents, dep.currency));
      tdInt.style.color = 'var(--income)';
      tdInt.style.fontWeight = '700';
      tr.appendChild(tdInt);

      // Maturity
      const matCents = dep.principalCents + intCents;
      const tdMat = createEl('td', 'num-col', formatMoney(matCents, dep.currency));
      tdMat.style.fontWeight = '700';
      tr.appendChild(tdMat);

      // Actions
      const tdAct = document.createElement('td', 'num-col');
      const actWrap = createEl('div', 'deposit-actions');
      if (ui.confirmDeletePassiveId === dep.id) {
        const yesBtn = createEl('button', 'btn-danger', '確認刪除');
        yesBtn.type = 'button';
        yesBtn.addEventListener('click', () => deletePassiveIncome(dep.id));
        const noBtn = createEl('button', 'row-btn', '取消');
        noBtn.type = 'button';
        noBtn.addEventListener('click', () => { ui.confirmDeletePassiveId = null; renderPassiveView(); });
        actWrap.appendChild(yesBtn);
        actWrap.appendChild(noBtn);
      } else {
        if (dep.settled) {
          const reopenBtn = createEl('button', 'row-btn', '恢復進行中');
          reopenBtn.type = 'button';
          reopenBtn.addEventListener('click', () => reopenDeposit(dep.id));
          actWrap.appendChild(reopenBtn);
        } else {
          const settleBtn = createEl('button', 'fill-bill-btn', '標記到期');
          settleBtn.type = 'button';
          settleBtn.addEventListener('click', () => openSettleDepositModal(dep.id));
          actWrap.appendChild(settleBtn);
        }
        const editBtn = createEl('button', 'row-btn', '編輯');
        editBtn.type = 'button';
        editBtn.addEventListener('click', () => startEditPassive(dep.id));
        const renewBtn = createEl('button', 'row-btn', '續期');
        renewBtn.type = 'button';
        renewBtn.addEventListener('click', () => startRenewDeposit(dep));
        const delBtn = createEl('button', 'row-btn danger', '刪除');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => { ui.confirmDeletePassiveId = dep.id; renderPassiveView(); });
        actWrap.appendChild(editBtn);
        actWrap.appendChild(renewBtn);
        actWrap.appendChild(delBtn);
      }
      tdAct.appendChild(actWrap);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    container.appendChild(table);
  }

  // =========================================================
  // Net Worth & Asset Calculator View & Actions
  // =========================================================

  function populateAssetPersonSelect() {
    const sel = document.getElementById('asset-person');
    if (!sel) return;
    const prev = sel.value;
    sel.textContent = '';
    const noneOpt = createEl('option', '', '不標記');
    noneOpt.value = '';
    sel.appendChild(noneOpt);
    for (const p of getPeopleList()) {
      const o = createEl('option', '', p.name);
      o.value = p.id;
      sel.appendChild(o);
    }
    sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : '';
  }

  function formatSignedPnl(cents, currency, pct = null) {
    const money = formatMoney(cents, currency, { signed: true });
    if (pct === null || pct === undefined || !Number.isFinite(pct)) return money;
    return `${money} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%)`;
  }

  function getPnlClass(cents) {
    if (cents > 0) return 'pnl-up';
    if (cents < 0) return 'pnl-down';
    return 'pnl-flat';
  }

  function renderAssetFormType() {
    document.querySelectorAll('[data-asset-form-type]').forEach((btn) => {
      const active = btn.dataset.assetFormType === ui.assetFormType;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    ['liquid', 'stock', 'property', 'other'].forEach((t) => {
      const el = document.getElementById(`asset-fields-${t}`);
      if (el) el.hidden = ui.assetFormType !== t;
    });
    renderOtherCategoryFields();
  }

  function renderCryptoStakingPills() {
    const noBtn = document.getElementById('crypto-staking-no');
    const yesBtn = document.getElementById('crypto-staking-yes');
    if (noBtn) {
      noBtn.classList.toggle('is-active', !ui.formCryptoStaking);
      noBtn.setAttribute('aria-pressed', String(!ui.formCryptoStaking));
    }
    if (yesBtn) {
      yesBtn.classList.toggle('is-active', ui.formCryptoStaking);
      yesBtn.setAttribute('aria-pressed', String(ui.formCryptoStaking));
    }
    const fields = document.getElementById('asset-crypto-staking-fields');
    if (fields) fields.hidden = !ui.formCryptoStaking;
  }

  function renderOtherCategoryFields() {
    const catEl = document.getElementById('asset-other-category');
    const isCrypto = ui.assetFormType === 'other' && catEl && catEl.value === 'crypto';
    const box = document.getElementById('asset-fields-crypto');
    const hint = document.getElementById('asset-other-value-hint');
    if (box) box.hidden = !isCrypto;
    if (hint) hint.hidden = !isCrypto;
    renderCryptoStakingPills();
    renderAssetCalcPreview();
  }

  function renderAssetCalcPreview() {
    const l1 = document.getElementById('asset-calc-l1');
    const v1 = document.getElementById('asset-calc-v1');
    const l2 = document.getElementById('asset-calc-l2');
    const v2 = document.getElementById('asset-calc-v2');
    const l3 = document.getElementById('asset-calc-l3');
    const v3 = document.getElementById('asset-calc-v3');
    const l4 = document.getElementById('asset-calc-l4');
    const v4 = document.getElementById('asset-calc-v4');
    const hkdHint = document.getElementById('asset-calc-hkd-hint');
    if (!l1 || !v1) return;

    const currency = document.getElementById('asset-currency').value || 'HKD';
    v3.className = 'calc-metric-value';
    v4.className = 'calc-metric-value';
    hkdHint.hidden = true;

    if (ui.assetFormType === 'liquid') {
      const cents = parseAmountToCentsAllowZero(document.getElementById('asset-liquid-amount').value);
      const inBank = document.getElementById('asset-in-bank').value === 'yes';
      l1.textContent = '目前結餘'; v1.textContent = cents !== null ? formatMoney(cents, currency) : '—';
      l2.textContent = '存放位置'; v2.textContent = inBank ? '銀行帳戶' : '非銀行現金／錢包';
      l3.textContent = '計入淨資產'; v3.textContent = cents !== null ? formatMoney(cents, currency) : '—';
      l4.textContent = '流動性'; v4.textContent = '高（即時可用）';
      if (cents !== null && currency !== 'HKD' && state.showHKDEquivalent) {
        hkdHint.textContent = `折算港幣參考 ≈ ${formatMoney(toHkdCents(cents, currency, state.ratesToHKD), 'HKD')}`;
        hkdHint.hidden = false;
      }
      return;
    }

    if (ui.assetFormType === 'stock') {
      const shares = parsePositiveDecimal(document.getElementById('asset-stock-shares').value, 4);
      const buyPrice = parsePositiveDecimal(document.getElementById('asset-stock-buy-price').value, 4);
      const closePrice = parseNonNegativeDecimal(document.getElementById('asset-stock-close-price').value, 4);
      const feesCents = parseAmountToCentsAllowZero(document.getElementById('asset-stock-fees').value || '0') || 0;
      l1.textContent = '總買入成本（含費）';
      l2.textContent = '最新收市市值';
      l3.textContent = '未實現盈虧';
      l4.textContent = '回報率';
      if (!shares || !buyPrice) {
        v1.textContent = '—'; v2.textContent = '—'; v3.textContent = '—'; v4.textContent = '—';
        return;
      }
      const m = calculateAssetMetrics({
        assetType: 'stock',
        shares,
        buyPrice,
        feesCents,
        closePrice: closePrice !== null ? closePrice : buyPrice,
        priceHistory: [],
      });
      v1.textContent = formatMoney(m.costCents, currency);
      v2.textContent = formatMoney(m.grossValueCents, currency);
      v3.textContent = formatMoney(m.pnlCents, currency, { signed: true });
      v3.className = `calc-metric-value ${getPnlClass(m.pnlCents)}`;
      v4.textContent = m.pnlPct !== null ? `${m.pnlPct >= 0 ? '+' : ''}${m.pnlPct.toFixed(2)}%` : '—';
      v4.className = `calc-metric-value ${getPnlClass(m.pnlCents)}`;
      if (currency !== 'HKD' && state.showHKDEquivalent) {
        hkdHint.textContent = `折算港幣參考：市值 ≈ ${formatMoney(toHkdCents(m.grossValueCents, currency, state.ratesToHKD), 'HKD')}｜盈虧 ≈ ${formatMoney(toHkdCents(m.pnlCents, currency, state.ratesToHKD), 'HKD', { signed: true })}`;
        hkdHint.hidden = false;
      }
      return;
    }

    if (ui.assetFormType === 'property') {
      const costCents = parseAmountToCents(document.getElementById('asset-prop-cost').value);
      const valCents = parseAmountToCents(document.getElementById('asset-prop-value').value);
      const mortCents = parseAmountToCentsAllowZero(document.getElementById('asset-prop-mortgage').value || '0') || 0;
      l1.textContent = '估算總值';
      l2.textContent = '尚欠按揭';
      l3.textContent = '房產淨值';
      l4.textContent = '帳面升跌（對比成本）';
      v1.textContent = valCents ? formatMoney(valCents, currency) : '—';
      v2.textContent = formatMoney(mortCents, currency);
      if (valCents) {
        v3.textContent = formatMoney(valCents - mortCents, currency);
      } else {
        v3.textContent = '—';
      }
      if (valCents && costCents) {
        const pnl = valCents - costCents;
        const pct = (pnl / costCents) * 100;
        v4.textContent = formatSignedPnl(pnl, currency, pct);
        v4.className = `calc-metric-value ${getPnlClass(pnl)}`;
      } else {
        v4.textContent = '—';
      }
      if (valCents && currency !== 'HKD' && state.showHKDEquivalent) {
        hkdHint.textContent = `淨值折算港幣參考 ≈ ${formatMoney(toHkdCents(valCents - mortCents, currency, state.ratesToHKD), 'HKD')}`;
        hkdHint.hidden = false;
      }
      return;
    }

    // other
    const otherCat = document.getElementById('asset-other-category').value || 'other';
    const costCents = parseAmountToCents(document.getElementById('asset-other-cost').value);
    const rawValCents = parseAmountToCents(document.getElementById('asset-other-value').value);
    if (otherCat === 'crypto') {
      const valCents = rawValCents || costCents || 0;
      const sym = (document.getElementById('asset-crypto-symbol').value.trim().toUpperCase() || '幣');
      const qty = parsePositiveDecimal(document.getElementById('asset-crypto-quantity').value, 8) || 0;
      const isStaking = Boolean(ui.formCryptoStaking);
      const apy = parseCryptoApyPercent(document.getElementById('asset-crypto-apy').value);
      const startDate = document.getElementById('asset-crypto-staking-start').value;
      const cm = calculateCryptoStakingMetrics({
        assetType: 'other',
        otherCategory: 'crypto',
        cryptoSymbol: sym,
        cryptoQuantity: qty,
        costCents,
        currentValueCents: valCents,
        isStaking,
        stakingApyPct: apy || 0,
        stakingStartDate: parseLocalDate(startDate) ? startDate : '',
      }, todayStr);

      l1.textContent = '目前估算價值';
      v1.textContent = valCents ? formatMoney(valCents, currency) : '—';
      const hintParts = [];
      if (cm && cm.avgBuyPrice !== null) hintParts.push(`平均購入價 ≈ ${currency} ${uiMaskAmounts ? '••••' : cm.avgBuyPrice.toFixed(cm.avgBuyPrice < 1 ? 6 : 2)}`);
      if (cm && cm.currentUnitPrice !== null) hintParts.push(`折合現價 ≈ ${currency} ${uiMaskAmounts ? '••••' : cm.currentUnitPrice.toFixed(cm.currentUnitPrice < 1 ? 6 : 2)}`);

      if (isStaking) {
        l2.textContent = '帳面盈虧';
        if (valCents && costCents) {
          const pnl = valCents - costCents;
          const pct = (pnl / costCents) * 100;
          v2.textContent = formatSignedPnl(pnl, currency, pct);
          v2.className = `calc-metric-value ${getPnlClass(pnl)}`;
        } else {
          v2.textContent = '—';
          v2.className = 'calc-metric-value';
        }
        l3.textContent = `預計年利息${apy && apy > 0 ? ` (APY ${apy}%)` : ''}`;
        l4.textContent = '預計月均利息';
        if (cm && apy && apy > 0 && qty > 0) {
          v3.textContent = `+${dispCryptoQty(cm.annualRewardQty)} ${sym}${valCents ? ` / ${formatMoney(cm.annualInterestCents, currency)}` : ''}`;
          v3.className = 'calc-metric-value pnl-up';
          v4.textContent = `+${dispCryptoQty(cm.monthlyRewardQty)} ${sym}${valCents ? ` / ${formatMoney(cm.monthlyInterestCents, currency)}` : ''}`;
          v4.className = 'calc-metric-value pnl-up';
          hintParts.push(`日均 +${dispCryptoQty(cm.dailyRewardQty)} ${sym}${valCents ? ` (${formatMoney(cm.dailyInterestCents, currency)})` : ''}`);
          hintParts.push(`1 年後總量 ≈ ${dispCryptoQty(cm.qtyAfter1Year)} ${sym}`);
          if (cm.stakingDays !== null) {
            hintParts.push(`已質押 ${cm.stakingDays} 天累計 +${dispCryptoQty(cm.accruedRewardQty)} ${sym}${valCents ? ` (${formatMoney(cm.accruedInterestCents, currency)})` : ''}`);
          }
        } else {
          v3.textContent = '請填數量及 APY';
          v4.textContent = '—';
        }
      } else {
        v2.className = 'calc-metric-value';
        l2.textContent = '購入成本';
        v2.textContent = costCents ? formatMoney(costCents, currency) : '未填寫';
        l3.textContent = '帳面盈虧';
        l4.textContent = '質押狀態';
        if (valCents && costCents) {
          const pnl = valCents - costCents;
          const pct = (pnl / costCents) * 100;
          v3.textContent = formatSignedPnl(pnl, currency, pct);
          v3.className = `calc-metric-value ${getPnlClass(pnl)}`;
        } else {
          v3.textContent = '—';
        }
        v4.textContent = '未質押';
      }
      if (valCents && currency !== 'HKD' && state.showHKDEquivalent) {
        hintParts.push(`折算港幣 ≈ ${formatMoney(toHkdCents(valCents, currency, state.ratesToHKD), 'HKD')}`);
      }
      if (hintParts.length > 0) {
        hkdHint.textContent = hintParts.join('｜');
        hkdHint.hidden = false;
      }
      return;
    }

    v2.className = 'calc-metric-value';
    const valCents = rawValCents;
    l1.textContent = '目前估算價值';
    l2.textContent = '買入成本';
    l3.textContent = '帳面盈虧';
    l4.textContent = '折舊／升值率';
    v1.textContent = valCents ? formatMoney(valCents, currency) : '—';
    v2.textContent = costCents ? formatMoney(costCents, currency) : '未填寫';
    if (valCents && costCents) {
      const pnl = valCents - costCents;
      const pct = (pnl / costCents) * 100;
      v3.textContent = formatMoney(pnl, currency, { signed: true });
      v3.className = `calc-metric-value ${getPnlClass(pnl)}`;
      v4.textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
      v4.className = `calc-metric-value ${getPnlClass(pnl)}`;
    } else {
      v3.textContent = '—';
      v4.textContent = '—';
    }
    if (valCents && currency !== 'HKD' && state.showHKDEquivalent) {
      hkdHint.textContent = `折算港幣參考 ≈ ${formatMoney(toHkdCents(valCents, currency, state.ratesToHKD), 'HKD')}`;
      hkdHint.hidden = false;
    }
  }

  function openNewAssetForm(defaultType = null) {
    ui.editingAssetId = null;
    ui.assetFormOpen = true;
    ui.assetFormType = defaultType && ASSET_TYPES.some((t) => t.id === defaultType) ? defaultType : (ui.assetFilter !== 'all' ? ui.assetFilter : 'liquid');
    populateAssetPersonSelect();
    document.getElementById('asset-form-title').textContent = '新增資產';
    document.getElementById('asset-submit').textContent = '儲存資產紀錄';
    document.getElementById('asset-form-error').hidden = true;

    document.getElementById('asset-name').value = '';
    document.getElementById('asset-currency').value = 'HKD';
    document.getElementById('asset-person').value = '';
    document.getElementById('asset-note').value = '';
    document.getElementById('asset-in-bank').value = 'yes';
    document.getElementById('asset-bank-name').value = '';
    document.getElementById('asset-account-type').value = 'savings';
    document.getElementById('asset-liquid-amount').value = '';

    document.getElementById('asset-stock-market').value = 'HK';
    document.getElementById('asset-stock-symbol').value = '';
    document.getElementById('asset-stock-buy-date').value = todayStr;
    document.getElementById('asset-stock-shares').value = '';
    document.getElementById('asset-stock-buy-price').value = '';
    document.getElementById('asset-stock-fees').value = '0';
    document.getElementById('asset-stock-close-price').value = '';
    document.getElementById('asset-stock-close-date').value = todayStr;

    document.getElementById('asset-prop-buy-date').value = '';
    document.getElementById('asset-prop-cost').value = '';
    document.getElementById('asset-prop-value').value = '';
    document.getElementById('asset-prop-mortgage').value = '0';
    ui.formPropUsage = 'self_use';
    renderPropUsagePills();
    document.getElementById('asset-prop-val-date').value = todayStr;
    document.getElementById('asset-prop-val-source').value = '';

    document.getElementById('asset-other-category').value = 'vehicle';
    document.getElementById('asset-other-buy-date').value = '';
    document.getElementById('asset-other-cost').value = '';
    document.getElementById('asset-other-value').value = '';
    document.getElementById('asset-crypto-symbol').value = '';
    document.getElementById('asset-crypto-quantity').value = '';
    ui.formCryptoStaking = false;
    document.getElementById('asset-crypto-apy').value = '';
    document.getElementById('asset-crypto-staking-start').value = '';

    const panel = document.getElementById('asset-form-panel');
    panel.hidden = false;
    renderAssetFormType();
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('asset-name').focus();
  }

  function closeAssetForm() {
    ui.assetFormOpen = false;
    ui.editingAssetId = null;
    const panel = document.getElementById('asset-form-panel');
    if (panel) panel.hidden = true;
  }

  function startEditAsset(id) {
    const asset = (state.assets || []).find((a) => a.id === id);
    if (!asset) return;
    ui.editingAssetId = asset.id;
    ui.assetFormOpen = true;
    ui.assetFormType = asset.assetType;
    populateAssetPersonSelect();

    document.getElementById('asset-form-title').textContent = `編輯${getAssetTypeName(asset.assetType)}`;
    document.getElementById('asset-submit').textContent = '更新資產紀錄';
    document.getElementById('asset-form-error').hidden = true;

    document.getElementById('asset-name').value = asset.name;
    document.getElementById('asset-currency').value = asset.currency;
    document.getElementById('asset-person').value = asset.personId || '';
    document.getElementById('asset-note').value = asset.note || '';

    if (asset.assetType === 'liquid') {
      document.getElementById('asset-in-bank').value = asset.inBank ? 'yes' : 'no';
      document.getElementById('asset-bank-name').value = asset.bankName || '';
      document.getElementById('asset-account-type').value = asset.accountType || 'savings';
      document.getElementById('asset-liquid-amount').value = (asset.currentValueCents / 100).toFixed(2);
    } else if (asset.assetType === 'stock') {
      document.getElementById('asset-stock-market').value = asset.market || 'HK';
      document.getElementById('asset-stock-symbol').value = asset.symbol || '';
      document.getElementById('asset-stock-buy-date').value = asset.buyDate || todayStr;
      document.getElementById('asset-stock-shares').value = String(asset.shares);
      document.getElementById('asset-stock-buy-price').value = String(asset.buyPrice);
      document.getElementById('asset-stock-fees').value = ((asset.feesCents || 0) / 100).toFixed(2);
      document.getElementById('asset-stock-close-price').value = String(asset.closePrice);
      document.getElementById('asset-stock-close-date').value = asset.closePriceDate || todayStr;
    } else if (asset.assetType === 'property') {
      document.getElementById('asset-prop-buy-date').value = asset.buyDate || '';
      document.getElementById('asset-prop-cost').value = (asset.costCents / 100).toFixed(2);
      document.getElementById('asset-prop-value').value = (asset.currentValueCents / 100).toFixed(2);
      document.getElementById('asset-prop-mortgage').value = ((asset.mortgageCents || 0) / 100).toFixed(2);
      ui.formPropUsage = asset.propertyUsage === 'rental' ? 'rental' : 'self_use';
      renderPropUsagePills();
      document.getElementById('asset-prop-val-date').value = asset.valuationDate || todayStr;
      document.getElementById('asset-prop-val-source').value = asset.valuationSource || '';
    } else {
      document.getElementById('asset-other-category').value = asset.otherCategory || 'other';
      document.getElementById('asset-other-buy-date').value = asset.buyDate || '';
      document.getElementById('asset-other-cost').value = asset.costCents ? (asset.costCents / 100).toFixed(2) : '';
      document.getElementById('asset-other-value').value = (asset.currentValueCents / 100).toFixed(2);
      document.getElementById('asset-crypto-symbol').value = asset.cryptoSymbol || '';
      document.getElementById('asset-crypto-quantity').value = asset.cryptoQuantity ? String(asset.cryptoQuantity) : '';
      ui.formCryptoStaking = Boolean(asset.isStaking);
      document.getElementById('asset-crypto-apy').value = asset.stakingApyPct ? String(asset.stakingApyPct) : '';
      document.getElementById('asset-crypto-staking-start').value = asset.stakingStartDate || '';
    }

    const panel = document.getElementById('asset-form-panel');
    panel.hidden = false;
    renderAssetFormType();
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleAssetFormSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('asset-form-error');
    errEl.hidden = true;
    const showErr = (msg) => { errEl.textContent = msg; errEl.hidden = false; };

    const name = document.getElementById('asset-name').value.trim();
    if (!name) { showErr('請輸入資產名稱。'); return; }
    const currency = document.getElementById('asset-currency').value || 'HKD';
    const personId = document.getElementById('asset-person').value || '';
    const note = document.getElementById('asset-note').value.trim().slice(0, 120);

    const existingIdx = ui.editingAssetId ? (state.assets || []).findIndex((a) => a.id === ui.editingAssetId) : -1;
    const existing = existingIdx !== -1 ? state.assets[existingIdx] : null;

    let payload = { assetType: ui.assetFormType, name: name.slice(0, 50), currency, personId, note };

    if (ui.assetFormType === 'liquid') {
      const amt = parseAmountToCentsAllowZero(document.getElementById('asset-liquid-amount').value);
      if (amt === null) { showErr('請輸入有效的結餘金額（可為 0，最多兩位小數）。'); return; }
      payload = {
        ...payload,
        inBank: document.getElementById('asset-in-bank').value === 'yes',
        bankName: document.getElementById('asset-bank-name').value.trim().slice(0, 40),
        accountType: document.getElementById('asset-account-type').value || 'savings',
        currentValueCents: amt,
      };
    } else if (ui.assetFormType === 'stock') {
      const symbol = document.getElementById('asset-stock-symbol').value.trim().toUpperCase().slice(0, 20);
      if (!symbol) { showErr('請輸入股票代號（如：0005.HK、VOO）。'); return; }
      const buyDate = document.getElementById('asset-stock-buy-date').value;
      if (!parseLocalDate(buyDate)) { showErr('請選擇有效的買入日期。'); return; }
      const shares = parsePositiveDecimal(document.getElementById('asset-stock-shares').value, 4);
      if (!shares) { showErr('請輸入大於 0 的持有股數。'); return; }
      const buyPrice = parsePositiveDecimal(document.getElementById('asset-stock-buy-price').value, 4);
      if (!buyPrice) { showErr('請輸入大於 0 的買入價。'); return; }
      const feesRaw = document.getElementById('asset-stock-fees').value.trim();
      const feesCents = feesRaw ? parseAmountToCentsAllowZero(feesRaw) : 0;
      if (feesCents === null) { showErr('請輸入有效的手續費金額。'); return; }
      const closeRaw = document.getElementById('asset-stock-close-price').value.trim();
      const closePrice = closeRaw ? parseNonNegativeDecimal(closeRaw, 4) : buyPrice;
      if (closePrice === null) { showErr('請輸入有效的最新收市價。'); return; }
      const closePriceDate = document.getElementById('asset-stock-close-date').value || todayStr;
      if (!parseLocalDate(closePriceDate)) { showErr('請選擇有效的收市價日期。'); return; }

      const baseStock = {
        ...payload,
        symbol,
        market: document.getElementById('asset-stock-market').value || 'HK',
        buyDate,
        shares,
        buyPrice,
        feesCents,
        closePrice: existing && existing.assetType === 'stock' ? existing.closePrice : closePrice,
        closePriceDate: existing && existing.assetType === 'stock' ? existing.closePriceDate : closePriceDate,
        priceHistory: existing && existing.assetType === 'stock' ? existing.priceHistory : [],
      };
      payload = applyStockClosePriceUpdate(baseStock, closePrice, closePriceDate);
    } else if (ui.assetFormType === 'property') {
      const costCents = parseAmountToCents(document.getElementById('asset-prop-cost').value);
      if (!costCents) { showErr('請輸入大於 0 的買入總成本。'); return; }
      const currentValueCents = parseAmountToCents(document.getElementById('asset-prop-value').value);
      if (!currentValueCents) { showErr('請輸入大於 0 的目前估算總值。'); return; }
      const mortRaw = document.getElementById('asset-prop-mortgage').value.trim();
      const mortgageCents = mortRaw ? parseAmountToCentsAllowZero(mortRaw) : 0;
      if (mortgageCents === null) { showErr('請輸入有效的尚欠按揭金額。'); return; }
      const buyDate = document.getElementById('asset-prop-buy-date').value;
      const valDateRaw = document.getElementById('asset-prop-val-date').value;
      const valuationDate = parseLocalDate(valDateRaw) ? valDateRaw : '';
      const valuationSource = document.getElementById('asset-prop-val-source').value.trim().slice(0, 40);
      const baseProp = {
        ...payload,
        buyDate: parseLocalDate(buyDate) ? buyDate : '',
        costCents,
        currentValueCents,
        mortgageCents,
        valuationDate: existing && existing.assetType === 'property' ? (existing.valuationDate || '') : valuationDate,
        valuationSource: existing && existing.assetType === 'property' ? (existing.valuationSource || '') : valuationSource,
        valuationHistory: existing && existing.assetType === 'property' ? existing.valuationHistory : [],
        propertyUsage: ui.formPropUsage === 'rental' ? 'rental' : 'self_use',
        propertyCashflows: existing && existing.assetType === 'property' ? normalizePropertyCashflows(existing.propertyCashflows) : [],
      };
      payload = valuationDate
        ? applyPropertyValuationUpdate(baseProp, currentValueCents, valuationDate, valuationSource, mortgageCents)
        : baseProp;
    } else {
      const otherCategory = document.getElementById('asset-other-category').value || 'other';
      const costRaw = document.getElementById('asset-other-cost').value.trim();
      const costCents = costRaw ? parseAmountToCents(costRaw) : null;
      if (costRaw && !costCents) { showErr('買入成本須大於 0（或留空）。'); return; }
      const valRaw = document.getElementById('asset-other-value').value.trim();
      const parsedVal = valRaw ? parseAmountToCents(valRaw) : null;
      if (valRaw && !parsedVal) { showErr('請輸入大於 0 的目前估算價值。'); return; }
      const currentValueCents = parsedVal || (otherCategory === 'crypto' ? costCents : null);
      if (!currentValueCents) { showErr(otherCategory === 'crypto' ? '請輸入目前估算價值或購入成本。' : '請輸入大於 0 的目前估算價值。'); return; }
      const buyDate = document.getElementById('asset-other-buy-date').value;
      if (otherCategory === 'crypto') {
        const cryptoSymbol = document.getElementById('asset-crypto-symbol').value.trim().toUpperCase().slice(0, 20);
        if (!cryptoSymbol) { showErr('請輸入 Crypto 種類（如：BTC、ETH、SOL、USDT）。'); return; }
        const cryptoQuantity = parsePositiveDecimal(document.getElementById('asset-crypto-quantity').value, 8);
        if (!cryptoQuantity) { showErr('請輸入大於 0 的持有數量（最多 8 位小數）。'); return; }
        const isStaking = Boolean(ui.formCryptoStaking);
        let stakingApyPct = 0;
        if (isStaking) {
          const apy = parseCryptoApyPercent(document.getElementById('asset-crypto-apy').value);
          if (apy === null || apy <= 0) { showErr('質押中請輸入有效的 APY（大於 0% 且不超過 1000%）。'); return; }
          stakingApyPct = Math.round(apy * 10000) / 10000;
        }
        const startRaw = document.getElementById('asset-crypto-staking-start').value;
        const stakingStartDate = parseLocalDate(startRaw) ? startRaw : '';
        const cleanQty = Math.round(cryptoQuantity * 1e8) / 1e8;
        const manualUnitPrice = Math.round(((currentValueCents / 100) / cleanQty) * 1e6) / 1e6;
        const prevHist = existing && existing.otherCategory === 'crypto' && existing.cryptoSymbol === cryptoSymbol
          ? normalizeCryptoPriceHistory(existing.cryptoPriceHistory)
          : [];
        const baseCrypto = {
          ...payload,
          otherCategory: 'crypto',
          buyDate: parseLocalDate(buyDate) ? buyDate : '',
          costCents,
          currentValueCents,
          cryptoSymbol,
          cryptoQuantity: cleanQty,
          isStaking,
          stakingApyPct,
          stakingStartDate,
          cryptoUnitPrice: manualUnitPrice,
          cryptoPriceDate: formatLocalDate(new Date()),
          cryptoPriceSource: '手動更新',
          cryptoPriceHistory: prevHist,
        };
        const valueChanged = !existing || existing.currentValueCents !== currentValueCents || existing.cryptoQuantity !== cleanQty || existing.cryptoSymbol !== cryptoSymbol;
        payload = valueChanged
          ? applyCryptoPriceUpdate(baseCrypto, manualUnitPrice, formatLocalDate(new Date()), '手動更新')
          : {
              ...baseCrypto,
              cryptoUnitPrice: existing.cryptoUnitPrice || manualUnitPrice,
              cryptoPriceDate: existing.cryptoPriceDate || formatLocalDate(new Date()),
              cryptoPriceSource: existing.cryptoPriceSource || '手動更新',
            };
      } else {
        payload = {
          ...payload,
          otherCategory,
          buyDate: parseLocalDate(buyDate) ? buyDate : '',
          costCents,
          currentValueCents,
        };
      }
    }

    if (!Array.isArray(state.assets)) state.assets = [];
    if (existing) {
      state.assets[existingIdx] = { id: existing.id, createdAt: existing.createdAt, ...payload, updatedAt: Date.now() };
      showToast(`已更新資產「${payload.name}」`);
    } else {
      state.assets.push({
        id: `asset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      showToast(`已新增${getAssetTypeName(payload.assetType)}「${payload.name}」`);
    }

    saveState();
    closeAssetForm();
    renderCurrentView();
  }

  function deleteAsset(id) {
    state.assets = (state.assets || []).filter((a) => a.id !== id);
    ui.confirmDeleteAssetId = null;
    if (ui.editingAssetId === id) closeAssetForm();
    saveState();
    renderCurrentView();
    showToast('已刪除資產紀錄');
  }

  function openBatchPricesModal(focusAssetId = null) {
    const stocks = (state.assets || []).filter((a) => a.assetType === 'stock');
    if (stocks.length === 0) {
      showToast('暫無股票資產可供更新收市價，請先新增股票');
      return;
    }
    document.getElementById('batch-price-date').value = todayStr;
    document.getElementById('batch-price-paste').value = '';
    document.getElementById('batch-price-error').hidden = true;

    const wrap = document.getElementById('batch-price-list');
    wrap.textContent = '';
    const table = createEl('table', 'batch-price-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['股票', '股數', '現有收市價', '新收市價'].forEach((lbl, idx) => {
      hr.appendChild(createEl('th', idx >= 1 ? 'num-col' : '', lbl));
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    let focusInput = null;
    for (const s of stocks) {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.appendChild(createEl('strong', '', s.symbol));
      tdName.appendChild(createEl('div', 'deposit-note-sub', `${s.name} · ${s.currency}`));
      tr.appendChild(tdName);
      tr.appendChild(createEl('td', 'num-col', String(s.shares)));
      const tdCur = createEl('td', 'num-col');
      tdCur.appendChild(createEl('div', '', `${s.currency} ${s.closePrice}`));
      tdCur.appendChild(createEl('div', 'deposit-note-sub', s.closePriceDate || ''));
      tr.appendChild(tdCur);

      const tdInp = document.createElement('td', 'num-col');
      const inp = createEl('input', 'text-input compact tabular');
      inp.type = 'text';
      inp.inputMode = 'decimal';
      inp.dataset.stockId = s.id;
      inp.dataset.stockSymbol = s.symbol.toUpperCase();
      inp.value = String(s.closePrice);
      inp.style.maxWidth = '120px';
      inp.style.textAlign = 'right';
      tdInp.appendChild(inp);
      tr.appendChild(tdInp);
      tbody.appendChild(tr);
      if (focusAssetId && s.id === focusAssetId) focusInput = inp;
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    openModal('modal-batch-prices');
    if (focusInput) { focusInput.focus(); focusInput.select(); }
  }

  function applyPastedStockQuotes() {
    const raw = document.getElementById('batch-price-paste').value;
    const parsed = parseBulkStockQuotesText(raw);
    const symbols = Object.keys(parsed);
    if (symbols.length === 0) {
      showToast('未識別到有效報價（範例：0005.HK 78.50）');
      return;
    }
    let matched = 0;
    document.querySelectorAll('#batch-price-list input[data-stock-symbol]').forEach((inp) => {
      const sym = inp.dataset.stockSymbol;
      if (parsed[sym] !== undefined) {
        inp.value = String(parsed[sym]);
        matched += 1;
      }
    });
    showToast(`已套用 ${matched} 隻股票報價`);
  }

  function saveBatchStockPrices() {
    const errEl = document.getElementById('batch-price-error');
    errEl.hidden = true;
    const dateVal = document.getElementById('batch-price-date').value;
    if (!parseLocalDate(dateVal)) {
      errEl.textContent = '請選擇有效的收市價日期。';
      errEl.hidden = false;
      return;
    }

    const updates = [];
    for (const inp of document.querySelectorAll('#batch-price-list input[data-stock-id]')) {
      const p = parseNonNegativeDecimal(inp.value, 4);
      if (p === null) {
        errEl.textContent = `${inp.dataset.stockSymbol} 的收市價無效。`;
        errEl.hidden = false;
        return;
      }
      updates.push({ id: inp.dataset.stockId, price: p });
    }

    state.assets = (state.assets || []).map((a) => {
      const u = updates.find((x) => x.id === a.id);
      return u ? applyStockClosePriceUpdate(a, u.price, dateVal) : a;
    });

    saveState();
    closeModal('modal-batch-prices');
    renderCurrentView();
    showToast(`已更新 ${updates.length} 隻股票於 ${dateVal} 的收市價`);
  }

  function renderPropUsagePills() {
    const selfBtn = document.getElementById('prop-usage-self');
    const rentBtn = document.getElementById('prop-usage-rental');
    if (selfBtn && rentBtn) {
      selfBtn.classList.toggle('is-active', ui.formPropUsage === 'self_use');
      selfBtn.setAttribute('aria-pressed', String(ui.formPropUsage === 'self_use'));
      rentBtn.classList.toggle('is-active', ui.formPropUsage === 'rental');
      rentBtn.setAttribute('aria-pressed', String(ui.formPropUsage === 'rental'));
    }
  }

  function resetPropCfForm() {
    ui.editingPropCfItemId = null;
    document.getElementById('prop-cf-type').value = 'expense';
    document.getElementById('prop-cf-name').value = '';
    document.getElementById('prop-cf-freq').value = 'monthly';
    document.getElementById('prop-cf-amount').value = '';
    document.getElementById('prop-cf-note').value = '';
    document.getElementById('prop-cf-error').hidden = true;
    document.getElementById('btn-prop-cf-save').textContent = '+ 加入項目';
    document.getElementById('btn-prop-cf-cancel').hidden = true;
  }

  function openPropertyCashflowsModal(assetId) {
    const prop = (state.assets || []).find((a) => a.id === assetId && a.assetType === 'property');
    if (!prop) return;
    ui.pendingPropCfAssetId = prop.id;
    resetPropCfForm();
    renderPropertyCashflowsModal();
    openModal('modal-property-cashflows');
  }

  function switchPropertyUsageInModal(usage) {
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;
    prop.propertyUsage = usage === 'rental' ? 'rental' : 'self_use';
    prop.updatedAt = Date.now();
    saveState();
    renderPropertyCashflowsModal();
    renderAssetsView();
    showToast(`已將「${prop.name}」用途設為「${getPropertyUsageName(prop.propertyUsage)}」`);
  }

  function renderPropertyCashflowsModal() {
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;
    const usage = prop.propertyUsage === 'rental' ? 'rental' : 'self_use';
    document.getElementById('prop-cf-modal-title').textContent = `管理房產收支 · ${prop.name}`;
    document.getElementById('prop-cf-subtitle').textContent = `貨幣：${prop.currency}｜估算總值：${formatMoney(prop.currentValueCents, prop.currency)}`;

    const mSelf = document.getElementById('modal-usage-self');
    const mRent = document.getElementById('modal-usage-rental');
    if (mSelf && mRent) {
      mSelf.classList.toggle('is-active', usage === 'self_use');
      mSelf.setAttribute('aria-pressed', String(usage === 'self_use'));
      mRent.classList.toggle('is-active', usage === 'rental');
      mRent.setAttribute('aria-pressed', String(usage === 'rental'));
    }

    const cf = calculatePropertyCashflows(prop);
    const sumBox = document.getElementById('prop-cf-summary');
    sumBox.textContent = '';
    const line1 = createEl('div', '');
    line1.textContent = `月均固定收入：${formatMoney(cf.monthlyIncomeCents, prop.currency)}｜月均固定支出：${formatMoney(cf.monthlyExpenseCents, prop.currency)}`;
    sumBox.appendChild(line1);
    const line2 = createEl('div', '');
    line2.appendChild(document.createTextNode('月淨現金流：'));
    line2.appendChild(createEl('strong', getPnlClass(cf.monthlyNetCents), formatMoney(cf.monthlyNetCents, prop.currency, { signed: true })));
    line2.appendChild(document.createTextNode('｜年淨現金流：'));
    line2.appendChild(createEl('strong', getPnlClass(cf.annualNetCents), formatMoney(cf.annualNetCents, prop.currency, { signed: true })));
    sumBox.appendChild(line2);
    if (cf.grossYieldPct !== null) {
      sumBox.appendChild(
        createEl(
          'div',
          '',
          `毛租金回報率：${cf.grossYieldPct.toFixed(2)}%｜淨租金回報率：${cf.netYieldPct.toFixed(2)}%${cf.costYieldPct !== null ? `｜按成本毛回報：${cf.costYieldPct.toFixed(2)}%` : ''}`
        )
      );
    }
    if (cf.oneOffIncomeCents > 0 || cf.oneOffExpenseCents > 0) {
      sumBox.appendChild(
        createEl(
          'div',
          'val-history-meta',
          `一次性紀錄（不計入月均）：收入 ${formatMoney(cf.oneOffIncomeCents, prop.currency)} · 支出 ${formatMoney(cf.oneOffExpenseCents, prop.currency)}`
        )
      );
    }

    const listEl = document.getElementById('prop-cf-list');
    listEl.textContent = '';
    const items = normalizePropertyCashflows(prop.propertyCashflows);
    if (items.length === 0) {
      listEl.appendChild(createEl('p', 'subtle-note', '暫未新增此房產的自訂收支項目，可點擊上方快速範本或直接填寫表單新增。'));
      return;
    }

    for (const item of items) {
      const row = createEl('div', 'prop-cf-row');
      const left = createEl('div', 'prop-cf-left');
      const top = createEl('div', 'deposit-inst-top');
      top.appendChild(createEl('span', `tx-cat-badge ${item.type}`, item.type === 'income' ? '收入' : '支出'));
      top.appendChild(createEl('strong', '', item.name));
      top.appendChild(createEl('span', 'tag-remind', getPropCfFreqName(item.frequency)));
      left.appendChild(top);
      const subParts = [];
      if (item.frequency === 'quarterly') subParts.push(`月均 ≈ ${formatMoney(Math.round(item.amountCents / 3), prop.currency)}`);
      else if (item.frequency === 'yearly') subParts.push(`月均 ≈ ${formatMoney(Math.round(item.amountCents / 12), prop.currency)}`);
      if (item.note) subParts.push(item.note);
      if (subParts.length > 0) left.appendChild(createEl('span', 'deposit-note-sub tabular', subParts.join(' · ')));

      const right = createEl('div', 'prop-cf-right');
      const signedCents = item.type === 'income' ? item.amountCents : -item.amountCents;
      right.appendChild(createEl('strong', `tabular ${item.type === 'income' ? 'pnl-up' : 'pnl-down'}`, formatMoney(signedCents, prop.currency, { signed: true })));

      if (item.frequency !== 'one_off') {
        const ruleExists = Boolean(item.linkedRuleId && state.recurringRules.some((r) => r.id === item.linkedRuleId));
        const syncBtn = createEl('button', `row-btn${ruleExists ? ' is-synced' : ''}`, ruleExists ? '已同步' : '同步固定收支');
        syncBtn.type = 'button';
        syncBtn.disabled = ruleExists;
        syncBtn.title = ruleExists ? '已建立對應的固定收支規則' : '將此項目建立為每月／每季／每年固定收支排程';
        syncBtn.addEventListener('click', () => syncPropCfToRecurring(item.id));
        right.appendChild(syncBtn);
      }

      const eBtn = createEl('button', 'row-btn', '編輯');
      eBtn.type = 'button';
      eBtn.addEventListener('click', () => startEditPropCfItem(item.id));
      const dBtn = createEl('button', 'row-btn danger', '刪除');
      dBtn.type = 'button';
      dBtn.addEventListener('click', () => deletePropCfItem(item.id));
      right.appendChild(eBtn);
      right.appendChild(dBtn);

      row.appendChild(left);
      row.appendChild(right);
      listEl.appendChild(row);
    }
  }

  function handlePropCfSubmit(e) {
    e.preventDefault();
    const errEl = document.getElementById('prop-cf-error');
    errEl.hidden = true;
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;

    const type = document.getElementById('prop-cf-type').value === 'income' ? 'income' : 'expense';
    const name = document.getElementById('prop-cf-name').value.trim().slice(0, 40);
    if (!name) { errEl.textContent = '請輸入項目名稱。'; errEl.hidden = false; return; }
    const freq = document.getElementById('prop-cf-freq').value || 'monthly';
    const amountCents = parseAmountToCents(document.getElementById('prop-cf-amount').value);
    if (!amountCents) { errEl.textContent = '請輸入大於 0 的有效金額（最多兩位小數）。'; errEl.hidden = false; return; }
    const note = document.getElementById('prop-cf-note').value.trim().slice(0, 80);

    if (!Array.isArray(prop.propertyCashflows)) prop.propertyCashflows = [];
    if (ui.editingPropCfItemId) {
      const idx = prop.propertyCashflows.findIndex((x) => x.id === ui.editingPropCfItemId);
      if (idx !== -1) {
        prop.propertyCashflows[idx] = { ...prop.propertyCashflows[idx], type, name, frequency: freq, amountCents, note };
      }
      showToast(`已更新「${name}」`);
    } else {
      prop.propertyCashflows.push({
        id: `pcf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        name,
        frequency: freq,
        amountCents,
        note,
        linkedRuleId: null,
      });
      showToast(`已加入房產${type === 'income' ? '收入' : '支出'}「${name}」`);
    }

    prop.updatedAt = Date.now();
    resetPropCfForm();
    saveState();
    renderPropertyCashflowsModal();
    renderAssetsView();
  }

  function startEditPropCfItem(itemId) {
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;
    const item = normalizePropertyCashflows(prop.propertyCashflows).find((x) => x.id === itemId);
    if (!item) return;
    ui.editingPropCfItemId = item.id;
    document.getElementById('prop-cf-type').value = item.type;
    document.getElementById('prop-cf-name').value = item.name;
    document.getElementById('prop-cf-freq').value = item.frequency;
    document.getElementById('prop-cf-amount').value = (item.amountCents / 100).toFixed(2);
    document.getElementById('prop-cf-note').value = item.note || '';
    document.getElementById('prop-cf-error').hidden = true;
    document.getElementById('btn-prop-cf-save').textContent = '更新項目';
    document.getElementById('btn-prop-cf-cancel').hidden = false;
    document.getElementById('prop-cf-name').focus();
  }

  function deletePropCfItem(itemId) {
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;
    prop.propertyCashflows = normalizePropertyCashflows(prop.propertyCashflows).filter((x) => x.id !== itemId);
    prop.updatedAt = Date.now();
    if (ui.editingPropCfItemId === itemId) resetPropCfForm();
    saveState();
    renderPropertyCashflowsModal();
    renderAssetsView();
    showToast('已刪除房產收支項目');
  }

  function syncPropCfToRecurring(itemId) {
    const prop = (state.assets || []).find((a) => a.id === ui.pendingPropCfAssetId && a.assetType === 'property');
    if (!prop) return;
    const list = normalizePropertyCashflows(prop.propertyCashflows);
    const idx = list.findIndex((x) => x.id === itemId);
    if (idx === -1) return;
    const cf = list[idx];
    if (cf.frequency === 'one_off') return;
    if (cf.linkedRuleId && state.recurringRules.some((r) => r.id === cf.linkedRuleId)) {
      showToast('此項目已同步至「固定收支」');
      return;
    }

    const ruleId = `rec_prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const recObj =
      cf.frequency === 'monthly'
        ? { frequency: 'monthly', interval: 1, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null }
        : cf.frequency === 'quarterly'
        ? { frequency: 'interval', interval: 3, intervalUnit: 'month', monthDays: [], endType: 'never', endDate: null, maxCount: null }
        : { frequency: 'yearly', interval: 1, intervalUnit: 'year', monthDays: [], endType: 'never', endDate: null, maxCount: null };

    state.recurringRules.push({
      id: ruleId,
      type: cf.type,
      currency: prop.currency,
      amountCents: cf.amountCents,
      isVariableAmount: false,
      excludeFromTotals: false,
      categoryId: cf.type === 'income' ? 'rent' : 'housing',
      personId: prop.personId || '',
      note: `${prop.name} - ${cf.name}`,
      startDate: todayStr,
      recurrence: recObj,
      excludedDates: [],
      occurrences: {},
      createdAt: Date.now(),
    });
    list[idx] = { ...cf, linkedRuleId: ruleId };
    prop.propertyCashflows = list;
    prop.updatedAt = Date.now();
    saveState();
    renderPropertyCashflowsModal();
    renderCurrentView();
    showToast(`已同步「${cf.name}」至固定收支`);
  }

  function renderModalCryptoStakingPills() {
    const noBtn = document.getElementById('crypto-modal-staking-no');
    const yesBtn = document.getElementById('crypto-modal-staking-yes');
    if (noBtn) {
      noBtn.classList.toggle('is-active', !ui.modalCryptoStaking);
      noBtn.setAttribute('aria-pressed', String(!ui.modalCryptoStaking));
    }
    if (yesBtn) {
      yesBtn.classList.toggle('is-active', ui.modalCryptoStaking);
      yesBtn.setAttribute('aria-pressed', String(ui.modalCryptoStaking));
    }
    const inputs = document.getElementById('crypto-modal-staking-inputs');
    if (inputs) inputs.hidden = !ui.modalCryptoStaking;
  }

  function openCryptoStakingModal(assetId) {
    const asset = (state.assets || []).find((a) => a.id === assetId && a.assetType === 'other' && a.otherCategory === 'crypto');
    if (!asset) return;
    ui.pendingCryptoAssetId = asset.id;
    ui.modalCryptoStaking = Boolean(asset.isStaking);
    document.getElementById('modal-crypto-staking-title').textContent = `${asset.cryptoSymbol} 質押利息試算／更新`;
    document.getElementById('crypto-modal-subtitle').textContent = `${asset.name}｜幣種 ${asset.cryptoSymbol}｜計價貨幣 ${asset.currency}${asset.costCents ? `｜購入成本 ${formatMoney(asset.costCents, asset.currency)}` : ''}`;
    document.getElementById('crypto-modal-qty').value = String(asset.cryptoQuantity);
    document.getElementById('crypto-modal-value').value = (asset.currentValueCents / 100).toFixed(2);
    document.getElementById('crypto-modal-apy').value = asset.stakingApyPct ? String(asset.stakingApyPct) : '';
    document.getElementById('crypto-modal-staking-start').value = asset.stakingStartDate || '';
    document.getElementById('crypto-modal-sim-days').value = '365';
    document.getElementById('crypto-modal-error').hidden = true;
    renderModalCryptoStakingPills();
    renderCryptoStakingModalPreview();
    openModal('modal-crypto-staking');
  }

  function renderCryptoStakingModalPreview() {
    const asset = (state.assets || []).find((a) => a.id === ui.pendingCryptoAssetId && a.assetType === 'other' && a.otherCategory === 'crypto');
    const box = document.getElementById('crypto-modal-preview');
    if (!asset || !box) return;
    box.textContent = '';

    const qty = parsePositiveDecimal(document.getElementById('crypto-modal-qty').value, 8) || 0;
    const valCents = parseAmountToCents(document.getElementById('crypto-modal-value').value) || 0;
    const isStaking = Boolean(ui.modalCryptoStaking);
    const apy = parseCryptoApyPercent(document.getElementById('crypto-modal-apy').value) || 0;
    const startRaw = document.getElementById('crypto-modal-staking-start').value;
    const simDaysRaw = Number(document.getElementById('crypto-modal-sim-days').value);
    const simDays = Number.isFinite(simDaysRaw) && simDaysRaw > 0 ? Math.min(3650, Math.round(simDaysRaw)) : 365;
    const sym = asset.cryptoSymbol;
    const cur = asset.currency;

    if (!qty || !valCents) {
      box.appendChild(createEl('div', 'subtle-note', '請輸入大於 0 的持有數量及目前估算價值以計算預估利息。'));
      return;
    }

    if (!isStaking) {
      box.appendChild(createEl('div', 'subtle-note', `目前為「未質押」狀態，不會產生質押利息。持有 ${dispCryptoQty(qty)} ${sym}，現值 ${formatMoney(valCents, cur)}。${cur !== 'HKD' && state.showHKDEquivalent ? `（折算港幣 ≈ ${formatMoney(toHkdCents(valCents, cur, state.ratesToHKD), 'HKD')}）` : ''}`));
      return;
    }

    if (apy <= 0) {
      box.appendChild(createEl('div', 'subtle-note', '請輸入大於 0% 的目前 APY 以計算質押利息。'));
      return;
    }

    const cm = calculateCryptoStakingMetrics({
      assetType: 'other',
      otherCategory: 'crypto',
      cryptoSymbol: sym,
      cryptoQuantity: qty,
      costCents: asset.costCents || null,
      currentValueCents: valCents,
      isStaking: true,
      stakingApyPct: apy,
      stakingStartDate: parseLocalDate(startRaw) ? startRaw : '',
    }, todayStr);
    const sim = calculateCryptoPeriodInterest(qty, valCents, apy, simDays);

    const grid = createEl('div', 'crypto-preview-grid');
    const addRow = (label, value, cls = '') => {
      const r = createEl('div', 'settle-summary-row');
      r.appendChild(createEl('span', '', label));
      r.appendChild(createEl('strong', cls, value));
      grid.appendChild(r);
    };
    addRow('日均利息', `+${dispCryptoQty(cm.dailyRewardQty)} ${sym} (${formatMoney(cm.dailyInterestCents, cur)})`, 'pnl-up');
    addRow('月均利息', `+${dispCryptoQty(cm.monthlyRewardQty)} ${sym} (${formatMoney(cm.monthlyInterestCents, cur)})`, 'pnl-up');
    addRow('預計年利息', `+${dispCryptoQty(cm.annualRewardQty)} ${sym} (${formatMoney(cm.annualInterestCents, cur)})`, 'pnl-up');
    addRow(`試算 ${simDays} 天利息`, `+${dispCryptoQty(sim.rewardQty)} ${sym} (${formatMoney(sim.interestCents, cur)})`, 'pnl-up');
    addRow('1 年後總量', `${dispCryptoQty(cm.qtyAfter1Year)} ${sym}`);
    addRow('1 年後預估總值', formatMoney(cm.valueAfter1YearCents, cur));
    box.appendChild(grid);

    if (cm.stakingDays !== null) {
      const acc = createEl('div', 'settle-summary-row total-row');
      acc.appendChild(createEl('span', '', `已質押 ${cm.stakingDays} 天累計（自 ${startRaw}）`));
      acc.appendChild(createEl('strong', 'pnl-up', `+${dispCryptoQty(cm.accruedRewardQty)} ${sym} (${formatMoney(cm.accruedInterestCents, cur)})`));
      box.appendChild(acc);
    }
    if (cur !== 'HKD' && state.showHKDEquivalent) {
      box.appendChild(createEl('div', 'field-hint', `折算港幣參考：年息 ≈ ${formatMoney(toHkdCents(cm.annualInterestCents, cur, state.ratesToHKD), 'HKD')}｜${simDays} 天利息 ≈ ${formatMoney(toHkdCents(sim.interestCents, cur, state.ratesToHKD), 'HKD')}`));
    }
  }

  function saveCryptoStakingModal() {
    const asset = (state.assets || []).find((a) => a.id === ui.pendingCryptoAssetId && a.assetType === 'other' && a.otherCategory === 'crypto');
    if (!asset) return;
    const errEl = document.getElementById('crypto-modal-error');
    errEl.hidden = true;
    const qty = parsePositiveDecimal(document.getElementById('crypto-modal-qty').value, 8);
    if (!qty) { errEl.textContent = '請輸入大於 0 的持有數量（最多 8 位小數）。'; errEl.hidden = false; return; }
    const valCents = parseAmountToCents(document.getElementById('crypto-modal-value').value);
    if (!valCents) { errEl.textContent = '請輸入大於 0 的目前估算價值。'; errEl.hidden = false; return; }
    const isStaking = Boolean(ui.modalCryptoStaking);
    let stakingApyPct = 0;
    if (isStaking) {
      const apy = parseCryptoApyPercent(document.getElementById('crypto-modal-apy').value);
      if (apy === null || apy <= 0) { errEl.textContent = '質押中請輸入有效的 APY（大於 0% 且不超過 1000%）。'; errEl.hidden = false; return; }
      stakingApyPct = Math.round(apy * 10000) / 10000;
    }
    const startRaw = document.getElementById('crypto-modal-staking-start').value;
    const cleanQty = Math.round(qty * 1e8) / 1e8;
    const valChanged = asset.currentValueCents !== valCents || asset.cryptoQuantity !== cleanQty;
    asset.cryptoQuantity = cleanQty;
    asset.currentValueCents = valCents;
    asset.isStaking = isStaking;
    asset.stakingApyPct = stakingApyPct;
    asset.stakingStartDate = isStaking && parseLocalDate(startRaw) ? startRaw : '';
    if (valChanged) {
      const unitP = Math.round(((valCents / 100) / cleanQty) * 1e6) / 1e6;
      const updated = applyCryptoPriceUpdate(asset, unitP, formatLocalDate(new Date()), '手動更新');
      asset.cryptoUnitPrice = updated.cryptoUnitPrice;
      asset.cryptoPriceDate = updated.cryptoPriceDate;
      asset.cryptoPriceSource = updated.cryptoPriceSource;
      asset.cryptoPriceHistory = updated.cryptoPriceHistory;
    }
    asset.updatedAt = Date.now();
    saveState();
    closeModal('modal-crypto-staking');
    renderCurrentView();
    showToast(`已更新 ${asset.cryptoSymbol} 質押與估值設定`);
  }

  function openUpdateValuationModal(assetId) {
    const asset = (state.assets || []).find((a) => a.id === assetId && a.assetType === 'property');
    if (!asset) return;
    ui.pendingValuationAssetId = asset.id;
    document.getElementById('val-update-subtitle').textContent = `${asset.name}｜買入成本 ${formatMoney(asset.costCents, asset.currency)}｜現估值 ${formatMoney(asset.currentValueCents, asset.currency)}${asset.valuationDate ? `（${asset.valuationDate}）` : ''}`;
    document.getElementById('val-update-amount').value = (asset.currentValueCents / 100).toFixed(2);
    document.getElementById('val-update-date').value = todayStr;
    document.getElementById('val-update-source').value = asset.valuationSource || '';
    document.getElementById('val-update-mortgage').value = '';
    document.getElementById('val-update-error').hidden = true;

    const histEl = document.getElementById('val-update-history');
    const hist = normalizeValuationHistory(asset.valuationHistory).slice().reverse();
    histEl.textContent = '';
    if (hist.length > 0) {
      histEl.appendChild(createEl('div', 'field-label', `估值歷史（最近 ${hist.length} 筆）`));
      for (const h of hist.slice(0, 10)) {
        const row = createEl('div', 'val-history-item');
        row.appendChild(createEl('span', 'val-history-meta', `${h.date}${h.source ? ` · ${h.source}` : ''}`));
        row.appendChild(createEl('strong', '', formatMoney(h.valueCents, asset.currency)));
        histEl.appendChild(row);
      }
      histEl.hidden = false;
    } else {
      histEl.hidden = true;
    }

    renderValuationModalPreview();
    openModal('modal-update-valuation');
    document.getElementById('val-update-amount').focus();
    document.getElementById('val-update-amount').select();
  }

  function renderValuationModalPreview() {
    const box = document.getElementById('val-update-preview');
    const asset = (state.assets || []).find((a) => a.id === ui.pendingValuationAssetId && a.assetType === 'property');
    if (!box || !asset) return;
    const valCents = parseAmountToCents(document.getElementById('val-update-amount').value);
    const mortRaw = document.getElementById('val-update-mortgage').value.trim();
    const mortCents = mortRaw ? parseAmountToCentsAllowZero(mortRaw) : (asset.mortgageCents || 0);
    box.textContent = '';
    if (!valCents || mortCents === null) {
      box.textContent = '請輸入有效估值及按揭金額以預覽最新淨值與升跌。';
      return;
    }
    const netCents = valCents - mortCents;
    const pnlCost = valCents - asset.costCents;
    const pctCost = asset.costCents > 0 ? (pnlCost / asset.costCents) * 100 : null;
    const diffPrev = valCents - asset.currentValueCents;
    const pctPrev = asset.currentValueCents > 0 ? (diffPrev / asset.currentValueCents) * 100 : null;

    box.appendChild(createEl('div', '', `最新物業淨值：${formatMoney(netCents, asset.currency)}（尚欠按揭 ${formatMoney(mortCents, asset.currency)}）`));
    const l2 = createEl('div', '');
    l2.appendChild(document.createTextNode('對比買入成本：'));
    l2.appendChild(createEl('strong', getPnlClass(pnlCost), formatSignedPnl(pnlCost, asset.currency, pctCost)));
    box.appendChild(l2);
    const l3 = createEl('div', '');
    l3.appendChild(document.createTextNode('對比上次估值：'));
    l3.appendChild(createEl('strong', getPnlClass(diffPrev), formatSignedPnl(diffPrev, asset.currency, pctPrev)));
    box.appendChild(l3);
  }

  function savePropertyValuation() {
    const errEl = document.getElementById('val-update-error');
    errEl.hidden = true;
    const assetIdx = (state.assets || []).findIndex((a) => a.id === ui.pendingValuationAssetId && a.assetType === 'property');
    if (assetIdx === -1) return;

    const valCents = parseAmountToCents(document.getElementById('val-update-amount').value);
    if (!valCents) {
      errEl.textContent = '請輸入大於 0 的有效估算總值。';
      errEl.hidden = false;
      return;
    }
    const dateVal = document.getElementById('val-update-date').value;
    if (!parseLocalDate(dateVal)) {
      errEl.textContent = '請選擇有效的估值日期。';
      errEl.hidden = false;
      return;
    }
    const mortRaw = document.getElementById('val-update-mortgage').value.trim();
    const mortCents = mortRaw ? parseAmountToCentsAllowZero(mortRaw) : null;
    if (mortRaw && mortCents === null) {
      errEl.textContent = '尚欠按揭金額無效。';
      errEl.hidden = false;
      return;
    }
    const source = document.getElementById('val-update-source').value.trim().slice(0, 40);

    state.assets[assetIdx] = applyPropertyValuationUpdate(state.assets[assetIdx], valCents, dateVal, source, mortCents);
    ui.pendingValuationAssetId = null;
    saveState();
    closeModal('modal-update-valuation');
    renderCurrentView();
    showToast(`已更新「${state.assets[assetIdx].name}」${dateVal} 估值`);
  }

  function handleExportAssetsCsv() {
    const includeDeps = state.assetSettings ? state.assetSettings.includeActiveDeposits !== false : true;
    const hasDeposits = includeDeps && (state.passiveIncomes || []).some((d) => !d.settled);
    if ((state.assets || []).length === 0 && !hasDeposits) {
      showToast('目前沒有資產紀錄可供匯出');
      return;
    }
    triggerDownload(
      generateAssetsCsv(state.assets || [], state.passiveIncomes || [], state.ratesToHKD, getPersonName, state.assetSettings),
      `assets_${todayStr}.csv`,
      'text/csv;charset=utf-8'
    );
    showToast('已匯出資產計算明細 CSV');
  }

  function renderAssetRowActions(asset) {
    const wrap = createEl('div', 'deposit-actions');
    if (ui.confirmDeleteAssetId === asset.id) {
      const yb = createEl('button', 'btn-danger', '確認刪除');
      yb.type = 'button';
      yb.addEventListener('click', () => deleteAsset(asset.id));
      const nb = createEl('button', 'row-btn', '取消');
      nb.type = 'button';
      nb.addEventListener('click', () => { ui.confirmDeleteAssetId = null; renderAssetsView(); });
      wrap.appendChild(yb);
      wrap.appendChild(nb);
      return wrap;
    }
    if (asset.assetType === 'stock') {
      const qBtn = createEl('button', 'fill-bill-btn', '更新收市價');
      qBtn.type = 'button';
      qBtn.addEventListener('click', () => openBatchPricesModal(asset.id));
      wrap.appendChild(qBtn);
    } else if (asset.assetType === 'property') {
      const vBtn = createEl('button', 'fill-bill-btn', '更新估值');
      vBtn.type = 'button';
      vBtn.addEventListener('click', () => openUpdateValuationModal(asset.id));
      const cfBtn = createEl('button', 'row-btn', '收支管理');
      cfBtn.type = 'button';
      cfBtn.addEventListener('click', () => openPropertyCashflowsModal(asset.id));
      wrap.appendChild(vBtn);
      wrap.appendChild(cfBtn);
    } else if (asset.assetType === 'other' && asset.otherCategory === 'crypto') {
      const sBtn = createEl('button', 'fill-bill-btn', '質押／試算');
      sBtn.type = 'button';
      sBtn.addEventListener('click', () => openCryptoStakingModal(asset.id));
      wrap.appendChild(sBtn);
    }
    const eBtn = createEl('button', 'row-btn', '編輯');
    eBtn.type = 'button';
    eBtn.addEventListener('click', () => startEditAsset(asset.id));
    const dBtn = createEl('button', 'row-btn danger', '刪除');
    dBtn.type = 'button';
    dBtn.addEventListener('click', () => { ui.confirmDeleteAssetId = asset.id; renderAssetsView(); });
    wrap.appendChild(eBtn);
    wrap.appendChild(dBtn);
    return wrap;
  }

  function renderAssetSectionCard(title, subtotalHkdCents, headers, buildRowsFn, emptyText) {
    const card = createEl('section', 'panel ledger-panel');
    const head = createEl('div', 'ledger-header');
    const tWrap = createEl('div', 'ledger-title-wrap');
    tWrap.appendChild(createEl('h3', 'panel-title', title));
    head.appendChild(tWrap);
    head.appendChild(createEl('span', 'asset-section-subtotal', `小計折算港幣：${formatMoney(subtotalHkdCents, 'HKD')}`));
    card.appendChild(head);

    const wrap = createEl('div', 'passive-table-wrap');
    const rows = buildRowsFn();
    if (rows.length === 0) {
      wrap.appendChild(createEl('p', 'subtle-note', emptyText));
      card.appendChild(wrap);
      return card;
    }
    const table = createEl('table', 'passive-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    headers.forEach(([label, isNum]) => hr.appendChild(createEl('th', isNum ? 'num-col' : '', label)));
    thead.appendChild(hr);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    rows.forEach((tr) => tbody.appendChild(tr));
    table.appendChild(tbody);
    wrap.appendChild(table);
    card.appendChild(wrap);
    return card;
  }

  function renderNetWorthChart(agg) {
    const metaEl = document.getElementById('assets-chart-period-meta');
    const statsEl = document.getElementById('assets-chart-stats');
    const containerEl = document.getElementById('assets-chart-container');
    if (!metaEl || !statsEl || !containerEl) return;

    const range = ui.assetChartRange || 'all';
    document.querySelectorAll('[data-nw-range]').forEach((btn) => {
      const isAct = btn.dataset.nwRange === range;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    const curToday = formatLocalDate(new Date());
    const series = buildNetWorthSeries(state.netWorthHistory, range, curToday, agg, state.appStartDate);
    statsEl.textContent = '';
    containerEl.textContent = '';

    if (series.points.length === 0) {
      metaEl.textContent = '暫無歷史快照';
      containerEl.appendChild(createEl('div', 'nw-chart-empty', '新增資產後，系統會每日自動記錄淨資產快照並繪製走勢圖。'));
      return;
    }

    const prefix = series.range === 'all' ? `開始使用：${series.appStartDate} · ` : '';
    metaEl.textContent = `${prefix}自 ${series.startDate} 至 ${series.endDate}（共 ${series.snapshotCount} 日快照）`;

    const addStatChip = (label, valueText, subText, cls = '') => {
      const chip = createEl('div', `nw-stat-chip${cls ? ` ${cls}` : ''}`);
      chip.appendChild(createEl('span', 'nw-stat-label', label));
      chip.appendChild(createEl('span', 'nw-stat-val', valueText));
      if (subText) chip.appendChild(createEl('span', 'nw-stat-sub', subText));
      statsEl.appendChild(chip);
    };

    const arrow = series.direction === 'up' ? '▲ ' : series.direction === 'down' ? '▼ ' : '• ';
    const pctStr = series.changePct !== null ? `${series.changePct >= 0 ? '+' : ''}${series.changePct.toFixed(2)}%` : '—';
    const deltaChipCls = series.direction === 'up' ? 'is-up' : series.direction === 'down' ? 'is-down' : '';
    addStatChip(
      `期內升跌（${series.rangeLabel}）`,
      `${arrow}${formatMoney(series.changeCents, 'HKD', { signed: true })}`,
      series.hasEnoughPoints ? `幅度 ${pctStr}` : '首日基準記錄',
      deltaChipCls
    );
    addStatChip('期初淨值', formatMoney(series.startCents, 'HKD'), series.startDate);
    addStatChip('最新淨值', formatMoney(series.endCents, 'HKD'), series.endDate);
    addStatChip('期內最高', formatMoney(series.maxCents, 'HKD'), series.maxDate);
    addStatChip('期內最低', formatMoney(series.minCents, 'HKD'), series.minDate);

    const geo = computeNetWorthChartGeometry(series.points);
    const strokeVar = series.direction === 'up' ? 'var(--income)' : series.direction === 'down' ? 'var(--expense)' : 'var(--primary)';
    const svgNs = 'http://www.w3.org/2000/svg';
    const svgEl = (tag, attrs = {}) => {
      const el = document.createElementNS(svgNs, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
      return el;
    };

    const wrap = createEl('div', 'nw-chart-wrap');
    const svg = svgEl('svg', {
      class: 'nw-chart-svg',
      viewBox: `0 0 ${geo.width} ${geo.height}`,
      role: 'img',
      'aria-label': '資產淨值走勢圖',
    });

    const defs = svgEl('defs');
    const gradId = 'nw-area-grad';
    const grad = svgEl('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': strokeVar, 'stop-opacity': '0.24' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': strokeVar, 'stop-opacity': '0.02' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    const rightX = geo.width - geo.padRight;
    for (const t of geo.yTicks) {
      svg.appendChild(svgEl('line', {
        x1: geo.padLeft,
        y1: t.y,
        x2: rightX,
        y2: t.y,
        stroke: 'var(--border)',
        'stroke-width': '1',
        'stroke-dasharray': '3 3',
      }));
      const lbl = svgEl('text', {
        x: geo.padLeft - 8,
        y: t.y + 4,
        'text-anchor': 'end',
        fill: 'var(--ink-muted)',
        'font-size': '10.5',
      });
      lbl.textContent = formatCompactHkd(t.valueCents);
      svg.appendChild(lbl);
    }

    svg.appendChild(svgEl('line', {
      x1: geo.padLeft,
      y1: geo.baselineY,
      x2: rightX,
      y2: geo.baselineY,
      stroke: 'var(--ink-muted)',
      'stroke-opacity': '0.45',
      'stroke-width': '1',
      'stroke-dasharray': '4 4',
    }));

    if (geo.coords.length >= 2) {
      svg.appendChild(svgEl('path', { d: geo.areaPath, fill: `url(#${gradId})` }));
      svg.appendChild(svgEl('path', {
        d: geo.linePath,
        fill: 'none',
        stroke: strokeVar,
        'stroke-width': '2.5',
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      }));
    }

    if (geo.coords.length <= 18) {
      for (const c of geo.coords) {
        svg.appendChild(svgEl('circle', {
          cx: c.x,
          cy: c.y,
          r: c.index === geo.coords.length - 1 ? 4.5 : 3,
          fill: c.index === geo.coords.length - 1 ? strokeVar : 'var(--surface)',
          stroke: strokeVar,
          'stroke-width': '2',
        }));
      }
    } else {
      const lastC = geo.coords[geo.coords.length - 1];
      svg.appendChild(svgEl('circle', {
        cx: lastC.x,
        cy: lastC.y,
        r: 4.5,
        fill: strokeVar,
        stroke: 'var(--surface)',
        'stroke-width': '2',
      }));
    }

    for (const xt of geo.xTicks) {
      const tEl = svgEl('text', {
        x: xt.x,
        y: geo.height - 8,
        'text-anchor': xt.anchor,
        fill: 'var(--ink-muted)',
        'font-size': '10.5',
      });
      tEl.textContent = xt.label;
      svg.appendChild(tEl);
    }

    const hoverLine = svgEl('line', {
      x1: geo.padLeft,
      y1: geo.padTop,
      x2: geo.padLeft,
      y2: geo.padTop + geo.plotH,
      stroke: 'var(--ink-muted)',
      'stroke-opacity': '0.6',
      'stroke-width': '1',
      'stroke-dasharray': '3 3',
      visibility: 'hidden',
    });
    const hoverHalo = svgEl('circle', { cx: 0, cy: 0, r: 8, fill: strokeVar, 'fill-opacity': '0.2', visibility: 'hidden' });
    const hoverDot = svgEl('circle', { cx: 0, cy: 0, r: 4.5, fill: strokeVar, stroke: 'var(--surface)', 'stroke-width': '2', visibility: 'hidden' });
    svg.appendChild(hoverLine);
    svg.appendChild(hoverHalo);
    svg.appendChild(hoverDot);

    const tooltip = createEl('div', 'nw-chart-tooltip tabular');
    tooltip.hidden = true;

    const showTooltipForCoord = (c) => {
      hoverLine.setAttribute('x1', String(c.x));
      hoverLine.setAttribute('x2', String(c.x));
      hoverLine.setAttribute('visibility', 'visible');
      hoverHalo.setAttribute('cx', String(c.x));
      hoverHalo.setAttribute('cy', String(c.y));
      hoverHalo.setAttribute('visibility', 'visible');
      hoverDot.setAttribute('cx', String(c.x));
      hoverDot.setAttribute('cy', String(c.y));
      hoverDot.setAttribute('visibility', 'visible');

      const p = c.point;
      tooltip.textContent = '';
      tooltip.appendChild(createEl('div', 'nw-tooltip-date', `${p.date}${p.isAnchor ? '（期初結轉）' : ''}`));
      const addRow = (k, v, cls = '') => {
        const row = createEl('div', 'nw-tooltip-row');
        row.appendChild(createEl('span', '', k));
        row.appendChild(createEl('strong', cls, v));
        tooltip.appendChild(row);
      };
      addRow('淨資產', formatMoney(p.netWorthHkdCents, 'HKD'));
      if (series.points.length >= 2) {
        const diffStart = p.netWorthHkdCents - series.startCents;
        const pctStart = series.startCents > 0 ? `${diffStart >= 0 ? '+' : ''}${((diffStart / series.startCents) * 100).toFixed(2)}%` : '—';
        addRow('較期初', `${formatMoney(diffStart, 'HKD', { signed: true })} (${pctStart})`, getPnlClass(diffStart));
      }
      if (c.index > 0) {
        const prevP = series.points[c.index - 1];
        const diffDay = p.netWorthHkdCents - prevP.netWorthHkdCents;
        addRow('較前點', formatMoney(diffDay, 'HKD', { signed: true }), getPnlClass(diffDay));
      }
      addRow('總資產', formatMoney(p.grossTotalHkdCents, 'HKD'));
      if (p.liabilitiesHkdCents > 0) {
        addRow('按揭負債', formatMoney(p.liabilitiesHkdCents, 'HKD'));
      }
      tooltip.hidden = false;

      const wrapW = wrap.clientWidth || geo.width;
      const tipW = tooltip.offsetWidth || 190;
      const pxX = (c.x / geo.width) * wrapW;
      let leftPx = pxX + 12;
      if (leftPx + tipW > wrapW - 8) leftPx = Math.max(8, pxX - tipW - 12);
      tooltip.style.left = `${leftPx}px`;
    };

    const hideTooltip = () => {
      hoverLine.setAttribute('visibility', 'hidden');
      hoverHalo.setAttribute('visibility', 'hidden');
      hoverDot.setAttribute('visibility', 'hidden');
      tooltip.hidden = true;
    };

    const hitRect = svgEl('rect', {
      x: geo.padLeft,
      y: geo.padTop,
      width: geo.plotW,
      height: geo.plotH,
      fill: 'transparent',
      style: 'cursor: crosshair;',
    });
    const handlePointer = (ev) => {
      const rect = svg.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const svgX = ((ev.clientX - rect.left) / rect.width) * geo.width;
      let nearest = geo.coords[0];
      let bestDist = Math.abs(nearest.x - svgX);
      for (let i = 1; i < geo.coords.length; i++) {
        const d = Math.abs(geo.coords[i].x - svgX);
        if (d < bestDist) {
          bestDist = d;
          nearest = geo.coords[i];
        }
      }
      showTooltipForCoord(nearest);
    };
    hitRect.addEventListener('pointermove', handlePointer);
    hitRect.addEventListener('pointerdown', handlePointer);
    hitRect.addEventListener('pointerleave', hideTooltip);
    svg.appendChild(hitRect);

    wrap.appendChild(svg);
    wrap.appendChild(tooltip);
    containerEl.appendChild(wrap);

    const captionTxt = series.hasEnoughPoints
      ? '滑鼠懸停或點擊曲線可查看每日淨資產明細；系統會於每次資產、收市價、匯率或幣價變動時自動更新當日快照。'
      : '已記錄首日淨資產基準，日後每日開啟或更新資產時將自動繪製走勢曲線。';
    containerEl.appendChild(createEl('p', 'nw-chart-caption', captionTxt));
  }

  function renderAssetsView() {
    const includeDeps = state.assetSettings ? state.assetSettings.includeActiveDeposits !== false : true;
    const chk = document.getElementById('toggle-assets-include-deposits');
    if (chk) chk.checked = includeDeps;

    const assets = state.assets || [];
    const agg = aggregateAssets(assets, state.passiveIncomes || [], state.ratesToHKD, { includeActiveDeposits: includeDeps });

    const totalItemsCount = assets.length + (includeDeps ? agg.activeDepositsCount : 0);
    document.getElementById('assets-stats-count').textContent = `資產 ${totalItemsCount} 項`;
    document.getElementById('assets-stats-stock-date').textContent = agg.latestStockCloseDate ? `股票收市日：${agg.latestStockCloseDate}` : '股票收市日：—';
    const cryptoDateEl = document.getElementById('assets-stats-crypto-date');
    if (cryptoDateEl) {
      cryptoDateEl.textContent = agg.latestCryptoPriceDate ? `幣價更新：${agg.latestCryptoPriceDate}` : '幣價更新：—';
    }
    const cryptoAutoChk = document.getElementById('toggle-crypto-auto-update');
    if (cryptoAutoChk) {
      cryptoAutoChk.checked = !state.cryptoAutoSettings || state.cryptoAutoSettings.autoUpdateEnabled !== false;
    }

    document.querySelectorAll('[data-asset-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.assetFilter === ui.assetFilter);
    });

    // KPI 1: Net Worth (Forbes-style daily ticker)
    const kpiNet = document.getElementById('assets-kpi-net');
    kpiNet.textContent = '';
    const delta = calculateNetWorthDailyDelta(agg.netWorthHkdCents, state.netWorthHistory, todayStr, agg.dailyMarketChangeHkdCents);
    const tickCls = ui.lastAssetsNetWorthCents !== null && ui.lastAssetsNetWorthCents !== agg.netWorthHkdCents
      ? (agg.netWorthHkdCents > ui.lastAssetsNetWorthCents ? ' forbes-tick-up' : ' forbes-tick-down')
      : '';
    ui.lastAssetsNetWorthCents = agg.netWorthHkdCents;
    const netRow = createEl('div', `kpi-amount-row primary-row tabular${tickCls}`);
    netRow.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
    netRow.appendChild(createEl('span', '', formatMoney(agg.netWorthHkdCents, 'HKD')));
    kpiNet.appendChild(netRow);
    kpiNet.appendChild(buildForbesDeltaBadge(delta, { compact: false }));
    kpiNet.appendChild(createEl('div', 'kpi-hkd-ref tabular', `總資產 ${formatMoney(agg.grossTotalHkdCents, 'HKD')}｜負債(按揭) ${formatMoney(agg.liabilitiesHkdCents, 'HKD')}`));

    // KPI 2: Liquid + Active Deposits
    const kpiLiq = document.getElementById('assets-kpi-liquid');
    kpiLiq.textContent = '';
    const liqSum = agg.liquidTotalHkdCents + (includeDeps ? agg.activeDepositsHkdCents : 0);
    const liqRow = createEl('div', 'kpi-amount-row primary-row is-income tabular');
    liqRow.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
    liqRow.appendChild(createEl('span', '', formatMoney(liqSum, 'HKD')));
    kpiLiq.appendChild(liqRow);
    kpiLiq.appendChild(createEl('div', 'kpi-hkd-ref tabular', `銀行 ${formatMoney(agg.liquidInBankHkdCents, 'HKD')} · 現金 ${formatMoney(agg.liquidNonBankHkdCents, 'HKD')}${includeDeps ? ` · 定存 ${formatMoney(agg.activeDepositsHkdCents, 'HKD')}` : ''}`));

    // KPI 3: Total P&L
    const kpiPnl = document.getElementById('assets-kpi-pnl');
    kpiPnl.textContent = '';
    const pnlRow = createEl('div', `kpi-amount-row primary-row tabular ${agg.totalPnlHkdCents > 0 ? 'is-income' : agg.totalPnlHkdCents < 0 ? 'is-expense' : ''}`);
    pnlRow.appendChild(createEl('span', 'kpi-curr-tag', 'HKD'));
    pnlRow.appendChild(createEl('span', '', formatMoney(agg.totalPnlHkdCents, 'HKD', { signed: true })));
    kpiPnl.appendChild(pnlRow);
    const cryptoDayPart = agg.cryptoDailyChangeHkdCents !== 0 ? `｜幣價單日 ${formatMoney(agg.cryptoDailyChangeHkdCents, 'HKD', { signed: true })}` : '';
    kpiPnl.appendChild(createEl('div', 'kpi-hkd-ref tabular', `股票單日 ${formatMoney(agg.stockDailyChangeHkdCents, 'HKD', { signed: true })}${cryptoDayPart}｜股票累計 ${formatMoney(agg.stockPnlHkdCents, 'HKD', { signed: true })}`));

    // Interactive Net Worth Trend Chart
    renderNetWorthChart(agg);

    // Allocation breakdown
    const allocList = document.getElementById('assets-allocation-list');
    const allocNote = document.getElementById('assets-allocation-note');
    allocList.textContent = '';
    if (agg.allocation.length === 0) {
      allocNote.textContent = '無紀錄';
      allocList.appendChild(createEl('p', 'subtle-note', '新增流動資金、股票、房產或其他資產後，會自動計算配置佔比。'));
    } else {
      allocNote.textContent = `總資產折算 ${formatMoney(agg.grossTotalHkdCents, 'HKD')}`;
      for (const b of agg.allocation) {
        const w = createEl('div', 'breakdown-item');
        const h = createEl('div', 'breakdown-item-head');
        h.appendChild(createEl('span', 'breakdown-cat', b.label));
        const vs = createEl('span', 'breakdown-value tabular', formatMoney(b.cents, 'HKD'));
        vs.appendChild(createEl('span', 'breakdown-pct', `${b.pct.toFixed(1)}%`));
        h.appendChild(vs);
        const trk = createEl('div', 'bar-track');
        const fl = createEl('div', `bar-fill ${b.barClass}`);
        fl.style.width = `${Math.max(2, b.pct)}%`;
        trk.appendChild(fl);
        w.appendChild(h);
        w.appendChild(trk);
        allocList.appendChild(w);
      }
    }

    // Categorized Sections
    const container = document.getElementById('assets-sections-container');
    container.textContent = '';
    if (assets.length === 0 && !(includeDeps && agg.activeDepositsCount > 0)) {
      const emptyPanel = createEl('section', 'panel ledger-panel');
      const em = createEl('div', 'empty-state');
      em.style.borderTop = '0';
      em.appendChild(createEl('p', 'empty-state-title', '暫未新增任何資產'));
      em.appendChild(createEl('p', 'empty-state-desc', '可記錄流動資金（銀行／現金）、股票（買入與每日收市價盈虧）、房產（成本／估值／按揭）及車輛貴重品等其他資產。'));
      const ac = createEl('div', 'empty-state-actions');
      const ab = createEl('button', 'btn-primary compact-btn', '+ 新增第一項資產');
      ab.type = 'button';
      ab.addEventListener('click', () => openNewAssetForm('liquid'));
      ac.appendChild(ab);
      em.appendChild(ac);
      emptyPanel.appendChild(em);
      container.appendChild(emptyPanel);
      return;
    }

    const showType = (t) => ui.assetFilter === 'all' || ui.assetFilter === t;

    // Liquid Funds (+ synced active time deposits)
    if (showType('liquid')) {
      const liqAssets = assets.filter((a) => a.assetType === 'liquid');
      const activeDeps = includeDeps ? (state.passiveIncomes || []).filter((d) => !d.settled) : [];
      if (liqAssets.length > 0 || activeDeps.length > 0 || ui.assetFilter === 'liquid') {
        container.appendChild(
          renderAssetSectionCard(
            '流動資金（銀行／現金）',
            agg.liquidTotalHkdCents + agg.activeDepositsHkdCents,
            [['名稱', false], ['銀行／類型', false], ['結餘金額', true], ['折算港幣', true], ['操作', true]],
            () => {
              const out = [];
              for (const a of liqAssets) {
                const tr = document.createElement('tr');
                const tdN = document.createElement('td');
                const top = createEl('div', 'deposit-inst-top');
                top.appendChild(createEl('strong', '', a.name));
                const pn = getPersonName(a.personId);
                if (pn) top.appendChild(createEl('span', 'person-badge', pn));
                tdN.appendChild(top);
                if (a.note) tdN.appendChild(createEl('div', 'deposit-note-sub', a.note));
                tr.appendChild(tdN);

                const tdB = document.createElement('td');
                const bTop = createEl('div', 'deposit-inst-top');
                bTop.appendChild(createEl('span', `bank-badge ${a.inBank ? 'is-bank' : 'is-nonbank'}`, a.inBank ? '銀行' : '非銀行'));
                bTop.appendChild(createEl('span', '', [a.bankName, getLiquidAccountTypeName(a.accountType)].filter(Boolean).join(' · ')));
                tdB.appendChild(bTop);
                tr.appendChild(tdB);

                tr.appendChild(createEl('td', 'num-col', formatMoney(a.currentValueCents, a.currency)));
                tr.appendChild(createEl('td', 'num-col', formatMoney(toHkdCents(a.currentValueCents, a.currency, state.ratesToHKD), 'HKD')));
                const tdA = createEl('td', 'num-col');
                tdA.appendChild(renderAssetRowActions(a));
                tr.appendChild(tdA);
                out.push(tr);
              }
              for (const dep of activeDeps) {
                const tr = document.createElement('tr');
                const tdN = document.createElement('td');
                const top = createEl('div', 'deposit-inst-top');
                top.appendChild(createEl('strong', '', dep.institution));
                top.appendChild(createEl('span', 'tag-remind', '定存自動同步'));
                tdN.appendChild(top);
                tdN.appendChild(createEl('div', 'deposit-note-sub tabular', `${dep.startDate} → ${dep.endDate}（${dep.annualRatePercent}%）`));
                tr.appendChild(tdN);

                const tdB = document.createElement('td');
                const bTop = createEl('div', 'deposit-inst-top');
                bTop.appendChild(createEl('span', 'bank-badge is-bank', '銀行'));
                bTop.appendChild(createEl('span', '', getPassiveTypeName(dep.passiveType)));
                tdB.appendChild(bTop);
                tr.appendChild(tdB);

                tr.appendChild(createEl('td', 'num-col', formatMoney(dep.principalCents, dep.currency)));
                tr.appendChild(createEl('td', 'num-col', formatMoney(toHkdCents(dep.principalCents, dep.currency, state.ratesToHKD), 'HKD')));
                const tdA = createEl('td', 'num-col');
                const jumpBtn = createEl('button', 'row-btn', '前往管理');
                jumpBtn.type = 'button';
                jumpBtn.addEventListener('click', () => switchTab('passive'));
                tdA.appendChild(jumpBtn);
                tr.appendChild(tdA);
                out.push(tr);
              }
              return out;
            },
            '尚未新增流動資金項目。'
          )
        );
      }
    }

    // Stocks
    if (showType('stock')) {
      const stockAssets = assets.filter((a) => a.assetType === 'stock');
      if (stockAssets.length > 0 || ui.assetFilter === 'stock') {
        container.appendChild(
          renderAssetSectionCard(
            '股票投資（對照每日收市價）',
            agg.stockValueHkdCents,
            [['股票 / 代號', false], ['買入日期 / 股數', false], ['買入價', true], ['收市價 / 日期', true], ['單日變化', true], ['總市值', true], ['累計盈虧', true], ['操作', true]],
            () => stockAssets.map((a) => {
              const m = calculateAssetMetrics(a);
              const tr = document.createElement('tr');
              const tdN = document.createElement('td');
              const top = createEl('div', 'deposit-inst-top');
              top.appendChild(createEl('strong', '', a.symbol));
              top.appendChild(createEl('span', 'curr-badge', a.market));
              const pn = getPersonName(a.personId);
              if (pn) top.appendChild(createEl('span', 'person-badge', pn));
              tdN.appendChild(top);
              tdN.appendChild(createEl('div', 'deposit-note-sub', a.name));
              tr.appendChild(tdN);

              const tdBuy = document.createElement('td');
              tdBuy.appendChild(createEl('div', 'tabular', a.buyDate));
              tdBuy.appendChild(createEl('div', 'deposit-note-sub tabular', `${uiMaskAmounts ? '••••' : a.shares} 股${a.feesCents > 0 ? ` · 費 ${formatMoney(a.feesCents, a.currency)}` : ''}`));
              tr.appendChild(tdBuy);

              tr.appendChild(createEl('td', 'num-col', uiMaskAmounts ? `${a.currency} ••••` : `${a.currency} ${a.buyPrice}`));

              const tdClose = document.createElement('td', 'num-col');
              tdClose.appendChild(createEl('div', '', uiMaskAmounts ? `${a.currency} ••••` : `${a.currency} ${a.closePrice}`));
              tdClose.appendChild(createEl('div', 'deposit-note-sub', a.closePriceDate || ''));
              tr.appendChild(tdClose);

              const tdDay = createEl('td', 'num-col');
              if (m.dailyChangeCents !== null) {
                tdDay.appendChild(createEl('div', getPnlClass(m.dailyChangeCents), formatMoney(m.dailyChangeCents, a.currency, { signed: true })));
                if (m.dailyChangePct !== null) {
                  tdDay.appendChild(createEl('div', `deposit-note-sub ${getPnlClass(m.dailyChangeCents)}`, `${m.dailyChangePct >= 0 ? '+' : ''}${m.dailyChangePct.toFixed(2)}%`));
                }
              } else {
                tdDay.appendChild(createEl('span', 'pnl-flat', '首次記錄'));
              }
              tr.appendChild(tdDay);

              tr.appendChild(createEl('td', 'num-col', formatMoney(m.grossValueCents, a.currency)));

              const tdPnl = createEl('td', 'num-col');
              tdPnl.appendChild(createEl('div', getPnlClass(m.pnlCents), formatMoney(m.pnlCents, a.currency, { signed: true })));
              if (m.pnlPct !== null) {
                tdPnl.appendChild(createEl('div', `deposit-note-sub ${getPnlClass(m.pnlCents)}`, `${m.pnlPct >= 0 ? '+' : ''}${m.pnlPct.toFixed(2)}%`));
              }
              tr.appendChild(tdPnl);

              const tdA = createEl('td', 'num-col');
              tdA.appendChild(renderAssetRowActions(a));
              tr.appendChild(tdA);
              return tr;
            }),
            '尚未新增股票投資紀錄。'
          )
        );
      }
    }

    // Property
    if (showType('property')) {
      const propAssets = assets.filter((a) => a.assetType === 'property');
      if (propAssets.length > 0 || ui.assetFilter === 'property') {
        container.appendChild(
          renderAssetSectionCard(
            '房產（成本／估算總值／按揭淨值）',
            agg.propertyNetHkdCents,
            [['物業名稱', false], ['買入成本', true], ['估算總值 / 估值日期', true], ['尚欠按揭', true], ['物業淨值', true], ['帳面升跌', true], ['房產收支（月均）', true], ['操作', true]],
            () => propAssets.map((a) => {
              const m = calculateAssetMetrics(a);
              const tr = document.createElement('tr');
              const tdN = document.createElement('td');
              const top = createEl('div', 'deposit-inst-top');
              top.appendChild(createEl('strong', '', a.name));
              const isRental = a.propertyUsage === 'rental';
              top.appendChild(createEl('span', `usage-badge ${isRental ? 'is-rental' : 'is-self'}`, getPropertyUsageName(a.propertyUsage)));
              const pn = getPersonName(a.personId);
              if (pn) top.appendChild(createEl('span', 'person-badge', pn));
              tdN.appendChild(top);
              const subParts = [a.buyDate ? `購入：${a.buyDate}` : '', a.note].filter(Boolean).join(' · ');
              if (subParts) tdN.appendChild(createEl('div', 'deposit-note-sub', subParts));
              tr.appendChild(tdN);

              tr.appendChild(createEl('td', 'num-col', formatMoney(a.costCents, a.currency)));
              const tdVal = createEl('td', 'num-col');
              tdVal.appendChild(createEl('div', '', formatMoney(a.currentValueCents, a.currency)));
              const valMeta = [a.valuationDate ? `估值日：${a.valuationDate}` : '', a.valuationSource || ''].filter(Boolean).join(' · ');
              if (valMeta) tdVal.appendChild(createEl('div', 'deposit-note-sub', valMeta));
              if (m.valuationChangeCents !== null) {
                tdVal.appendChild(createEl('div', `deposit-note-sub ${getPnlClass(m.valuationChangeCents)}`, `較上次 ${formatSignedPnl(m.valuationChangeCents, a.currency, m.valuationChangePct)}`));
              }
              tr.appendChild(tdVal);
              tr.appendChild(createEl('td', 'num-col', formatMoney(a.mortgageCents || 0, a.currency)));
              const tdNet = createEl('td', 'num-col', formatMoney(m.netValueCents, a.currency));
              tdNet.style.fontWeight = '700';
              tr.appendChild(tdNet);

              const tdPnl = createEl('td', 'num-col');
              tdPnl.appendChild(createEl('div', getPnlClass(m.pnlCents), formatMoney(m.pnlCents, a.currency, { signed: true })));
              if (m.pnlPct !== null) {
                tdPnl.appendChild(createEl('div', `deposit-note-sub ${getPnlClass(m.pnlCents)}`, `${m.pnlPct >= 0 ? '+' : ''}${m.pnlPct.toFixed(2)}%`));
              }
              tr.appendChild(tdPnl);

              const tdCf = createEl('td', 'num-col');
              const cf = m.cashflows;
              if (!cf || cf.itemCount === 0) {
                tdCf.appendChild(createEl('span', 'pnl-flat', '未設定收支'));
              } else {
                tdCf.appendChild(createEl('div', getPnlClass(cf.monthlyNetCents), `月淨 ${formatMoney(cf.monthlyNetCents, a.currency, { signed: true })}`));
                const cfParts = [];
                if (cf.monthlyIncomeCents > 0) cfParts.push(`收 ${formatMoney(cf.monthlyIncomeCents, a.currency)}`);
                if (cf.monthlyExpenseCents > 0) cfParts.push(`支 ${formatMoney(cf.monthlyExpenseCents, a.currency)}`);
                if (cfParts.length > 0) tdCf.appendChild(createEl('div', 'deposit-note-sub', cfParts.join(' · ')));
                if (cf.grossYieldPct !== null) {
                  tdCf.appendChild(createEl('div', 'deposit-note-sub', `毛回報 ${cf.grossYieldPct.toFixed(2)}% · 淨 ${cf.netYieldPct.toFixed(2)}%`));
                }
              }
              tr.appendChild(tdCf);

              const tdA = createEl('td', 'num-col');
              tdA.appendChild(renderAssetRowActions(a));
              tr.appendChild(tdA);
              return tr;
            }),
            '尚未新增房產項目。'
          )
        );
      }
    }

    // Other Assets
    if (showType('other')) {
      const otherAssets = assets.filter((a) => a.assetType === 'other');
      if (otherAssets.length > 0 || ui.assetFilter === 'other') {
        const otherTitle = agg.cryptoStakingCount > 0
          ? `其他資產（車輛、貴重品、黃金、加密貨幣、強積金等｜質押 ${agg.cryptoStakingCount} 項，年息 ≈ ${formatMoney(agg.cryptoAnnualStakingHkdCents, 'HKD')}／月 ≈ ${formatMoney(agg.cryptoMonthlyStakingHkdCents, 'HKD')}）`
          : '其他資產（車輛、貴重品、黃金、加密貨幣、強積金等）';
        container.appendChild(
          renderAssetSectionCard(
            otherTitle,
            agg.otherTotalHkdCents,
            [['名稱 / 類別', false], ['購入成本', true], ['目前估值', true], ['帳面升跌', true], ['質押利息（預估）', true], ['折算港幣', true], ['操作', true]],
            () => otherAssets.map((a) => {
              const m = calculateAssetMetrics(a, todayStr);
              const isCrypto = a.otherCategory === 'crypto' && m.crypto;
              const tr = document.createElement('tr');
              const tdN = document.createElement('td');
              const top = createEl('div', 'deposit-inst-top');
              top.appendChild(createEl('strong', '', a.name));
              if (isCrypto) {
                top.appendChild(createEl('span', 'crypto-badge', '加密貨幣'));
                top.appendChild(createEl('span', 'curr-badge', m.crypto.symbol));
                if (m.crypto.isStaking && m.crypto.apyPct > 0) {
                  top.appendChild(createEl('span', 'staking-badge', `質押 ${m.crypto.apyPct}% APY`));
                }
              } else {
                top.appendChild(createEl('span', 'tag-remind', getOtherAssetCategoryName(a.otherCategory)));
              }
              const pn = getPersonName(a.personId);
              if (pn) top.appendChild(createEl('span', 'person-badge', pn));
              tdN.appendChild(top);
              const subParts = [];
              if (isCrypto) {
                subParts.push(`持有 ${dispCryptoQty(a.cryptoQuantity)} ${m.crypto.symbol}`);
                if (m.crypto.currentUnitPrice !== null) {
                  subParts.push(`現價 ≈ ${a.currency} ${uiMaskAmounts ? '••••' : m.crypto.currentUnitPrice.toFixed(m.crypto.currentUnitPrice < 1 ? 6 : 2)}`);
                }
              }
              if (a.buyDate) subParts.push(`購入：${a.buyDate}`);
              if (a.note) subParts.push(a.note);
              if (subParts.length > 0) tdN.appendChild(createEl('div', 'deposit-note-sub tabular', subParts.join(' · ')));
              tr.appendChild(tdN);

              const tdCost = createEl('td', 'num-col');
              if (m.hasCostBasis) {
                tdCost.appendChild(createEl('div', '', formatMoney(a.costCents, a.currency)));
                if (isCrypto && m.crypto.avgBuyPrice !== null) {
                  tdCost.appendChild(createEl('div', 'deposit-note-sub tabular', `均價 ≈ ${a.currency} ${uiMaskAmounts ? '••••' : m.crypto.avgBuyPrice.toFixed(m.crypto.avgBuyPrice < 1 ? 6 : 2)}`));
                }
              } else {
                tdCost.textContent = '—';
              }
              tr.appendChild(tdCost);

              const tdVal = createEl('td', 'num-col');
              const valMain = createEl('div', '', formatMoney(a.currentValueCents, a.currency));
              valMain.style.fontWeight = '700';
              tdVal.appendChild(valMain);
              if (isCrypto) {
                const pMeta = [a.cryptoPriceDate ? `更新：${a.cryptoPriceDate}` : '', a.cryptoPriceSource || ''].filter(Boolean).join(' · ');
                if (pMeta) tdVal.appendChild(createEl('div', 'deposit-note-sub tabular', pMeta));
                if (m.crypto.dailyChangeCents !== null) {
                  tdVal.appendChild(createEl('div', `deposit-note-sub tabular ${getPnlClass(m.crypto.dailyChangeCents)}`, `單日 ${formatSignedPnl(m.crypto.dailyChangeCents, a.currency, m.crypto.dailyChangePct)}`));
                }
              }
              tr.appendChild(tdVal);

              const tdPnl = createEl('td', 'num-col');
              if (m.hasCostBasis && m.pnlCents !== null) {
                tdPnl.appendChild(createEl('div', getPnlClass(m.pnlCents), formatMoney(m.pnlCents, a.currency, { signed: true })));
                if (m.pnlPct !== null) {
                  tdPnl.appendChild(createEl('div', `deposit-note-sub ${getPnlClass(m.pnlCents)}`, `${m.pnlPct >= 0 ? '+' : ''}${m.pnlPct.toFixed(2)}%`));
                }
              } else {
                tdPnl.appendChild(createEl('span', 'pnl-flat', '—'));
              }
              tr.appendChild(tdPnl);

              const tdStake = createEl('td', 'num-col');
              if (isCrypto && m.crypto.isStaking && m.crypto.apyPct > 0) {
                tdStake.appendChild(createEl('div', 'pnl-up', `年 +${formatMoney(m.crypto.annualInterestCents, a.currency)}`));
                tdStake.appendChild(createEl('div', 'deposit-note-sub tabular', `+${dispCryptoQty(m.crypto.annualRewardQty)} ${m.crypto.symbol}/年 · 月 ${formatMoney(m.crypto.monthlyInterestCents, a.currency)}`));
                if (m.crypto.stakingDays !== null) {
                  tdStake.appendChild(createEl('div', 'deposit-note-sub tabular', `已質押 ${m.crypto.stakingDays} 天 · 累計 +${dispCryptoQty(m.crypto.accruedRewardQty)} ${m.crypto.symbol}`));
                } else {
                  tdStake.appendChild(createEl('div', 'deposit-note-sub tabular', `日均 +${formatMoney(m.crypto.dailyInterestCents, a.currency)}`));
                }
              } else if (isCrypto) {
                tdStake.appendChild(createEl('span', 'pnl-flat', '未質押'));
              } else {
                tdStake.appendChild(createEl('span', 'pnl-flat', '—'));
              }
              tr.appendChild(tdStake);

              tr.appendChild(createEl('td', 'num-col', formatMoney(toHkdCents(a.currentValueCents, a.currency, state.ratesToHKD), 'HKD')));
              const tdA = createEl('td', 'num-col');
              tdA.appendChild(renderAssetRowActions(a));
              tr.appendChild(tdA);
              return tr;
            }),
            '尚未新增車輛、貴重品或加密貨幣等其他資產。'
          )
        );
      }
    }
  }

  function renderCurrentView() {
    updateRecurringTabBadge();
    renderReminderCenter();
    renderCalendar();
    if (ui.activeTab === 'daily') renderDailyView();
    else if (ui.activeTab === 'summary') renderSummaryView();
    else if (ui.activeTab === 'recurring') renderRecurringView();
    else if (ui.activeTab === 'passive') renderPassiveView();
    else renderAssetsView();
  }

  // =========================================================
  // Actions & Mutations
  // =========================================================

  function switchTab(tab) {
    ui.activeTab = tab;
    ['daily', 'summary', 'recurring', 'passive', 'assets'].forEach((t) => {
      const btn = document.getElementById(`tab-${t}`);
      const sec = document.getElementById(`view-${t}`);
      const active = t === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      sec.hidden = !active;
    });
    if (tab === 'summary') { ui.summaryYear = ui.calYear; ui.summaryMonth = ui.calMonth; }
    if (tab === 'recurring') { ui.billsYear = ui.calYear; ui.billsMonth = ui.calMonth; }
    ui.confirmDeleteId = null;
    ui.confirmDeleteRuleId = null;
    renderCurrentView();
  }

  function selectDate(dateStr, { syncFormDate = true } = {}) {
    const dt = parseLocalDate(dateStr);
    if (!dt) return;
    ui.selectedDate = dateStr;
    ui.calYear = dt.getFullYear();
    ui.calMonth = dt.getMonth();
    ui.confirmDeleteId = null;
    if (syncFormDate) {
      document.getElementById('tx-date').value = dateStr;
      renderRecurrencePreview();
    }
    renderCurrentView();
  }

  function openNewRecurringForm() {
    resetForm({ keepDate: false });
    ui.recFreq = 'monthly';
    ui.recEndType = 'until_date';
    const dt = parseLocalDate(ui.selectedDate) || new Date();
    ui.recEndDate = addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1);
    switchTab('daily');
    renderFormState();
    document.getElementById('form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('tx-note').focus();
  }

  function resetForm({ keepDate = true } = {}) {
    ui.editingId = null;
    ui.editingRuleId = null;
    ui.recFreq = 'none';
    ui.recMonthDays = [1, 15];
    ui.recInterval = 2;
    ui.recIntervalUnit = 'month';
    ui.recEndType = 'until_date';
    const dt = parseLocalDate(ui.selectedDate) || new Date();
    ui.recEndDate = addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1);
    ui.recMaxCount = 12;
    ui.recVariableAmount = false;
    ui.recExcludeTotals = false;
    ui.formPersonId = '';
    if (!keepDate) document.getElementById('tx-date').value = ui.selectedDate;
    document.getElementById('tx-amount').value = '';
    document.getElementById('tx-note').value = '';
    hideFormError();
    renderFormState();
  }

  function showFormError(msg) {
    const errEl = document.getElementById('form-error');
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  function hideFormError() {
    const errEl = document.getElementById('form-error');
    errEl.hidden = true;
    errEl.textContent = '';
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    hideFormError();

    const dateVal = document.getElementById('tx-date').value;
    if (!parseLocalDate(dateVal)) { showFormError('請選擇有效的日期。'); return; }

    const isRec = ui.recFreq !== 'none';
    const isVar = isRec && ui.recVariableAmount;
    let amountCents = 0;

    if (!isVar) {
      const parsed = parseAmountToCents(document.getElementById('tx-amount').value);
      if (!parsed) {
        showFormError('請輸入大於 0 的有效金額（最多兩位小數）。');
        document.getElementById('tx-amount').focus();
        return;
      }
      amountCents = parsed;
    }

    const noteVal = document.getElementById('tx-note').value.trim();

    if (isRec) {
      const recObj = currentFormRecurrenceObj();
      const check = validateRecurrenceInput(dateVal, recObj);
      if (!check.valid) { showFormError(check.error); return; }
      const preview = computeRecurrencePreview(dateVal, recObj);
      if (!preview.valid) { showFormError(preview.text); return; }

      const rulePayload = {
        type: ui.formType,
        currency: ui.formCurrency,
        amountCents,
        isVariableAmount: isVar,
        excludeFromTotals: ui.recExcludeTotals,
        categoryId: ui.formCategoryId,
        personId: ui.formPersonId || '',
        note: noteVal,
        startDate: dateVal,
        recurrence: {
          frequency: recObj.frequency,
          interval: recObj.frequency === 'interval' ? recObj.interval : 1,
          intervalUnit: recObj.frequency === 'interval' ? recObj.intervalUnit : 'month',
          monthDays: recObj.frequency === 'monthly_multi' ? recObj.monthDays : [],
          endType: recObj.endType,
          endDate: recObj.endType === 'until_date' ? recObj.endDate : null,
          maxCount: recObj.endType === 'count' ? recObj.maxCount : null,
        },
      };

      if (ui.editingRuleId) {
        const idx = state.recurringRules.findIndex((r) => r.id === ui.editingRuleId);
        if (idx !== -1) {
          state.recurringRules[idx] = { ...state.recurringRules[idx], ...rulePayload };
        }
        showToast('已更新固定收支設定');
      } else {
        if (ui.editingId) state.transactions = state.transactions.filter((t) => t.id !== ui.editingId);
        state.recurringRules.push({
          id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ...rulePayload,
          excludedDates: [],
          occurrences: {},
          createdAt: Date.now(),
        });
        showToast(
          `已新增固定${ui.formType === 'income' ? '收入' : '支出'}${isVar ? '（浮動待填）' : ''}：${formatRecurrenceRuleShort(rulePayload.recurrence, dateVal)}`
        );
      }

      saveState();
      const targetDate = preview.firstDate || dateVal;
      ui.editingId = null;
      ui.editingRuleId = null;
      ui.recFreq = 'none';
      ui.recVariableAmount = false;
      ui.recExcludeTotals = false;
      selectDate(targetDate, { syncFormDate: true });
      document.getElementById('tx-amount').value = '';
      document.getElementById('tx-note').value = '';
      renderFormState();
      return;
    }

    if (ui.editingRuleId) {
      state.recurringRules = state.recurringRules.filter((r) => r.id !== ui.editingRuleId);
      const newTxId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const txFx = ui.formCurrency !== 'HKD'
        ? resolveFxRateForDate(ui.formCurrency, dateVal, state.fxRateHistory, state.ratesToHKD)
        : null;
      state.transactions.push({
        id: newTxId,
        type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents,
        ...(txFx !== null ? { fxRateToHKD: txFx } : {}),
        categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal, createdAt: Date.now(),
      });
      if (ui.formCurrency !== 'HKD' && dateVal < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[dateVal] && state.fxRateHistory[dateVal][ui.formCurrency] > 0)) {
        backfillTxHistoricalFxRate(newTxId, dateVal, ui.formCurrency);
      }
      showToast('已將固定項目轉為單次紀錄');
    } else if (ui.editingId) {
      const idx = state.transactions.findIndex((t) => t.id === ui.editingId);
      if (idx !== -1) {
        const existingTx = state.transactions[idx];
        const nextObj = { ...existingTx, type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents, categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal };
        if (ui.formCurrency === 'HKD') {
          delete nextObj.fxRateToHKD;
        } else if (dateVal === existingTx.date && ui.formCurrency === existingTx.currency && Number(existingTx.fxRateToHKD) > 0) {
          nextObj.fxRateToHKD = existingTx.fxRateToHKD;
        } else {
          nextObj.fxRateToHKD = resolveFxRateForDate(ui.formCurrency, dateVal, state.fxRateHistory, state.ratesToHKD);
          if (dateVal < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[dateVal] && state.fxRateHistory[dateVal][ui.formCurrency] > 0)) {
            backfillTxHistoricalFxRate(existingTx.id, dateVal, ui.formCurrency);
          }
        }
        state.transactions[idx] = nextObj;
      }
      showToast('已更新帳目紀錄');
    } else {
      const newTxId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const txFx = ui.formCurrency !== 'HKD'
        ? resolveFxRateForDate(ui.formCurrency, dateVal, state.fxRateHistory, state.ratesToHKD)
        : null;
      state.transactions.push({
        id: newTxId,
        type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents,
        ...(txFx !== null ? { fxRateToHKD: txFx } : {}),
        categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal, createdAt: Date.now(),
      });
      if (ui.formCurrency !== 'HKD' && dateVal < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[dateVal] && state.fxRateHistory[dateVal][ui.formCurrency] > 0)) {
        backfillTxHistoricalFxRate(newTxId, dateVal, ui.formCurrency);
      }
      showToast(`已新增 ${ui.formType === 'income' ? '收入' : '支出'}：${formatMoney(amountCents, ui.formCurrency)}`);
    }

    saveState();
    ui.editingId = null;
    ui.editingRuleId = null;
    selectDate(dateVal, { syncFormDate: true });
    document.getElementById('tx-amount').value = '';
    document.getElementById('tx-note').value = '';
    renderFormState();
  }

  function startEditTransaction(id) {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    ui.editingId = tx.id;
    ui.editingRuleId = null;
    ui.recFreq = 'none';
    ui.recVariableAmount = false;
    ui.recExcludeTotals = false;
    ui.formType = tx.type;
    ui.formCurrency = tx.currency;
    ui.formCategoryId = tx.categoryId;
    ui.formPersonId = tx.personId || '';
    document.getElementById('tx-date').value = tx.date;
    document.getElementById('tx-amount').value = (tx.amountCents / 100).toFixed(2);
    document.getElementById('tx-note').value = tx.note || '';
    hideFormError();
    if (ui.activeTab !== 'daily') switchTab('daily');
    renderFormState();
    document.getElementById('form-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    document.getElementById('tx-amount').focus();
  }

  function startEditRecurringRule(ruleId) {
    const rule = state.recurringRules.find((r) => r.id === ruleId);
    if (!rule) return;
    ui.editingId = null;
    ui.editingRuleId = rule.id;
    ui.formType = rule.type;
    ui.formCurrency = rule.currency;
    ui.formCategoryId = rule.categoryId;
    ui.formPersonId = rule.personId || '';
    ui.recFreq = rule.recurrence.frequency;
    ui.recMonthDays = rule.recurrence.monthDays.length > 0 ? [...rule.recurrence.monthDays] : [1, 15];
    ui.recInterval = rule.recurrence.interval || 2;
    ui.recIntervalUnit = rule.recurrence.intervalUnit || 'month';
    ui.recEndType = rule.recurrence.endType || 'never';
    const dt = parseLocalDate(rule.startDate) || new Date();
    ui.recEndDate = rule.recurrence.endDate || addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1);
    ui.recMaxCount = rule.recurrence.maxCount || 12;
    ui.recVariableAmount = Boolean(rule.isVariableAmount);
    ui.recExcludeTotals = Boolean(rule.excludeFromTotals);

    document.getElementById('tx-date').value = rule.startDate;
    document.getElementById('tx-amount').value = rule.isVariableAmount ? '' : (rule.amountCents / 100).toFixed(2);
    document.getElementById('tx-note').value = rule.note || '';
    hideFormError();
    if (ui.activeTab !== 'daily') switchTab('daily');
    renderFormState();
    document.getElementById('form-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function openFillBillModal(ruleId, dateStr) {
    const rule = state.recurringRules.find((r) => r.id === ruleId);
    if (!rule) return;
    ui.pendingFillBill = { ruleId, date: dateStr };
    const occ = (rule.occurrences && rule.occurrences[dateStr]) || null;
    const isIncome = rule.type === 'income';
    document.getElementById('fill-bill-subtitle').textContent = `${rule.note || getCategoryName(rule.categoryId, rule.type)}｜到期日：${dateStr}`;
    document.getElementById('fill-bill-currency').value = (occ && occ.currency) || rule.currency;
    document.getElementById('fill-bill-amount').value = occ ? (occ.amountCents / 100).toFixed(2) : '';
    document.getElementById('fill-bill-note').value = (occ && occ.note) || '';
    document.getElementById('fill-bill-paid').checked = occ ? Boolean(occ.paid) : true;
    document.getElementById('fill-bill-paid-label').textContent = isIncome ? '同時標記為已收' : '同時標記為已繳';
    document.getElementById('fill-bill-error').hidden = true;
    document.getElementById('btn-fill-reset').hidden = !(rule.isVariableAmount && occ);
    openModal('modal-fill-bill');
    document.getElementById('fill-bill-amount').focus();
  }

  function saveFillBill() {
    const errEl = document.getElementById('fill-bill-error');
    errEl.hidden = true;
    const pending = ui.pendingFillBill;
    if (!pending) return;
    const rule = state.recurringRules.find((r) => r.id === pending.ruleId);
    if (!rule) return;

    const cents = parseAmountToCentsAllowZero(document.getElementById('fill-bill-amount').value);
    if (cents === null) {
      errEl.textContent = '請輸入有效金額（可填 0 表示本期免繳，最多兩位小數）。';
      errEl.hidden = false;
      return;
    }

    const currency = document.getElementById('fill-bill-currency').value;
    const finalCurr = CURRENCIES[currency] ? currency : rule.currency;
    const note = document.getElementById('fill-bill-note').value.trim();
    const paid = document.getElementById('fill-bill-paid').checked;

    if (!rule.occurrences || typeof rule.occurrences !== 'object') rule.occurrences = {};
    const prevOcc = rule.occurrences[pending.date];
    const occFx = finalCurr === 'HKD'
      ? null
      : prevOcc && prevOcc.currency === finalCurr && Number(prevOcc.fxRateToHKD) > 0
      ? Number(prevOcc.fxRateToHKD)
      : resolveFxRateForDate(finalCurr, pending.date, state.fxRateHistory, state.ratesToHKD);
    rule.occurrences[pending.date] = {
      amountCents: cents,
      currency: finalCurr,
      ...(occFx !== null ? { fxRateToHKD: occFx } : {}),
      note,
      paid,
      paidAt: paid ? Date.now() : null,
    };

    saveState();
    closeModal('modal-fill-bill');
    renderCurrentView();
    showToast(`已儲存 ${pending.date} 實數：${formatMoney(cents, currency)}${paid ? (rule.type === 'income' ? '（已收）' : '（已繳）') : ''}`);
  }

  function resetFillBill() {
    const pending = ui.pendingFillBill;
    if (!pending) return;
    const rule = state.recurringRules.find((r) => r.id === pending.ruleId);
    if (!rule || !rule.occurrences) return;
    delete rule.occurrences[pending.date];
    saveState();
    closeModal('modal-fill-bill');
    renderCurrentView();
    showToast(`已將 ${pending.date} 重設回待填金額`);
  }

  function openRecEditModal(ruleId, dateStr) {
    const rule = state.recurringRules.find((r) => r.id === ruleId);
    if (!rule) return;
    ui.pendingRecAction = { ruleId, date: dateStr };
    document.getElementById('modal-rec-edit-desc').textContent = `「${rule.note || getCategoryName(rule.categoryId, rule.type)}」（${dateStr}）屬於固定排程項目，請選擇修改範圍：`;
    openModal('modal-rec-edit');
  }

  function openRecDeleteModal(ruleId, dateStr) {
    const rule = state.recurringRules.find((r) => r.id === ruleId);
    if (!rule) return;
    ui.pendingRecAction = { ruleId, date: dateStr };
    document.getElementById('modal-rec-delete-desc').textContent = `「${rule.note || getCategoryName(rule.categoryId, rule.type)}」（${dateStr}）屬於固定排程項目，請選擇刪除範圍：`;
    document.getElementById('btn-rec-del-future').hidden = dateStr <= rule.startDate;
    openModal('modal-rec-delete');
  }

  function deleteTransaction(id) {
    state.transactions = state.transactions.filter((t) => t.id !== id);
    ui.confirmDeleteId = null;
    if (ui.editingId === id) resetForm({ keepDate: false });
    saveState();
    renderCurrentView();
    showToast('已刪除帳目');
  }

  function deleteRecurringRule(ruleId) {
    state.recurringRules = state.recurringRules.filter((r) => r.id !== ruleId);
    if (ui.editingRuleId === ruleId) resetForm({ keepDate: false });
    saveState();
    renderCurrentView();
    showToast('已刪除整項固定收支設定');
  }

  function handleSaveCustomPerson() {
    const input = document.getElementById('input-custom-person');
    const name = input.value.trim();
    if (!name) return;
    const existing = getPeopleList().find((p) => p.name === name);
    if (existing) {
      ui.formPersonId = existing.id;
    } else {
      const id = `person_${Date.now()}`;
      if (!Array.isArray(state.customPeople)) state.customPeople = [];
      state.customPeople.push({ id, name: name.slice(0, 12) });
      ui.formPersonId = id;
      saveState();
      showToast(`已新增對象「${name.slice(0, 12)}」`);
    }
    input.value = '';
    document.getElementById('custom-person-creator').hidden = true;
    renderPersonChips();
    populatePassivePersonSelect();
    populateAssetPersonSelect();
    renderCurrentView();
  }

  function handleSaveCustomCategory() {
    const input = document.getElementById('input-custom-cat');
    const name = input.value.trim();
    if (!name) return;
    const existing = getCategoriesForType(ui.formType).find((c) => c.name === name);
    if (existing) ui.formCategoryId = existing.id;
    else {
      const id = `custom_${ui.formType}_${Date.now()}`;
      state.customCategories[ui.formType].push({ id, name, group: '自訂分類' });
      ui.formCategoryId = id;
      saveState();
      showToast(`已新增分類「${name}」`);
    }
    input.value = '';
    document.getElementById('custom-cat-creator').hidden = true;
    renderCategoryChips();
  }

  function handleConfirmCardPresets() {
    const excludeFromTotals = document.getElementById('preset-mode-reminder').checked;
    const presetRules = buildCreditCardPresetRules(ui.selectedDate, { excludeFromTotals });
    const existingNotes = new Set(state.recurringRules.map((r) => r.note));
    const toAdd = presetRules.filter((r) => !existingNotes.has(r.note));

    if (toAdd.length === 0) {
      closeModal('modal-card-preset');
      showToast('這 4 張信用卡排程已經存在');
      return;
    }

    state.recurringRules = [...state.recurringRules, ...toAdd];
    saveState();
    closeModal('modal-card-preset');
    renderCurrentView();
    showToast(`已匯入 ${toAdd.length} 張信用卡排程（${excludeFromTotals ? '僅提醒' : '計入支出'}）`);
  }

  // =========================================================
  // Demo Data, FX Modal, Export / Import
  // =========================================================

  function openModal(id) { document.getElementById(id).hidden = false; }
  function closeModal(id) { document.getElementById(id).hidden = true; }

  function handleDemoRequest() {
    if (state.transactions.length > 0 || state.recurringRules.length > 0 || (state.passiveIncomes || []).length > 0 || (state.assets || []).length > 0) {
      openModal('modal-demo');
      return;
    }
    loadDemoData('replace');
  }

  function loadDemoData(mode) {
    const demo = buildDemoData(ui.selectedDate);
    if (mode === 'merge') {
      state.transactions = [...state.transactions, ...demo.transactions];
      state.recurringRules = [...state.recurringRules, ...demo.recurringRules];
      state.passiveIncomes = [...(state.passiveIncomes || []), ...(demo.passiveIncomes || [])];
      state.assets = [...(state.assets || []), ...(demo.assets || [])];
      if (!Array.isArray(state.netWorthHistory) || state.netWorthHistory.length === 0) {
        state.netWorthHistory = demo.netWorthHistory || [];
        if (demo.appStartDate && (!state.appStartDate || demo.appStartDate < state.appStartDate)) {
          state.appStartDate = demo.appStartDate;
        }
      }
      state.fxRateHistory = normalizeFxRateHistory({ ...(demo.fxRateHistory || {}), ...(state.fxRateHistory || {}) });
    } else {
      state.transactions = demo.transactions;
      state.recurringRules = demo.recurringRules;
      state.passiveIncomes = demo.passiveIncomes || [];
      state.assets = demo.assets || [];
      state.netWorthHistory = demo.netWorthHistory || [];
      state.appStartDate = demo.appStartDate || ui.selectedDate;
      state.fxRateHistory = normalizeFxRateHistory(demo.fxRateHistory || {});
    }
    saveState();
    closeModal('modal-demo');
    renderCurrentView();
    showToast(`${mode === 'merge' ? '已合併加入' : '已載入'} ${demo.transactions.length} 筆紀錄、${demo.recurringRules.length} 項固定收支、${(demo.passiveIncomes || []).length} 筆定存及 ${(demo.assets || []).length} 項資產`);
  }

  let fxSyncInFlight = false;
  let cryptoSyncInFlight = false;
  const historicalFxInFlight = new Map();

  async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function renderFxAutoStatus(customNote = '') {
    const statusEl = document.getElementById('fx-auto-status');
    const toggleEl = document.getElementById('toggle-fx-auto-update');
    const fxs = state.fxAutoSettings || DEFAULT_FX_AUTO_SETTINGS;
    if (toggleEl) toggleEl.checked = fxs.autoUpdateEnabled !== false;
    if (!statusEl) return;
    if (customNote) {
      statusEl.textContent = customNote;
      return;
    }
    if (fxs.lastUpdatedDate) {
      const timeText = fxs.lastUpdatedAt ? formatLocalDateTime(new Date(fxs.lastUpdatedAt)) : fxs.lastUpdatedDate;
      statusEl.textContent = `最近自動更新：${timeText}${fxs.source ? `（${fxs.source}）` : ''} · 歷史外幣帳目鎖定記帳當日匯率`;
    } else {
      statusEl.textContent = '尚未自動更新 · 匯率資料來源：ExchangeRate-API / Currency API';
    }
  }

  async function fetchLatestFxRates({ force = false, silent = false } = {}) {
    if (fxSyncInFlight) return false;
    const curToday = formatLocalDate(new Date());
    if (!state.fxAutoSettings) state.fxAutoSettings = { ...DEFAULT_FX_AUTO_SETTINGS };
    if (!force && state.fxAutoSettings.autoUpdateEnabled === false) return false;
    if (!force && state.fxAutoSettings.lastUpdatedDate === curToday) return false;

    fxSyncInFlight = true;
    const btn = document.getElementById('btn-fetch-fx-now');
    if (btn) { btn.disabled = true; btn.textContent = '更新中…'; }
    if (!silent) renderFxAutoStatus('正在讀取今日最新匯率…');

    try {
      let parsed = null;
      let sourceLabel = '';
      const sources = [
        { url: 'https://open.er-api.com/v6/latest/HKD', parser: parseOpenErApiRates, label: 'ExchangeRate-API' },
        { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/hkd.min.json', parser: parseFawazCurrencyRates, label: 'Currency API (CDN)' },
        { url: 'https://latest.currency-api.pages.dev/v1/currencies/hkd.min.json', parser: parseFawazCurrencyRates, label: 'Currency API' },
      ];
      for (const s of sources) {
        try {
          const json = await fetchJsonWithTimeout(s.url, 9000);
          const res = s.parser(json);
          if (res && res.rates) {
            parsed = res;
            sourceLabel = s.label;
            break;
          }
        } catch {}
      }
      if (!parsed) throw new Error('所有匯率介面暫時無法連線');

      state.ratesToHKD = { ...state.ratesToHKD, ...parsed.rates, HKD: 1 };
      state.fxRateHistory = upsertFxRateSnapshot(state.fxRateHistory, curToday, state.ratesToHKD);
      state.fxAutoSettings = {
        ...state.fxAutoSettings,
        lastUpdatedDate: curToday,
        lastUpdatedAt: Date.now(),
        source: sourceLabel,
      };
      saveState();

      for (const code of CURRENCY_ORDER) {
        if (code === 'HKD') continue;
        const inp = document.getElementById(`fx-rate-${code}`);
        if (inp && state.ratesToHKD[code] > 0) inp.value = String(state.ratesToHKD[code]);
      }
      renderFxAutoStatus();
      updateAmountHint();
      renderCurrentView();
      if (!silent) {
        showToast(`已更新今日匯率（1 USD ≈ ${state.ratesToHKD.USD} HKD，1 CNY ≈ ${state.ratesToHKD.CNY} HKD）`);
      }
      return true;
    } catch {
      renderFxAutoStatus('目前無法連線匯率介面，暫保留現有參考匯率（稍後會自動重試）。');
      if (!silent) showToast('更新匯率失敗，暫保留現有參考匯率');
      return false;
    } finally {
      fxSyncInFlight = false;
      if (btn) { btn.disabled = false; btn.textContent = '立即更新今日匯率'; }
    }
  }

  async function fetchHistoricalFxRateForDate(dateStr) {
    if (!parseLocalDate(dateStr)) return null;
    if (state.fxRateHistory && state.fxRateHistory[dateStr]) return state.fxRateHistory[dateStr];
    if (historicalFxInFlight.has(dateStr)) return historicalFxInFlight.get(dateStr);

    const promise = (async () => {
      const urls = [
        `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/hkd.min.json`,
        `https://${dateStr}.currency-api.pages.dev/v1/currencies/hkd.min.json`,
      ];
      for (const url of urls) {
        try {
          const json = await fetchJsonWithTimeout(url, 8000);
          const parsed = parseFawazCurrencyRates(json);
          if (parsed && parsed.rates) {
            state.fxRateHistory = upsertFxRateSnapshot(state.fxRateHistory, dateStr, parsed.rates);
            saveState();
            updateAmountHint();
            return state.fxRateHistory[dateStr] || parsed.rates;
          }
        } catch {}
      }
      return null;
    })();

    historicalFxInFlight.set(dateStr, promise);
    try {
      return await promise;
    } finally {
      historicalFxInFlight.delete(dateStr);
    }
  }

  async function backfillTxHistoricalFxRate(txId, dateStr, currency) {
    if (!txId || !dateStr || !currency || currency === 'HKD') return;
    const histRates = await fetchHistoricalFxRateForDate(dateStr);
    if (!histRates || !(histRates[currency] > 0)) return;
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx || tx.date !== dateStr || tx.currency !== currency) return;
    tx.fxRateToHKD = histRates[currency];
    saveState();
    renderCurrentView();
    showToast(`已補抓 ${dateStr} 歷史匯率：1 ${currency} = ${histRates[currency]} HKD`);
  }

  async function fetchLatestCryptoPrices({ force = false, silent = false } = {}) {
    if (cryptoSyncInFlight) return false;
    const curToday = formatLocalDate(new Date());
    if (!state.cryptoAutoSettings) state.cryptoAutoSettings = { ...DEFAULT_CRYPTO_AUTO_SETTINGS };
    const cryptoAssets = (state.assets || []).filter((a) => a.assetType === 'other' && a.otherCategory === 'crypto' && a.cryptoSymbol);
    if (cryptoAssets.length === 0) {
      if (!silent) showToast('目前沒有加密貨幣資產可供更新價格');
      return false;
    }
    if (!force && state.cryptoAutoSettings.autoUpdateEnabled === false) return false;
    if (!force && state.cryptoAutoSettings.lastUpdatedDate === curToday) return false;

    cryptoSyncInFlight = true;
    const btn = document.getElementById('btn-refresh-crypto-prices');
    if (btn) { btn.disabled = true; btn.textContent = '更新幣價中…'; }

    try {
      const updatedMap = new Map();
      const missingAssets = [];
      let fawazJson = null;
      let primarySource = '';
      const fawazUrls = [
        { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/hkd.min.json', label: 'Currency API' },
        { url: 'https://latest.currency-api.pages.dev/v1/currencies/hkd.min.json', label: 'Currency API' },
      ];
      for (const s of fawazUrls) {
        try {
          const json = await fetchJsonWithTimeout(s.url, 9000);
          if (json && json.hkd) { fawazJson = json; primarySource = s.label; break; }
        } catch {}
      }

      if (fawazJson) {
        for (const a of cryptoAssets) {
          const sym = String(a.cryptoSymbol || '').toUpperCase();
          const res = extractFawazCryptoPrices(fawazJson, [sym], a.currency, state.ratesToHKD);
          if (res[sym] > 0) updatedMap.set(a.id, { price: res[sym], source: primarySource });
          else missingAssets.push(a);
        }
      } else {
        for (const a of cryptoAssets) missingAssets.push(a);
      }

      if (missingAssets.length > 0) {
        const cgIds = Array.from(new Set(missingAssets.map((a) => COINGECKO_SYMBOL_MAP[String(a.cryptoSymbol || '').toUpperCase()]).filter(Boolean)));
        if (cgIds.length > 0) {
          try {
            const vs = CURRENCY_ORDER.map((c) => c.toLowerCase()).join(',');
            const cgJson = await fetchJsonWithTimeout(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(cgIds.join(','))}&vs_currencies=${encodeURIComponent(vs)}`, 9000);
            for (const a of missingAssets) {
              const p = extractCoinGeckoCryptoPrices(cgJson, a.cryptoSymbol, a.currency);
              if (p > 0) updatedMap.set(a.id, { price: p, source: 'CoinGecko' });
            }
          } catch {}
        }
      }

      if (updatedMap.size === 0) throw new Error('未能取得任何對應幣種價格');

      const updatedSymbols = [];
      state.assets = (state.assets || []).map((a) => {
        const hit = updatedMap.get(a.id);
        if (!hit) return a;
        updatedSymbols.push(a.cryptoSymbol);
        return applyCryptoPriceUpdate(a, hit.price, curToday, hit.source);
      });
      const sourcesUsed = Array.from(new Set(Array.from(updatedMap.values()).map((v) => v.source))).join(' / ');
      state.cryptoAutoSettings = {
        ...state.cryptoAutoSettings,
        lastUpdatedDate: curToday,
        lastUpdatedAt: Date.now(),
        source: sourcesUsed,
      };
      saveState();
      renderCurrentView();
      const unmatchedCount = cryptoAssets.length - updatedMap.size;
      if (!silent) {
        const uniqueSyms = Array.from(new Set(updatedSymbols)).join('、');
        showToast(`已更新 ${updatedMap.size} 項加密貨幣價格（${uniqueSyms}）${unmatchedCount > 0 ? `，${unmatchedCount} 項未識別` : ''}`);
      }
      return true;
    } catch {
      if (!silent) showToast('更新加密貨幣價格失敗，暫保留現有估值');
      return false;
    } finally {
      cryptoSyncInFlight = false;
      if (btn) { btn.disabled = false; btn.textContent = '更新加密貨幣價格'; }
    }
  }

  async function runDailyAutoSync() {
    if (!state.fxAutoSettings) state.fxAutoSettings = { ...DEFAULT_FX_AUTO_SETTINGS };
    if (!state.cryptoAutoSettings) state.cryptoAutoSettings = { ...DEFAULT_CRYPTO_AUTO_SETTINGS };
    if (state.fxAutoSettings.autoUpdateEnabled !== false) {
      await fetchLatestFxRates({ force: false, silent: true });
    }
    if (state.cryptoAutoSettings.autoUpdateEnabled !== false) {
      await fetchLatestCryptoPrices({ force: false, silent: true });
    }
  }

  function openFxModal() {
    const container = document.getElementById('fx-rates-form');
    container.textContent = '';
    document.getElementById('fx-show-hkd-checkbox').checked = state.showHKDEquivalent;
    document.getElementById('fx-error').hidden = true;
    renderFxAutoStatus();
    for (const code of CURRENCY_ORDER) {
      if (code === 'HKD') continue;
      const item = createEl('div', 'fx-item');
      const label = createEl('label', '', `1 ${code}（${CURRENCIES[code].name}）＝ 港幣 HKD`);
      label.setAttribute('for', `fx-rate-${code}`);
      const input = createEl('input', 'text-input tabular');
      input.type = 'number'; input.step = 'any'; input.min = '0.0001';
      input.id = `fx-rate-${code}`; input.dataset.currency = code;
      input.value = String(state.ratesToHKD[code] ?? DEFAULT_RATES_TO_HKD[code]);
      item.appendChild(label); item.appendChild(input); container.appendChild(item);
    }
    openModal('modal-fx');
  }

  function saveFxRates() {
    const errEl = document.getElementById('fx-error');
    errEl.hidden = true;
    const nextRates = { HKD: 1 };
    for (const inp of document.querySelectorAll('#fx-rates-form input[data-currency]')) {
      const val = Number(inp.value);
      if (!Number.isFinite(val) || val <= 0) {
        errEl.textContent = `${inp.dataset.currency} 匯率必須為大於 0 的數值。`;
        errEl.hidden = false;
        return;
      }
      nextRates[inp.dataset.currency] = val;
    }
    state.ratesToHKD = nextRates;
    state.fxRateHistory = upsertFxRateSnapshot(state.fxRateHistory, formatLocalDate(new Date()), nextRates);
    const autoChk = document.getElementById('toggle-fx-auto-update');
    if (autoChk) {
      if (!state.fxAutoSettings) state.fxAutoSettings = { ...DEFAULT_FX_AUTO_SETTINGS };
      state.fxAutoSettings.autoUpdateEnabled = autoChk.checked;
    }
    state.showHKDEquivalent = document.getElementById('fx-show-hkd-checkbox').checked;
    saveState();
    closeModal('modal-fx');
    updateAmountHint();
    renderCurrentView();
    showToast('已更新參考匯率設定（歷史外幣帳目保留記帳當日匯率）');
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function setExportFeedback(msg, isError = false) {
    const el = document.getElementById('export-import-feedback');
    el.textContent = msg;
    el.classList.toggle('is-error', isError);
    el.hidden = false;
  }

  function handleExportCsv() {
    const allItems = getAllScopeBounds(state, ui.selectedDate > todayStr ? ui.selectedDate : todayStr, '', '').items;
    if (allItems.length === 0) { setExportFeedback('目前沒有帳目可供匯出。', true); return; }
    triggerDownload(generateCsv(allItems, getCategoryName, state.ratesToHKD, getPersonName, state.fxRateHistory), `ledger_${todayStr}.csv`, 'text/csv;charset=utf-8');
    setExportFeedback(`已匯出 ${allItems.length} 筆紀錄（含展開的固定項目、記帳匯率與繳費狀態）為 CSV。`);
  }

  function hasFileSystemAccess() {
    return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';
  }

  function openBackupIdb() {
    return new Promise((resolve, reject) => {
      try {
        if (typeof indexedDB === 'undefined') { reject(new Error('No IDB')); return; }
        const req = indexedDB.open('hk_ledger_backup_db', 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('handles')) {
            req.result.createObjectStore('handles');
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IDB error'));
      } catch (err) {
        reject(err);
      }
    });
  }

  async function idbSaveBackupHandle(handle) {
    try {
      const db = await openBackupIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('handles', 'readwrite');
        tx.objectStore('handles').put(handle, 'backup_json');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {}
  }

  async function idbLoadBackupHandle() {
    try {
      const db = await openBackupIdb();
      const handle = await new Promise((resolve, reject) => {
        const tx = db.transaction('handles', 'readonly');
        const req = tx.objectStore('handles').get('backup_json');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return handle;
    } catch {
      return null;
    }
  }

  async function idbClearBackupHandle() {
    try {
      const db = await openBackupIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('handles', 'readwrite');
        tx.objectStore('handles').delete('backup_json');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {}
  }

  function loadAutoBackupSnapshots() {
    try {
      const raw = localStorage.getItem(AUTO_BACKUP_SNAPSHOTS_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter((s) => s && typeof s.payload === 'string' && s.at) : [];
    } catch {
      return [];
    }
  }

  function saveAutoBackupSnapshot(payloadStr) {
    try {
      const now = Date.now();
      const snaps = loadAutoBackupSnapshots();
      snaps.unshift({
        id: `snap_${now}`,
        at: now,
        label: formatLocalDateTime(new Date(now)),
        payload: payloadStr,
      });
      localStorage.setItem(AUTO_BACKUP_SNAPSHOTS_KEY, JSON.stringify(snaps.slice(0, 8)));
    } catch {}
  }

  async function writeBackupToHandle(handle, payloadStr) {
    const writable = await handle.createWritable();
    await writable.write(payloadStr);
    await writable.close();
  }

  async function pickLocalBackupFile() {
    if (!hasFileSystemAccess()) {
      try { localStorage.setItem(FIRST_VISIT_PROMPTED_KEY, '1'); } catch {}
      const banner = document.getElementById('first-visit-backup-banner');
      if (banner) banner.hidden = true;
      handleExportJson({ fromNavBar: true });
      await runAutoBackup({ trigger: 'fallback', silent: true });
      showToast('此瀏覽器不支援背景覆寫檔案；已下載初始備份 JSON 並啟用每 30 分鐘瀏覽器快照（建議使用桌面 Chrome／Edge 連結本機檔）');
      return;
    }
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: 'personal-ledger-backup.json',
        types: [{ description: 'JSON 備份檔案', accept: { 'application/json': ['.json'] } }],
      });
      autoBackupFileHandle = handle;
      await idbSaveBackupHandle(handle);
      if (!state.backupSettings) state.backupSettings = { ...DEFAULT_BACKUP_SETTINGS };
      state.backupSettings.lastBackupFileName = handle.name || 'personal-ledger-backup.json';
      try { localStorage.setItem(FIRST_VISIT_PROMPTED_KEY, '1'); } catch {}
      const firstBanner = document.getElementById('first-visit-backup-banner');
      const reauthBanner = document.getElementById('autobackup-reauth-banner');
      if (firstBanner) firstBanner.hidden = true;
      if (reauthBanner) reauthBanner.hidden = true;
      await runAutoBackup({ trigger: 'link', silent: true });
      showToast(`已建立自動備份檔「${state.backupSettings.lastBackupFileName}」，之後每 30 分鐘自動存檔`);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast('無法建立本機備份檔連結，已繼續保留瀏覽器自動快照');
    }
  }

  async function reauthLocalBackupFile() {
    if (!autoBackupFileHandle) { await pickLocalBackupFile(); return; }
    try {
      const perm = await autoBackupFileHandle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        const reauthBanner = document.getElementById('autobackup-reauth-banner');
        if (reauthBanner) reauthBanner.hidden = true;
        await runAutoBackup({ trigger: 'reauth', silent: false });
      } else {
        showToast('未獲授權寫入本機備份檔，請重新選擇或點擊授權');
      }
    } catch {
      showToast('授權失敗，請重新選擇本機備份檔');
    }
  }

  async function unlinkLocalBackupFile() {
    autoBackupFileHandle = null;
    await idbClearBackupHandle();
    if (!state.backupSettings) state.backupSettings = { ...DEFAULT_BACKUP_SETTINGS };
    state.backupSettings.lastBackupFileName = '';
    saveState();
    const reauthBanner = document.getElementById('autobackup-reauth-banner');
    if (reauthBanner) reauthBanner.hidden = true;
    renderAutoBackupPanel();
    showToast('已解除本機備份檔案連結（仍保留每 30 分鐘瀏覽器快照）');
  }

  async function runAutoBackup({ trigger = 'timer', silent = false } = {}) {
    syncTodayNetWorthSnapshot();
    const payloadStr = JSON.stringify(buildBackupPayload(state), null, 2);
    saveAutoBackupSnapshot(payloadStr);
    let wroteToFile = false;
    if (autoBackupFileHandle) {
      try {
        let perm = 'granted';
        if (typeof autoBackupFileHandle.queryPermission === 'function') {
          perm = await autoBackupFileHandle.queryPermission({ mode: 'readwrite' });
        }
        if (perm === 'granted') {
          await writeBackupToHandle(autoBackupFileHandle, payloadStr);
          wroteToFile = true;
          const rb = document.getElementById('autobackup-reauth-banner');
          if (rb) rb.hidden = true;
        } else if (perm === 'prompt' && trigger === 'timer') {
          const rb = document.getElementById('autobackup-reauth-banner');
          const rt = document.getElementById('autobackup-reauth-text');
          if (rt) rt.textContent = `檔案「${autoBackupFileHandle.name || state.backupSettings.lastBackupFileName || 'backup.json'}」需要一鍵重新授權，以恢復每 30 分鐘自動寫入。`;
          if (rb) rb.hidden = false;
        }
      } catch {}
    }
    if (!state.backupSettings) state.backupSettings = { ...DEFAULT_BACKUP_SETTINGS };
    state.backupSettings.lastBackupAt = Date.now();
    saveState();
    renderAutoBackupPanel();
    if (!silent) {
      showToast(wroteToFile ? `已自動存檔至「${autoBackupFileHandle.name}」` : '已儲存本機瀏覽器自動備份快照');
    }
  }

  function renderAutoBackupPanel() {
    const chk = document.getElementById('toggle-autobackup-enabled');
    const stEl = document.getElementById('autobackup-status-text');
    const unlinkBtn = document.getElementById('btn-unlink-backup-file');
    const listEl = document.getElementById('autobackup-snapshots-list');
    if (!stEl || !listEl) return;

    const bs = state.backupSettings || DEFAULT_BACKUP_SETTINGS;
    if (chk) chk.checked = bs.autoBackupEnabled !== false;
    if (unlinkBtn) unlinkBtn.hidden = !(autoBackupFileHandle || bs.lastBackupFileName);

    const lastStr = bs.lastBackupAt ? formatLocalDateTime(new Date(bs.lastBackupAt)) : '尚未執行';
    const nextStr = bs.autoBackupEnabled !== false
      ? formatLocalDateTime(new Date((bs.lastBackupAt || Date.now()) + AUTO_BACKUP_INTERVAL_MS))
      : '已暫停';
    const fileDesc = autoBackupFileHandle
      ? `已連結本機檔案：${autoBackupFileHandle.name}`
      : bs.lastBackupFileName
      ? `曾連結檔案：${bs.lastBackupFileName}（需重新授權或重選）`
      : hasFileSystemAccess()
      ? '尚未連結本機檔案（點擊上方按鈕即可建立並每 30 分鐘自動覆寫）'
      : '此瀏覽器不支援背景覆寫本機檔案，將自動保存於瀏覽器快照。';
    stEl.textContent = `${fileDesc}｜上次備份：${lastStr}｜下次自動存檔：${nextStr}`;

    const snaps = loadAutoBackupSnapshots();
    listEl.textContent = '';
    if (snaps.length === 0) {
      listEl.appendChild(createEl('div', 'subtle-note', '暫無瀏覽器自動快照紀錄（可按「立即自動存檔」建立）。'));
      return;
    }
    for (const s of snaps) {
      const row = createEl('div', 'autobackup-snap-row tabular');
      row.appendChild(createEl('span', '', `快照 · ${s.label}`));
      const acts = createEl('div', 'autobackup-snap-actions');
      const dl = createEl('button', 'row-btn', '下載 JSON');
      dl.type = 'button';
      dl.addEventListener('click', () => {
        triggerDownload(s.payload, `ledger_snapshot_${formatFilenameTimestamp(new Date(s.at))}.json`, 'application/json;charset=utf-8');
        showToast('已下載自動快照 JSON');
      });
      const rs = createEl('button', 'row-btn', '還原');
      rs.type = 'button';
      rs.addEventListener('click', () => {
        try {
          const res = validateImportedState(JSON.parse(s.payload));
          if (!res.valid) { setExportFeedback(`還原失敗：${res.error}`, true); return; }
          state = res.data;
          syncPrivacyUi();
          saveState();
          renderCurrentView();
          renderFormState();
          setExportFeedback(`已還原 ${s.label} 的自動備份快照。`);
          showToast(`已還原 ${s.label} 的快照`);
        } catch {
          setExportFeedback('還原失敗：快照格式無效。', true);
        }
      });
      acts.appendChild(dl);
      acts.appendChild(rs);
      row.appendChild(acts);
      listEl.appendChild(row);
    }
  }

  async function initAutoBackup() {
    const firstBanner = document.getElementById('first-visit-backup-banner');
    const setupBtn = document.getElementById('btn-first-setup-backup-path');
    if (setupBtn && !hasFileSystemAccess()) {
      setupBtn.textContent = '下載初始備份 JSON';
    }
    const handle = await idbLoadBackupHandle();
    if (handle) {
      autoBackupFileHandle = handle;
      let perm = 'prompt';
      try {
        if (typeof handle.queryPermission === 'function') {
          perm = await handle.queryPermission({ mode: 'readwrite' });
        }
      } catch {}
      if (perm === 'prompt') {
        const rb = document.getElementById('autobackup-reauth-banner');
        const rt = document.getElementById('autobackup-reauth-text');
        if (rt) rt.textContent = `檔案「${handle.name || 'personal-ledger-backup.json'}」需要一鍵重新授權，以恢復每 30 分鐘自動存檔。`;
        if (rb) rb.hidden = false;
      }
    } else {
      let prompted = false;
      try { prompted = Boolean(localStorage.getItem(FIRST_VISIT_PROMPTED_KEY)); } catch {}
      if (!prompted && firstBanner) firstBanner.hidden = false;
    }

    if (autoBackupTimerId) clearInterval(autoBackupTimerId);
    autoBackupTimerId = setInterval(() => {
      if (state.backupSettings && state.backupSettings.autoBackupEnabled === false) return;
      runAutoBackup({ trigger: 'timer', silent: true });
    }, AUTO_BACKUP_INTERVAL_MS);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      runDailyAutoSync();
      if (state.backupSettings && state.backupSettings.autoBackupEnabled === false) return;
      const last = (state.backupSettings && state.backupSettings.lastBackupAt) || 0;
      if (Date.now() - last >= AUTO_BACKUP_INTERVAL_MS) {
        runAutoBackup({ trigger: 'timer', silent: true });
      }
    });
    renderAutoBackupPanel();
  }

  function handleExportJson({ fromNavBar = false } = {}) {
    syncTodayNetWorthSnapshot();
    const payload = buildBackupPayload(state);
    triggerDownload(JSON.stringify(payload, null, 2), `ledger_backup_${formatFilenameTimestamp(new Date())}.json`, 'application/json;charset=utf-8');
    if (!state.backupSettings) state.backupSettings = { ...DEFAULT_BACKUP_SETTINGS };
    state.backupSettings.lastBackupAt = Date.now();
    saveState();
    renderAutoBackupPanel();
    const modal = document.getElementById('modal-export');
    if (modal && !modal.hidden) {
      setExportFeedback('已匯出完整備份 JSON（含單次紀錄、固定規則、定存、資產、淨值歷史與設定）。');
    }
    if (fromNavBar) showToast('已一鍵匯出完整備份 JSON');
  }

  function handleImportJson(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = validateImportedState(JSON.parse(String(reader.result)));
        if (!res.valid) { setExportFeedback(`匯入失敗：${res.error}`, true); return; }
        state = res.data;
        syncPrivacyUi();
        saveState();
        renderCurrentView();
        renderFormState();
        renderAutoBackupPanel();
        setExportFeedback(`已成功匯入 ${state.transactions.length} 筆紀錄、${state.recurringRules.length} 項固定收支、${(state.passiveIncomes || []).length} 筆定存及 ${(state.assets || []).length} 項資產。`);
        showToast('已成功匯入備份資料');
      } catch { setExportFeedback('匯入失敗：無法解析 JSON 檔案內容。', true); }
    };
    reader.onerror = () => setExportFeedback('讀取檔案失敗。', true);
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================
  // Event Binding & Init
  // =========================================================

  function bindEvents() {
    document.getElementById('tab-daily').addEventListener('click', () => switchTab('daily'));
    document.getElementById('tab-summary').addEventListener('click', () => switchTab('summary'));
    document.getElementById('tab-recurring').addEventListener('click', () => switchTab('recurring'));
    document.getElementById('tab-passive').addEventListener('click', () => switchTab('passive'));
    document.getElementById('tab-assets').addEventListener('click', () => switchTab('assets'));

    // Global reminder center & daily maturity banner
    document.getElementById('alert-monthly-bills').addEventListener('click', () => {
      ui.billsYear = todayDateObj.getFullYear();
      ui.billsMonth = todayDateObj.getMonth();
      ui.billsFilter = 'unpaid';
      switchTab('recurring');
      const sec = document.getElementById('monthly-bills-section');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('alert-deposit-maturity').addEventListener('click', () => {
      ui.passiveFilter = 'urgent';
      switchTab('passive');
    });
    document.getElementById('daily-maturity-banner').addEventListener('click', () => {
      ui.passiveFilter = 'urgent';
      switchTab('passive');
    });

    document.getElementById('btn-prev-month').addEventListener('click', () => {
      const dt = new Date(ui.calYear, ui.calMonth - 1, 1);
      ui.calYear = dt.getFullYear(); ui.calMonth = dt.getMonth(); renderCalendar();
    });
    document.getElementById('btn-next-month').addEventListener('click', () => {
      const dt = new Date(ui.calYear, ui.calMonth + 1, 1);
      ui.calYear = dt.getFullYear(); ui.calMonth = dt.getMonth(); renderCalendar();
    });
    document.getElementById('btn-today').addEventListener('click', () => selectDate(todayStr));
    document.getElementById('btn-day-today').addEventListener('click', () => selectDate(todayStr));
    document.getElementById('btn-prev-day').addEventListener('click', () => selectDate(addDays(ui.selectedDate, -1)));
    document.getElementById('btn-next-day').addEventListener('click', () => selectDate(addDays(ui.selectedDate, 1)));
    document.getElementById('input-date-jump').addEventListener('change', (e) => { if (e.target.value) selectDate(e.target.value); });
    document.getElementById('btn-mobile-add-jump').addEventListener('click', () => {
      document.getElementById('form-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    document.getElementById('daily-pending-banner').addEventListener('click', () => {
      ui.billsYear = ui.calYear;
      ui.billsMonth = ui.calMonth;
      switchTab('recurring');
    });

    // Bills month stepper, filters & reminder lead time
    document.getElementById('bills-prev-month').addEventListener('click', () => {
      const dt = new Date(ui.billsYear, ui.billsMonth - 1, 1);
      ui.billsYear = dt.getFullYear(); ui.billsMonth = dt.getMonth(); renderMonthlyBillsChecklist();
    });
    document.getElementById('bills-next-month').addEventListener('click', () => {
      const dt = new Date(ui.billsYear, ui.billsMonth + 1, 1);
      ui.billsYear = dt.getFullYear(); ui.billsMonth = dt.getMonth(); renderMonthlyBillsChecklist();
    });
    document.querySelectorAll('[data-bills-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.billsFilter = btn.dataset.billsFilter;
        renderMonthlyBillsChecklist();
      });
    });
    document.getElementById('bill-reminder-days').addEventListener('change', (e) => {
      const v = Number(e.target.value);
      if (!state.reminderSettings) state.reminderSettings = { ...DEFAULT_REMINDER_SETTINGS };
      state.reminderSettings.billLeadDays = Number.isInteger(v) && v >= 0 && v <= 31 ? v : DEFAULT_REMINDER_SETTINGS.billLeadDays;
      saveState();
      renderCurrentView();
      showToast(`已更新待繳支出提醒天數`);
    });
    document.getElementById('btn-add-monthly-bill').addEventListener('click', () => {
      openNewRecurringForm();
      ui.formType = 'expense';
      ui.formCategoryId = 'credit_card';
      ui.recFreq = 'monthly';
      ui.recEndType = 'never';
      renderFormState();
    });

    // Entry form
    document.getElementById('type-expense').addEventListener('click', () => {
      if (ui.formType !== 'expense') { ui.formType = 'expense'; ui.formCategoryId = 'credit_card'; renderFormState(); }
    });
    document.getElementById('type-income').addEventListener('click', () => {
      if (ui.formType !== 'income') { ui.formType = 'income'; ui.formCategoryId = 'salary'; renderFormState(); }
    });
    document.getElementById('tx-date').addEventListener('change', (e) => {
      renderRecurrencePreview();
      updateAmountHint();
      const d = e.target.value;
      if (ui.formCurrency !== 'HKD' && parseLocalDate(d) && d < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[d] && state.fxRateHistory[d][ui.formCurrency] > 0)) {
        fetchHistoricalFxRateForDate(d);
      }
    });

    document.getElementById('tx-recurrence-freq').addEventListener('change', (e) => {
      const wasNone = ui.recFreq === 'none';
      ui.recFreq = e.target.value;
      if (wasNone && ui.recFreq !== 'none' && !ui.recEndDate) {
        const dt = parseLocalDate(document.getElementById('tx-date').value || ui.selectedDate) || new Date();
        ui.recEndDate = addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1);
      }
      if (ui.recFreq === 'none') {
        ui.recVariableAmount = false;
        ui.recExcludeTotals = false;
      }
      hideFormError();
      renderFormState();
    });

    document.getElementById('rec-variable-amount').addEventListener('change', (e) => {
      ui.recVariableAmount = e.target.checked;
      syncAmountInputMode();
      renderRecurrencePreview();
    });
    document.getElementById('rec-exclude-totals').addEventListener('change', (e) => {
      ui.recExcludeTotals = e.target.checked;
      renderRecurrencePreview();
    });

    document.querySelectorAll('[data-month-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.recMonthDays = normalizeMonthDays(btn.dataset.monthPreset.split(',').map(Number));
        renderRecDayPicker();
        renderRecurrencePreview();
      });
    });

    document.getElementById('rec-interval-num').addEventListener('input', (e) => {
      ui.recInterval = Math.max(1, Math.floor(Number(e.target.value) || 1));
      renderRecurrencePreview();
    });
    document.getElementById('rec-interval-unit').addEventListener('change', (e) => {
      ui.recIntervalUnit = e.target.value;
      renderRecurrencePreview();
    });
    document.querySelectorAll('[data-interval-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [n, unit] = btn.dataset.intervalPreset.split(':');
        ui.recInterval = Number(n); ui.recIntervalUnit = unit;
        document.getElementById('rec-interval-num').value = n;
        document.getElementById('rec-interval-unit').value = unit;
        renderRecurrencePreview();
      });
    });

    document.querySelectorAll('[data-end-type]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.recEndType = btn.dataset.endType; renderRecurrenceControls(); });
    });
    document.getElementById('rec-end-date').addEventListener('change', (e) => { ui.recEndDate = e.target.value; renderRecurrencePreview(); });
    document.querySelectorAll('[data-end-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = document.getElementById('tx-date').value || ui.selectedDate;
        const dt = parseLocalDate(s) || new Date();
        const code = btn.dataset.endPreset;
        ui.recEndDate =
          code === '3m' ? addMonthsToDateStr(s, 3) :
          code === '6m' ? addMonthsToDateStr(s, 6) :
          code === '1y' ? addYearsClamped(dt.getFullYear(), dt.getMonth(), dt.getDate(), 1) :
          `${dt.getFullYear()}-12-31`;
        document.getElementById('rec-end-date').value = ui.recEndDate;
        renderRecurrencePreview();
      });
    });
    document.getElementById('rec-max-count').addEventListener('input', (e) => {
      ui.recMaxCount = Math.floor(Number(e.target.value) || 0);
      renderRecurrencePreview();
    });
    document.querySelectorAll('[data-count-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.recMaxCount = Number(btn.dataset.countPreset);
        document.getElementById('rec-max-count').value = String(ui.recMaxCount);
        renderRecurrencePreview();
      });
    });

    document.querySelectorAll('.currency-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.formCurrency = btn.dataset.currency;
        renderFormState();
        const d = document.getElementById('tx-date').value;
        if (ui.formCurrency !== 'HKD' && parseLocalDate(d) && d < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[d] && state.fxRateHistory[d][ui.formCurrency] > 0)) {
          fetchHistoricalFxRateForDate(d);
        }
      });
    });
    document.getElementById('tx-currency-more').addEventListener('change', (e) => {
      if (e.target.value) {
        ui.formCurrency = e.target.value;
        renderFormState();
        const d = document.getElementById('tx-date').value;
        if (ui.formCurrency !== 'HKD' && parseLocalDate(d) && d < formatLocalDate(new Date()) && !(state.fxRateHistory && state.fxRateHistory[d] && state.fxRateHistory[d][ui.formCurrency] > 0)) {
          fetchHistoricalFxRateForDate(d);
        }
      }
    });
    document.getElementById('tx-amount').addEventListener('input', () => { hideFormError(); updateAmountHint(); });
    document.getElementById('tx-form').addEventListener('submit', handleFormSubmit);
    document.getElementById('btn-cancel-edit').addEventListener('click', () => resetForm({ keepDate: false }));

    // Custom category
    document.getElementById('btn-toggle-custom-cat').addEventListener('click', () => {
      const box = document.getElementById('custom-cat-creator');
      box.hidden = !box.hidden;
      if (!box.hidden) document.getElementById('input-custom-cat').focus();
    });
    document.getElementById('btn-save-custom-cat').addEventListener('click', handleSaveCustomCategory);
    document.getElementById('btn-cancel-custom-cat').addEventListener('click', () => {
      document.getElementById('custom-cat-creator').hidden = true;
      document.getElementById('input-custom-cat').value = '';
    });
    document.getElementById('input-custom-cat').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handleSaveCustomCategory(); }
    });

    // Custom person
    document.getElementById('btn-toggle-custom-person').addEventListener('click', () => {
      const box = document.getElementById('custom-person-creator');
      box.hidden = !box.hidden;
      if (!box.hidden) document.getElementById('input-custom-person').focus();
    });
    document.getElementById('btn-save-custom-person').addEventListener('click', handleSaveCustomPerson);
    document.getElementById('btn-cancel-custom-person').addEventListener('click', () => {
      document.getElementById('custom-person-creator').hidden = true;
      document.getElementById('input-custom-person').value = '';
    });
    document.getElementById('input-custom-person').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handleSaveCustomPerson(); }
    });

    // Daily filters
    document.querySelectorAll('[data-daily-type]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.dailyFilterType = btn.dataset.dailyType; renderDailyView(); });
    });
    document.getElementById('daily-filter-currency').addEventListener('change', (e) => {
      ui.dailyFilterCurrency = e.target.value; renderDailyView();
    });
    document.getElementById('daily-filter-person').addEventListener('change', (e) => {
      ui.dailyFilterPerson = e.target.value; renderDailyView();
    });

    // Summary controls
    document.getElementById('scope-month').addEventListener('click', () => { ui.summaryScope = 'month'; renderSummaryView(); });
    document.getElementById('scope-all').addEventListener('click', () => { ui.summaryScope = 'all'; renderSummaryView(); });
    document.getElementById('summary-prev-month').addEventListener('click', () => {
      const dt = new Date(ui.summaryYear, ui.summaryMonth - 1, 1);
      ui.summaryYear = dt.getFullYear(); ui.summaryMonth = dt.getMonth(); renderSummaryView();
    });
    document.getElementById('summary-next-month').addEventListener('click', () => {
      const dt = new Date(ui.summaryYear, ui.summaryMonth + 1, 1);
      ui.summaryYear = dt.getFullYear(); ui.summaryMonth = dt.getMonth(); renderSummaryView();
    });
    document.getElementById('toggle-hkd-ref').addEventListener('change', (e) => {
      state.showHKDEquivalent = e.target.checked; saveState(); updateAmountHint(); renderCurrentView();
    });
    document.getElementById('toggle-summary-include-asset-income').addEventListener('change', (e) => {
      state.summaryIncludeAssetIncome = e.target.checked;
      saveState();
      renderSummaryView();
    });
    document.getElementById('search-query').addEventListener('input', (e) => { ui.searchQuery = e.target.value; renderSummaryView(); });
    document.getElementById('search-type').addEventListener('change', (e) => { ui.searchType = e.target.value; renderSummaryView(); });
    document.getElementById('search-category').addEventListener('change', (e) => { ui.searchCategory = e.target.value; renderSummaryView(); });
    document.getElementById('search-person').addEventListener('change', (e) => { ui.searchPerson = e.target.value; renderSummaryView(); });
    document.getElementById('search-currency').addEventListener('change', (e) => { ui.searchCurrency = e.target.value; renderSummaryView(); });
    document.getElementById('search-date-start').addEventListener('change', (e) => { ui.searchStart = e.target.value; renderSummaryView(); });
    document.getElementById('search-date-end').addEventListener('change', (e) => { ui.searchEnd = e.target.value; renderSummaryView(); });
    document.getElementById('btn-reset-search').addEventListener('click', () => {
      ui.searchQuery = ''; ui.searchType = 'all'; ui.searchCategory = 'ALL'; ui.searchPerson = 'ALL'; ui.searchCurrency = 'ALL'; ui.searchStart = ''; ui.searchEnd = '';
      document.getElementById('search-query').value = '';
      document.getElementById('search-type').value = 'all';
      document.getElementById('search-category').value = 'ALL';
      document.getElementById('search-person').value = 'ALL';
      document.getElementById('search-currency').value = 'ALL';
      document.getElementById('search-date-start').value = '';
      document.getElementById('search-date-end').value = '';
      renderSummaryView();
    });

    // Recurring tab & presets
    document.getElementById('btn-add-recurring').addEventListener('click', openNewRecurringForm);
    document.getElementById('btn-card-presets').addEventListener('click', () => openModal('modal-card-preset'));
    document.getElementById('btn-confirm-card-presets').addEventListener('click', handleConfirmCardPresets);
    document.querySelectorAll('[data-rec-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.recFilterType = btn.dataset.recFilter; renderRecurringView(); });
    });

    // Fill bill modal
    document.getElementById('btn-fill-zero').addEventListener('click', () => {
      document.getElementById('fill-bill-amount').value = '0';
      document.getElementById('fill-bill-error').hidden = true;
    });
    document.getElementById('btn-fill-save').addEventListener('click', saveFillBill);
    document.getElementById('btn-fill-reset').addEventListener('click', resetFillBill);
    document.getElementById('fill-bill-amount').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveFillBill(); }
    });

    // Recurring edit/delete choice modals
    document.getElementById('btn-rec-edit-single').addEventListener('click', () => {
      const action = ui.pendingRecAction;
      closeModal('modal-rec-edit');
      if (!action) return;
      const rule = state.recurringRules.find((r) => r.id === action.ruleId);
      if (!rule) return;
      const occ = (rule.occurrences && rule.occurrences[action.date]) || null;
      const cents = occ ? occ.amountCents : rule.amountCents;
      if (!cents || cents <= 0) {
        openFillBillModal(rule.id, action.date);
        return;
      }
      if (!rule.excludedDates.includes(action.date)) rule.excludedDates.push(action.date);
      const splitCurr = (occ && occ.currency) || rule.currency;
      const splitFx = splitCurr === 'HKD'
        ? null
        : occ && Number(occ.fxRateToHKD) > 0
        ? Number(occ.fxRateToHKD)
        : resolveFxRateForDate(splitCurr, action.date, state.fxRateHistory, state.ratesToHKD);
      const newTx = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: rule.type,
        date: action.date,
        currency: splitCurr,
        amountCents: cents,
        ...(splitFx !== null ? { fxRateToHKD: splitFx } : {}),
        categoryId: rule.categoryId,
        personId: rule.personId || '',
        note: (occ && occ.note) || rule.note,
        createdAt: Date.now(),
      };
      state.transactions.push(newTx);
      saveState();
      renderCurrentView();
      startEditTransaction(newTx.id);
      showToast(`已拆出 ${action.date} 單日紀錄供編輯`);
    });

    document.getElementById('btn-rec-edit-series').addEventListener('click', () => {
      const action = ui.pendingRecAction;
      closeModal('modal-rec-edit');
      if (action) startEditRecurringRule(action.ruleId);
    });

    document.getElementById('btn-rec-del-single').addEventListener('click', () => {
      const action = ui.pendingRecAction;
      closeModal('modal-rec-delete');
      if (!action) return;
      const rule = state.recurringRules.find((r) => r.id === action.ruleId);
      if (!rule) return;
      if (!rule.excludedDates.includes(action.date)) rule.excludedDates.push(action.date);
      saveState();
      renderCurrentView();
      showToast(`已跳過 ${action.date} 的固定紀錄`);
    });

    document.getElementById('btn-rec-del-future').addEventListener('click', () => {
      const action = ui.pendingRecAction;
      closeModal('modal-rec-delete');
      if (!action) return;
      const rule = state.recurringRules.find((r) => r.id === action.ruleId);
      if (!rule) return;
      rule.recurrence.endType = 'until_date';
      rule.recurrence.endDate = addDays(action.date, -1);
      rule.recurrence.maxCount = null;
      saveState();
      renderCurrentView();
      showToast(`已停止重複，結束日期設為 ${rule.recurrence.endDate}`);
    });

    document.getElementById('btn-rec-del-series').addEventListener('click', () => {
      const action = ui.pendingRecAction;
      closeModal('modal-rec-delete');
      if (action) deleteRecurringRule(action.ruleId);
    });

    // Header actions
    document.getElementById('btn-privacy-toggle').addEventListener('click', toggleGlobalPrivacy);
    document.getElementById('btn-quick-backup-json').addEventListener('click', () => handleExportJson({ fromNavBar: true }));
    document.getElementById('btn-load-demo').addEventListener('click', handleDemoRequest);
    document.getElementById('btn-fx-settings').addEventListener('click', openFxModal);
    document.getElementById('btn-export-import').addEventListener('click', () => {
      document.getElementById('export-import-feedback').hidden = true;
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
      renderAutoBackupPanel();
      openModal('modal-export');
    });
    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

    // Home overview strip toggles & jumps
    document.getElementById('btn-toggle-home-networth').addEventListener('click', () => {
      if (isAmountsHidden()) { showToast('已啟用頂部「一鍵隱藏全部銀碼」，請按「顯示銀碼」解除'); return; }
      if (!state.privacySettings) state.privacySettings = { ...DEFAULT_PRIVACY_SETTINGS };
      state.privacySettings.hideHomeNetWorth = !state.privacySettings.hideHomeNetWorth;
      saveState();
      renderHomeOverviewStrip();
    });
    document.getElementById('btn-toggle-home-cashflow').addEventListener('click', () => {
      if (isAmountsHidden()) { showToast('已啟用頂部「一鍵隱藏全部銀碼」，請按「顯示銀碼」解除'); return; }
      if (!state.privacySettings) state.privacySettings = { ...DEFAULT_PRIVACY_SETTINGS };
      state.privacySettings.hideHomeCashflow = !state.privacySettings.hideHomeCashflow;
      saveState();
      renderHomeOverviewStrip();
    });
    document.getElementById('btn-home-goto-assets').addEventListener('click', () => switchTab('assets'));
    document.getElementById('btn-home-goto-summary').addEventListener('click', () => {
      ui.summaryScope = 'month';
      ui.summaryYear = todayDateObj.getFullYear();
      ui.summaryMonth = todayDateObj.getMonth();
      switchTab('summary');
    });

    // Auto-backup banners & panel controls
    document.getElementById('btn-first-setup-backup-path').addEventListener('click', pickLocalBackupFile);
    document.getElementById('btn-first-dismiss-backup').addEventListener('click', () => {
      try { localStorage.setItem(FIRST_VISIT_PROMPTED_KEY, '1'); } catch {}
      document.getElementById('first-visit-backup-banner').hidden = true;
      showToast('已暫時略過；你隨時可於「匯出 / 匯入」設定本機自動備份路徑');
    });
    document.getElementById('btn-reauth-backup-file').addEventListener('click', reauthLocalBackupFile);
    document.getElementById('btn-dismiss-reauth-banner').addEventListener('click', () => {
      document.getElementById('autobackup-reauth-banner').hidden = true;
    });
    document.getElementById('toggle-autobackup-enabled').addEventListener('change', (e) => {
      if (!state.backupSettings) state.backupSettings = { ...DEFAULT_BACKUP_SETTINGS };
      state.backupSettings.autoBackupEnabled = e.target.checked;
      saveState();
      renderAutoBackupPanel();
      showToast(e.target.checked ? '已啟用每 30 分鐘自動存檔' : '已暫停每 30 分鐘自動存檔');
    });
    document.getElementById('btn-pick-backup-file').addEventListener('click', pickLocalBackupFile);
    document.getElementById('btn-run-autobackup-now').addEventListener('click', () => runAutoBackup({ trigger: 'manual', silent: false }));
    document.getElementById('btn-unlink-backup-file').addEventListener('click', unlinkLocalBackupFile);

    // Mobile drawer
    const drawer = document.getElementById('mobile-menu-drawer');
    const menuBtn = document.getElementById('btn-mobile-menu');
    menuBtn.addEventListener('click', () => {
      const willOpen = drawer.hidden;
      drawer.hidden = !willOpen;
      menuBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.getElementById('mobile-btn-privacy').addEventListener('click', () => { drawer.hidden = true; toggleGlobalPrivacy(); });
    document.getElementById('mobile-btn-quick-backup').addEventListener('click', () => { drawer.hidden = true; handleExportJson({ fromNavBar: true }); });
    document.getElementById('mobile-btn-demo').addEventListener('click', () => { drawer.hidden = true; handleDemoRequest(); });
    document.getElementById('mobile-btn-fx').addEventListener('click', () => { drawer.hidden = true; openFxModal(); });
    document.getElementById('mobile-btn-export').addEventListener('click', () => {
      drawer.hidden = true;
      document.getElementById('export-import-feedback').hidden = true;
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
      renderAutoBackupPanel();
      openModal('modal-export');
    });
    document.getElementById('mobile-btn-theme').addEventListener('click', () => { drawer.hidden = true; toggleTheme(); });

    // Modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.hidden = true; });
    });

    document.getElementById('btn-fx-save').addEventListener('click', saveFxRates);
    document.getElementById('btn-fetch-fx-now').addEventListener('click', () => fetchLatestFxRates({ force: true, silent: false }));
    document.getElementById('toggle-fx-auto-update').addEventListener('change', (e) => {
      if (!state.fxAutoSettings) state.fxAutoSettings = { ...DEFAULT_FX_AUTO_SETTINGS };
      state.fxAutoSettings.autoUpdateEnabled = e.target.checked;
      saveState();
      renderFxAutoStatus();
      showToast(e.target.checked ? '已啟用每日自動更新匯率' : '已暫停每日自動更新匯率');
      if (e.target.checked && state.fxAutoSettings.lastUpdatedDate !== formatLocalDate(new Date())) {
        fetchLatestFxRates({ force: false, silent: false });
      }
    });
    document.getElementById('btn-fx-reset').addEventListener('click', () => {
      for (const code of CURRENCY_ORDER) {
        if (code === 'HKD') continue;
        const inp = document.getElementById(`fx-rate-${code}`);
        if (inp) inp.value = String(DEFAULT_RATES_TO_HKD[code]);
      }
    });
    document.getElementById('btn-demo-merge').addEventListener('click', () => loadDemoData('merge'));
    document.getElementById('btn-demo-replace').addEventListener('click', () => loadDemoData('replace'));
    document.getElementById('btn-export-csv').addEventListener('click', handleExportCsv);
    document.getElementById('btn-export-passive-csv-modal').addEventListener('click', handleExportPassiveCsv);
    document.getElementById('btn-export-assets-csv-modal').addEventListener('click', handleExportAssetsCsv);

    // Assets tab controls
    document.getElementById('btn-toggle-asset-form').addEventListener('click', () => {
      if (ui.assetFormOpen && !ui.editingAssetId) closeAssetForm();
      else openNewAssetForm();
    });
    document.getElementById('btn-cancel-asset-edit').addEventListener('click', closeAssetForm);
    document.getElementById('btn-export-assets-csv').addEventListener('click', handleExportAssetsCsv);
    document.getElementById('btn-batch-stock-prices').addEventListener('click', () => openBatchPricesModal());
    document.getElementById('btn-refresh-crypto-prices').addEventListener('click', () => fetchLatestCryptoPrices({ force: true, silent: false }));
    document.getElementById('toggle-crypto-auto-update').addEventListener('change', (e) => {
      if (!state.cryptoAutoSettings) state.cryptoAutoSettings = { ...DEFAULT_CRYPTO_AUTO_SETTINGS };
      state.cryptoAutoSettings.autoUpdateEnabled = e.target.checked;
      saveState();
      showToast(e.target.checked ? '已啟用每日自動更新加密貨幣價格' : '已暫停每日自動更新加密貨幣價格');
      if (e.target.checked && state.cryptoAutoSettings.lastUpdatedDate !== formatLocalDate(new Date())) {
        fetchLatestCryptoPrices({ force: false, silent: false });
      }
    });
    document.getElementById('toggle-assets-include-deposits').addEventListener('change', (e) => {
      if (!state.assetSettings) state.assetSettings = { ...DEFAULT_ASSET_SETTINGS };
      state.assetSettings.includeActiveDeposits = e.target.checked;
      saveState();
      renderAssetsView();
    });
    document.querySelectorAll('[data-nw-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.assetChartRange = btn.dataset.nwRange;
        renderAssetsView();
      });
    });
    document.querySelectorAll('[data-asset-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.assetFilter = btn.dataset.assetFilter;
        renderAssetsView();
      });
    });
    document.querySelectorAll('[data-asset-form-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.assetFormType = btn.dataset.assetFormType;
        renderAssetFormType();
      });
    });
    document.getElementById('asset-stock-market').addEventListener('change', (e) => {
      const m = STOCK_MARKETS.find((x) => x.id === e.target.value);
      if (m && !ui.editingAssetId) {
        document.getElementById('asset-currency').value = m.defaultCurrency;
        renderAssetCalcPreview();
      }
    });
    [
      'asset-currency', 'asset-in-bank', 'asset-liquid-amount',
      'asset-stock-shares', 'asset-stock-buy-price', 'asset-stock-fees', 'asset-stock-close-price',
      'asset-prop-cost', 'asset-prop-value', 'asset-prop-mortgage',
      'asset-other-cost', 'asset-other-value',
      'asset-crypto-symbol', 'asset-crypto-quantity', 'asset-crypto-apy', 'asset-crypto-staking-start',
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', renderAssetCalcPreview);
      el.addEventListener('change', renderAssetCalcPreview);
    });
    document.getElementById('asset-other-category').addEventListener('change', renderOtherCategoryFields);
    document.querySelectorAll('[data-crypto-symbol-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('asset-crypto-symbol').value = btn.dataset.cryptoSymbolPreset;
        renderAssetCalcPreview();
      });
    });
    document.querySelectorAll('[data-crypto-staking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.formCryptoStaking = btn.dataset.cryptoStaking === 'yes';
        renderCryptoStakingPills();
        renderAssetCalcPreview();
      });
    });
    document.querySelectorAll('[data-modal-crypto-staking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.modalCryptoStaking = btn.dataset.modalCryptoStaking === 'yes';
        renderModalCryptoStakingPills();
        renderCryptoStakingModalPreview();
      });
    });
    document.querySelectorAll('[data-crypto-sim-days]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('crypto-modal-sim-days').value = btn.dataset.cryptoSimDays;
        renderCryptoStakingModalPreview();
      });
    });
    ['crypto-modal-qty', 'crypto-modal-value', 'crypto-modal-apy', 'crypto-modal-staking-start', 'crypto-modal-sim-days'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', renderCryptoStakingModalPreview);
      el.addEventListener('change', renderCryptoStakingModalPreview);
    });
    document.getElementById('btn-save-crypto-staking').addEventListener('click', saveCryptoStakingModal);
    document.getElementById('asset-form').addEventListener('submit', handleAssetFormSubmit);
    document.getElementById('btn-apply-paste-prices').addEventListener('click', applyPastedStockQuotes);
    document.getElementById('btn-save-batch-prices').addEventListener('click', saveBatchStockPrices);
    document.querySelectorAll('[data-prop-source-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('asset-prop-val-source').value = btn.dataset.propSourcePreset;
      });
    });
    document.querySelectorAll('[data-modal-val-source]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('val-update-source').value = btn.dataset.modalValSource;
      });
    });
    ['val-update-amount', 'val-update-mortgage'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', renderValuationModalPreview);
    });
    document.getElementById('btn-save-valuation').addEventListener('click', savePropertyValuation);
    document.querySelectorAll('[data-prop-usage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.formPropUsage = btn.dataset.propUsage;
        renderPropUsagePills();
      });
    });
    document.querySelectorAll('[data-modal-usage]').forEach((btn) => {
      btn.addEventListener('click', () => switchPropertyUsageInModal(btn.dataset.modalUsage));
    });
    document.querySelectorAll('[data-prop-cf-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [t, f, n] = btn.dataset.propCfPreset.split(':');
        document.getElementById('prop-cf-type').value = t;
        document.getElementById('prop-cf-freq').value = f;
        document.getElementById('prop-cf-name').value = n;
        document.getElementById('prop-cf-amount').focus();
      });
    });
    document.getElementById('prop-cf-form').addEventListener('submit', handlePropCfSubmit);
    document.getElementById('btn-prop-cf-cancel').addEventListener('click', resetPropCfForm);

    // Passive income tab controls
    document.getElementById('btn-toggle-passive-form').addEventListener('click', () => {
      if (ui.passiveFormOpen && !ui.editingPassiveId) closePassiveForm();
      else openNewPassiveForm();
    });
    document.getElementById('btn-cancel-passive-edit').addEventListener('click', closePassiveForm);
    document.getElementById('btn-export-passive-csv').addEventListener('click', handleExportPassiveCsv);
    document.getElementById('passive-default-remind-days').addEventListener('change', (e) => {
      const v = Number(e.target.value);
      if (!state.reminderSettings) state.reminderSettings = { ...DEFAULT_REMINDER_SETTINGS };
      state.reminderSettings.depositLeadDays = Number.isInteger(v) && v >= 0 && v <= 90 ? v : DEFAULT_REMINDER_SETTINGS.depositLeadDays;
      saveState();
      renderCurrentView();
      showToast('已更新定存預設到期提醒天數');
    });
    document.querySelectorAll('[data-passive-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.passiveFilter = btn.dataset.passiveFilter;
        renderPassiveView();
      });
    });
    ['passive-start-date', 'passive-end-date', 'passive-currency', 'passive-principal', 'passive-rate', 'passive-day-basis'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', renderPassiveCalcPreview);
      el.addEventListener('change', renderPassiveCalcPreview);
    });
    document.querySelectorAll('[data-deposit-tenure]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = document.getElementById('passive-start-date').value || todayStr;
        const code = btn.dataset.depositTenure;
        const months = code === '1m' ? 1 : code === '3m' ? 3 : code === '6m' ? 6 : 12;
        document.getElementById('passive-end-date').value = addMonthsToDateStr(s, months);
        renderPassiveCalcPreview();
      });
    });
    document.querySelectorAll('[data-remind-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('passive-remind-days').value = btn.dataset.remindPreset;
      });
    });
    document.getElementById('passive-form').addEventListener('submit', handlePassiveFormSubmit);
    document.getElementById('btn-settle-confirm').addEventListener('click', () => confirmSettleDeposit({ renewAfter: false }));
    document.getElementById('btn-settle-and-renew').addEventListener('click', () => confirmSettleDeposit({ renewAfter: true }));
    document.getElementById('btn-export-json').addEventListener('click', () => handleExportJson({ fromNavBar: false }));
    document.getElementById('input-import-json').addEventListener('change', handleImportJson);

    document.getElementById('btn-clear-all-step1').addEventListener('click', () => {
      document.getElementById('btn-clear-all-step1').hidden = true;
      document.getElementById('clear-all-confirm').hidden = false;
    });
    document.getElementById('btn-clear-all-no').addEventListener('click', () => {
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
    });
    document.getElementById('btn-clear-all-yes').addEventListener('click', () => {
      state.transactions = [];
      state.recurringRules = [];
      state.passiveIncomes = [];
      state.assets = [];
      state.netWorthHistory = [];
      state.appStartDate = formatLocalDate(new Date());
      saveState();
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
      setExportFeedback('已清空全部紀錄、固定收支、定期存款與資產項目。');
      renderCurrentView();
      showToast('已清空全部紀錄');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop:not([hidden])').forEach((m) => (m.hidden = true));
      }
    });
  }

  function init() {
    initTheme();
    syncPrivacyUi();
    syncTodayNetWorthSnapshot();
    document.getElementById('tx-date').value = ui.selectedDate;
    bindEvents();
    renderFormState();
    renderCurrentView();
    initAutoBackup();
    runDailyAutoSync();
  }

  init();
})();
