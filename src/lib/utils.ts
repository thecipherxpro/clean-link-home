import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert a 24h time string (e.g. "14:00" or "08:30") to 12h AM/PM format.
 * Returns e.g. "2:00 PM", "8:30 AM". Handles edge cases gracefully.
 */
export function formatTime12h(time24: string | null | undefined): string {
  if (!time24) return '';
  // Support HH:mm or HH:mm:ss
  const parts = time24.split(':');
  if (parts.length < 2) return time24;
  let hour = parseInt(parts[0], 10);
  const minute = parts[1];
  if (isNaN(hour)) return time24;
  const ampm = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${ampm}`;
}

/** Safely extract an error message from an unknown catch value */
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'An unexpected error occurred';
}
