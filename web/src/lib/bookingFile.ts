import { BOOKING_ATTACHMENT_MAX_BYTES } from '@plan-d/shared';
import { api } from '../api/endpoints';

const OBJECT_URL_TTL_MS = 60_000;

/** Returns a user-facing problem with a picked file, or null when it can be uploaded. */
export function bookingFileError(file: File): string | null {
  if (!/\.(pdf|eml)$/i.test(file.name)) return 'Attach a .pdf or .eml file';
  if (file.size > BOOKING_ATTACHMENT_MAX_BYTES) return 'Files must be 5 MB or smaller';
  return null;
}

/**
 * Opens the PDF in a new tab. The tab opens synchronously on tap so the pop-up blocker allows it,
 * then points at a blob URL, because the request needs the auth header.
 */
export async function openBookingPdf(tripId: string, bookingId: string): Promise<void> {
  const tab = window.open('', '_blank');
  if (!tab) throw new Error('Allow pop-ups to open the PDF');
  try {
    const blob = await api.downloadBookingAttachment(tripId, bookingId);
    const url = URL.createObjectURL(blob);
    tab.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_TTL_MS);
  } catch (error) {
    tab.close();
    throw error;
  }
}

export async function downloadBookingFile(tripId: string, bookingId: string, name: string): Promise<void> {
  const blob = await api.downloadBookingAttachment(tripId, bookingId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_TTL_MS);
}
