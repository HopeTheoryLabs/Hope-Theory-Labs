import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttachmentDocId,
  deduplicatePickedFiles,
  DRIVE_ATTACHMENT_LIMITS,
  formatDriveAttachmentsForBrief,
  formatFileSize,
  getDriveMimeLabel,
  normalizeAttachmentNote,
  sanitizePickedDriveFile,
} from './driveAttachments';

test('sanitizePickedDriveFile enforces DriveAttachment schema bounds and rejects unsafe URLs or IDs', () => {
  assert.equal(sanitizePickedDriveFile(null), null);
  assert.equal(sanitizePickedDriveFile({ id: '' }), null);
  assert.equal(sanitizePickedDriveFile({ id: 'bad id with spaces' }), null);
  assert.equal(sanitizePickedDriveFile({ id: 'x'.repeat(300) }), null);

  const sanitized = sanitizePickedDriveFile({
    id: '1AbC_drive-file.99',
    name: '  Q3 Warehouse Spec.pdf  ',
    mimeType: 'application/pdf',
    url: 'javascript:alert(1)',
    sizeBytes: 512000,
  });

  assert.ok(sanitized);
  assert.equal(sanitized.id, '1AbC_drive-file.99');
  assert.equal(sanitized.name, 'Q3 Warehouse Spec.pdf');
  assert.equal(sanitized.url, '');
  assert.equal(sanitized.sizeBytes, 512000);

  const validHttps = sanitizePickedDriveFile({
    id: 'doc-123',
    name: 'Architecture Deck',
    mimeType: 'application/vnd.google-apps.presentation',
    url: 'https://docs.google.com/presentation/d/doc-123/edit',
    sizeBytes: -50,
  });
  assert.ok(validHttps);
  assert.equal(validHttps.url, 'https://docs.google.com/presentation/d/doc-123/edit');
  assert.equal(validHttps.sizeBytes, 0);
});

test('buildAttachmentDocId produces deterministic Firestore-safe IDs within 128 chars', () => {
  const idA = buildAttachmentDocId('user-123', 'file.abc-99');
  const idB = buildAttachmentDocId('user-123', 'file.abc-99');
  const idC = buildAttachmentDocId('user-456', 'file.abc-99');

  assert.equal(idA, idB);
  assert.notEqual(idA, idC);
  assert.match(idA, /^[a-zA-Z0-9_-]+$/);
  assert.ok(idA.length <= 128);
});

test('normalizeAttachmentNote, formatFileSize, MIME labels, deduplication, and brief summaries work accurately', () => {
  const longNote = `  Core   spec   ${'a'.repeat(300)}`;
  const cleaned = normalizeAttachmentNote(longNote);
  assert.equal(cleaned.length, DRIVE_ATTACHMENT_LIMITS.MAX_NOTE);
  assert.ok(cleaned.startsWith('Core spec '));

  assert.equal(formatFileSize(0), 'Cloud doc');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(3 * 1024 * 1024), '3.0 MB');

  assert.equal(getDriveMimeLabel('application/vnd.google-apps.document', 'en'), 'Google Doc');
  assert.equal(getDriveMimeLabel('application/vnd.google-apps.spreadsheet', 'bn'), 'Google শিট');
  assert.equal(getDriveMimeLabel('application/pdf', 'en'), 'PDF');

  const unique = deduplicatePickedFiles([
    { id: 'f1', name: 'A.pdf', mimeType: 'application/pdf', url: '', sizeBytes: 10 },
    { id: 'f1', name: 'A-dup.pdf', mimeType: 'application/pdf', url: '', sizeBytes: 10 },
    { id: 'f2', name: 'B.pdf', mimeType: 'application/pdf', url: '', sizeBytes: 20 },
  ]);
  assert.equal(unique.length, 2);
  assert.equal(unique[0]?.name, 'A.pdf');

  const summaryEn = formatDriveAttachmentsForBrief(
    [
      { name: 'RFP.pdf', note: 'Main scope' },
      { name: 'Pricing.xlsx', note: '' },
    ],
    'en',
  );
  assert.match(summaryEn, /Google Drive files: RFP\.pdf \(Main scope\), Pricing\.xlsx/);

  const summaryBn = formatDriveAttachmentsForBrief(
    [{ name: 'Brief.docx', note: '' }],
    'bn',
  );
  assert.match(summaryBn, /Google Drive ফাইল: Brief\.docx/);
});
