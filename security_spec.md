# Hope Theory Labs — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Global Deny-by-Default**: Every unmapped path is denied for read and write.
2. **Admin-Only Studio Journal Mutations**: Published `blogPosts` (`status == 'published'`) are readable by visitors; drafts and all `create` / `update` / `delete` mutations require a verified Google Auth admin (`request.auth.token.email == 'hopetheorylabs@gmail.com' && request.auth.token.email_verified == true` or membership in `admins/{uid}`).
3. **Strict PII Isolation**: `newsletterSubscribers`, `leads`, and `users/{uid}/private/{docId}` never allow non-admin / non-owner `get` or `list`. Visitors may only `create` bounded, schema-validated `newsletterSubscribers` and `leads` documents with server-enforced `request.time`.
4. **Validation Blueprint Synchronicity**: Every `create` and `update` call passes through `isValid[Entity]()` enforcing exact allowed keys (`hasOnly`), required keys (`hasAll`), string `.size()` bounds, regex patterns, and enum checks.
5. **Immutable Audit Fields**: `ownerId` and `createdAt` can never change on update; `updatedAt` must equal `request.time`.
6. **Path Variable Hardening**: Every single-document operation validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
7. **Strictly Owner-Only Personal Collections**: `/users/{userId}`, `/users/{userId}/private/{docId}`, `/conceptAssets/{assetId}`, and `/driveAttachments/{attachmentId}` require verified Google sign-in and enforce `request.auth.uid == ownerId` with zero cross-user or blanket admin read/write overrides. `/projectBriefs/{briefId}` keeps `'draft'` briefs strictly private to the owner; admins may only read or update `status` on explicitly submitted briefs.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Blog Create**: Anonymous client writes `{ title: "Hacked", ... }` to `/blogPosts/p1`.
2. **Non-Admin Verified User Blog Create**: Signed-in non-admin user (`other@gmail.com`) attempts to create a `blogPosts` entry.
3. **Email Spoofing Attack**: Token claims `email: "hopetheorylabs@gmail.com"` with `email_verified: false` attempting admin write or lead read.
4. **Shadow Field Injection on Blog Update**: Admin sends extra `"isAdmin": true` ghost field to `/blogPosts/p1`.
5. **Immutable Timestamp Tampering**: Admin attempts to alter `createdAt` or `ownerId` during `blogPosts` update.
6. **Draft Leakage**: Anonymous visitor tries `get` or `list` on a `blogPosts` document where `status == 'draft'`.
7. **Newsletter PII Scraping**: Anonymous or regular signed-in user attempts `get` or `list` on `/newsletterSubscribers`.
8. **Newsletter Payload Bomb / Invalid Email**: Visitor submits `{ email: "not-an-email", source: "blog", subscribedAt: request.time }` or 10KB string to `/newsletterSubscribers/sub1`.
9. **Lead PII Scraping**: Anonymous or non-admin user attempts `get` or `list` on `/leads`.
10. **Lead Update / Tampering**: Visitor attempts to `update` or `delete` an existing `/leads/{id}` document.
11. **Lead Client-Spoofed Timestamp**: Visitor creates `/leads/lead1` with backdated `createdAt` instead of `serverTimestamp()`.
12. **Path ID Poisoning**: Attacker writes to `/leads/<200-char-invalid-id-with-spaces>` or `/newsletterSubscribers/bad$id`.
13. **Drive Attachment Cross-User Access & Unsafe URL**: Signed-in user (including studio admin) attempts to spoof `ownerId`, inject `javascript:alert(1)` into `url`, mutate `driveFileId`, or read/update/delete another user's `/driveAttachments/{id}` record.
14. **Draft Project Brief Snooping**: Non-owner (including studio admin) attempts to read or modify another user's `/projectBriefs/{id}` document while `status == 'draft'`.
