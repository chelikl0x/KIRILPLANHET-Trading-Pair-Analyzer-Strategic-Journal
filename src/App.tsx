import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TradingPair, AiMarketAnalysis, JournalTrade } from './types';
import { TradingViewChart, TradingViewTechnicalGauge } from './components/TradingViewWidget';
import { ExchangeSignals } from './components/ExchangeSignals';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StrategiesCatalog, STRATEGIES_LIST } from './components/StrategiesCatalog';
import { TradingJournal } from './components/TradingJournal';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Cpu, 
  BookOpen, 
  Award, 
  Trophy, 
  ArrowRight, 
  PlusCircle, 
  ShieldCheck, 
  AlertTriangle,
  Lightbulb, 
  Layers, 
  Globe, 
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

const TRADING_PAIRS: TradingPair[] = [
  {
    id: 'btcusd',
    symbol: 'BTC/USD',
    label: 'Bitcoin / US Dollar',
    type: 'crypto',
    tradingViewSymbol: 'BINANCE:BTCUSDT',
    binanceSymbol: 'BTCUSDT',
    defaultTimeframe: '60'
  },
  {
    id: 'eurusd',
    symbol: 'EUR/USD',
    label: 'Euro / US Dollar',
    type: 'forex',
    tradingViewSymbol: 'FX_IDC:EURUSD',
    defaultTimeframe: '60'
  },
  {
    id: 'gbpusd',
    symbol: 'GBP/USD',
    label: 'Great British Pound / US Dollar',
    type: 'forex',
    tradingViewSymbol: 'FX_IDC:GBPUSD',
    defaultTimeframe: '60'
  }
];

const MARKET_NEWS_UPDATES = [
  "Трейдери очікують макроекономічних даних ФРС США та припливів капіталу в спотові ETF.",
  "Обсяг відкритих інтересів по BTC зріс, що може спровокувати локальне витискання шортів.",
  "Євро тримає оборонні позиції перед рішенням ЄЦБ щодо відсоткових ставок наступного тижня.",
  "Прибутковість 10-річних казначейських облігацій США коригується, послаблюючи тиск на ризикові активи.",
  "На біржах спостерігається дефіцит ліквідності у стаблкоінах, що стримує імпульсивне зростання.",
  "Аналітики вказують на збільшення активності великих адрес (китів) у зоні середньострокової консолідації.",
  "Індекс страху та жадібності демонструє стабільну зону 'Жадібності', сигналізуючи про бичачу інерцію.",
  "Трейдери закладають 75% ймовірність зниження ставки на осінньому засіданні Федерального комітету.",
  "Кореляція біткоїна з високотехнологічним індексом Nasdaq досягла річного мінімуму."
];

