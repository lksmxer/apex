// Seeded, procedurally scattered handwritten signatures (no real people's names).

import { useMemo } from 'react';

const NAMES = [
  'Alex', 'Sam', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Jamie',
  'Drew', 'Quinn', 'Avery', 'Skyler', 'Reese', 'Cameron', 'Elliot', 'Rowan',
  'Parker', 'Harper', 'Emerson', 'Finley', 'Sasha', 'Dakota', 'Blair', 'Ari',
  'Mika', 'Noor', 'Eli', 'Toni', 'Kris', 'Lee', 'Ray', 'Max',
  'Jo', 'Sammy', 'Rory', 'Ash', 'Bex', 'Cami', 'Dane', 'Eve',
  'Fran', 'Grey', 'Hale', 'Ivy', 'Jules', 'Kit', 'Lux', 'Mara',
  'Nico', 'Oren', 'Pax', 'Rei', 'Sage', 'Teo', 'Uma', 'Vale',
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Sig {
  name: string;
  top: number;
  left: number;
  rotate: number;
  opacity: number;
}

export default function SignatureField({ count = 120 }: { count?: number }) {
  const sigs = useMemo<Sig[]>(() => {
    const rand = mulberry32(20251205);
    return Array.from({ length: count }, () => ({
      name: NAMES[Math.floor(rand() * NAMES.length)],
      top: rand() * 100,
      left: rand() * 100,
      rotate: (rand() * 2 - 1) * 18,
      opacity: 0.06 + rand() * 0.1,
    }));
  }, [count]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {sigs.map((s, i) => (
        <span
          key={i}
          className="absolute font-hand whitespace-nowrap"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            transform: `translate(-50%, -50%) rotate(${s.rotate}deg)`,
            color: '#ffffff',
            opacity: s.opacity,
            fontSize: 22 + (i % 5) * 4,
          }}
        >
          {s.name}
        </span>
      ))}
    </div>
  );
}
