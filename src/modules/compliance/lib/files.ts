const SMALL = 350_000;

/** Demo mode keeps small files in the browser so they can be downloaded again. */
export function readSmallFile(file: File): Promise<string | null> {
  if (file.size > SMALL) return Promise.resolve(null);
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(typeof r.result === 'string' ? r.result : null);
    r.onerror = () => resolve(null);
    r.readAsDataURL(file);
  });
}

export function dataUrlToBlob(url: string): Blob {
  const [head = '', body = ''] = url.split(',');
  const mime = /data:(.*?);base64/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(body); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/** Saves a file for the user. Uses the hosting page's download service when present, else a normal download. */
export async function saveFile(filename: string, data: string | Blob): Promise<'saved' | 'cancelled'> {
  try {
    const c = (window as unknown as { claude?: { use: (n: string) => Promise<any> } }).claude;
    const dl = c?.use ? await c.use('downloads') : null;
    if (dl) { await dl.save({ filename, data }); return 'saved'; }
  } catch (e) {
    if (/declin|cancel|denied/i.test(String((e as Error)?.message ?? e))) return 'cancelled';
  }
  const blob = typeof data === 'string' ? new Blob([data], { type: 'text/plain' }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Small coloured initials logo used for sample companies. */
export function initialsLogo(name: string, color: string) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="${color}"/><text x="48" y="60" text-anchor="middle" font-family="Arial" font-weight="700" font-size="38" fill="#fff">${ini}</text></svg>`;
  return 'data:image/svg+xml;base64,' + btoa(svg);
}