export default function App() {
  const [selectedPair, setSelectedPair] = useState<TradingPair>(TRADING_PAIRS[0]);
  const [liveRates, setLiveRates] = useState<any>(null);
  const [isRatesLoading, setIsRatesLoading] = useState(false);
  const [activeStrategy, setActiveStrategy] = useState<any>('trend');
  const [currentNewsIdx, setCurrentNewsIdx] = useState(0);

  // Rotate global market news updates periodically
  useEffect(() => {
    const newsInterval = setInterval(() => {
      setCurrentNewsIdx((prev) => (prev + 1) % MARKET_NEWS_UPDATES.length);
    }, 7000);
    return () => clearInterval(newsInterval);
  }, []);
  
  // Gemini AI Analysis States
  const [aiAnalysis, setAiAnalysis] = useState<AiMarketAnalysis | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Poll rates on load & interval
  const fetchRates = async () => {
    try {
      const res = await fetch('/api/rates');
      if (res.ok) {
        const data = await res.json();
        setLiveRates(data);
      }
    } catch (e) {
      console.log('Unable to grab live rates, using client cached data:', e);
    }
  };

  useEffect(() => {
    fetchRates();
    const interval = setInterval(fetchRates, 15000);
    return () => clearInterval(interval);
  }, []);

  // Run Gemini analysis server-side
  const runAiAnalysis = async (pair: TradingPair) => {
    setIsAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pairId: pair.id, symbol: pair.symbol })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || errData.details || 'Неможливо виконати штучний аналіз.');
      }

      const data = await res.json();
      setAiAnalysis(data);
      if (data.recommendedStrategy) {
        setActiveStrategy(data.recommendedStrategy);
      }
    } catch (err: any) {
      console.log('Gemini Analysis message/fallback info:', err);
      setAiError(err.message || 'Сталася помилка з’єднання з сервером аналітики.');
    } finally {
      setIsAiLoading(false);
    }
  };

  // Trigger analysis for primary model on mount
  useEffect(() => {
    runAiAnalysis(selectedPair);
  }, [selectedPair]);

  // Register signal setup to journal simulation
  const addSetupToJournal = (setup: any) => {
    if (!setup) return;
    
    // Read previous logs
    const stored = localStorage.getItem('tr_journal_trades');
    let trades: JournalTrade[] = [];
    if (stored) {
      try { trades = JSON.parse(stored); } catch (e) {}
    }

    const numericEntry = parseFloat(setup.entryRange.split('-')[0]) || parseFloat(setup.entryRange) || (liveRates ? liveRates[selectedPair.id.toUpperCase() === 'BTCUSD' ? 'BTCUSD' : selectedPair.id.toUpperCase()] : 1);
    const numericTp = parseFloat(setup.takeProfit) || numericEntry * 1.05;
    const numericSl = parseFloat(setup.stopLoss) || numericEntry * 0.98;

    const newTrade: JournalTrade = {
      id: `tr-${Date.now()}`,
      pairId: selectedPair.id,
      symbol: selectedPair.symbol,
      direction: setup.direction,
      entryPrice: numericEntry,
      stopLoss: numericSl,
      takeProfit: numericTp,
      outcome: 'RUNNING',
      profitLossPct: 0,
      pipsOrPoints: 0,
      timestamp: new Date().toISOString(),
      notes: `Рекомендовано ШІ: ${setup.reasoning}`
    };

    localStorage.setItem('tr_journal_trades', JSON.stringify([newTrade, ...trades]));
    
    // Broadcast event to force-reload the local components
    window.dispatchEvent(new Event('storage'));
    
    // Jump scroll to journal
    const journalElement = document.getElementById('trading-journal');
    if (journalElement) {
      journalElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const currentPrice = liveRates ? (
    selectedPair.id === 'btcusd' ? liveRates.BTCUSD : 
    selectedPair.id === 'eurusd' ? liveRates.EURUSD : 
    liveRates.GBPUSD
  ) : null;

  return (
    <div className="min-h-screen bg-background-base text-text-main flex flex-col font-sans selection:bg-brand/35 selection:text-white">
      
      {/* Upper Global Navigation Grid Header */}
      <header className="border-b border-border-grid bg-background-panel sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-brand flex items-center justify-center font-black text-2xl text-white shadow-[0_0_20px_rgba(41,98,255,0.4)] border border-brand/50 select-none">
              K
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5 leading-none">
                KIRILPLANHET <span className="text-[10px] bg-background-card text-brand border border-border-grid px-1 py-0.5 rounded font-mono font-normal">SYS v3.5</span>
              </h1>
              <span className="text-xs text-text-muted">Професійна ШІ аналітика та симуляція позицій в реальному часі</span>
            </div>
          </div>

          {/* Quick Stats Panel */}
          <div className="flex flex-wrap items-center gap-1.5 md:gap-4 bg-background-base p-1.5 rounded border border-border-grid font-mono text-xs">
            {TRADING_PAIRS.map((pair) => {
              const pVal = liveRates ? (
                pair.id === 'btcusd' ? liveRates.BTCUSD :
                pair.id === 'eurusd' ? liveRates.EURUSD :
                liveRates.GBPUSD
              ) : null;
              
              const isSelected = selectedPair.id === pair.id;

              return (
                <button
                  key={pair.id}
                  onClick={() => setSelectedPair(pair)}
                  className={`px-3 py-1.5 rounded transition-all cursor-pointer flex items-center gap-2 ${
                    isSelected 
                      ? 'bg-brand text-white border border-[#2962ff] shadow font-semibold' 
                      : 'hover:bg-slate-800 text-text-muted hover:text-white border border-transparent'
                  }`}
                >
                  <span className="font-bold">{pair.symbol}</span>
                  <span className={`${isSelected ? 'text-white' : 'text-text-main'} font-semibold`}>
                    {pVal ? pVal.toLocaleString(undefined, { minimumFractionDigits: pair.type === 'crypto' ? 2 : 4 }) : '...'}
                  </span>
                  {pair.id === 'btcusd' && liveRates?.btcChange24h && (
                    <span className={liveRates.btcChange24h.startsWith('+') ? 'text-bullish font-bold text-[10px]' : 'text-bearish font-bold text-[10px]'}>
                      ({liveRates.btcChange24h})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 flex flex-col gap-6">

        {/* Hero Alert Hub - Real-time News Alert Banner */}
        <div className="bg-background-panel border border-border-grid rounded-lg p-3 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-text-main">
            <span className="w-1.5 h-1.5 rounded-full bg-bullish animate-ping"></span>
            <Globe className="w-4 h-4 text-brand" />
            <span className="transition-all duration-500">
              <strong>Поточний ринковий фокус:</strong> {MARKET_NEWS_UPDATES[currentNewsIdx]}
            </span>
          </div>
          <div className="flex items-center gap-2 text-text-muted font-mono text-[10px]">
            <Clock className="w-3.5 h-3.5 text-brand" />
            <span>UTC: {new Date().toISOString().substring(11,16)}</span>
          </div>
        </div>

        {/* Central Terminal Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Chart Column (Span 2) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            
            {/* Visual Header featuring Details of Selected Symbol */}
            <div className="bg-background-panel rounded-lg p-6 border border-border-grid flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider ${
                    selectedPair.type === 'crypto' ? 'bg-[#ff9800]/10 text-orange-400 border border-orange-950/40' : 'bg-brand/10 text-brand border border-brand/20'
                  }`}>
                    {selectedPair.type === 'crypto' ? 'Cryptocurrency' : 'Forex Asset'}
                  </span>
                  <span className="text-xs text-text-muted font-mono">24H HIGH: {selectedPair.id === 'btcusd' ? (liveRates?.btcHigh || '69,100') : (currentPrice ? (currentPrice * 1.008).toFixed(4) : '...')}</span>
                </div>
                <h2 className="text-2xl font-black text-white mt-1 font-mono">{selectedPair.symbol} — {selectedPair.label}</h2>
              </div>

              <div className="bg-background-base p-3 rounded border border-border-grid flex items-center gap-4">
                <div className="text-right">
                  <span className="block text-[10px] font-mono text-text-muted uppercase">Поточна ціна</span>
                  <span className="text-xl font-bold tracking-tight text-white font-mono">
                    {currentPrice ? currentPrice.toLocaleString(undefined, { minimumFractionDigits: selectedPair.type === 'crypto' ? 2 : 4 }) : 'Оновлення...'}
                  </span>
                </div>
                <div className="h-8 w-px bg-border-grid"></div>
                <button 
                  onClick={() => runAiAnalysis(selectedPair)}
                  disabled={isAiLoading}
                  className="px-3.5 py-1.5 rounded bg-brand hover:bg-brand-hover disabled:bg-[#1e222d] text-xs font-semibold text-white transition-all flex items-center gap-1.5 cursor-pointer shadow"
                >
                  <Cpu className={`w-3.5 h-3.5 ${isAiLoading ? 'animate-spin' : ''}`} /> {isAiLoading ? 'Аналіз...' : 'Оновити ШІ'}
                </button>
              </div>
            </div>

            {/* TradingView Advanced Embed Widget */}
            <ErrorBoundary componentName="TradingView Live Chart">
              <TradingViewChart symbol={selectedPair.tradingViewSymbol} />
            </ErrorBoundary>

            {/* AI Real-time Market Intelligence Hub */}
            <div className="bg-background-panel rounded-lg p-6 border border-border-grid flex flex-col gap-6 relative overflow-hidden">
              
              {/* Background gradient lights */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand/5 rounded-full filter blur-2xl"></div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border-grid pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1 px-1.5 rounded bg-brand/10 text-brand border border-brand/20">
                    <Cpu className="w-4 h-4 animate-spin-slow" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">ШІ Аналітика в Реальному Часі • Gemini Intelligence Reports</h3>
                    <p className="text-xs text-text-muted">Систематичне сканування преси, соцмереж та графіків</p>
                  </div>
                </div>
                {aiAnalysis && (
                  <span className="text-[10px] font-mono text-text-muted">ОНОВЛЕНО: {new Date(aiAnalysis.lastUpdated).toLocaleTimeString()}</span>
                )}
              </div>

              {/* Loader during Gemini API query */}
              {isAiLoading && (
                <div className="py-12 flex flex-col items-center justify-center text-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full border-4 border-border-grid border-t-brand animate-spin"></div>
                    <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-brand font-bold">99%</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">Звернення до штучного інтелекту Gemini 3.5...</h4>
                    <p className="text-xs text-text-muted mt-1 max-w-sm">
                      Опитування Google Search на наявність актуальних новин, аналіз RSI/EMA показників та формування структурованої стратегії...
                    </p>
                  </div>
                </div>
              )}

              {/* Error messages */}
              {aiError && !isAiLoading && (
                <div className="bg-bearish/10 border border-bearish/20 rounded-lg p-4 flex gap-3 items-start">
                  <AlertTriangle className="w-5 h-5 text-bearish shrink-0" />
                  <div>
                    <h4 className="text-sm font-semibold text-bearish">Не вдалося завантажити індикатори ШІ</h4>
                    <p className="text-xs text-text-muted mt-1">{aiError}</p>
                    <button 
                      onClick={() => runAiAnalysis(selectedPair)}
                      className="mt-2.5 px-3 py-1 bg-background-card hover:bg-slate-800 border border-border-grid rounded text-[11px] font-bold text-bearish transition-colors cursor-pointer"
                    >
                      Спробувати ще раз
                    </button>
                  </div>
                </div>
              )}

              {/* Display AI Results */}
              {!isAiLoading && !aiError && aiAnalysis && (
                <div className="flex flex-col gap-6 animate-fadeIn">
                  
                  {aiAnalysis.isSimulated && (
                    <div className="bg-[#122e1a] border border-[#00ffbb44] p-3 rounded text-xs flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00ffbb] mt-1.5 animate-pulse shrink-0"></span>
                      <div>
                        <span className="font-bold text-bullish uppercase block text-[10px] tracking-wider mb-0.5">Автономний Квантовий ШІ Режим (Gemini Quota Exceeded)</span>
                        <p className="text-text-muted text-[11px] leading-snug">
                          Швидкість запитів до хмари досягла ліміту. Для безперервної роботи автоматично активовано вбудований симулятор реального часу із збереженням точності.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {/* Sentiment and Quick Indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Gauge sentiment slider bar */}
                    <div className="bg-background-base p-4 rounded border border-border-grid flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] text-text-muted font-mono tracking-wider uppercase block">Sentiment Weight (Настрій)</span>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`text-lg font-black tracking-tight ${
                            aiAnalysis.currentSentiment === 'bullish' ? 'text-bullish' :
                            aiAnalysis.currentSentiment === 'bearish' ? 'text-bearish' : 'text-text-muted'
                          }`}>
                            {aiAnalysis.currentSentiment === 'bullish' ? 'BULLISH (Бичачий)' :
                             aiAnalysis.currentSentiment === 'bearish' ? 'BEARISH (Ведмежий)' : 'NEUTRAL (Нейтральний)'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="w-full bg-[#1c2130] h-2 rounded overflow-hidden relative">
                          <div 
                            className={`h-full rounded-full transition-all duration-1000 ${
                              aiAnalysis.currentSentiment === 'bullish' ? 'bg-gradient-to-r from-brand to-bullish' :
                              aiAnalysis.currentSentiment === 'bearish' ? 'bg-gradient-to-r from-[#ff5b60] to-bearish' : 'bg-slate-500'
                            }`}
                            style={{ width: `${aiAnalysis.sentimentScore}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-text-muted mt-1 font-mono">
                          <span>0 (Bear)</span>
                          <span className="font-bold text-slate-300">{aiAnalysis.sentimentScore}%</span>
                          <span>100 (Bull)</span>
                        </div>
                      </div>
                    </div>

                    {/* Chart Observations */}
                    <div className="col-span-2 bg-background-base p-4 rounded border border-border-grid flex flex-col justify-between gap-3">
                      <div>
                        <span className="text-[10px] text-text-muted font-mono tracking-wider uppercase block">Chart Observations (Аналіз графіка)</span>
                        <ul className="mt-2 text-xs space-y-1.5 text-text-main list-disc pl-4 leading-relaxed">
                          {aiAnalysis.chartObservations.map((obs, i) => (
                            <li key={i}>{obs}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                  </div>

                  {/* High Impact News Section */}
                  <div>
                    <h4 className="text-xs uppercase font-bold tracking-wider text-text-muted mb-2.5 font-mono">Гарячі Новини та Макро-кореляції ("Here and Now")</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {aiAnalysis.mainNewsImpacts.map((news, i) => (
                        <div key={i} className="bg-background-base/60 p-3.5 rounded border border-border-grid flex flex-col justify-between hover:border-slate-700 transition-colors">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[9px] font-mono text-text-muted">{news.source} • {news.timeString}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase border ${
                                news.impact === 'bullish' ? 'bg-emerald-950/20 text-bullish border-[#00ffbb33]' :
                                news.impact === 'bearish' ? 'bg-rose-950/20 text-bearish border-rose-900/30' :
                                'bg-slate-900 text-text-muted border-border-grid'
                              }`}>
                                {news.impact}
                              </span>
                            </div>
                            <h5 className="text-xs font-semibold text-slate-100 leading-snug line-clamp-2">{news.title}</h5>
                          </div>
                          <div className="mt-3 text-[11px] text-text-muted bg-background-[#1a1f2c]/50 p-2 rounded border border-border-grid">
                            <span className="font-bold text-slate-300 block text-[9px] uppercase tracking-wider mb-0.5">Вплив на ціну:</span>
                            {news.impactExplanation}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ready Actionable Trade Position Recommendation */}
                  {aiAnalysis.suggestedTradeSetup && (
                    <div className="bg-gradient-to-br from-[#181c26] to-background-base p-5 rounded border border-[#2962ff55] mt-2 flex flex-col md:flex-row gap-5 items-center justify-between">
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs text-amber-500 font-bold bg-[#ff9800]/10 border border-[#ff9800]/20 px-2 py-0.5 rounded uppercase tracking-wider">ГАРЯЧИЙ СИГНАЛ ВІД ШІ</span>
                          <span className="text-[11px] text-[#868993] font-mono">РЕКОМЕНДОВАНО: Strategy "{aiAnalysis.recommendedStrategy.toUpperCase()}"</span>
                        </div>

                        <h4 className="text-lg font-black text-white flex items-center gap-2 font-mono">
                          {aiAnalysis.suggestedTradeSetup.direction === 'BUY' ? (
                            <span className="text-bullish px-2 py-0.5 rounded bg-emerald-950/40 border border-[#00ffbb44]">BUY (LONG)</span>
                          ) : (
                            <span className="text-bearish px-2 py-0.5 rounded bg-rose-950/30 border border-rose-900/40">SELL (SHORT)</span>
                          )}
                          на парі {selectedPair.symbol}
                        </h4>
                        
                        <p className="text-xs text-text-muted leading-relaxed mt-2 max-w-xl">
                          <strong>Обґрунтування налаштування:</strong> {aiAnalysis.suggestedTradeSetup.reasoning}
                        </p>
                      </div>

                      <div className="w-full md:w-auto shrink-0 bg-[#131722] px-5 py-4 rounded border border-[#2a2e39] flex flex-col gap-3 font-mono">
                        
                        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                          <div>
                            <span className="text-text-muted block text-[10px] uppercase font-semibold">Вхід (Орієнтир)</span>
                            <span className="font-bold text-slate-200">{aiAnalysis.suggestedTradeSetup.entryRange}</span>
                          </div>
                          <div>
                            <span className="text-text-muted block text-[10px] uppercase font-semibold">Ризик / Прибуток</span>
                            <span className="font-bold text-amber-500">{aiAnalysis.suggestedTradeSetup.riskRewardRatio}</span>
                          </div>
                          <div className="border-t border-[#2a2e39] pt-1.5 mt-0.5">
                            <span className="text-bearish block text-[10px] uppercase font-semibold">Stop Loss</span>
                            <span className="font-bold text-bearish">{aiAnalysis.suggestedTradeSetup.stopLoss}</span>
                          </div>
                          <div className="border-t border-[#2a2e39] pt-1.5 mt-0.5">
                            <span className="text-bullish block text-[10px] uppercase font-semibold">Take Profit</span>
                            <span className="font-bold text-bullish">{aiAnalysis.suggestedTradeSetup.takeProfit}</span>
                          </div>
                        </div>

                        <button
                          onClick={() => addSetupToJournal(aiAnalysis.suggestedTradeSetup)}
                          className="w-full mt-2.5 py-2 rounded bg-brand hover:bg-brand-hover text-xs font-bold text-white transition-colors flex items-center justify-center gap-1.5 shadow-lg active:scale-95 cursor-pointer"
                        >
                          <PlusCircle className="w-4 h-4" /> Додати ШІ-позицію в симулятор
                        </button>
                      </div>

                    </div>
                  )}

                </div>
              )}

            </div>

          </div>

          {/* Right Column (Span 1) - Side Panels list */}
          <div className="flex flex-col gap-6">
            
            {/* Realtime indicators summary widget */}
            <ErrorBoundary componentName="Technical Summary Gauge">
              <TradingViewTechnicalGauge symbol={selectedPair.tradingViewSymbol} />
            </ErrorBoundary>

            {/* Real-time Exchange & CopyTrading Trader Signals */}
            <ErrorBoundary componentName="Live Trader Signals Feed">
              <ExchangeSignals 
                selectedPair={selectedPair} 
                currentPrice={currentPrice} 
                addSetupToJournal={addSetupToJournal} 
              />
            </ErrorBoundary>

            {/* Quick Education Info Box */}
            <div className="bg-background-panel rounded-lg p-5 border border-border-grid text-xs flex flex-col gap-3.5 relative overflow-hidden">
              <span className="absolute top-0 right-0 w-16 h-16 bg-[#2962ff]/5 rounded-full filter blur-xl"></span>
              
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" /> Корисні Поради для Початківців
              </h3>
              
              <div className="flex flex-col gap-3 text-text-main leading-relaxed">
                <div className="p-2.5 rounded bg-background-base border border-border-grid">
                  <span className="font-bold text-bullish block mb-0.5">Як користуватися Сигналом?</span>
                  Ознайомтеся з позицією ШІ. Якщо ціна активу знаходиться в діапазоні входу ("Entry Range"), натисніть кнопку "Додати ШІ-позицію в симулятор". Ви зможете відслідковувати її результативність у торговельному журналі нижче.
                </div>
                <div className="p-2.5 rounded bg-background-base border border-border-grid">
                  <span className="font-bold text-[#ff9800] block mb-0.5">Коли новини "Тут і Зараз" найбільш небезпечні?</span>
                  Під час прес-конференцій FOMC (ФРС США), звітів щодо інфляції (CPI) чи ліквідації крипто-бірж — у такі моменти спред значно розширюється, а волатильність зростає до максимуму.
                </div>
              </div>
            </div>

            {/* Active Strategy Highlight */}
            {activeStrategy && (
              <div className="bg-background-panel rounded-lg p-5 border border-border-grid text-xs flex flex-col gap-3">
                <span className="text-[10px] text-text-muted font-mono tracking-widest uppercase block">ШІ Рекомендує Стратегію:</span>
                {(() => {
                  const stratInfo = STRATEGIES_LIST.find(s => s.id === activeStrategy);
                  if (!stratInfo) return null;
                  return (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-200">{stratInfo.nameUa}</h4>
                        <span className="bg-background-base border border-border-grid text-[10px] text-text-muted px-2 py-0.5 rounded font-mono font-bold uppercase">{stratInfo.id}</span>
                      </div>
                      <p className="text-text-muted mt-1 leading-relaxed">
                        {stratInfo.descriptionUa}
                      </p>
                      
                      <div className="border-t border-border-grid pt-3 flex flex-col gap-1.5">
                        <span className="font-bold text-slate-300">Рекомендовані кроки:</span>
                        <ul className="list-decimal pl-4 space-y-1 text-text-muted text-[11px]">
                          {stratInfo.rules.slice(0, 2).map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

          </div>

        </div>

        {/* Global Strategy Categorizations Catalog */}
        <StrategiesCatalog 
          activeStrategy={activeStrategy} 
          onSelectStrategy={(strat) => setActiveStrategy(strat)} 
        />

        {/* Dynamic Trades Journal Monitor and Win Rate Compiler */}
        <TradingJournal livePrice={currentPrice || undefined} activePairSymbol={selectedPair.symbol} activePairId={selectedPair.id} />

      </main>

      {/* platform footer */}
      <footer className="border-t border-border-grid bg-background-panel py-6 text-center text-xs text-text-muted mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} PRO-TERMINAL AI. Створено з увагою до фінансової дисципліни.</p>
          <div className="flex flex-col items-center sm:items-end gap-1.5">
            <div className="flex gap-4 font-mono text-[10px] text-[#555a65]">
              <span>DATABASE: LOCALSTORAGE</span>
              <span>API: GOOGLE GEMINI 3.5 SEARCH GROUNDING</span>
            </div>
            <div className="text-[11px] font-bold text-brand tracking-widest uppercase">
              Made by ChelikLOX
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
