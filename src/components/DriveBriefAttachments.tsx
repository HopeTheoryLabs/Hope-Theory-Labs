import { useEffect, useState } from 'react';
import type { FirestorePageCursor } from '../lib/firestoreStore';
import {
  DRIVE_ATTACHMENT_LIMITS,
  formatFileSize,
  getDriveMimeLabel,
  normalizeAttachmentNote,
  type DriveAttachmentRecord,
} from '../utils/driveAttachments';
import { isSafeExternalUrl } from '../utils/siteLogic';
import { useFirebaseAuth } from './FirebaseProvider';
import { useLang } from './LanguageProvider';

interface DriveBriefAttachmentsProps {
  onAttachmentsChange?: (attachments: DriveAttachmentRecord[]) => void;
}

export function DriveBriefAttachments({ onAttachmentsChange }: DriveBriefAttachmentsProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const {
    user,
    authReady,
    signingIn,
    authError,
    activateFirebaseAuth,
    signInGoogleDrive,
    signOutUser,
    clearAuthError,
  } = useFirebaseAuth();

  const [attachments, setAttachments] = useState<DriveAttachmentRecord[]>([]);
  const [attachmentsCursor, setAttachmentsCursor] = useState<FirestorePageCursor | null>(null);
  const [hasMoreAttachments, setHasMoreAttachments] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [picking, setPicking] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<DriveAttachmentRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    activateFirebaseAuth();
  }, [activateFirebaseAuth]);

  const uid = user?.uid ?? null;
  const visibleAttachments = uid ? attachments : [];

  useEffect(() => {
    if (!authReady || !uid) {
      onAttachmentsChange?.([]);
      return;
    }

    let cancelled = false;

    void (async () => {
      setLoadingList(true);
      setPanelError(null);
      try {
        const { fetchUserDriveAttachments } = await import('../lib/firestoreStore');
        const page = await fetchUserDriveAttachments(uid);
        if (cancelled) return;
        setAttachments(page.attachments);
        setAttachmentsCursor(page.nextCursor);
        setHasMoreAttachments(page.hasMore);
        onAttachmentsChange?.(page.attachments);
      } catch {
        if (!cancelled) {
          setPanelError(
            isBn
              ? 'আপনার সংরক্ষিত Google Drive ফাইলগুলো লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
              : 'Could not load your saved Drive attachments right now. Please try again.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingList(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isBn, onAttachmentsChange]);

  async function handleLoadMoreAttachments() {
    if (!uid || !attachmentsCursor || loadingMore) return;
    setLoadingMore(true);
    setPanelError(null);
    try {
      const { fetchUserDriveAttachments } = await import('../lib/firestoreStore');
      const page = await fetchUserDriveAttachments(uid, { cursor: attachmentsCursor });
      const seen = new Set(attachments.map((row) => row.id));
      const uniqueNext = page.attachments.filter((row) => !seen.has(row.id));
      const merged = [...attachments, ...uniqueNext];
      setAttachments(merged);
      setAttachmentsCursor(page.nextCursor);
      setHasMoreAttachments(page.hasMore);
      onAttachmentsChange?.(merged);
    } catch {
      setPanelError(
        isBn
          ? 'আরও Google Drive ফাইল লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Could not load additional Drive files right now. Please try again.',
      );
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleGoogleSignIn() {
    clearAuthError();
    setPanelError(null);
    setNeedsReauth(false);
    setStatusMessage(null);
    const res = await signInGoogleDrive();
    if (res.ok && res.accessToken && res.uid) {
      setStatusMessage(
        isBn
          ? 'Google Drive সংযুক্ত হয়েছে—এখন আপনার প্রজেক্ট ফাইল নির্বাচন করতে পারেন।'
          : 'Google Drive connected—you can now pick files for your project brief.',
      );
    }
  }

  async function handleOpenPicker() {
    clearAuthError();
    setPanelError(null);
    setNeedsReauth(false);
    setStatusMessage(null);
    setPicking(true);

    try {
      const pickerMod = await import('../lib/googlePicker');
      let activeUid = uid;
      let accessToken = pickerMod.getInMemoryDriveToken(activeUid);

      if (!activeUid || !accessToken) {
        const authRes = await signInGoogleDrive();
        if (!authRes.ok || !authRes.accessToken || !authRes.uid) {
          return;
        }
        activeUid = authRes.uid;
        accessToken = authRes.accessToken;
      }

      const pickedFiles = await pickerMod.openGoogleDrivePicker(accessToken);
      if (!pickedFiles.length) return;

      const existingIds = new Set(attachments.map((a) => a.driveFileId));
      const remainingSlots = Math.max(
        0,
        DRIVE_ATTACHMENT_LIMITS.MAX_ATTACHMENTS_PER_USER - attachments.length,
      );
      const toSave = pickedFiles.filter((f) => !existingIds.has(f.id)).slice(0, remainingSlots);

      if (!toSave.length) {
        setStatusMessage(
          isBn
            ? 'নির্বাচিত ফাইলগুলো ইতোমধ্যেই আপনার ব্রিফে যুক্ত আছে।'
            : 'Selected files are already attached to your project brief.',
        );
        return;
      }

      const { saveDriveAttachmentsToFirestore } = await import('../lib/firestoreStore');
      const saved = await saveDriveAttachmentsToFirestore(activeUid, toSave, existingIds);

      if (saved.length) {
        const nextList = [...saved, ...attachments];
        setAttachments(nextList);
        onAttachmentsChange?.(nextList);
        setStatusMessage(
          isBn
            ? `${saved.length}টি ফাইল আপনার প্রজেক্ট ব্রিফে যুক্ত হয়েছে।`
            : `Attached ${saved.length} file${saved.length === 1 ? '' : 's'} to your project brief.`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'AUTH_TOKEN_REQUIRED' || msg === 'AUTH_TOKEN_EXPIRED') {
        setNeedsReauth(true);
        setPanelError(
          isBn
            ? 'আপনার Google Drive সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় অনুমোদন করুন।'
            : 'Your Google Drive session expired. Please re-authorize to pick files.',
        );
      } else {
        setPanelError(
          isBn
            ? 'Google Picker খোলা যায়নি বা ফাইল সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Could not open Google Picker or save your selected files. Please try again.',
        );
      }
    } finally {
      setPicking(false);
    }
  }

  async function handleSaveNote(item: DriveAttachmentRecord) {
    const normalized = normalizeAttachmentNote(noteDraft);
    if (normalized === item.note) {
      setEditingNoteId(null);
      return;
    }

    setSavingNoteId(item.id);
    setPanelError(null);
    try {
      const { updateDriveAttachmentNoteInFirestore } = await import('../lib/firestoreStore');
      const savedNote = await updateDriveAttachmentNoteInFirestore(item.id, normalized);
      const nextList = attachments.map((row) =>
        row.id === item.id
          ? { ...row, note: savedNote, updatedAt: new Date().toISOString() }
          : row,
      );
      setAttachments(nextList);
      onAttachmentsChange?.(nextList);
      setEditingNoteId(null);
    } catch {
      setPanelError(
        isBn
          ? 'ফাইলের নোট সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।'
          : 'Could not save the file note right now. Please try again.',
      );
    } finally {
      setSavingNoteId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setDeletingId(target.id);
    setPanelError(null);
    try {
      const { deleteDriveAttachmentFromFirestore } = await import('../lib/firestoreStore');
      await deleteDriveAttachmentFromFirestore(target.id);
      const nextList = attachments.filter((row) => row.id !== target.id);
      setAttachments(nextList);
      onAttachmentsChange?.(nextList);
      setPendingDelete(null);
      setStatusMessage(
        isBn
          ? `“${target.name}” আপনার ব্রিফ থেকে সরানো হয়েছে।`
          : `Removed "${target.name}" from your saved brief.`,
      );
    } catch {
      setPanelError(
        isBn
          ? 'ফাইলটি সরানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Could not remove that attachment right now. Please try again.',
      );
    } finally {
      setDeletingId(null);
    }
  }

  const combinedError = panelError || authError;

  return (
    <div
      className="drive-brief-panel"
      aria-label={isBn ? 'Google Drive ফাইল সংযুক্তি' : 'Google Drive project attachments'}
    >
      <div className="drive-brief-head">
        <div>
          <span className="drive-brief-eyebrow">
            {isBn ? 'GOOGLE DRIVE পিকার' : 'GOOGLE DRIVE PICKER'}
          </span>
          <h3 className="drive-brief-title">
            {isBn
              ? 'প্রজেক্ট স্পেক, RFP বা শিট যুক্ত করুন'
              : 'Attach project specs, RFPs, or sheets'}
          </h3>
        </div>
        {user && (
          <button
            type="button"
            className="contact-context-btn"
            onClick={() => {
              setPanelError(null);
              setStatusMessage(null);
              setAttachments([]);
              setAttachmentsCursor(null);
              setHasMoreAttachments(false);
              onAttachmentsChange?.([]);
              void signOutUser();
            }}
          >
            {isBn ? 'সাইন আউট' : 'Sign out'}
          </button>
        )}
      </div>

      {!user ? (
        <div className="drive-brief-signed-out">
          <p className="drive-brief-copy">
            {isBn
              ? 'আপনার Google অ্যাকাউন্ট দিয়ে সাইন ইন করে সরাসরি Google Drive থেকে প্রজেক্ট ডকুমেন্ট, ওয়্যারফ্রেম বা শিট যুক্ত করুন। শুধুমাত্র আপনার নির্বাচিত ফাইলগুলোই সংযুক্ত থাকবে।'
              : 'Sign in with Google to attach specs, decks, or spreadsheets directly from Google Drive. Only the files you select are linked to your brief.'}
          </p>
          <button
            type="button"
            className="gsi-material-button"
            disabled={signingIn}
            onClick={() => void handleGoogleSignIn()}
          >
            <span className="gsi-material-button-content-wrapper">
              <span className="gsi-material-button-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" width="18" height="18" focusable="false">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              </span>
              <span className="gsi-material-button-contents">
                {signingIn
                  ? isBn
                    ? 'সংযোগ হচ্ছে…'
                    : 'Connecting…'
                  : isBn
                    ? 'Google দিয়ে সাইন ইন করুন'
                    : 'Sign in with Google'}
              </span>
            </span>
          </button>
        </div>
      ) : (
        <div className="drive-brief-signed-in">
          <div className="drive-brief-account-bar">
            <span className="drive-brief-account-email">
              {user.email ?? (isBn ? 'সংযুক্ত Google অ্যাকাউন্ট' : 'Connected Google account')}
            </span>
            <button
              type="button"
              className="drive-picker-trigger"
              disabled={picking || signingIn}
              onClick={() => void handleOpenPicker()}
            >
              {picking
                ? isBn
                  ? 'Google Picker খুলছে…'
                  : 'Opening Google Picker…'
                : isBn
                  ? 'Google Drive থেকে ফাইল বাছুন'
                  : 'Pick files from Google Drive'}
            </button>
          </div>

          {loadingList ? (
            <p className="drive-brief-empty" role="status">
              {isBn ? 'আপনার সংযুক্ত ফাইলগুলো লোড হচ্ছে…' : 'Loading your attached Drive files…'}
            </p>
          ) : visibleAttachments.length === 0 ? (
            <p className="drive-brief-empty">
              {isBn
                ? 'এখনো কোনো Google Drive ফাইল যুক্ত করা হয়নি। প্রজেক্ট স্পেক বা শিট যুক্ত করতে উপরের বাটনে ক্লিক করুন।'
                : 'No Google Drive files attached yet. Use the picker above to attach specs, decks, or spreadsheets.'}
            </p>
          ) : (
            <ul className="drive-brief-list" role="list">
              {visibleAttachments.map((item) => {
                const safeHref = item.url && isSafeExternalUrl(item.url) ? item.url : '';
                const isEditing = editingNoteId === item.id;
                return (
                  <li key={item.id} className="drive-brief-item">
                    <div className="drive-brief-item-main">
                      <div className="drive-brief-item-title-row">
                        <span className="drive-brief-type">
                          {getDriveMimeLabel(item.mimeType, lang)}
                        </span>
                        {safeHref ? (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="drive-brief-link"
                          >
                            {item.name}
                          </a>
                        ) : (
                          <span className="drive-brief-name">{item.name}</span>
                        )}
                        <span className="drive-brief-size">{formatFileSize(item.sizeBytes)}</span>
                      </div>

                      {isEditing ? (
                        <div className="drive-brief-note-editor">
                          <input
                            type="text"
                            maxLength={DRIVE_ATTACHMENT_LIMITS.MAX_NOTE}
                            value={noteDraft}
                            aria-label={isBn ? 'ফাইলের নোট' : 'Attachment note'}
                            placeholder={
                              isBn
                                ? 'যেমন: বর্তমান ERP ইনভয়েস স্যাম্পল'
                                : 'e.g. Current ERP invoice template'
                            }
                            onChange={(e) => setNoteDraft(e.target.value)}
                          />
                          <button
                            type="button"
                            className="contact-context-btn"
                            disabled={savingNoteId === item.id}
                            onClick={() => void handleSaveNote(item)}
                          >
                            {savingNoteId === item.id
                              ? isBn
                                ? 'সংরক্ষণ…'
                                : 'Saving…'
                              : isBn
                                ? 'নোট সেভ'
                                : 'Save note'}
                          </button>
                          <button
                            type="button"
                            className="contact-context-btn"
                            onClick={() => setEditingNoteId(null)}
                          >
                            {isBn ? 'বাতিল' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <div className="drive-brief-item-meta">
                          {item.note && <p className="drive-brief-note">{item.note}</p>}
                          <div className="drive-brief-item-actions">
                            <button
                              type="button"
                              className="contact-context-btn"
                              onClick={() => {
                                setEditingNoteId(item.id);
                                setNoteDraft(item.note);
                              }}
                            >
                              {item.note
                                ? isBn
                                  ? 'নোট সম্পাদনা'
                                  : 'Edit note'
                                : isBn
                                  ? 'নোট যোগ করুন'
                                  : 'Add note'}
                            </button>
                            <button
                              type="button"
                              className="contact-context-btn drive-brief-remove-btn"
                              onClick={() => setPendingDelete(item)}
                            >
                              {isBn ? 'সরান' : 'Remove'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {hasMoreAttachments && (
            <div className="firestore-load-more-wrap">
              <button
                type="button"
                className="contact-context-btn"
                disabled={loadingMore}
                onClick={() => void handleLoadMoreAttachments()}
              >
                {loadingMore
                  ? isBn
                    ? 'আরও ফাইল লোড হচ্ছে…'
                    : 'Loading more files…'
                  : isBn
                    ? 'আরও ফাইল দেখুন'
                    : 'Load more files'}
              </button>
            </div>
          )}
        </div>
      )}

      {statusMessage && (
        <p className="drive-brief-status" role="status">
          {statusMessage}
        </p>
      )}

      {combinedError && (
        <div className="drive-brief-error" role="alert">
          <span>{combinedError}</span>
          {needsReauth && (
            <button
              type="button"
              className="contact-context-btn"
              onClick={() => void handleGoogleSignIn()}
            >
              {isBn ? 'পুনরায় অনুমোদন করুন' : 'Re-authorize Google Drive'}
            </button>
          )}
        </div>
      )}

      {pendingDelete && (
        <div
          className="drive-confirm-dialog"
          role="alertdialog"
          aria-modal="false"
          aria-labelledby="drive-delete-title"
        >
          <p id="drive-delete-title">
            {isBn
              ? `আপনি কি নিশ্চিত যে “${pendingDelete.name}” আপনার প্রজেক্ট ব্রিফ থেকে সরাতে চান? (আপনার Google Drive থেকে ফাইলটি মুছবে না।)`
              : `Remove "${pendingDelete.name}" from your saved project brief? (This will not delete the file from Google Drive.)`}
          </p>
          <div className="drive-confirm-actions">
            <button
              type="button"
              className="drive-confirm-danger"
              disabled={deletingId === pendingDelete.id}
              onClick={() => void handleConfirmDelete()}
            >
              {deletingId === pendingDelete.id
                ? isBn
                  ? 'সরানো হচ্ছে…'
                  : 'Removing…'
                : isBn
                  ? 'হ্যাঁ, সরান'
                  : 'Confirm remove'}
            </button>
            <button
              type="button"
              className="contact-context-btn"
              disabled={deletingId === pendingDelete.id}
              onClick={() => setPendingDelete(null)}
            >
              {isBn ? 'বাতিল করুন' : 'Cancel'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
