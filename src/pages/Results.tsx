import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip } from 'recharts';
import { motion, useReducedMotion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { useStore } from '../lib/storage';
import { collectDeficitMetrics, runDeficitAnalysis } from '../lib/deficitEngine';
import { MetricKeys } from '../lib/types';
import { rsiBand, asymmetryBand, REFERENCE_DISCLAIMER } from '../lib/norms';
import { SectionHeader } from '../components/SectionHeader';
import MetricCard from '../components/MetricCard';
import BottomActionBar from '../components/BottomActionBar';
import { drillsForDeficit } from '../data/drills';

const severityDot = (s: string) =>
  s === 'high' ? 'bg-ink' : s === 'medium' ? 'bg-ink-inactive' : 'bg-rail';

export default function Results() {
  const navigate = useNavigate();
  const athlete = useStore((s) => s.athlete);
  const sessions = useStore((s) => s.sessions);
  const deleteSession = useStore((s) => s.deleteSession);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const reduce = useReducedMotion();

  const metrics = useMemo(() => collectDeficitMetrics(sessions, athlete), [sessions, athlete]);
  const report = useMemo(() => runDeficitAnalysis(metrics), [metrics]);

  const latest = (id: string) =>
    [...sessions].filter((s) => s.testId === id).sort((a, b) => b.date.localeCompare(a.date))[0];

  const cmj = latest('cmj')?.metrics[MetricKeys.jumpHeightCm];
  const sj = latest('sj')?.metrics[MetricKeys.jumpHeightCm];
  const abalakov = latest('abalakov')?.metrics[MetricKeys.jumpHeightCm];
  const approach = latest('approach')?.metrics[MetricKeys.jumpHeightCm];
  const dj = latest('dj');
  const sl = latest('single-leg');

  const chartData = [
    { name: 'CMJ', value: cmj },
    { name: 'SJ', value: sj },
    { name: 'Abalakov', value: abalakov },
    { name: 'Approach', value: approach },
  ].filter((d) => d.value !== undefined) as { name: string; value: number }[];

  const norm = metrics.positionNormCm;

  const container = {
    hidden: {},
    show: { transition: reduce ? { staggerChildren: 0 } : { staggerChildren: 0.12 } },
  };

  const item = {
    hidden: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' as const },
    },
  };

  if (!athlete) {
    return (
      <div className="max-w-[660px] mx-auto px-4 md:px-0 pb-[112px] pt-section text-center">
        <SectionHeader eyebrow="Results" title="Set up your profile first." intro="Your results compare against sport and position reference bands." />
        <button type="button" onClick={() => navigate('/athlete')} className="mt-8 h-[60px] px-6 rounded-md type-button text-on-primary bg-primary">
          Set up profile
        </button>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="max-w-[660px] mx-auto px-4 md:px-0 pb-[112px] pt-section text-center">
        <SectionHeader eyebrow="Results" title="No sessions yet." intro="Run a jump test and your deficit report will appear here." />
        <button type="button" onClick={() => navigate('/lab')} className="mt-8 h-[60px] px-6 rounded-md type-button text-on-primary bg-primary">
          Open the lab
        </button>
      </div>
    );
  }

  const primary = report.primary!;
  const primaryDrills = drillsForDeficit(primary.id);

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-40 sm:pb-[112px] pt-section">
      <SectionHeader
        eyebrow={`${athlete.name} · ${athlete.sport}`}
        title="Your deficit report."
        intro="A prioritized read of what is limiting your jump, with evidence and a fix."
      />

      <motion.div variants={container} initial="hidden" animate="show">
        {/* primary limiter */}
        <motion.div variants={item} className="mt-10 rounded-md border border-hairline p-8">
          <p className="type-mono text-ink-eyebrow mb-2">Primary limiter</p>
          <div className="flex items-center gap-3">
            <span className={`w-2.5 h-2.5 rounded-full ${severityDot(primary.severity)}`} />
            <h3 className="type-heading-md text-ink">{primary.title}</h3>
          </div>
          <p className="type-body text-ink-muted mt-3 max-w-[640px]">{primary.evidence}</p>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="type-mono text-ink-eyebrow mb-1">Intervention</p>
              <p className="type-body-sm text-ink-soft">{primary.intervention}</p>
            </div>
            {primaryDrills.length > 0 ? (
              <div>
                <p className="type-mono text-ink-eyebrow mb-1">Drills</p>
                <ul className="space-y-1">
                  {primaryDrills.map((d) => (
                    <li key={d.id} className="type-body-sm text-ink-muted">
                      {d.name} — {d.prescription}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <p className="type-body-sm text-ink-subtle mt-4">
            Confidence {Math.round(primary.confidence)}% · This is a screening flag, not a diagnosis.
          </p>
        </motion.div>

        {/* secondary */}
        {report.secondary.length > 0 ? (
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {report.secondary.map((d) => (
              <motion.div key={d.id} variants={item} className="rounded-md border border-hairline p-6">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${severityDot(d.severity)}`} />
                  <h4 className="type-title text-ink">{d.title}</h4>
                </div>
                <p className="type-body-sm text-ink-muted mt-2">{d.evidence}</p>
                <p className="type-body-sm text-ink-soft mt-3">{d.intervention}</p>
              </motion.div>
            ))}
          </motion.div>
        ) : null}
      </motion.div>

      {/* metric cards */}
      <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
        {cmj !== undefined ? (
          <MetricCard label="CMJ" value={cmj} decimals={1} unit="cm" sub={`${(cmj / 2.54).toFixed(1)} in`} />
        ) : null}
        {dj?.metrics[MetricKeys.rsi] !== undefined ? (
          <MetricCard
            label="Drop-jump RSI"
            value={dj.metrics[MetricKeys.rsi]}
            decimals={2}
            sub={rsiBand(dj.metrics[MetricKeys.rsi])}
          />
        ) : null}
        {sl?.metrics[MetricKeys.asymmetryPct] !== undefined ? (
          <MetricCard
            label="Asymmetry"
            value={sl.metrics[MetricKeys.asymmetryPct]}
            decimals={1}
            unit="%"
            sub={asymmetryBand(sl.metrics[MetricKeys.asymmetryPct]).label}
          />
        ) : null}
        {metrics.repeatedHopDropoffPct !== undefined ? (
          <MetricCard label="Hop drop-off" value={metrics.repeatedHopDropoffPct} decimals={1} unit="%" />
        ) : null}
      </div>

      {/* chart */}
      {chartData.length > 0 ? (
        <div className="mt-10">
          <p className="type-mono text-ink-eyebrow mb-4">Jump height by test</p>
          <div className="rounded-md border border-hairline p-6">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.10)" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#a3a3a3', fontSize: 13 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#a3a3a3', fontSize: 13 }} unit=" cm" />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid rgba(255,255,255,0.12)', fontSize: 14, background: '#1a1a1a', color: '#ffffff' }}
                    formatter={(v: number) => [`${v.toFixed(1)} cm`, 'Height']}
                  />
                  {norm !== undefined ? (
                    <ReferenceLine
                      y={norm}
                      stroke="#dafa9c"
                      strokeDasharray="4 4"
                      label={{ value: 'norm', position: 'insideTopRight', fill: '#a3a3a3', fontSize: 12 }}
                    />
                  ) : null}
                  <Bar dataKey="value" fill="#dafa9c" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="type-body-sm text-ink-subtle mt-2">
              {REFERENCE_DISCLAIMER}
            </p>
          </div>
        </div>
      ) : null}

      {/* sessions list */}
      <div className="mt-10">
        <p className="type-mono text-ink-eyebrow mb-4">Sessions ({sessions.length})</p>
        <div className="border-t border-hairline">
          {[...sessions]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((s) => {
              const h = s.metrics[MetricKeys.jumpHeightCm];
              const rsi = s.metrics[MetricKeys.rsi];
              const asy = s.metrics[MetricKeys.asymmetryPct];
              const primary = h !== undefined
                ? `${h.toFixed(1)} cm`
                : rsi !== undefined
                  ? `RSI ${rsi.toFixed(2)}`
                  : asy !== undefined
                    ? `${asy.toFixed(1)}% asym`
                    : '—';
              return (
                <div key={s.id} className="py-4 border-b border-hairline flex items-center justify-between gap-4">
                  <div>
                    <p className="type-title text-ink">{s.testId.replace('-', ' ')}</p>
                    <p className="type-body-sm text-ink-muted">{s.date}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="type-body text-ink-soft">{primary}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmId === s.id) {
                          deleteSession(s.id);
                          setConfirmId(null);
                        } else {
                          setConfirmId(s.id);
                        }
                      }}
                      aria-label={confirmId === s.id ? 'Confirm delete session' : 'Delete session'}
                      className={`h-[38px] px-3 rounded-md border type-button-link inline-flex items-center gap-1.5 transition-colors ${
                        confirmId === s.id
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-hairline text-ink-inactive hover:border-ink hover:text-ink'
                      }`}
                    >
                      <Trash2 size={15} strokeWidth={1.5} />
                      {confirmId === s.id ? 'Confirm' : null}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      <p className="type-body-sm text-ink-subtle mt-6">
        Estimates for training guidance, not medical or lab-grade assessment.
      </p>

      <BottomActionBar
        title="Your deficit report"
        subline={`${primary.title} · ${report.secondary.length} secondary limiter${report.secondary.length === 1 ? '' : 's'}`}
        ghostLabel="Run another test"
        onGhost={() => navigate('/lab')}
        primaryLabel="Generate program"
        onPrimary={() => navigate('/program')}
      />
    </div>
  );
}
