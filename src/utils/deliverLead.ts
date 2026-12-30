import { firebaseEnabled } from '../lib/cloudSettings';

type Brief = {
  name: string;
  contact: string;
  need: string;
  lang: 'bn' | 'en';
  packageName?: string;
  website?: string;
};
type Channels = {
  save?: (brief: Brief) => Promise<boolean>;
  send?: typeof fetch;
  timeoutMs?: number;
};

async function storeBrief(brief: Brief) {
  if (!firebaseEnabled) return false;
  const { submitLeadToFirestore } = await import('../lib/firestoreStore');
  return submitLeadToFirestore(brief);
}

// A timeout means unknown delivery. Never retry automatically or claim receipt.
export async function deliverLead(input: Brief, channels: Channels = {}) {
  const { name, contact, need, lang, packageName } = input;
  if (input.website?.trim()) return { saved: false, notified: false };
  const controller = new AbortController();
  async function bounded(operation: () => Promise<boolean>) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        Promise.resolve().then(operation),
        new Promise<false>((resolve) => {
          timer = setTimeout(() => resolve(false), channels.timeoutMs ?? 8000);
        }),
      ]);
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
  const [saved, notified] = await Promise.all([
    bounded(() => (channels.save ?? storeBrief)({ name, contact, need, lang, packageName })),
    bounded(async () => {
      const response = await (channels.send ?? fetch)('/api/lead', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, contact, need, lang, package: packageName }),
        signal: controller.signal,
      });
      if (!response.ok) return false;
      const data = await response.json();
      return data?.ok === true && data?.notified === true;
    }),
  ]);
  controller.abort();
  return { saved, notified };
}
