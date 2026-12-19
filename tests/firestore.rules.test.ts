import { after, before, beforeEach, describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

const PROJECT_ID = 'hopetheorylabs-rules-test';
const ADMIN_UID = 'admin-fahad';
const ADMIN_EMAIL = 'hopetheorylabs@gmail.com';
const USER_UID = 'regular-visitor-1';
const USER_EMAIL = 'other@gmail.com';

let testEnv: RulesTestEnvironment;

function validBlogPayload(ownerId: string, overrides: Record<string, unknown> = {}) {
  return {
    ownerId,
    title: 'Shipping pragmatic AI workflows in Dhaka',
    slug: 'shipping-pragmatic-ai-workflows',
    author: 'Fahad Ibrahim',
    publishedDate: '2026-04-01',
    category: 'AI',
    featured: true,
    excerpt: 'How forward-deployed teams wire AI into existing ERP and WhatsApp workflows.',
    content: 'A detailed engineering note covering real production constraints and audit trails.',
    status: 'published',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validLeadPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Tariq Rahman',
    contact: 'tariq@company.bd',
    need: 'Need an automated ERP intake workflow for our warehouse team.',
    packageName: 'Custom AI & Engineering',
    lang: 'en',
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

describe('Hope Theory Labs Firestore Security Rules — Dirty Dozen + Authorized Flows', () => {
  before(async () => {
    const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: process.env.FIRESTORE_EMULATOR_HOST?.split(':')[0] || '127.0.0.1',
        port: Number(process.env.FIRESTORE_EMULATOR_HOST?.split(':')[1] || 8080),
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    await testEnv?.cleanup();
  });

  // ---------------------------------------------------------------------------
  // Dirty Dozen Adversarial Payloads (all MUST return PERMISSION_DENIED)
  // ---------------------------------------------------------------------------

  it('DD-01: denies unauthenticated blog post creation', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(anonDb, 'blogPosts', 'p1'), validBlogPayload('anon')));
  });

  it('DD-02: denies non-admin verified user blog post creation', async () => {
    const userDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();
    await assertFails(setDoc(doc(userDb, 'blogPosts', 'p2'), validBlogPayload(USER_UID)));
  });

  it('DD-03: denies email spoofing attack with email_verified: false on admin write and lead read', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'leads', 'lead-existing'), {
        ...validLeadPayload(),
        createdAt: Timestamp.now(),
      });
    });

    const spoofedDb = testEnv
      .authenticatedContext('spoof-uid', { email: ADMIN_EMAIL, email_verified: false })
      .firestore();

    await assertFails(setDoc(doc(spoofedDb, 'blogPosts', 'p3'), validBlogPayload('spoof-uid')));
    await assertFails(getDoc(doc(spoofedDb, 'leads', 'lead-existing')));
    await assertFails(getDocs(collection(spoofedDb, 'leads')));
  });

  it('DD-04: denies shadow field injection (isAdmin: true) on admin blog update', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'blogPosts', 'p4'), {
        ...validBlogPayload(ADMIN_UID),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    });

    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true })
      .firestore();

    await assertFails(
      updateDoc(doc(adminDb, 'blogPosts', 'p4'), {
        title: 'Updated title',
        isAdmin: true,
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('DD-05: denies immutable createdAt or ownerId tampering during admin blog update', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'blogPosts', 'p5'), {
        ...validBlogPayload(ADMIN_UID),
        createdAt: Timestamp.fromMillis(1700000000000),
        updatedAt: Timestamp.fromMillis(1700000000000),
      });
    });

    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true })
      .firestore();

    await assertFails(
      updateDoc(doc(adminDb, 'blogPosts', 'p5'), {
        createdAt: Timestamp.fromMillis(1600000000000),
        updatedAt: serverTimestamp(),
      }),
    );

    await assertFails(
      updateDoc(doc(adminDb, 'blogPosts', 'p5'), {
        ownerId: 'different-owner-id',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('DD-06: denies anonymous get or list leakage of draft blogPosts', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'blogPosts', 'draft-1'), {
        ...validBlogPayload(ADMIN_UID, { status: 'draft' }),
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'blogPosts', 'draft-1')));
    await assertFails(getDocs(collection(anonDb, 'blogPosts')));
  });

  it('DD-07: denies newsletter subscriber PII scraping by anonymous or regular signed-in users', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'newsletterSubscribers', 'sub-existing'), {
        email: 'client@example.com',
        source: 'blog',
        subscribedAt: Timestamp.now(),
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const userDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();

    await assertFails(getDoc(doc(anonDb, 'newsletterSubscribers', 'sub-existing')));
    await assertFails(getDocs(collection(anonDb, 'newsletterSubscribers')));
    await assertFails(getDoc(doc(userDb, 'newsletterSubscribers', 'sub-existing')));
    await assertFails(getDocs(collection(userDb, 'newsletterSubscribers')));
  });

  it('DD-08: denies invalid email and 10KB payload bomb on newsletterSubscribers create', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();

    await assertFails(
      setDoc(doc(anonDb, 'newsletterSubscribers', 'sub-bad-email'), {
        email: 'not-an-email',
        source: 'blog',
        subscribedAt: serverTimestamp(),
      }),
    );

    await assertFails(
      setDoc(doc(anonDb, 'newsletterSubscribers', 'sub-bomb'), {
        email: `${'a'.repeat(10_000)}@example.com`,
        source: 'blog',
        subscribedAt: serverTimestamp(),
      }),
    );
  });

  it('DD-09: denies lead PII scraping by anonymous or non-admin users', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'leads', 'lead-secret'), {
        ...validLeadPayload(),
        createdAt: Timestamp.now(),
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const userDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();

    await assertFails(getDoc(doc(anonDb, 'leads', 'lead-secret')));
    await assertFails(getDocs(collection(anonDb, 'leads')));
    await assertFails(getDoc(doc(userDb, 'leads', 'lead-secret')));
    await assertFails(getDocs(collection(userDb, 'leads')));
  });

  it('DD-10: denies visitor update or delete tampering on existing leads', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'leads', 'lead-immutable'), {
        ...validLeadPayload(),
        createdAt: Timestamp.now(),
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    const userDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();

    await assertFails(updateDoc(doc(anonDb, 'leads', 'lead-immutable'), { name: 'Tampered' }));
    await assertFails(deleteDoc(doc(anonDb, 'leads', 'lead-immutable')));
    await assertFails(updateDoc(doc(userDb, 'leads', 'lead-immutable'), { name: 'Tampered' }));
    await assertFails(deleteDoc(doc(userDb, 'leads', 'lead-immutable')));
  });

  it('DD-11: denies lead creation with client-spoofed backdated createdAt timestamp', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(
      setDoc(
        doc(anonDb, 'leads', 'lead-spoofed-time'),
        validLeadPayload({ createdAt: Timestamp.fromMillis(1600000000000) }),
      ),
    );
  });

  it('DD-12: denies path ID poisoning on leads and newsletterSubscribers', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const oversizedInvalidId = `${'x'.repeat(160)} with spaces`;

    await assertFails(setDoc(doc(anonDb, 'leads', oversizedInvalidId), validLeadPayload()));
    await assertFails(
      setDoc(doc(anonDb, 'newsletterSubscribers', 'bad$id'), {
        email: 'valid@example.com',
        source: 'blog',
        subscribedAt: serverTimestamp(),
      }),
    );
  });

  // ---------------------------------------------------------------------------
  // Positive Authorized Flows (verify rules do not over-block legitimate traffic)
  // ---------------------------------------------------------------------------

  it('allows visitors to read published blogPosts, submit valid leads & newsletter signups, and allows verified admin management', async () => {
    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true })
      .firestore();
    const anonDb = testEnv.unauthenticatedContext().firestore();

    // Verified admin creates and updates a published post
    await assertSucceeds(setDoc(doc(adminDb, 'blogPosts', 'post-1'), validBlogPayload(ADMIN_UID)));
    await assertSucceeds(
      updateDoc(doc(adminDb, 'blogPosts', 'post-1'), {
        title: 'Shipping pragmatic AI workflows in Dhaka (Updated)',
        updatedAt: serverTimestamp(),
      }),
    );

    // Anonymous visitor reads published posts via get and filtered query
    await assertSucceeds(getDoc(doc(anonDb, 'blogPosts', 'post-1')));
    await assertSucceeds(
      getDocs(query(collection(anonDb, 'blogPosts'), where('status', '==', 'published'))),
    );

    // Anonymous visitor submits valid lead and newsletter signup with serverTimestamp()
    await assertSucceeds(setDoc(doc(anonDb, 'leads', 'lead-valid-1'), validLeadPayload()));
    await assertSucceeds(
      setDoc(doc(anonDb, 'newsletterSubscribers', 'sub-valid-1'), {
        email: 'founder@company.bd',
        source: 'blog',
        subscribedAt: serverTimestamp(),
      }),
    );

    // Verified admin can read leads and subscribers
    await assertSucceeds(getDoc(doc(adminDb, 'leads', 'lead-valid-1')));
    await assertSucceeds(getDoc(doc(adminDb, 'newsletterSubscribers', 'sub-valid-1')));
  });

  it('DD-13: enforces owner scoping, https URL validation, and immutable fields on driveAttachments', async () => {
    const ownerDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();
    const otherDb = testEnv
      .authenticatedContext('other-user-2', { email: 'other2@gmail.com', email_verified: true })
      .firestore();
    const anonDb = testEnv.unauthenticatedContext().firestore();

    const validAttachment = {
      ownerId: USER_UID,
      driveFileId: '1A2b3C_driveFile-99',
      name: 'ERP-Architecture-Spec.pdf',
      mimeType: 'application/pdf',
      url: 'https://drive.google.com/file/d/1A2b3C_driveFile-99/view',
      sizeBytes: 245760,
      note: 'Core warehouse intake spec',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Anonymous create and spoofed ownerId are denied
    await assertFails(setDoc(doc(anonDb, 'driveAttachments', 'att-1'), validAttachment));
    await assertFails(
      setDoc(doc(otherDb, 'driveAttachments', 'att-spoof'), {
        ...validAttachment,
        ownerId: USER_UID,
      }),
    );

    // Unsafe javascript: URL is denied
    await assertFails(
      setDoc(doc(ownerDb, 'driveAttachments', 'att-xss'), {
        ...validAttachment,
        url: 'javascript:alert(1)',
      }),
    );

    // Owner creates, reads, lists, updates note, and cannot mutate driveFileId
    await assertSucceeds(setDoc(doc(ownerDb, 'driveAttachments', 'att-1'), validAttachment));
    await assertSucceeds(getDoc(doc(ownerDb, 'driveAttachments', 'att-1')));
    await assertSucceeds(
      getDocs(query(collection(ownerDb, 'driveAttachments'), where('ownerId', '==', USER_UID))),
    );
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'driveAttachments', 'att-1'), {
        note: 'Updated spec notes for Q3 rollout',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(ownerDb, 'driveAttachments', 'att-1'), {
        driveFileId: 'tampered-id',
        updatedAt: serverTimestamp(),
      }),
    );

    // Cross-user get, list, update, and delete are denied (even for studio admin)
    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true })
      .firestore();

    await assertFails(getDoc(doc(otherDb, 'driveAttachments', 'att-1')));
    await assertFails(getDocs(collection(otherDb, 'driveAttachments')));
    await assertFails(deleteDoc(doc(otherDb, 'driveAttachments', 'att-1')));
    await assertFails(getDoc(doc(adminDb, 'driveAttachments', 'att-1')));
    await assertFails(
      updateDoc(doc(adminDb, 'driveAttachments', 'att-1'), {
        note: 'Admin overwrite attempt',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(adminDb, 'driveAttachments', 'att-1')));

    // Owner can delete their own attachment
    await assertSucceeds(deleteDoc(doc(ownerDb, 'driveAttachments', 'att-1')));
  });

  it('DD-14: keeps draft projectBriefs strictly private to the owner and restricts admin edits to submitted status transitions', async () => {
    const ownerDb = testEnv
      .authenticatedContext(USER_UID, { email: USER_EMAIL, email_verified: true })
      .firestore();
    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true })
      .firestore();

    const draftBrief = {
      ownerId: USER_UID,
      businessName: 'Dhaka Retail Co',
      contactChannel: 'founder@dhakaretail.bd',
      tier: 'Pro',
      serviceCategory: 'AI Integration',
      requirements: 'Automate inventory restock alerts across 4 Dhaka branches.',
      estimatedBdt: 25000,
      status: 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await assertSucceeds(setDoc(doc(ownerDb, 'projectBriefs', 'brief-1'), draftBrief));

    // Draft brief is private to owner — even studio admin cannot read or modify it
    await assertFails(getDoc(doc(adminDb, 'projectBriefs', 'brief-1')));
    await assertFails(
      updateDoc(doc(adminDb, 'projectBriefs', 'brief-1'), {
        status: 'reviewing',
        updatedAt: serverTimestamp(),
      }),
    );

    // Once owner submits the brief, admin can read and advance status (but not alter requirements or delete)
    await assertSucceeds(
      updateDoc(doc(ownerDb, 'projectBriefs', 'brief-1'), {
        status: 'submitted',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(getDoc(doc(adminDb, 'projectBriefs', 'brief-1')));
    await assertSucceeds(
      updateDoc(doc(adminDb, 'projectBriefs', 'brief-1'), {
        status: 'reviewing',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(adminDb, 'projectBriefs', 'brief-1'), {
        requirements: 'Tampered by admin',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(adminDb, 'projectBriefs', 'brief-1')));

    // Owner can delete their own brief
    await assertSucceeds(deleteDoc(doc(ownerDb, 'projectBriefs', 'brief-1')));
  });
});
