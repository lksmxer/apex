import { useNavigate } from 'react-router-dom';
import { JUMP_TESTS } from '../data/jumpTests';
import { SectionHeader } from '../components/SectionHeader';
import { ArrowRight } from 'lucide-react';

export default function JumpLab() {
  const navigate = useNavigate();

  return (
    <div className="max-w-[1069px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <SectionHeader
        eyebrow="The lab"
        title="Pick a jump test."
        intro="Eight protocols, one lab. Each test gives you a primary metric and feeds the deficit engine."
      />

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {JUMP_TESTS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => navigate(`/lab/${t.id}`)}
            className="group text-left rounded-md border border-hairline p-6 flex flex-col justify-between min-h-[168px] hover:border-ink transition-colors"
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="type-title text-ink">{t.name}</h3>
                <span className="type-mono text-ink-eyebrow shrink-0">{t.primaryMetric}</span>
              </div>
              <p className="type-body-sm text-ink-muted mt-2">{t.description}</p>
            </div>
            <div className="flex items-center justify-between mt-4">
              <span className="type-body-sm text-ink-subtle">
                {t.protocolSteps.length} steps · {t.requiredInputs.length > 0 ? `${t.requiredInputs.length} inputs` : 'manual entry'}
              </span>
              <ArrowRight
                size={18}
                strokeWidth={1.5}
                className="text-ink-inactive group-hover:translate-x-0.5 transition-transform"
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
