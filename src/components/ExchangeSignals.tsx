import React, { useState, useEffect } from 'react';
import { TradingPair, JournalTrade } from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Users, 
  Award, 
  Copy, 
  Check, 
  Plus, 
  RefreshCw,
  Flame,
  Activity,
  UserCheck
} from 'lucide-react';

interface ExchangeSignalsProps {
  selectedPair: TradingPair;
  currentPrice: number | null;
  addSetupToJournal: (setup: any) => void;
}

interface TraderProfile {
  name: string;
  avatarSeed: string;
  winRate: number;
  totalTrades: number;
  followers: string;
  exchange: 'Binance' | 'MEXC';
  leverage: string;
  strategy: string;
}

// Fixed trader rosters
const BINANCE_TRADERS: TraderProfile[] = [
  { name: 'WhaleSniper_VIP', avatarSeed: 'whale', winRate: 84.6, totalTrades: 320, followers: '18.4K', exchange: 'Binance', leverage: '20x', strategy: 'Order Block Bounce' },
  { name: 'ScalpChef_UA', avatarSeed: 'chef', winRate: 76.2, totalTrades: 512, followers: '9.2K', exchange: 'Binance', leverage: '10x', strategy: 'VBP Volume Spike' },
  { name: 'TrendRider_Bot', avatarSeed: 'robot', winRate: 81.3, totalTrades: 194, followers: '12.5K', exchange: 'Binance', leverage: '5x', strategy: 'EMA 200 Pullback' }
];

const MEXC_TRADERS: TraderProfile[] = [
  { name: 'MexcGuru_Apex', avatarSeed: 'guru', winRate: 88.1, totalTrades: 420, followers: '14.1K', exchange: 'MEXC', leverage: '50x', strategy: 'Wick Liquidation Sweep' },
  { name: 'DegenerateAlpha', avatarSeed: 'alpha', winRate: 72.8, totalTrades: 890, followers: '22.0K', exchange: 'MEXC', leverage: '100x', strategy: 'Funding Rate Arbitrage' },
  { name: 'GridMaster_Mex', avatarSeed: 'grid', winRate: 79.5, totalTrades: 236, followers: '6.7K', exchange: 'MEXC', leverage: '15x', strategy: 'High Range Grid Box' }
];

