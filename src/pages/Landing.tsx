import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroBand from '../components/HeroBand';
import StickyTabTrack from '../components/StickyTabTrack';
import MediaFrame from '../components/MediaFrame';
import { SectionHeader } from '../components/SectionHeader';
import FaqRow from '../components/FaqRow';
import BottomActionBar from '../components/BottomActionBar';

interface Feature {
  id: string;
  tab: string;
  eyebrow: string;
  title: string;
  copy: string[];
  cta: string;
  to: string;
  variant: number;
}

const FEATURES: Feature[] = [
  {
    id: 'measure',
    tab: 'Measure',
    eyebrow: 'THE LAB',
    title: 'Eight jump tests, one lab.',
    copy: [
      'Run a countermovement jump, Abalakov, squat jump, drop jump, single-leg, approach, loaded or repeated-hop test from a phone video or a manually entered flight time.',
      'Frame-accurate takeoff and landing marking gives you a height estimate in seconds.',
    ],
    cta: 'Open the lab',
    to: '/lab',
    variant: 0,
  },
  {
    id: 'diagnose',
    tab: 'Diagnose',
    eyebrow: 'THE DEFICIT',
    title: 'Find the thing holding you back.',
    copy: [
      'A rule-based engine compares your results against sport and position reference bands and names the physical deficit — strength, elasticity, reactivity, asymmetry or technique.',
      'You get a primary limiter, supporting evidence, and the intervention that fixes it.',
    ],
    cta: 'See your report',
    to: '/results',
    variant: 1,
  },
  {
    id: 'train',
    tab: 'Train',
    eyebrow: 'THE BLOCK',
    title: 'Train the fix, not the guess.',
    copy: [
      'A 4–8 week program is built from your deficit profile, sport, position, experience and equipment.',
      'Power, strength, reactive and arm-swing sessions progress week over week — and export straight to the gym tracker.',
    ],
    cta: 'Generate a block',
    to: '/program',
    variant: 2,
  },
  {
    id: 'log',
    tab: 'Log',
    eyebrow: 'THE LOG',
    title: 'Log the work, keep the gains.',
    copy: [
      'A local-first gym tracker with sets, reps, load, RPE, rest timers, PR detection and readiness check-ins.',
      'No account, no cloud. Your data lives in your browser and exports as JSON or CSV.',
    ],
    cta: 'Open the gym',
    to: '/gym',
    variant: 3,
  },
];

const STEPS = [
  { date: 'Step 1', title: 'Set your profile', note: 'Sport, position, height, standing reach, body mass and experience. One minute.' },
  { date: 'Step 2', title: 'Run a jump test', note: 'Film it on your phone or type in a flight time. Frame stepping keeps the math honest.' },
  { date: 'Step 3', title: 'Read your report', note: 'The deficit engine names your primary limiter and the evidence behind it.' },
  { date: 'Step 4', title: 'Train the block', note: 'A generated program targets the deficit and progresses week over week.' },
  { date: 'Step 5', title: 'Log and re-test', note: 'Track the work, then re-run the test to see the number move.' },
];

