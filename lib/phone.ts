// Kenyan mobile numbers: 07XXXXXXXX, 01XXXXXXXX, 2547XXXXXXXX or +2547XXXXXXXX (spaces allowed)
export const KENYAN_PHONE_REGEX = /^(?:\+?254|0)[17]\d{8}$/;
export const KENYAN_PHONE_MESSAGE = 'Enter a valid Kenyan phone number, e.g. 0712 345 678';

// Normalises to the 2547XXXXXXXX format M-Pesa expects
export function toMpesaPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return `254${digits.slice(1)}`;
  return digits;
}
