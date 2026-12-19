export const DRIVE_ATTACHMENT_LIMITS = {
  MAX_DRIVE_FILE_ID: 256,
  MAX_NAME: 200,
  MAX_MIME_TYPE: 150,
  MAX_URL: 512,
  MAX_NOTE: 240,
  MAX_SIZE_BYTES: 10_000_000_000,
  MAX_ATTACHMENTS_PER_USER: 25,
} as const;

export const DRIVE_FILE_ID_PATTERN = /^[a-zA-Z0-9_\-.]+$/;
export const SAFE_HTTPS_URL_PATTERN = /^https:\/\/.+/i;

export interface PickedDriveFile {
  id: string;
  name: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
}

export interface DriveAttachmentRecord {
  id: string;
  ownerId: string;
  driveFileId: string;
  name: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Normalizes and validates a raw Google Picker document payload strictly against
 * the DriveAttachment blueprint schema bounds.
 */
export function sanitizePickedDriveFile(
  raw: {
    id?: unknown;
    name?: unknown;
    mimeType?: unknown;
    url?: unknown;
    sizeBytes?: unknown;
  } | null | undefined,
): PickedDriveFile | null {
  if (!raw || typeof raw !== 'object') return null;

  const rawId = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (
    !rawId ||
    rawId.length > DRIVE_ATTACHMENT_LIMITS.MAX_DRIVE_FILE_ID ||
    !DRIVE_FILE_ID_PATTERN.test(rawId)
  ) {
    return null;
  }

  const rawName = typeof raw.name === 'string' ? raw.name.trim() : '';
  const name = (rawName || `Drive file ${rawId.slice(0, 8)}`).slice(
    0,
    DRIVE_ATTACHMENT_LIMITS.MAX_NAME,
  );

  const rawMime = typeof raw.mimeType === 'string' ? raw.mimeType.trim() : '';
  const mimeType = (rawMime || 'application/octet-stream').slice(
    0,
    DRIVE_ATTACHMENT_LIMITS.MAX_MIME_TYPE,
  );

  const rawUrl = typeof raw.url === 'string' ? raw.url.trim() : '';
  let url = '';
  if (rawUrl && rawUrl.length <= DRIVE_ATTACHMENT_LIMITS.MAX_URL && SAFE_HTTPS_URL_PATTERN.test(rawUrl)) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:') {
        url = parsed.toString().slice(0, DRIVE_ATTACHMENT_LIMITS.MAX_URL);
      }
    } catch {
      url = '';
    }
  }

  const parsedSize =
    typeof raw.sizeBytes === 'number'
      ? raw.sizeBytes
      : typeof raw.sizeBytes === 'string'
        ? Number(raw.sizeBytes)
        : 0;
  const sizeBytes =
    Number.isFinite(parsedSize) && parsedSize > 0
      ? Math.min(Math.round(parsedSize), DRIVE_ATTACHMENT_LIMITS.MAX_SIZE_BYTES)
      : 0;

  return {
    id: rawId,
    name,
    mimeType,
    url,
    sizeBytes,
  };
}

export function normalizeAttachmentNote(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, DRIVE_ATTACHMENT_LIMITS.MAX_NOTE);
}

/**
 * Generates a deterministic Firestore document ID matching `^[a-zA-Z0-9_\-]+$` (<= 128 chars)
 * so re-selecting the same Drive file updates cleanly without duplicate rows.
 */
export function buildAttachmentDocId(ownerId: string, driveFileId: string): string {
  const input = `${ownerId}:${driveFileId}`;
  let h1 = 2166136261;
  let h2 = 33554467;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 16777619);
  }
  const hex = `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  const safeFileSlug = driveFileId
    .replace(/[^a-zA-Z0-9_-]+/g, '')
    .slice(0, 24);
  return `att-${safeFileSlug || 'file'}-${hex}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Cloud doc';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}

export function getDriveMimeLabel(mimeType: string, lang: 'en' | 'bn' = 'en'): string {
  const lower = mimeType.toLowerCase();
  const isBn = lang === 'bn';

  if (lower === 'application/vnd.google-apps.document') return isBn ? 'Google ডক' : 'Google Doc';
  if (lower === 'application/vnd.google-apps.spreadsheet') return isBn ? 'Google শিট' : 'Google Sheet';
  if (lower === 'application/vnd.google-apps.presentation') return isBn ? 'Google স্লাইড' : 'Google Slides';
  if (lower === 'application/pdf') return 'PDF';
  if (lower.includes('spreadsheet') || lower.includes('excel') || lower === 'text/csv') {
    return isBn ? 'স্প্রেডশিট' : 'Spreadsheet';
  }
  if (lower.includes('presentation') || lower.includes('powerpoint')) {
    return isBn ? 'প্রেজেন্টেশন' : 'Deck';
  }
  if (lower.startsWith('image/')) return isBn ? 'ছবি' : 'Image';
  if (lower.startsWith('text/') || lower.includes('wordprocessing')) {
    return isBn ? 'ডকুমেন্ট' : 'Document';
  }
  return isBn ? 'ড্রাইভ ফাইল' : 'Drive File';
}

export function deduplicatePickedFiles(files: readonly PickedDriveFile[]): PickedDriveFile[] {
  const seen = new Set<string>();
  const unique: PickedDriveFile[] = [];
  for (const file of files) {
    if (seen.has(file.id)) continue;
    seen.add(file.id);
    unique.push(file);
  }
  return unique;
}

/**
 * Formats a concise attachment line for project brief submissions & WhatsApp handoff.
 */
export function formatDriveAttachmentsForBrief(
  attachments: readonly Pick<DriveAttachmentRecord, 'name' | 'note'>[],
  lang: 'en' | 'bn' = 'en',
): string {
  if (!attachments.length) return '';
  const shown = attachments.slice(0, 4).map((item) =>
    item.note ? `${item.name} (${item.note.slice(0, 40)})` : item.name,
  );
  const extra = attachments.length > 4 ? ` +${attachments.length - 4}` : '';
  const prefix = lang === 'bn' ? 'Google Drive ফাইল' : 'Google Drive files';
  return `${prefix}: ${shown.join(', ')}${extra}`;
}
