/** Chat guard: personal contact details and ID numbers must not pass between client and CA.
 *  The same rule is enforced again in the database (guard_message trigger). */
export function confidentialReason(text: string): string | null {
  const squeezed = text.replace(/[\s\-.()]/g, '');
  if (/[6-9][0-9]{9}/.test(squeezed)) return 'phone numbers';
  if (/[0-9]{12}/.test(squeezed)) return 'Aadhaar numbers';
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) return 'email addresses';
  if (/[A-Z]{5}[0-9]{4}[A-Z]/.test(text)) return 'PAN numbers';
  return null;
}
export const PRIVACY_MESSAGE = (what: string) => `Message not sent. ${(what[0] ?? '').toUpperCase() + what.slice(1)} can't be shared here. The platform keeps personal contact details private for both sides.`;
