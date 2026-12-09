import type { Assignment, DocumentRow, ExtractField, ExtractResult, Firm, Service } from './types';

/**
 * Offline stand-in for the ai-assist "extract" mode. It fills the official-portal layout from the
 * client's profile, the service form answers and the names of the uploaded files.
 * With the AI service connected, values are also read from the contents of the files.
 */
export function demoExtract(svc: Service, firm: Firm, a: Pick<Assignment, 'answers'>, docs: Pick<DocumentRow, 'name' | 'kind'>[]): ExtractResult {
  const clientDocs = docs.filter((d) => d.kind === 'client');
  const sections = svc.portal.map((sec) => ({
    section: sec.section,
    fields: sec.fields.map<ExtractField>((f) => {
      const kind = f.src.startsWith('firm.') ? 'firm' : f.src.startsWith('ans.') ? 'ans' : 'doc';
      const key = f.src.slice(kind === 'firm' ? 5 : 4);
      if (f.src === 'secret') return { label: f.label, value: 'Confidential. Not shown to CAs.', source: 'Privacy rule', status: 'hidden' };
      if (kind === 'firm') {
        const v = String((firm as unknown as Record<string, unknown>)[key] ?? '').trim();
        return v ? { label: f.label, value: v, source: 'Firm profile', status: 'found' } : { label: f.label, value: '', source: 'Firm profile', status: 'check' };
      }
      if (kind === 'ans') {
        const v = String(a.answers[key] ?? '').trim();
        return v ? { label: f.label, value: v, source: 'Service request form', status: 'found' } : { label: f.label, value: '', source: 'Service request form', status: 'check' };
      }
      const re = new RegExp(key, 'i');
      const hit = clientDocs.filter((d) => re.test(d.name));
      return hit.length
        ? { label: f.label, value: 'See: ' + hit.map((d) => d.name).join(', '), source: 'Uploaded file', status: 'found' }
        : { label: f.label, value: '', source: 'Not uploaded', status: 'check' };
    }),
  }));
  const all = sections.flatMap((s) => s.fields);
  const found = all.filter((f) => f.status === 'found').length;
  const check = all.filter((f) => f.status === 'check');
  return {
    generated_at: new Date().toISOString(), mode: 'demo', sections,
    missing: check.map((f) => f.label),
    summary: `${firm.company_name}${firm.company_type ? ` (${firm.company_type})` : ''}${firm.city ? `, ${firm.city}` : ''} has requested ${svc.name}. ${found} of ${all.length} portal fields are ready${check.length ? `; ${check.length} still need checking before filing` : ''}.`,
  };
}

export function extractToText(r: ExtractResult, svc: Service, firm: Firm): string {
  const lines = [`${svc.name} : details for the official portal`, `Company: ${firm.company_name}`, '', r.summary, ''];
  for (const s of r.sections) {
    lines.push(`== ${s.section} ==`);
    for (const f of s.fields) lines.push(`${f.label}: ${f.value || '[check]'}`);
    lines.push('');
  }
  if (r.missing.length) lines.push('Still to check: ' + r.missing.join('; '));
  return lines.join('\n');
}
