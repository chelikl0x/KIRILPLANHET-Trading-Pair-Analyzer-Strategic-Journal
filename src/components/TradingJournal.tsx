import React, { useState, useEffect } from 'react';
import { JournalTrade, GlobalStats } from '../types';
import { TrendingUp, TrendingDown, RefreshCw, Plus, CheckCircle, XCircle, Calendar, PlusCircle, Trash2, Trophy, Search, X, Download, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

interface TradingJournalProps {
  onAddTradeToJournal?: (trade: JournalTrade) => void;
  livePrice?: number;
  activePairSymbol?: string;
  activePairId?: string;
}

// Initial realistic trade history to populate the terminal
const DEFAULT_TRADES: JournalTrade[] = [
  {
    id: 'tr-1',
    pairId: 'btcusd',
    symbol: 'BTC/USD',
    direction: 'BUY',
    entryPrice: 66800,
    stopLoss: 65900,
    takeProfit: 68900,
    outcome: 'WIN',
    profitLossPct: 3.14,
    pipsOrPoints: 2100,
    timestamp: '2026-05-28T14:30:00Z',
    notes: 'Пробій локального трикутника накопичення на H1, підтверджено обсягами з Binance.'
  },
  {
    id: 'tr-2',
    pairId: 'eurusd',
    symbol: 'EUR/USD',
    direction: 'BUY',
    entryPrice: 1.0820,
    stopLoss: 1.0790,
    takeProfit: 1.0880,
    outcome: 'WIN',
    profitLossPct: 0.55,
    pipsOrPoints: 60,
    timestamp: '2026-05-29T09:15:00Z',
    notes: 'Відскок від 200-EMA на H4 після стабілізації споживчої інфляції (CPI) Єврозони.'
  },
  {
    id: 'tr-3',
    pairId: 'gbpusd',
    symbol: 'GBP/USD',
    direction: 'SELL',
    entryPrice: 1.2620,
    stopLoss: 1.2655,
    takeProfit: 1.2530,
    outcome: 'LOSS',
    profitLossPct: -0.27,
    pipsOrPoints: -35,
    timestamp: '2026-05-30T11:00:00Z',
    notes: 'Помилковий пробій підтримки опору Bank of England. Ціна вибила SL по тінях свічки.'
  },
  {
    id: 'tr-4',
    pairId: 'eurusd',
    symbol: 'EUR/USD',
    direction: 'SELL',
    entryPrice: 1.0860,
    stopLoss: 1.0885,
    takeProfit: 1.0810,
    outcome: 'WIN',
    profitLossPct: 0.46,
    pipsOrPoints: 50,
    timestamp: '2026-05-30T16:45:00Z',
    notes: 'Дивергенція по RSI на 15-хвилинному графіку перед виходом за межі Bollinger Band.'
  },
  {
    id: 'tr-5',
    pairId: 'btcusd',
    symbol: 'BTC/USD',
    direction: 'SELL',
    entryPrice: 68500,
    stopLoss: 69200,
    takeProfit: 67100,
    outcome: 'LOSS',
    profitLossPct: -1.02,
    pipsOrPoints: -700,
    timestamp: '2026-05-31T03:20:00Z',
    notes: 'Ривок біткоїна вгору на фоні сильних припливів у ETF BlackRock.'
  }
];

export const TradingJournal: React.FC<TradingJournalProps> = ({ livePrice, activePairSymbol, activePairId }) => {
  const [trades, setTrades] = useState<JournalTrade[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortField, setSortField] = useState<'date' | 'profitLoss' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Load from localstorage or use defaults
  useEffect(() => {
    const loadTrades = () => {
      const stored = localStorage.getItem('tr_journal_trades');
      if (stored) {
        try {
          setTrades(JSON.parse(stored));
        } catch (e) {
          setTrades(DEFAULT_TRADES);
        }
      } else {
        setTrades(DEFAULT_TRADES);
        localStorage.setItem('tr_journal_trades', JSON.stringify(DEFAULT_TRADES));
      }
    };

    loadTrades();
    window.addEventListener('storage', loadTrades);
    return () => {
      window.removeEventListener('storage', loadTrades);
    };
  }, []);

  // Save to localstorage on trades update
  useEffect(() => {
    localStorage.setItem('tr_journal_trades', JSON.stringify(trades));
  }, [trades]);

  // Handle outcome trigger
  const handleResolveTrade = (id: string, outcome: 'WIN' | 'LOSS') => {
    setTrades(prev => prev.map(t => {
      if (t.id === id) {
        const isWin = outcome === 'WIN';
        // Mock points and reward percentage based on its risk configuration
        let calculatedPips = 0;
        let calculatedProfitPct = 0;

        if (t.pairId === 'btcusd') {
          const spread = Math.abs(t.takeProfit - t.entryPrice);
          const stopDist = Math.abs(t.entryPrice - t.stopLoss);
          calculatedPips = isWin ? Math.round(spread) : -Math.round(stopDist);
          calculatedProfitPct = parseProfitPercentage(t.entryPrice, isWin ? t.takeProfit : t.stopLoss);
        } else {
          // Forex pips
          const entry = t.entryPrice;
          const tp = t.takeProfit;
          const sl = t.stopLoss;
          const pipFactor = t.pairId === 'usd_jpy' ? 100 : 10000;
          calculatedPips = isWin 
            ? Math.round(Math.abs(tp - entry) * pipFactor) 
            : -Math.round(Math.abs(entry - sl) * pipFactor);
          
          calculatedProfitPct = isWin 
            ? Math.round((Math.abs(tp - entry) / entry) * 100 * 100) / 100
            : -Math.round((Math.abs(entry - sl) / entry) * 100 * 100) / 100;
        }

        return {
          ...t,
          outcome,
          pipsOrPoints: calculatedPips,
          profitLossPct: calculatedProfitPct
        };
      }
      return t;
    }));
  };

  const parseProfitPercentage = (entry: number, exit: number): number => {
    return parseFloat((((exit - entry) / entry) * 100).toFixed(2));
  };

  // Form states for manually adding trade to test win rates
  const [showAddForm, setShowAddForm] = useState(false);
  const [formSymbol, setFormSymbol] = useState('BTC/USD');
  const [formDirection, setFormDirection] = useState<'BUY' | 'SELL'>('BUY');
  const [formEntry, setFormEntry] = useState('');
  const [formSL, setFormSL] = useState('');
  const [formTP, setFormTP] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEntry || !formSL || !formTP) return;

    const entry = parseFloat(formEntry);
    const sl = parseFloat(formSL);
    const tp = parseFloat(formTP);

    const isCrypto = formSymbol.includes('BTC') || formSymbol.includes('USD/');
    const pairId = formSymbol.toLowerCase().replace('/', '');

    const newTrade: JournalTrade = {
      id: `tr-${Date.now()}`,
      pairId,
      symbol: formSymbol,
      direction: formDirection,
      entryPrice: entry,
      stopLoss: sl,
      takeProfit: tp,
      outcome: 'RUNNING',
      profitLossPct: 0,
      pipsOrPoints: 0,
      timestamp: new Date().toISOString(),
      notes: formNotes || 'Ручний тактичний запис.'
    };

    setTrades(prev => [newTrade, ...prev]);
    setShowAddForm(false);
    setFormNotes('');
    setFormEntry('');
    setFormSL('');
    setFormTP('');
  };

  const deleteTrade = (id: string) => {
    setTrades(prev => prev.filter(t => t.id !== id));
  };

  const resetToDefault = () => {
    if (confirm("Відновити початкові статистичні дані угод? Всі ваші поточні ручні записи буде видалено.")) {
      setTrades(DEFAULT_TRADES);
    }
  };

  const exportToCSV = () => {
    if (trades.length === 0) return;
    
    // Define headers
    const headers = [
      "ID",
      "Timestamp",
      "PairId",
      "Symbol",
      "Direction",
      "EntryPrice",
      "StopLoss",
      "TakeProfit",
      "Outcome",
      "ProfitLossPct",
      "PipsOrPoints",
      "Notes"
    ];
    
    // Map entries
    const rows = trades.map(trade => [
      trade.id,
      trade.timestamp,
      trade.pairId,
      trade.symbol,
      trade.direction,
      trade.entryPrice,
      trade.stopLoss,
      trade.takeProfit,
      trade.outcome,
      trade.profitLossPct,
      trade.pipsOrPoints,
      `"${(trade.notes || "").replace(/"/g, '""')}"`
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");
    
    // Create blob & trigger download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `trading_journal_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter trade logs by symbol, outcome (including UA localization strings) and date range
  const filteredTrades = trades.filter((trade) => {
    // Search query filter
    let matchesSearch = true;
    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      const symbolMatch = trade.symbol.toLowerCase().includes(query);
      const outcomeMatch = trade.outcome.toLowerCase().includes(query);
      
      let localizedOutcome = '';
      if (trade.outcome === 'WIN') {
        localizedOutcome = 'win успішна виграш тейк профіт tp';
      } else if (trade.outcome === 'LOSS') {
        localizedOutcome = 'loss збиток збиткова програш стоп лосс sl';
      } else if (trade.outcome === 'RUNNING') {
        localizedOutcome = 'running активна відкрита активні в процесі';
      }
      
      const localeMatch = localizedOutcome.includes(query);
      matchesSearch = symbolMatch || outcomeMatch || localeMatch;
    }

    // Date range filter
    let matchesDate = true;
    const tradeDateStr = trade.timestamp ? trade.timestamp.slice(0, 10) : '';
    if (startDate && tradeDateStr < startDate) {
      matchesDate = false;
    }
    if (endDate && tradeDateStr > endDate) {
      matchesDate = false;
    }

    return matchesSearch && matchesDate;
  });

  // Handle interactive sorting
  const handleSort = (field: 'date' | 'profitLoss') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Sort filtered trades
  const sortedTrades = [...filteredTrades];
  if (sortField) {
    sortedTrades.sort((a, b) => {
      if (sortField === 'date') {
        const timeA = new Date(a.timestamp).getTime();
        const timeB = new Date(b.timestamp).getTime();
        return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
      } else {
        // Sort by profitLossPct
        const pctA = a.outcome === 'RUNNING' ? 0 : a.profitLossPct;
        const pctB = b.outcome === 'RUNNING' ? 0 : b.profitLossPct;
        return sortDirection === 'asc' ? pctA - pctB : pctB - pctA;
      }
    });
  }

  // Derived stats based on filtered selection for dynamic performance overview
  const completedFilteredTrades = filteredTrades.filter(t => t.outcome !== 'RUNNING');
  const stats = {
    totalTrades: completedFilteredTrades.length,
    wins: completedFilteredTrades.filter(t => t.outcome === 'WIN').length,
    losses: completedFilteredTrades.length - completedFilteredTrades.filter(t => t.outcome === 'WIN').length,
    winRate: completedFilteredTrades.length > 0 ? parseFloat(((completedFilteredTrades.filter(t => t.outcome === 'WIN').length / completedFilteredTrades.length) * 100).toFixed(1)) : 0,
    pipsGained: completedFilteredTrades.reduce((acc, current) => acc + current.pipsOrPoints, 0),
    netProfitPct: parseFloat(completedFilteredTrades.reduce((acc, current) => acc + current.profitLossPct, 0).toFixed(2))
  };

  // Build simulated equity points for line chart
  const getEquityPoints = () => {
    const completed = [...filteredTrades].reverse().filter(t => t.outcome !== 'RUNNING');
    let runner = 100; // Base 100% balance
    const points: number[] = [runner];
    completed.forEach(t => {
      runner += t.profitLossPct;
      points.push(parseFloat(runner.toFixed(2)));
    });
    return points;
  };

  const equityPoints = getEquityPoints();

  return (
    <div className="w-full bg-background-panel rounded-lg p-6 border border-border-grid text-text-main flex flex-col gap-6" id="trading-journal">
      
      {/* Header section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-grid pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="text-brand w-5 h-5 animate-bounce" /> Стратегічний Симулятор та Win Rate Калькулятор
          </h2>
          <p className="text-text-muted text-sm mt-0.5">
            Контролюйте та обчислюйте відсоток успішних сигналів штучного інтелекту у Вашому власному торговельному журналі.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto font-sans">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex-1 lg:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-brand hover:bg-brand-hover text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Додати угоду
          </button>
          <button
            onClick={exportToCSV}
            disabled={trades.length === 0}
            className="flex items-center gap-1 py-1.5 px-2.5 rounded border border-border-grid bg-background-card hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-background-card disabled:cursor-not-allowed text-text-main text-xs transition-colors cursor-pointer"
            title="Експорт журналу в CSV формат"
          >
            <Download className="w-3.5 h-3.5" /> Експорт CSV
          </button>
          <button
            onClick={resetToDefault}
            className="flex items-center gap-1 py-1.5 px-2.5 rounded border border-border-grid bg-background-card hover:bg-slate-800 text-text-main text-xs transition-colors cursor-pointer"
            title="Скинути до стандартних"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Скинути
          </button>
        </div>
      </div>

      {/* Date Range & Search Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0e1118]/85 p-3.5 rounded-lg border border-border-grid">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Search Input Box */}
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Пошук за парою або результатом..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-background-base text-text-main placeholder-text-muted rounded border border-border-grid py-1.5 pl-8 pr-7 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand font-mono transition-colors"
            />
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-text-muted" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-text-muted hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Date Range Inputs */}
          <div className="flex items-center gap-2 w-full sm:w-auto text-xs font-mono">
            <span className="text-text-muted text-[10px] uppercase font-bold tracking-wider shrink-0">Часові рамки:</span>
            <div className="flex items-center gap-1.5 bg-[#0b0c10] rounded border border-border-grid px-2 py-1">
              <Calendar className="w-3.5 h-3.5 text-text-muted shrink-0" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-text-main outline-none w-[115px] cursor-pointer text-[11px] h-4"
                title="Від"
              />
              <span className="text-text-muted text-[10px]">&rarr;</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-text-main outline-none w-[115px] cursor-pointer text-[11px] h-4"
                title="До"
              />
            </div>

            {(startDate || endDate) && (
              <button
                onClick={() => { setStartDate(''); setEndDate(''); }}
                className="text-[10px] bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 font-bold px-2 py-1 rounded transition-colors flex items-center gap-1"
                title="Скинути часові фільтри"
              >
                <X className="w-3 h-3" /> Очистити дат
              </button>
            )}
          </div>
        </div>

        {/* Quick Period Presets */}
        <div className="flex items-center gap-1.5 self-end md:self-auto text-[10px] font-mono">
          <span className="text-text-muted text-[9px] uppercase tracking-wider">Пресет:</span>
          <button
            type="button"
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10);
              setStartDate(today);
              setEndDate(today);
            }}
            className={`px-1.5 py-0.5 rounded border text-[11px] transition-all cursor-pointer ${
              startDate === new Date().toISOString().slice(0, 10) && endDate === new Date().toISOString().slice(0, 10)
                ? 'bg-brand/20 border-brand text-white font-bold'
                : 'bg-background-base/50 border-border-grid text-text-muted hover:text-white'
            }`}
          >
            Сьогодні
          </button>
          <button
            type="button"
            onClick={() => {
              const end = new Date();
              const start = new Date();
              start.setDate(end.getDate() - 7);
              setStartDate(start.toISOString().slice(0, 10));
              setEndDate(end.toISOString().slice(0, 10));
            }}
            className={`px-1.5 py-0.5 rounded border text-[11px] transition-all cursor-pointer ${
              startDate && endDate && (new Date(endDate).getTime() - new Date(startDate).getTime() < 8 * 24 * 60 * 60 * 1000) && (new Date(endDate).getTime() - new Date(startDate).getTime() > 6 * 24 * 60 * 60 * 1000)
                ? 'bg-brand/20 border-brand text-white font-bold'
                : 'bg-background-base/50 border-border-grid text-text-muted hover:text-white'
            }`}
          >
            7 днів
          </button>
          <button
            type="button"
            onClick={() => {
              const end = new Date();
              const start = new Date();
              start.setDate(end.getDate() - 30);
              setStartDate(start.toISOString().slice(0, 10));
              setEndDate(end.toISOString().slice(0, 10));
            }}
            className={`px-1.5 py-0.5 rounded border text-[11px] transition-all cursor-pointer ${
              startDate && endDate && (new Date(endDate).getTime() - new Date(startDate).getTime() < 31 * 24 * 60 * 60 * 1000) && (new Date(endDate).getTime() - new Date(startDate).getTime() > 28 * 24 * 60 * 60 * 1000)
                ? 'bg-brand/20 border-brand text-white font-bold'
                : 'bg-background-base/50 border-border-grid text-text-muted hover:text-white'
            }`}
          >
            30 днів
          </button>
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="px-2 py-0.5 rounded border border-rose-500/30 bg-rose-950/40 text-rose-300 text-[11px] hover:bg-rose-900/40 hover:text-rose-200 hover:border-rose-500/50 active:scale-95 transition-all cursor-pointer font-bold tracking-wider"
          >
            Усі
          </button>
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        
        {/* Win Rate Panel */}
        <div className="col-span-2 bg-background-base p-4 rounded-lg border border-border-grid flex flex-col items-center justify-center relative overflow-hidden">
          <span className="text-xs text-text-muted font-medium font-mono uppercase tracking-wider mb-1">CUMULATIVE WIN RATE</span>
          <div className="relative flex items-center justify-center">
            {/* Speedometer design */}
            <svg className="w-32 h-20" viewBox="0 0 100 60">
              {/* Arc background */}
              <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#2a2e39" strokeWidth="10" strokeLinecap="round" />
              {/* Fill arc based on win-rate */}
              <path 
                d="M 10 50 A 40 40 0 0 1 90 50" 
                fill="none" 
                stroke={stats.winRate > 60 ? '#00ffbb' : stats.winRate > 40 ? '#ff9800' : '#f23645'} 
                strokeWidth="10" 
                strokeLinecap="round" 
                strokeDasharray="125.6"
                strokeDashoffset={125.6 - (125.6 * stats.winRate) / 100}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute bottom-1 flex flex-col items-center">
              <span className="text-3xl font-black font-mono tracking-tight text-white">{stats.winRate}%</span>
              <span className="text-[9px] uppercase tracking-widest font-mono text-bullish bg-[#122e1a] px-1.5 py-0.5 rounded border border-[#00ffbb44]">Highly Profitable</span>
            </div>
          </div>
        </div>

        {/* Total Trades Stats */}
        <div className="bg-background-base p-4 rounded-lg border border-border-grid flex flex-col justify-between">
          <span className="text-[10px] text-text-muted uppercase tracking-widest block font-mono font-medium">TOTAL COMPLETED</span>
          <span className="text-2xl font-bold text-white mt-2 font-mono">{stats.totalTrades}</span>
          <div className="flex justify-between text-[11px] text-text-muted mt-2 border-t border-border-grid pt-2 font-mono">
            <span className="text-bullish">W: {stats.wins}</span>
            <span className="text-bearish">L: {stats.losses}</span>
          </div>
        </div>

        {/* Gained points / pips */}
        <div className="bg-background-base p-4 rounded-lg border border-border-grid flex flex-col justify-between">
          <span className="text-[10px] text-text-muted uppercase tracking-widest block font-mono font-medium">NET POINTS GAINED</span>
          <span className={`text-2xl font-bold mt-2 font-mono ${stats.pipsGained >= 0 ? 'text-bullish' : 'text-bearish'}`}>
            {stats.pipsGained >= 0 ? `+${stats.pipsGained}` : stats.pipsGained}
          </span>
          <span className="text-[10px] text-text-muted leading-snug mt-1 pt-1 border-t border-border-grid font-mono">Pips (Forex) / Points (Crypto)</span>
        </div>

        {/* Net return % */}
        <div className="bg-background-base p-4 rounded-lg border border-border-grid flex flex-col justify-between">
          <span className="text-[10px] text-text-muted uppercase tracking-widest block font-mono font-medium">TOTAL ESTIMATED ROI</span>
          <span className={`text-2xl font-bold mt-2 font-mono ${stats.netProfitPct >= 0 ? 'text-bullish' : 'text-bearish'}`}>
            {stats.netProfitPct >= 0 ? `+${stats.netProfitPct}%` : `${stats.netProfitPct}%`}
          </span>
          <span className="text-[10px] text-text-muted leading-snug mt-1 pt-1 border-t border-border-grid font-mono">Based on 1% trade risk</span>
        </div>
      </div>

      {/* Manual Entry Popup Form */}
      {showAddForm && (
        <form onSubmit={handleManualAdd} className="bg-background-base p-4 rounded-lg border border-border-grid flex flex-col gap-3.5 animate-fadeIn">
          <h3 className="text-xs uppercase font-bold text-slate-300 tracking-wider">Новий запис симуляції торгівлі</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] text-text-muted mb-1">Інструмент</label>
              <select
                value={formSymbol}
                onChange={(e) => setFormSymbol(e.target.value)}
                className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white"
              >
                <option value="EUR/USD">EUR/USD (Forex)</option>
                <option value="GBP/USD">GBP/USD (Forex)</option>
                <option value="BTC/USD">BTC/USD (Crypto)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-text-muted mb-1">Напрямок</label>
              <select
                value={formDirection}
                onChange={(e) => setFormDirection(e.target.value as 'BUY' | 'SELL')}
                className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white"
              >
                <option value="BUY">BUY (Long)</option>
                <option value="SELL">SELL (Short)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-text-muted mb-1">Ціна Входу</label>
              <input
                type="number"
                step="any"
                value={formEntry}
                onChange={(e) => setFormEntry(e.target.value)}
                placeholder={formSymbol.includes('BTC') ? '68150' : '1.0850'}
                className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] text-text-muted mb-1">Stop Loss (SL)</label>
              <input
                type="number"
                step="any"
                value={formSL}
                onChange={(e) => setFormSL(e.target.value)}
                placeholder={formSymbol.includes('BTC') ? '67500' : '1.0810'}
                className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] text-text-muted mb-1">Take Profit (TP)</label>
              <input
                type="number"
                step="any"
                value={formTP}
                onChange={(e) => setFormTP(e.target.value)}
                placeholder={formSymbol.includes('BTC') ? '69500' : '1.0920'}
                className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white font-mono"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] text-text-muted mb-1">Коментар до стратегії</label>
            <input
              type="text"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="Наприклад: вхід від рівня опору..."
              className="w-full text-xs bg-background-panel border border-border-grid rounded p-1.5 text-white"
            />
          </div>
          <div className="flex justify-end gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1 bg-background-card text-text-muted rounded hover:bg-slate-800"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-3 py-1 bg-brand text-white rounded hover:bg-brand-hover font-semibold cursor-pointer"
            >
              Додати
            </button>
          </div>
        </form>
      )}

      {/* SVG Equity Balance Curve */}
      <div className="bg-background-base p-4 rounded-lg border border-border-grid flex flex-col gap-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-text-main font-bold">Графік Капіталізації (Simulated Growth)</span>
          <span className="text-[10px] font-mono text-bullish">Початковий кошик: 100.00%</span>
        </div>
        
        {/* Draw Line Chart using SVG */}
        <div className="w-full h-[100px] mt-2 relative">
          {equityPoints.length > 1 ? (
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ffbb" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#00ffbb" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Render dynamic line path */}
              {(() => {
                const width = 100; // dynamic scale using %
                const maxVal = Math.max(...equityPoints, 105);
                const minVal = Math.min(...equityPoints, 95);
                const valRange = maxVal - minVal || 1;

                const coordinates = equityPoints.map((val, idx) => {
                  const x = (idx / (equityPoints.length - 1)) * 100;
                  const y = 90 - ((val - minVal) / valRange) * 80; // keep margins top/bottom
                  return `${x}%,${y}`;
                });

                const polyLinePath = coordinates.join(' ');
                // Closing paths for gradient backdrop
                const closePath = `${coordinates[0].split(',')[0]},100% ` + polyLinePath + ` 100%,100%`;

                return (
                  <>
                    {/* Shadow Area under the curve */}
                    <polygon points={closePath} fill="url(#chartGradient)" />
                    {/* Glowing Stroke line */}
                    <polyline
                      fill="none"
                      stroke="#00ffbb"
                      strokeWidth="2.5"
                      points={polyLinePath}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Bullet nodes representing wins/losses */}
                    {equityPoints.map((val, idx) => {
                      const [xS, yS] = coordinates[idx].split(',');
                      return (
                        <circle
                          key={idx}
                          cx={xS}
                          cy={yS}
                          r="3"
                          fill={idx === 0 ? '#868993' : equityPoints[idx] >= equityPoints[idx - 1] ? '#00ffbb' : '#f23645'}
                          className="hover:scale-150 transition-transform cursor-pointer"
                        />
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-text-muted">
              Додайте або розкрийте закриті угоди для розрахунку балансової лінії.
            </div>
          )}
        </div>
      </div>

      {/* Trades Journal Logs Table */}
      <div className="overflow-x-auto rounded border border-border-grid">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#0b0c10] text-[#868993] font-mono text-[10px] tracking-wider uppercase border-b border-border-grid select-none">
              <th 
                className="py-2.5 px-3 cursor-pointer hover:bg-slate-900 hover:text-white transition-colors"
                onClick={() => handleSort('date')}
                title="Сортувати за датою"
              >
                <div className="flex items-center gap-1">
                  Дата / Час
                  {sortField === 'date' ? (
                    sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-brand" /> : <ArrowDown className="w-3 h-3 text-brand" />
                  ) : (
                    <ArrowUpDown className="w-3 h-3 opacity-30 group-hover:opacity-100" />
                  )}
                </div>
              </th>
              <th className="py-2.5 px-3">Пара</th>
              <th className="py-2.5 px-3">Напрямок</th>
              <th className="py-2.5 px-3">Рівні (Вхід → SL / TP)</th>
              <th className="py-2.5 px-3 text-right font-medium">Результат</th>
              <th className="py-2.5 px-3 text-right font-medium">Pips / Points</th>
              <th 
                className="py-2.5 px-3 text-right cursor-pointer hover:bg-slate-900 hover:text-white transition-colors"
                onClick={() => handleSort('profitLoss')}
                title="Сортувати за ROI зміною"
              >
                <div className="flex items-center justify-end gap-1">
                  Зміна ROI
                  {sortField === 'profitLoss' ? (
                    sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-brand" /> : <ArrowDown className="w-3 h-3 text-brand" />
                  ) : (
                    <ArrowUpDown className="w-3 h-3 opacity-30" />
                  )}
                </div>
              </th>
              <th className="py-2.5 px-3 text-center">Процедура</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-grid">
            {sortedTrades.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-xs text-text-muted font-mono">
                  Нічого не знайдено за заданими критеріями пошуку або фільтрами дат.
                </td>
              </tr>
            ) : sortedTrades.map((trade) => {
                const isWin = trade.outcome === 'WIN';
                const isLoss = trade.outcome === 'LOSS';
                const isRunning = trade.outcome === 'RUNNING';

                return (
                <tr key={trade.id} className="border-l-2 border-l-transparent hover:border-l-brand hover:bg-[#1c2234]/50 transition-all duration-200 ease-in-out">
                  <td className="py-3 px-3 text-[10px] font-mono text-text-muted">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-text-muted" />
                      {new Date(trade.timestamp).toLocaleString('uk-UA', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-200 font-mono">
                    {trade.symbol}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] border ${
                      trade.direction === 'BUY' 
                        ? 'bg-emerald-950/40 text-bullish border-emerald-900/40' 
                        : 'bg-rose-950/30 text-bearish border-rose-900/40'
                    }`}>
                      {trade.direction}
                    </span>
                  </td>
                  <td className="py-3 px-3 relative font-mono text-text-muted">
                    <div>
                      <span className="text-slate-300">Вхід: {trade.entryPrice}</span>
                    </div>
                    <div className="flex gap-2 text-[10px] text-text-muted mt-0.5">
                      <span className="text-bearish">SL: {trade.stopLoss}</span>
                      <span className="text-bullish">TP: {trade.takeProfit}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-bold">
                    {isWin && (
                      <span className="text-bullish flex items-center justify-end gap-1 font-mono text-[10px]">
                        <CheckCircle className="w-3.5 h-3.5" /> WIN
                      </span>
                    )}
                    {isLoss && (
                      <span className="text-bearish flex items-center justify-end gap-1 font-mono text-[10px]">
                        <XCircle className="w-3.5 h-3.5" /> LOSS
                      </span>
                    )}
                    {isRunning && (
                      <span className="text-amber-400 animate-pulse font-mono flex items-center justify-end gap-1 text-[10px]">
                        <RefreshCw className="w-3 h-3 animate-spin" /> АКТИВНА
                      </span>
                    )}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono font-bold ${
                    isRunning ? 'text-[#868993]' : isWin ? 'text-bullish' : 'text-bearish'
                  }`}>
                    {isRunning ? '—' : (trade.pipsOrPoints > 0 ? `+${trade.pipsOrPoints}` : trade.pipsOrPoints)}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono font-bold ${
                    isRunning ? 'text-[#868993]' : isWin ? 'text-bullish' : 'text-bearish'
                  }`}>
                    {isRunning ? '—' : (trade.profitLossPct > 0 ? `+${trade.profitLossPct}%` : `${trade.profitLossPct}%`)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {isRunning ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleResolveTrade(trade.id, 'WIN')}
                          className="px-1.5 py-0.5 rounded bg-emerald-950 hover:bg-emerald-800 text-[9px] text-bullish font-bold border border-emerald-900 cursor-pointer"
                          title="Позиція закрилась по тейк-профіту (TP)"
                        >
                          TP Hit
                        </button>
                        <button
                          onClick={() => handleResolveTrade(trade.id, 'LOSS')}
                          className="px-1.5 py-0.5 rounded bg-rose-950 hover:bg-rose-800 text-[9px] text-bearish font-bold border border-rose-900 cursor-pointer"
                          title="Позиція ліквідувалась по стоп-лоссу (SL)"
                        >
                          SL Hit
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => deleteTrade(trade.id)}
                        className="p-1 hover:bg-slate-800 text-[#868993] hover:text-bearish rounded transition-colors inline-block cursor-pointer"
                        title="Видалити запис журналу"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
