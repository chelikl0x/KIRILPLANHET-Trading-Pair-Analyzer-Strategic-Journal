import React from 'react';
import { StrategyDetail, StrategyCategory } from '../types';
import { Zap, Repeat, Award, ArrowUpRight, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface StrategiesCatalogProps {
  onSelectStrategy?: (strategy: StrategyCategory) => void;
  activeStrategy?: StrategyCategory;
}

export const STRATEGIES_LIST: StrategyDetail[] = [
  {
    id: 'scalping',
    name: 'Scalping',
    nameUa: 'Скальпінг (Надкороткі угоди)',
    descriptionUa: 'Торгівля на екстремально малих таймфреймах (М1 - М5) з утриманням позиції від кількох секунд до кількох хвилин. Мета — забрати мінімальний прибуток у 5-15 пунктів за рахунок високої частоти угод.',
    difficulty: 'High',
    indicators: ['EMA (9, 21)', 'Stochastic Oscillator', 'Volume'],
    timeframes: ['1 min', '5 min'],
    rules: [
      'Вхід у лонг (BUY) здійснюється під час перетину швидкої ЕМА (9) повільної ЕМА (21) знизу вгору, з розташуванням Stochastic у зоні перепроданості (< 20).',
      'Стоп-лосс суворо лімітований — одразу за попередній локальний мінімум свічки (не більше 5-10 pips у форексі).',
      'Фіксація прибутку (TP) — при зворотному перетині ліній або досягненні співвідношення ризику/прибутку 1:1.5.'
    ]
  },
  {
    id: 'swing',
    name: 'Swing Trading',
    nameUa: 'Свінг-трейдинг',
    descriptionUa: 'Класична стратегія утримання угод від 2 днів до тижня. Полягає у визначенні циклічних хвиль ринку, купівлі на дні корекції та продажу на локальних піках у межах глобального тренду.',
    difficulty: 'Low',
    indicators: ['RSI (14)', 'Fibonacci Retracement', 'SMA 50'],
    timeframes: ['4 Hour', 'Daily'],
    rules: [
      'Очікуйте корекцію ціни до ключових рівнів Фібоначчі (0.5 або 0.618) на висхідному тренді.',
      'Купуйте при формуванні розворотного свічкового патерну (наприклад, Пін-бар або Бичаче поглинання) та знаходженні RSI в межах 35-45.',
      'Тейк-профіт розміщують біля локального максимуму хвилі. Стоп-лосс — трохи нижче рівня 0.786 Фібоначчі.'
    ]
  },
  {
    id: 'breakout',
    name: 'Breakout Trading',
    nameUa: 'Торгівля Пробоїв',
    descriptionUa: 'Пошук сильних горизонтальних рівнів підтримки або опору (зони консолідації). Позиція відкривається у напрямку імпульсного виходу ціни за межі цього каналу на підвищеному об’ємі торгів.',
    difficulty: 'Medium',
    indicators: ['Bollinger Bands', 'Volume Profile', 'Average True Range (ATR)'],
    timeframes: ['15 min', '1 Hour'],
    rules: [
      'Коли Bollinger Bands стискаються (низька волатильність), встановлюються відкладені ордери вище лінії опору та нижче підтримки.',
      'При пробої рівня свічкою, яка закривається за межами кордону, та одночасному сплеску торгівельного об’єму (більш ніж в 1.5 рази від середнього) відкривається ордер.',
      'Захисний стоп-лосс розміщують під серединою пробитої зони консолідації.'
    ]
  },
  {
    id: 'trend',
    name: 'Trend Following',
    nameUa: 'Слідування за Трендом',
    descriptionUa: 'Головне правило Уолл-Стріт: "Trend is your friend". Робота ведеться виключно у напрямку домінуючого ринкового імпульсу. Ця стратегія ігнорує дрібні шуми, збираючи максимальні трендові рухи.',
    difficulty: 'Low',
    indicators: ['Ichimoku Cloud (Ішимоку)', 'MACD (12, 26, 9)', 'SMA 200'],
    timeframes: ['1 Hour', '4 Hour'],
    rules: [
      'Абсолютно заборонено купувати, коли ціна нижче 200-періодної ковзної середньої (SMA 200) — це низхідний тренд (тільки продаж).',
      'Сигнал на покупку: Ціна пробиває Хмару Ішимоку вгору, лінії Tenkan/Kijun перетинаються, а гістограма MACD переходить у позитивну зону.',
      'Утримання угоди ведеться за допомогою Трейлінг-стопу (Trailing Stop/Слідуючий стоп), що дає змогу витиснути з ринку весь солідний тренд.'
    ]
  }
];

export const StrategiesCatalog: React.FC<StrategiesCatalogProps> = ({ onSelectStrategy, activeStrategy }) => {
  return (
    <div className="w-full bg-background-panel rounded-lg p-6 border border-border-grid text-text-main">
      <div className="flex flex-col gap-1 mb-6">
        <h2 className="text-xl font-bold flex items-center gap-2 text-white">
          <Award className="text-brand w-5 h-5 animate-pulse" /> Навчальний Каталог Торгових Стратегій
        </h2>
        <p className="text-text-muted text-sm">
          Заробляти системно можливо лише при суворому слідуванні торговим процесам. Виберіть підходящий напрямок:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {STRATEGIES_LIST.map((strat) => {
          const isActive = activeStrategy === strat.id;
          return (
            <div
              key={strat.id}
              onClick={() => onSelectStrategy?.(strat.id)}
              className={`p-5 rounded-lg border cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                isActive
                  ? 'bg-background-card border-brand ring-1 ring-brand/50 shadow-md'
                  : 'bg-[#10131c] border-border-grid hover:border-slate-700 hover:bg-[#121620]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-mono text-brand font-bold uppercase tracking-wider">
                    {strat.id}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                      strat.difficulty === 'Low'
                        ? 'bg-emerald-950/40 text-bullish border-emerald-900/60'
                        : strat.difficulty === 'Medium'
                        ? 'bg-yellow-950/40 text-yellow-400 border-yellow-900/60'
                        : 'bg-rose-950/30 text-bearish border-rose-900/40'
                    }`}
                  >
                    Складність: {strat.difficulty === 'Low' ? 'Низька' : strat.difficulty === 'Medium' ? 'Середня' : 'Висока'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-100 mb-2 flex items-center gap-1.5">
                  {strat.id === 'scalping' && <Zap className="w-4 h-4 text-bullish" />}
                  {strat.id === 'swing' && <Repeat className="w-4 h-4 text-brand" />}
                  {strat.id === 'breakout' && <ArrowUpRight className="w-4 h-4 text-bearish" />}
                  {strat.id === 'trend' && <CheckCircle2 className="w-4 h-4 text-purple-400" />}
                  {strat.nameUa}
                </h3>

                <p className="text-xs text-text-muted leading-relaxed mb-4">
                  {strat.descriptionUa}
                </p>

                {/* Technical stats */}
                <div className="grid grid-cols-2 gap-2 mb-4 bg-background-base p-2.5 rounded-md border border-border-grid">
                  <div>
                    <span className="block text-[10px] text-text-muted uppercase tracking-widest font-mono">Таймфрейми</span>
                    <span className="text-xs font-semibold text-text-main font-mono">
                      {strat.timeframes.join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-text-muted uppercase tracking-widest font-mono">Індикатори</span>
                    <span className="text-xs font-semibold text-text-main font-mono truncate block">
                      {strat.indicators.join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Rules Summary */}
              <div className="border-t border-border-grid pt-3 mt-1">
                <span className="block text-[10px] font-bold text-text-muted mb-1">ОСНОВНЕ ПРАВИЛО:</span>
                <ul className="list-disc pl-4 text-[11px] text-text-muted space-y-1">
                  {strat.rules.slice(0, 2).map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Corporate Risk Warning Card */}
      <div className="mt-6 bg-bearish/10 border border-bearish/20 rounded-lg p-4 flex gap-3 items-start">
        <ShieldAlert className="w-6 h-6 text-bearish shrink-0" />
        <div>
          <h4 className="text-sm font-semibold text-bearish">Суворий Ризик-Менеджмент (Правило 1-2%)</h4>
          <p className="text-xs text-text-muted leading-relaxed mt-1">
            Жодні аналізи та сигнали не мають 100% точності. Головний фактор заробітку на ринку — <strong>виживання депо</strong>. Ніколи не припускайте втрату більше ніж 1-2% від усього Вашого балансу на одну позицію. Завжди ставте захисні ордери Stop-Loss!
          </p>
        </div>
      </div>
    </div>
  );
};