const FAQS = [
  {
    q: 'Where is my data stored?',
    a: 'Only in your browser. APEX has no backend, no account and no cloud sync. Export regularly — clearing site data deletes everything.',
  },
  {
    q: 'How accurate is the jump height?',
    a: 'It is an estimate from the flight-time method (h = g·t²/8), the same approach used by jump apps. It can overestimate if you land with flexed knees, so land in the same extended position and film at 120 fps or higher. It is not a lab-grade force-plate measurement.',
  },
  {
    q: 'Is this a medical or diagnostic tool?',
    a: 'No. Results are training guidance, not a medical diagnosis. Asymmetry and deficit flags are screening prompts — always consult a qualified professional for injury concerns.',
  },
  {
    q: 'Which sports does it cover?',
    a: 'Volleyball and basketball have position-specific reference bands. The lab itself works for any jumping athlete, with a generic profile for everything else.',
  },
  {
    q: 'What equipment do I need?',
    a: 'None required. A phone that records video at 60–120 fps is ideal, but you can also enter a flight time from a timing gate or a jump height you already know.',
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const [active, setActive] = useState('measure');
  const feature = FEATURES.find((f) => f.id === active) ?? FEATURES[0];

  return (
    <div className="pb-40 sm:pb-[112px]">
      <HeroBand
        eyebrow="For everyone who jumps"
        title={
          <>
            Measure every jump.
            <br />
            Find the deficit.
          </>
        }
        lead="APEX is a private, browser-based vertical-jump lab for volleyball and basketball athletes — measure any of eight jump types, diagnose the limiter, and train the fix."
        ctaLabel="Start your first test"
        onCta={() => navigate('/athlete')}
      />

      {/* Feature tab track + grid */}
      <section className="max-w-[1069px] mx-auto px-4 md:px-0">
        <div className="mt-16 sm:mt-section">
          <SectionHeader
            eyebrow="The lab"
            title="Everything you need to jump higher."
            intro="From measurement to diagnosis to training, all client-side and free."
          />
        </div>

        <div className="mt-8">
          <StickyTabTrack
            options={FEATURES.map((f) => ({ id: f.id, label: f.tab }))}
            active={active}
            onChange={setActive}
          />
        </div>

        <div className="mt-lg grid gap-x-[72px] gap-y-8 grid-cols-1 min-[1100px]:grid-cols-[498px_498px]">
          <MediaFrame variant={feature.variant} label={feature.eyebrow} />
          <div className="max-w-[498px]">
            <p className="type-mono text-ink-eyebrow mb-4">{feature.eyebrow}</p>
            <h3 className="type-heading-md text-ink-soft">{feature.title}</h3>
            {feature.copy.map((c) => (
              <p key={c.slice(0, 24)} className="type-body text-ink-muted mt-4">
                {c}
              </p>
            ))}
            <button
              type="button"
              onClick={() => navigate(feature.to)}
              className="mt-6 h-[60px] px-6 rounded-md type-button text-ink border border-ink hover:bg-ink hover:text-on-primary transition-colors"
            >
              {feature.cta}
            </button>
          </div>
        </div>
      </section>

      {/* How it works timeline */}
      <section id="how-it-works" className="max-w-[1069px] mx-auto px-4 md:px-0 mt-section-lg">
        <div className="grid grid-cols-1 min-[800px]:grid-cols-[1fr_2fr] gap-8">
          <h2 className="type-heading-lg text-ink-soft">How it works</h2>
          <div className="relative">
            <div className="absolute left-[5px] top-2 bottom-2 w-px bg-rail" aria-hidden="true" />
            <ol>
              {STEPS.map((s, i) => (
                <li key={s.date} className="relative pl-[68px] pb-12 last:pb-0">
                  <span
                    className={`absolute left-0 top-1.5 w-[11px] h-[11px] rounded-full ${
                      i === 0 ? 'bg-ink' : 'bg-rail'
                    }`}
                    aria-hidden="true"
                  />
                  <p className="type-mono text-ink-eyebrow">{s.date}</p>
                  <p className="type-subtitle text-ink mt-1">{s.title}</p>
                  <p className="type-body-sm text-ink-muted mt-1 max-w-[470px]">{s.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[1069px] mx-auto px-4 md:px-0 mt-section-lg">
        <SectionHeader eyebrow="Questions" title="Good to know." />
        <div className="mt-10 border-t border-hairline">
          {FAQS.map((f) => (
            <FaqRow key={f.q} question={f.q}>
              {f.a}
            </FaqRow>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-xxl pb-[270px] pt-[100px] text-center px-4">
        <p className="type-heading-md text-ink">APEX — Vertical Jump Lab</p>
        <p className="type-body-sm text-ink-subtle mt-3">
          Design language inspired by Arc&apos;s farewell page. Not affiliated with The Browser Company.
        </p>
      </footer>

      <BottomActionBar
        title="APEX — Vertical Jump Lab"
        subline="Measure every jump. Find the deficit. Train the fix."
        ghostLabel="How it works"
        onGhost={() =>
          document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })
        }
        primaryLabel="Start test"
        onPrimary={() => navigate('/lab')}
      />
    </div>
  );
}
