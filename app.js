(() => {
  'use strict';

  const STORAGE_KEY = 'hk_ledger_state_v1';
  const THEME_KEY = 'hk_ledger_theme_v1';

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

  const DEFAULT_INCOME_CATEGORIES = [
    { id: 'salary', name: '薪金', group: '收入分類' },
    { id: 'remuneration', name: '酬勞', group: '收入分類' },
    { id: 'rent', name: '租金', group: '收入分類' },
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

  function formatMoney(cents, currency, opts = {}) {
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

  function aggregateByCurrency(transactions, ratesToHKD = DEFAULT_RATES_TO_HKD) {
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
      const hkdVal = toHkdCents(amt, curr, ratesToHKD);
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

  function generateCsv(transactions, categoryLookupFn, ratesToHKD = DEFAULT_RATES_TO_HKD, personLookupFn = null) {
    const header = ['日期', '類型', '分類', '對象', '貨幣', '金額', '折算港幣(參考)', '固定性', '繳費狀態', '備註'];
    const sorted = [...transactions].sort((a, b) =>
      a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : b.date.localeCompare(a.date)
    );
    const rows = [header.map(escapeCsvField).join(',')];

    for (const tx of sorted) {
      const typeLabel = tx.type === 'income' ? '收入' : '支出';
      const catName = categoryLookupFn(tx.categoryId, tx.type);
      const amountDecimal = tx.isPendingAmount || tx.amountCents === null ? '待填' : (tx.amountCents / 100).toFixed(2);
      const hkdRefDecimal =
        tx.isPendingAmount || tx.amountCents === null ? '' : (toHkdCents(tx.amountCents, tx.currency, ratesToHKD) / 100).toFixed(2);
      const recCol = tx.isRecurring
        ? `固定（${formatRecurrenceRuleShort(tx.recurrence, tx.startDate || tx.date)}）`
        : '單次';
      const personName = personLookupFn && tx.personId ? personLookupFn(tx.personId) : '';
      rows.push(
        [tx.date, typeLabel, catName, personName, tx.currency, amountDecimal, hkdRefDecimal, recCol, getBillStatusLabel(tx), tx.note || '']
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
        occurrences[dateKey] = {
          amountCents: occCents,
          currency: occCurr,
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
      cleanedTx.push({
        id: typeof item.id === 'string' && item.id ? item.id : `tx_${Date.now()}_${i}`,
        type: item.type,
        date: item.date,
        currency: item.currency,
        amountCents: cents,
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

    const ratesToHKD = { ...DEFAULT_RATES_TO_HKD };
    if (rawObj.ratesToHKD && typeof rawObj.ratesToHKD === 'object') {
      for (const code of Object.keys(DEFAULT_RATES_TO_HKD)) {
        if (code === 'HKD') { ratesToHKD.HKD = 1; continue; }
        const v = Number(rawObj.ratesToHKD[code]);
        if (Number.isFinite(v) && v > 0) ratesToHKD[code] = v;
      }
    }

    return {
      valid: true,
      data: {
        transactions: cleanedTx,
        recurringRules: cleanedRules,
        customCategories,
        customPeople,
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

    return { transactions, recurringRules };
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
      DEFAULT_EXPENSE_CATEGORIES,
      DEFAULT_PEOPLE,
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
    customCategories: { income: [], expense: [] },
    customPeople: [],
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
  };

  let toastTimer = null;

  function saveState() {
    try {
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
      row.appendChild(createEl('span', '', 'HK$ 0.00'));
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
  }

  function renderCalendar() {
    const label = document.getElementById('calendar-month-label');
    const grid = document.getElementById('calendar-grid');
    const countEl = document.getElementById('calendar-month-count');
    label.textContent = formatMonthLabel(ui.calYear, ui.calMonth);

    const cells = getCalendarCells(ui.calYear, ui.calMonth);
    const visibleTx = getTransactionsInRange(state, cells[0].date, cells[cells.length - 1].date);

    const activity = {};
    for (const tx of visibleTx) {
      if (!activity[tx.date]) activity[tx.date] = { income: 0, expense: 0, pending: 0 };
      if (tx.isPendingAmount || (tx.isVariableAmount && !tx.paid)) {
        activity[tx.date].pending += 1;
      }
      if (tx.type === 'income') activity[tx.date].income += 1;
      else activity[tx.date].expense += 1;
    }

    const monthKey = `${ui.calYear}-${String(ui.calMonth + 1).padStart(2, '0')}`;
    const monthItems = visibleTx.filter((tx) => getMonthKey(tx.date) === monthKey);
    countEl.textContent = `本月 ${monthItems.length} 筆`;

    // Daily view pending banner
    const monthPending = monthItems.filter((tx) => tx.isPendingAmount || (tx.isVariableAmount && !tx.paid));
    const banner = document.getElementById('daily-pending-banner');
    if (monthPending.length > 0) {
      banner.textContent = '';
      banner.appendChild(
        createEl('span', '', `${ui.calYear}年${ui.calMonth + 1}月尚有 ${monthPending.length} 筆待填／待繳浮動帳單`)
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
    hintEl.textContent = `按參考匯率 ${state.ratesToHKD[ui.formCurrency]} 折算 ≈ ${formatMoney(toHkdCents(cents, ui.formCurrency, state.ratesToHKD), 'HKD')}`;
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
    } else {
      rule.occurrences[occDate] = {
        amountCents: rule.amountCents,
        currency: rule.currency,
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
        subMeta.appendChild(createEl('span', '', `≈ ${formatMoney(toHkdCents(tx.amountCents, tx.currency, state.ratesToHKD), 'HKD')}`));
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

  function renderDailyView() {
    document.getElementById('selected-date-heading').textContent = formatDateHeading(ui.selectedDate);
    document.getElementById('input-date-jump').value = ui.selectedDate;

    const dayTxAll = getTransactionsInRange(state, ui.selectedDate, ui.selectedDate).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
    );
    const dayAgg = aggregateByCurrency(dayTxAll, state.ratesToHKD);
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
      if (!hasAnyOnDay && state.transactions.length === 0 && state.recurringRules.length === 0) {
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

  function renderCategoryBreakdown(containerId, noteId, txs, type) {
    const container = document.getElementById(containerId);
    const noteEl = document.getElementById(noteId);
    container.textContent = '';

    const filtered = txs.filter((tx) => tx.type === type && !isExcludedFromTotals(tx));
    if (filtered.length === 0) {
      noteEl.textContent = '無紀錄';
      container.appendChild(createEl('p', 'subtle-note', type === 'expense' ? '期內暫無已確定支出紀錄。' : '期內暫無已確定收入紀錄。'));
      return;
    }

    const currenciesUsed = Array.from(new Set(filtered.map((t) => t.currency)));
    const singleCurrency = currenciesUsed.length === 1 ? currenciesUsed[0] : null;
    noteEl.textContent = singleCurrency ? `以 ${singleCurrency} 計算` : '折算港幣參考';

    const byCat = new Map();
    let total = 0;

    for (const tx of filtered) {
      const val = singleCurrency ? tx.amountCents : toHkdCents(tx.amountCents, tx.currency, state.ratesToHKD);
      total += val;
      const entry = byCat.get(tx.categoryId) || { id: tx.categoryId, count: 0, total: 0 };
      entry.count += 1;
      entry.total += val;
      byCat.set(tx.categoryId, entry);
    }

    const displayCurr = singleCurrency || 'HKD';
    for (const item of Array.from(byCat.values()).sort((a, b) => b.total - a.total)) {
      const pct = total > 0 ? Math.round((item.total / total) * 1000) / 10 : 0;
      const wrap = createEl('div', 'breakdown-item');
      const head = createEl('div', 'breakdown-item-head');
      const catSpan = createEl('span', 'breakdown-cat', getCategoryName(item.id, type));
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

    const noteBanner = document.getElementById('summary-all-rec-note');
    let scopedTx = [];
    const notes = [];

    if (ui.summaryScope === 'month') {
      const mStart = formatLocalDate(new Date(ui.summaryYear, ui.summaryMonth, 1));
      const mEnd = formatLocalDate(new Date(ui.summaryYear, ui.summaryMonth, daysInMonth(ui.summaryYear, ui.summaryMonth)));
      scopedTx = getTransactionsInRange(state, mStart, mEnd);
    } else {
      const scopeRes = getAllScopeBounds(state, ui.selectedDate > todayStr ? ui.selectedDate : todayStr, ui.searchStart, ui.searchEnd);
      scopedTx = scopeRes.items;
      if (scopeRes.hasNever && !ui.searchEnd) {
        notes.push(`無結束日期的固定項目已展開至 ${scopeRes.defaultEnd}；切換「按月檢視」可瀏覽任意未來月份。`);
      }
    }

    const agg = aggregateByCurrency(scopedTx, state.ratesToHKD);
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
    renderCategoryBreakdown('income-breakdown-list', 'income-breakdown-note', scopedTx, 'income');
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
      const val = singleCurrency ? tx.amountCents : toHkdCents(tx.amountCents, tx.currency, state.ratesToHKD);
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

  function renderMonthlyBillsChecklist() {
    document.getElementById('monthly-bills-month-label').textContent = formatMonthLabel(ui.billsYear, ui.billsMonth);
    const mStart = formatLocalDate(new Date(ui.billsYear, ui.billsMonth, 1));
    const mEnd = formatLocalDate(new Date(ui.billsYear, ui.billsMonth, daysInMonth(ui.billsYear, ui.billsMonth)));

    const items = [];
    for (const rule of state.recurringRules) {
      if (!rule.isVariableAmount && rule.categoryId !== 'credit_card') continue;
      for (const occ of expandRecurringRule(rule, mStart, mEnd)) items.push(occ);
    }
    items.sort((a, b) => a.date.localeCompare(b.date));

    const pendingNum = items.filter((x) => x.isPendingAmount || !x.paid).length;
    document.getElementById('monthly-bills-count').textContent =
      items.length === 0 ? '0 筆' : pendingNum > 0 ? `待處理 ${pendingNum} / ${items.length}` : `已全部繳清 (${items.length})`;

    const listEl = document.getElementById('monthly-bills-list');
    listEl.textContent = '';

    if (items.length === 0) {
      const empty = createEl('p', 'subtle-note', '本月沒有浮動金額或信用卡固定帳單。你可按上方「+ 匯入 4 張信用卡」快速建立排程。');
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
          tx.paid ? (tx.type === 'income' ? '✓ 已收' : '✓ 已繳') : (tx.type === 'income' ? '○ 待收' : '○ 待繳')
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

  function renderCurrentView() {
    updateRecurringTabBadge();
    renderCalendar();
    if (ui.activeTab === 'daily') renderDailyView();
    else if (ui.activeTab === 'summary') renderSummaryView();
    else renderRecurringView();
  }

  // =========================================================
  // Actions & Mutations
  // =========================================================

  function switchTab(tab) {
    ui.activeTab = tab;
    ['daily', 'summary', 'recurring'].forEach((t) => {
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
      state.transactions.push({
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents, categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal, createdAt: Date.now(),
      });
      showToast('已將固定項目轉為單次紀錄');
    } else if (ui.editingId) {
      const idx = state.transactions.findIndex((t) => t.id === ui.editingId);
      if (idx !== -1) {
        state.transactions[idx] = { ...state.transactions[idx], type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents, categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal };
      }
      showToast('已更新帳目紀錄');
    } else {
      state.transactions.push({
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: ui.formType, date: dateVal, currency: ui.formCurrency, amountCents, categoryId: ui.formCategoryId, personId: ui.formPersonId || '', note: noteVal, createdAt: Date.now(),
      });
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
    const note = document.getElementById('fill-bill-note').value.trim();
    const paid = document.getElementById('fill-bill-paid').checked;

    if (!rule.occurrences || typeof rule.occurrences !== 'object') rule.occurrences = {};
    rule.occurrences[pending.date] = {
      amountCents: cents,
      currency: CURRENCIES[currency] ? currency : rule.currency,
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
    if (state.transactions.length > 0 || state.recurringRules.length > 0) {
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
    } else {
      state.transactions = demo.transactions;
      state.recurringRules = demo.recurringRules;
    }
    saveState();
    closeModal('modal-demo');
    renderCurrentView();
    showToast(`${mode === 'merge' ? '已合併加入' : '已載入'} ${demo.transactions.length} 筆單次紀錄及 ${demo.recurringRules.length} 項固定收支`);
  }

  function openFxModal() {
    const container = document.getElementById('fx-rates-form');
    container.textContent = '';
    document.getElementById('fx-show-hkd-checkbox').checked = state.showHKDEquivalent;
    document.getElementById('fx-error').hidden = true;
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
    state.showHKDEquivalent = document.getElementById('fx-show-hkd-checkbox').checked;
    saveState();
    closeModal('modal-fx');
    updateAmountHint();
    renderCurrentView();
    showToast('已更新參考匯率設定');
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
    triggerDownload(generateCsv(allItems, getCategoryName, state.ratesToHKD, getPersonName), `ledger_${todayStr}.csv`, 'text/csv;charset=utf-8');
    setExportFeedback(`已匯出 ${allItems.length} 筆紀錄（含展開的固定項目與繳費狀態）為 CSV。`);
  }

  function handleExportJson() {
    triggerDownload(JSON.stringify(state, null, 2), `ledger_backup_${todayStr}.json`, 'application/json;charset=utf-8');
    setExportFeedback('已匯出 JSON 備份檔案（含單次紀錄、固定規則與繳費紀錄）。');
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
        saveState();
        renderCurrentView();
        renderFormState();
        setExportFeedback(`已成功匯入 ${state.transactions.length} 筆單次紀錄及 ${state.recurringRules.length} 項固定收支。`);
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

    // Bills month stepper
    document.getElementById('bills-prev-month').addEventListener('click', () => {
      const dt = new Date(ui.billsYear, ui.billsMonth - 1, 1);
      ui.billsYear = dt.getFullYear(); ui.billsMonth = dt.getMonth(); renderMonthlyBillsChecklist();
    });
    document.getElementById('bills-next-month').addEventListener('click', () => {
      const dt = new Date(ui.billsYear, ui.billsMonth + 1, 1);
      ui.billsYear = dt.getFullYear(); ui.billsMonth = dt.getMonth(); renderMonthlyBillsChecklist();
    });

    // Entry form
    document.getElementById('type-expense').addEventListener('click', () => {
      if (ui.formType !== 'expense') { ui.formType = 'expense'; ui.formCategoryId = 'credit_card'; renderFormState(); }
    });
    document.getElementById('type-income').addEventListener('click', () => {
      if (ui.formType !== 'income') { ui.formType = 'income'; ui.formCategoryId = 'salary'; renderFormState(); }
    });
    document.getElementById('tx-date').addEventListener('change', renderRecurrencePreview);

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
      btn.addEventListener('click', () => { ui.formCurrency = btn.dataset.currency; renderFormState(); });
    });
    document.getElementById('tx-currency-more').addEventListener('change', (e) => {
      if (e.target.value) { ui.formCurrency = e.target.value; renderFormState(); }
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
      const newTx = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: rule.type,
        date: action.date,
        currency: (occ && occ.currency) || rule.currency,
        amountCents: cents,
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
    document.getElementById('btn-load-demo').addEventListener('click', handleDemoRequest);
    document.getElementById('btn-fx-settings').addEventListener('click', openFxModal);
    document.getElementById('btn-export-import').addEventListener('click', () => {
      document.getElementById('export-import-feedback').hidden = true;
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
      openModal('modal-export');
    });
    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

    // Mobile drawer
    const drawer = document.getElementById('mobile-menu-drawer');
    const menuBtn = document.getElementById('btn-mobile-menu');
    menuBtn.addEventListener('click', () => {
      const willOpen = drawer.hidden;
      drawer.hidden = !willOpen;
      menuBtn.setAttribute('aria-expanded', String(willOpen));
    });
    document.getElementById('mobile-btn-demo').addEventListener('click', () => { drawer.hidden = true; handleDemoRequest(); });
    document.getElementById('mobile-btn-fx').addEventListener('click', () => { drawer.hidden = true; openFxModal(); });
    document.getElementById('mobile-btn-export').addEventListener('click', () => {
      drawer.hidden = true;
      document.getElementById('export-import-feedback').hidden = true;
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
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
    document.getElementById('btn-export-json').addEventListener('click', handleExportJson);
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
      saveState();
      document.getElementById('clear-all-confirm').hidden = true;
      document.getElementById('btn-clear-all-step1').hidden = false;
      setExportFeedback('已清空全部紀錄與固定收支設定。');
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
    document.getElementById('tx-date').value = ui.selectedDate;
    bindEvents();
    renderFormState();
    renderCurrentView();
  }

  init();
})();
