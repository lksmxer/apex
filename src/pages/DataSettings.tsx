import { useRef, useState } from 'react';
import { useStore, exportJson, validateImport, applyImport, workoutsToCsvRows, toCsv } from '../lib/storage';
import type { ExportPayload } from '../lib/storage';
import { SectionHeader } from '../components/SectionHeader';
import { Download, Upload, Trash2, Sparkles } from 'lucide-react';

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function DataSettings() {
  const state = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ExportPayload | null>(null);
  const [message, setMessage] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  const counts = {
    athlete: state.athlete ? 1 : 0,
    sessions: state.sessions.length,
    workouts: state.workouts.length,
    program: state.program ? 1 : 0,
  };
  const hasData = counts.athlete + counts.sessions + counts.workouts + counts.program > 0;

  const onImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const res = validateImport(data);
        if (res.ok && res.payload) {
          setPreview(res.payload);
          setMessage('');
        } else {
          setPreview(null);
          setMessage(res.reason ?? 'Invalid file.');
        }
      } catch {
        setPreview(null);
        setMessage('Could not parse that file as JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!preview) return;
    applyImport(preview);
    setPreview(null);
    setConfirmDemo(false);
    setConfirmClear(false);
    setMessage('Data imported.');
  };

  const doClear = () => {
    state.clearAll();
    setConfirmClear(false);
    setConfirmDemo(false);
    setMessage('All local data cleared.');
  };

  const loadDemo = () => {
    if (!hasData || confirmDemo) {
      state.loadDemo();
      setConfirmDemo(false);
      setConfirmClear(false);
      setMessage(hasData ? 'Demo athlete loaded. Your previous data was replaced.' : 'Demo athlete loaded.');
    } else {
      setConfirmClear(false);
      setConfirmDemo(true);
    }
  };

  const row = (label: string, action: React.ReactNode) => (
    <div className="py-5 border-b border-hairline flex items-center justify-between gap-4">
      <div>
        <p className="type-title text-ink">{label}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );

  const btn = 'h-[50px] px-5 rounded-md border border-ink type-button-link text-ink hover:bg-ink hover:text-on-primary transition-colors inline-flex items-center gap-2';

  return (
    <div className="max-w-[660px] mx-auto px-4 md:px-0 pb-[112px] pt-section">
      <SectionHeader
        eyebrow="Data"
        title="Your data, your control."
        intro="Everything lives in this browser. Export regularly — clearing site data deletes it."
      />

      <div className="mt-10 rounded-md border border-hairline px-6">
        <div className="py-4 border-b border-hairline flex flex-wrap gap-x-6 gap-y-1">
          <span className="type-body-sm text-ink-muted">Athlete: <span className="text-ink">{counts.athlete}</span></span>
          <span className="type-body-sm text-ink-muted">Sessions: <span className="text-ink">{counts.sessions}</span></span>
          <span className="type-body-sm text-ink-muted">Workouts: <span className="text-ink">{counts.workouts}</span></span>
          <span className="type-body-sm text-ink-muted">Program: <span className="text-ink">{counts.program}</span></span>
        </div>

        {row(
          'Export JSON',
          <button type="button" onClick={() => download('apex-export.json', exportJson(state), 'application/json')} className={btn}>
            <Download size={16} strokeWidth={1.5} /> Export JSON
          </button>,
        )}
        {row(
          'Export CSV (OpenGym-friendly)',
          <button type="button" onClick={() => download('apex-workouts.csv', toCsv(workoutsToCsvRows(state.workouts)), 'text/csv')} className={btn}>
            <Download size={16} strokeWidth={1.5} /> Export CSV
          </button>,
        )}
        {row(
          'Import JSON',
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
            <button type="button" onClick={() => fileRef.current?.click()} className={btn}>
              <Upload size={16} strokeWidth={1.5} /> Choose file
            </button>
          </div>,
        )}
        {row(
          'Load demo athlete',
          <button type="button" onClick={loadDemo} className={`${btn} ${confirmDemo ? 'text-on-primary bg-primary border-primary' : ''}`}>
            <Sparkles size={16} strokeWidth={1.5} /> {confirmDemo ? 'Click again to replace your data' : 'Load demo'}
          </button>,
        )}
        {row(
          'Clear all data',
          <button type="button" onClick={() => { setConfirmDemo(false); setConfirmClear((c) => !c); }} className={`${btn} ${confirmClear ? 'text-on-primary bg-primary border-primary' : ''}`}>
            <Trash2 size={16} strokeWidth={1.5} /> {confirmClear ? 'Click again to confirm' : 'Clear data'}
          </button>,
        )}
      </div>

      {confirmClear ? (
        <button type="button" onClick={doClear} className="mt-4 w-full h-[60px] rounded-md type-button text-on-primary bg-primary">
          Yes, delete everything
        </button>
      ) : null}

      {preview ? (
        <div className="mt-6 rounded-md border border-hairline p-6">
          <p className="type-title text-ink mb-2">Import preview</p>
          <ul className="type-body-sm text-ink-muted space-y-1">
            <li>Athlete: {preview.athlete ? preview.athlete.name : '—'}</li>
            <li>Sessions: {preview.sessions?.length ?? 0}</li>
            <li>Workouts: {preview.workouts?.length ?? 0}</li>
            <li>Program: {preview.program ? preview.program.title : '—'}</li>
          </ul>
          {hasData ? (
            <p className="type-body-sm text-ink-soft mt-3">
              Applying this replaces your current athlete, sessions, workouts and program.
            </p>
          ) : null}
          <div className="flex gap-3 mt-4">
            <button type="button" onClick={confirmImport} className="h-[50px] px-6 rounded-md type-button text-on-primary bg-primary">
              Apply import
            </button>
            <button type="button" onClick={() => setPreview(null)} className={btn}>Cancel</button>
          </div>
        </div>
      ) : null}

      {message ? (
        <p className="type-body-sm text-ink-soft mt-6">{message}</p>
      ) : null}

      <p className="type-body-sm text-ink-subtle mt-8">
        APEX stores data locally (localStorage). No account, no cloud, no analytics. Videos are never
        saved — only the frame timestamps and computed metrics.
      </p>
    </div>
  );
}