export const ExchangeSignals: React.FC<ExchangeSignalsProps> = ({ selectedPair, currentPrice, addSetupToJournal }) => {
  const [activeTab, setActiveTab] = useState<'Binance' | 'MEXC'>('Binance');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [signals, setSignals] = useState<any[]>([]);
  const [lastFlushed, setLastFlushed] = useState<Date>(new Date());
  const [isRotating, setIsRotating] = useState(false);

  // Generate dynamic, real-looking trading signals based on current price
  const generateSignalsForPair = (pair: TradingPair, price: number | null, exchange: 'Binance' | 'MEXC') => {
    const basePrice = price || (pair.id === 'btcusd' ? 68500 : pair.id === 'eurusd' ? 1.0850 : 1.2650);
    const traders = exchange === 'Binance' ? BINANCE_TRADERS : MEXC_TRADERS;

    return traders.map((trader, idx) => {
      // Determine direction deterministically by combining index with exchange name or random seed
      const isBuy = (idx % 2 === 0 && exchange === 'Binance') || (idx % 2 !== 0 && exchange === 'MEXC');
      const direction = isBuy ? 'BUY' : 'SELL';
      
      // Calculate realistic entries, take profits, and stop losses relative to current price
      const pctMultiplier = pair.type === 'crypto' ? 0.001 : 0.0004; // scale offset
      const variation = (idx - 1) * pctMultiplier;
      
      const entryPrice = basePrice * (1 + variation);
      
      // Calculate Take Profit (TP) and Stop Loss (SL) based on exchange risk appetite (MEXC has higher leverage/smaller stops)
      const riskRewardRatio = exchange === 'MEXC' ? '1:3' : '1:2.5';
      const changePct = pair.type === 'crypto' 
        ? (exchange === 'MEXC' ? 0.015 : 0.025) // cryptos move more
        : 0.006; // forex moves less

      let takeProfit: number;
      let stopLoss: number;

      if (isBuy) {
        takeProfit = entryPrice * (1 + changePct);
        stopLoss = entryPrice * (1 - changePct / (exchange === 'MEXC' ? 3 : 2.5));
      } else {
        takeProfit = entryPrice * (1 - changePct);
        stopLoss = entryPrice * (1 + changePct / (exchange === 'MEXC' ? 3 : 2.5));
      }

      const fractionDigits = pair.type === 'crypto' ? 2 : 4;

      return {
        id: `sig-${trader.name}-${pair.id}`,
        trader,
        direction,
        entryRange: `${(entryPrice * 0.999).toFixed(fractionDigits)} - ${(entryPrice * 1.001).toFixed(fractionDigits)}`,
        rawEntry: entryPrice,
        takeProfit: takeProfit.toFixed(fractionDigits),
        stopLoss: stopLoss.toFixed(fractionDigits),
        riskRewardRatio,
        targetTime: exchange === 'MEXC' ? 'M15' : 'H1',
        reasoning: `${trader.strategy} на парі ${pair.symbol}. Показники RSI вказують на ${isBuy ? 'перепроданість та імпульс розвороту' : 'локальну перегрітість та спадний обсяг'}.`,
        confidence: Math.round(75 + (trader.winRate % 20))
      };
    });
  };

  // Re-generate signals dynamically when selected pair of currentPrice changes
  useEffect(() => {
    setIsRotating(true);
    const delay = setTimeout(() => {
      const generated = generateSignalsForPair(selectedPair, currentPrice, activeTab);
      setSignals(generated);
      setLastFlushed(new Date());
      setIsRotating(false);
    }, 400);

    return () => clearTimeout(delay);
  }, [selectedPair, currentPrice, activeTab]);

  // Handle signal clone insertion to simulated local journal
  const handleCopySignalToJournal = (sig: any) => {
    const mockSetup = {
      direction: sig.direction,
      entryRange: String(sig.rawEntry.toFixed(selectedPair.type === 'crypto' ? 2 : 4)),
      takeProfit: sig.takeProfit,
      stopLoss: sig.stopLoss,
      riskRewardRatio: sig.riskRewardRatio,
      reasoning: `Копія з ${sig.trader.exchange} (${sig.trader.name}, ${sig.trader.leverage}): ${sig.reasoning}`
    };
    
    addSetupToJournal(mockSetup);
  };

  const handleCopyClipboard = (sig: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const txt = `📋 СИГНАЛ ${sig.trader.exchange.toUpperCase()}: ${selectedPair.symbol}\n` +
                `👤 Трейдер: ${sig.trader.name} (${sig.trader.strategy})\n` +
                `📈 Напрямок: ${sig.direction} (Плече: ${sig.trader.leverage})\n` +
                `💵 Вхід: ${sig.entryRange}\n` +
                `🎯 TP: ${sig.takeProfit}\n` +
                `🛑 SL: ${sig.stopLoss}\n` +
                `⚙️ Ризик/Прибуток: ${sig.riskRewardRatio}`;
                
    navigator.clipboard.writeText(txt).then(() => {
      setCopiedId(sig.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div className="bg-background-panel rounded-lg p-5 border border-border-grid text-xs flex flex-col gap-4 relative overflow-hidden">
      
      {/* Decorative Blur Background Accent */}
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full filter blur-3xl transition-colors duration-1000 ${
        activeTab === 'Binance' ? 'bg-[#f0b90b]/5' : 'bg-brand/5'
      }`}></div>

      {/* Header section with pulsating live signal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-border-grid">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg border ${
            activeTab === 'Binance' ? 'bg-[#f3ba2f]/10 text-[#f3ba2f] border-[#f3ba2f]/20' : 'bg-[#00ffd0]/10 text-[#00ffd0] border-[#00ffd0]/20'
          }`}>
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
              Жива стрічка сигналів трейдерів
              <span className="w-1.5 h-1.5 rounded-full bg-bullish animate-ping"></span>
            </h3>
            <p className="text-text-muted text-[11px]">Копіюйте торгові ідеї провідних експертів ринку в один клік</p>
          </div>
        </div>

        <span className="text-[10px] font-mono text-text-muted bg-background-base px-2 py-0.5 rounded border border-border-grid flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-bullish shrink-0" />
          Оновлено: {lastFlushed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>

      {/* Tab Selectors for Binance & MEXC Exchanges */}
      <div className="grid grid-cols-2 p-1 bg-[#131722] rounded-lg border border-border-grid select-none">
        
        {/* Binance Traders Channel tab */}
        <button
          onClick={() => setActiveTab('Binance')}
          className={`py-2 rounded-md font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'Binance'
              ? 'bg-[#1e222d] text-[#f3ba2f] border border-[#f3ba2f]/30 font-extrabold shadow'
              : 'text-text-muted hover:text-white'
          }`}
        >
          <span className="w-2 h-2 rounded bg-[#f3ba2f]"></span>
          Binance Futures Live
        </button>

        {/* MEXC Traders Channel tab */}
        <button
          onClick={() => setActiveTab('MEXC')}
          className={`py-2 rounded-md font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'MEXC'
              ? 'bg-[#1e222d] text-[#00ffd0] border border-[#00ffd0]/30 font-extrabold shadow'
              : 'text-text-muted hover:text-white'
          }`}
        >
          <span className="w-2 h-2 rounded bg-[#00ffd0]"></span>
          MEXC CopyTrading (Mex)
        </button>

      </div>

      {/* Signals Cards list container */}
      <div className="flex flex-col gap-3 relative min-h-[220px]">
        {isRotating && (
          <div className="absolute inset-0 bg-background-panel/85 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center text-center gap-2 font-mono">
            <RefreshCw className="w-6 h-6 text-brand animate-spin" />
            <span className="text-[10px] text-text-muted">Прорахунок ордерної ліквідності...</span>
          </div>
        )}

        {signals.map((sig) => {
          const isBuy = sig.direction === 'BUY';
          return (
            <div 
              key={sig.id} 
              className="bg-background-base/95 p-4 rounded-lg border border-border-grid hover:border-slate-700 hover:shadow-md transition-all flex flex-col gap-3 group relative"
            >
              
              {/* Header profile of trader */}
              <div className="flex items-center justify-between pb-2 border-b border-border-grid/55">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold font-mono text-[10px] uppercase select-none text-white ${
                    activeTab === 'Binance' 
                      ? 'bg-gradient-to-br from-[#f3ba2f] to-amber-600' 
                      : 'bg-gradient-to-br from-brand to-[#00ffbb]'
                  }`}>
                    {sig.trader.name.slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-slate-200 group-hover:text-white transition-colors">{sig.trader.name}</span>
                      <span className="text-[9px] bg-brand/10 border border-brand/20 px-1 py-0.2 rounded font-semibold text-brand scale-90">PRO</span>
                    </div>
                    <div className="text-[10px] text-text-muted flex items-center gap-1.5">
                      <Users className="w-3 h-3 text-text-muted" /> {sig.trader.followers} фоловерів
                      <span className="text-border-grid font-bold">•</span>
                      <span className="text-bullish font-bold">Win Rate {sig.trader.winRate}%</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider ${
                    isBuy ? 'bg-emerald-950/40 text-bullish border border-[#00ffbb33]' : 'bg-rose-950/30 text-bearish border border-rose-900/30'
                  }`}>
                    {sig.direction} {sig.trader.leverage}
                  </span>
                  <span className="block text-[9px] text-text-muted font-mono mt-1">Таймфрейм: {sig.targetTime}</span>
                </div>
              </div>

              {/* Signal parameters block */}
              <div className="grid grid-cols-3 gap-2 bg-[#0c0f16]/90 p-2.5 rounded border border-border-grid/60 font-mono text-[11px]">
                
                <div>
                  <span className="text-text-muted block text-[9px] uppercase font-semibold">Тригер входу</span>
                  <span className="text-slate-200 font-bold block truncate mt-0.5">{sig.rawEntry.toFixed(selectedPair.type === 'crypto' ? 1 : 4)}</span>
                </div>

                <div>
                  <span className="text-bullish block text-[9px] uppercase font-semibold">Take Profit (TP)</span>
                  <span className="text-bullish font-bold block truncate mt-0.5">🚀 {sig.takeProfit}</span>
                </div>

                <div>
                  <span className="text-bearish block text-[9px] uppercase font-semibold">Stop Loss (SL)</span>
                  <span className="text-bearish font-bold block truncate mt-0.5">🛑 {sig.stopLoss}</span>
                </div>

              </div>

              {/* Reasoning & Strategy name */}
              <p className="text-[11px] text-text-muted leading-relaxed line-clamp-2 italic">
                <strong>Ідея трейдера:</strong> {sig.reasoning}
              </p>

              {/* Confidence factor progress bar */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-text-muted font-mono whitespace-nowrap">Упевненість системи:</span>
                <div className="w-full bg-[#1b1e28] h-1.5 rounded overflow-hidden relative">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      isBuy ? 'bg-bullish' : 'bg-bearish'
                    }`}
                    style={{ width: `${sig.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] text-white font-mono font-bold shrink-0">{sig.confidence}%</span>
              </div>

              {/* Action operations buttons */}
              <div className="flex gap-2 border-t border-border-grid/50 pt-2 mt-1">
                
                {/* Clone entry directly into the interactive simulation trading journal */}
                <button
                  onClick={() => handleCopySignalToJournal(sig)}
                  className="flex-1 py-1.5 rounded bg-brand hover:bg-brand-hover text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Копіювати в симулятор
                </button>

                {/* Copy parameters for clipboard shares */}
                <button
                  onClick={(e) => handleCopyClipboard(sig, e)}
                  className="px-3.5 py-1.5 rounded border border-border-grid bg-background-panel hover:bg-slate-800 text-text-[11px] text-slate-300 transition-all flex items-center justify-center cursor-pointer"
                  title="Скопіювати параметри сигналу"
                >
                  {copiedId === sig.id ? (
                    <span className="flex items-center gap-1 font-bold text-bullish tracking-wide animate-pulse">
                      <Check className="w-3.5 h-3.5" /> Скопійовано!
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Copy className="w-3.5 h-3.5" /> Копія
                    </span>
                  )}
                </button>

              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
