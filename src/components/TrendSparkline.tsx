import type { Course, CourseProgress } from '../types';
import { overallPace, trendSeries, type TrendSeries } from '../lib/pace';

const WIDTH = 240;
const HEIGHT = 48;
const PAD = 3;

/** Мини-график: пунктир — план, сплошная линия — факт, вертикаль — сегодня. */
export function TrendSparkline({
  series,
  className = '',
  projectedMinutes,
}: {
  series: TrendSeries;
  className?: string;
  /** Сколько минут добавит следующий урок, если его отметить сегодня. */
  projectedMinutes?: number;
}) {
  const points = series.plan.length;
  const x = (index: number) => PAD + (points <= 1 ? 0 : (index / (points - 1)) * (WIDTH - 2 * PAD));
  const y = (minutes: number) =>
    HEIGHT - PAD - (series.totalMinutes > 0 ? (minutes / series.totalMinutes) * (HEIGHT - 2 * PAD) : 0);

  const planLine = series.plan.map((minutes, index) => `${x(index).toFixed(1)},${y(minutes).toFixed(1)}`).join(' ');
  const factLine = series.actual.map((minutes, index) => `${x(index).toFixed(1)},${y(minutes).toFixed(1)}`).join(' ');
  const todayX = x(series.todayIndex).toFixed(1);
  const lastActual = series.actual.at(-1) ?? 0;
  const projected = projectedMinutes
    ? Math.min(series.totalMinutes, lastActual + projectedMinutes)
    : null;
  const projectionLine =
    projected !== null
      ? `${todayX},${y(lastActual).toFixed(1)} ${todayX},${y(projected).toFixed(1)}`
      : '';

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className={`block h-12 w-full overflow-visible ${className}`}
      role="img"
      aria-label={`План и факт по курсу: ${series.actual.at(-1) ?? 0} из ${series.plan[series.todayIndex] ?? 0} минут по плану`}
    >
      <line x1={todayX} x2={todayX} y1={PAD} y2={HEIGHT - PAD} stroke="currentColor" className="text-line" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      {projectionLine && (
        <>
          <polyline points={projectionLine} fill="none" stroke="currentColor" className="text-accent" strokeWidth="2" strokeDasharray="2 3" strokeLinecap="round" opacity="0.5" vectorEffect="non-scaling-stroke" />
          <circle cx={todayX} cy={y(projected ?? 0).toFixed(1)} r="2.5" fill="currentColor" className="text-accent" opacity="0.5" />
        </>
      )}
      <polyline points={planLine} fill="none" stroke="currentColor" className="text-subtle" strokeWidth="1.25" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      {factLine && (
        <polyline points={factLine} fill="none" stroke="currentColor" className="text-accent" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

/** Строка общего темпа на главной. */
export function OverallPace({ courses, progress }: { courses: Course[]; progress: Record<string, CourseProgress> }) {
  const pace = overallPace(courses, progress);
  if (pace.last7Minutes === 0 && pace.requiredPerDay === null) return null;

  const behind = pace.requiredPerDay !== null && pace.perDay < pace.requiredPerDay;
  return (
    <p className={`mt-4 text-sm ${behind ? 'text-danger' : 'text-muted'}`}>
      Темп за 7 дней: <span className="tabular-nums text-ink">{pace.perDay} мин</span> в день
      {pace.requiredPerDay !== null && (
        <>
          {' · нужно '}
          <span className="tabular-nums">{pace.requiredPerDay} мин</span> в день до сроков
        </>
      )}
    </p>
  );
}

export { trendSeries };
