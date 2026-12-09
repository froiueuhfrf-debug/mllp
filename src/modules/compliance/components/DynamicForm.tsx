import { Field } from './ui';
import { FileSlot } from './Docs';
import type { FormField } from '../lib/types';

export function DynamicForm({ fields, answers, files, onAnswer, onFile }: {
  fields: FormField[]; answers: Record<string, string>; files: Record<string, File>;
  onAnswer: (k: string, v: string) => void; onFile: (label: string, f: File | null) => void;
}) {
  const plain = fields.filter((f) => f.type !== 'file');
  const uploads = fields.filter((f) => f.type === 'file');
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="g2">
        {plain.map((f) => (
          <div key={f.key} style={f.type === 'textarea' ? { gridColumn: '1 / -1' } : undefined}>
            <Field label={f.label + (f.required ? ' *' : '')}>
              {f.type === 'select'
                ? <select className="select" value={answers[f.key] ?? ''} onChange={(e) => onAnswer(f.key, e.target.value)}><option value="">Select</option>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
                : f.type === 'textarea' ? <textarea className="textarea" value={answers[f.key] ?? ''} onChange={(e) => onAnswer(f.key, e.target.value)} />
                : <input className="input" type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} value={answers[f.key] ?? ''} onChange={(e) => onAnswer(f.key, e.target.value)} />}
            </Field>
          </div>
        ))}
      </div>
      {!!uploads.length && <div className="col" style={{ gap: 10 }}><div className="section-title">Documents</div>
        {uploads.map((f) => <FileSlot key={f.key} label={f.label} required={f.required} file={files[f.label]} onPick={(file) => onFile(f.label, file)} />)}</div>}
    </div>
  );
}
