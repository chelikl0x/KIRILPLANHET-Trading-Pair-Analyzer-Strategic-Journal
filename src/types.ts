export interface TradingPair {
  id: string;
  symbol: string;
  label: string;
  type: 'forex' | 'crypto';
  tradingViewSymbol: string;
  binanceSymbol?: string;
  defaultTimeframe: string;
}

export type StrategyCategory = 'scalping' | 'swing' | 'breakout' | 'trend';

export interface StrategyDetail {
  id: StrategyCategory;
  name: string;
  nameUa: string;
  descriptionUa: string;
  difficulty: 'Low' | 'Medium' | 'High';
  indicators: string[];
  timeframes: string[];
  rules: string[];
}

export interface NewsArticle {
  title: string;
  source: string;
  impact: 'bullish' | 'bearish' | 'neutral';
  impactExplanation: string;
  timeString: string;
}

export interface AiMarketAnalysis {
  pairId: string;
  symbol: string;
  currentSentiment: 'bullish' | 'bearish' | 'neutral';
  sentimentScore: number; // 0 to 100
  chartObservations: string[];
  keyFactors: string[];
  mainNewsImpacts: NewsArticle[];
  recommendedStrategy: StrategyCategory;
  lastUpdated: string;
  isSimulated?: boolean;
  simulationMessage?: string;
  suggestedTradeSetup?: {
    direction: 'BUY' | 'SELL';
    entryRange: string;
    takeProfit: string;
    stopLoss: string;
    riskRewardRatio: string;
    reasoning: string;
  };
}

export interface JournalTrade {
  id: string;
  pairId: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  currentPrice?: number;
  outcome: 'WIN' | 'LOSS' | 'RUNNING';
  profitLossPct: number;
  pipsOrPoints: number;
  timestamp: string;
  notes?: string;
}

export interface GlobalStats {
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  pipsGained: number;
  netProfitPct: number;
}
