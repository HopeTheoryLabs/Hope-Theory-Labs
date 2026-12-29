# Release and rollback

The current production project uses Next.js. This candidate uses Vite, React and Vercel functions. Keep the current project intact through review. Changing the Git provider alone would leave the wrong build settings and could divert enquiries.

## Review sequence

1. Start with a clean feature branch on the company repository. Preserve history. Require a reviewed pull request, read-only CI permissions and both CI jobs on main where available. Review the Vercel Git integration before pushing. Preview deployment can be automatic.
2. Run the README checks with no credentials. Inspect the diff for secrets and generated files. Review the company offer, the English journal, both language interfaces, embedded images, game and concept links. Confirm permission for each third-party example or remove it.
3. Validate in an isolated preview only after authorization. Vercel uses the Vite preset, npm ci, npm run build and dist. Verify both functions in api/ directly. The Express server is an alternative runtime. Do not use a static host alone for contact or chat. Check canonical URLs in the sitemap, robots, server helpers, index and social metadata together. Keep a preview private and excluded from indexing.
4. Use a separate test Firebase project if required. Set its public web identifiers from .env.example during build. Review the named database, Auth domains, allowlist, rules and indexes separately. A site build does not publish Firebase rules. Test signed-out and signed-in roles. Never copy production leads or credentials. Decide who owns existing Supabase data and retention. No data migration is included.
5. Where email is required, use a verified sender, a controlled recipient and a server-only Resend key. Send a unique synthetic enquiry only when authorized. Verify a single saved record, the recipient inbox and the expected reply address. Record a redacted reference and delete the test record. Repeat for the assistant. Simulate either channel failing. A provider acknowledgement does not establish inbox delivery. A timed-out browser write may complete later. Check before resubmitting.
6. Test a real Android phone and iPhone, desktop keyboard and screen reader, zoom, reduced motion, low bandwidth and scripts disabled. Review Bangla with a native reader. Check the missing-size and low-stock paths, manual approval, reset, pricing arithmetic and that WhatsApp contains the intended text. Stop before sending in a live chat.
7. After release approval, record previous deployment ID, Git SHA, settings, domain ownership and change owner. Verify that the target host can accept the existing address first. Keep production on the current project until routing, data handling and rollback are signed off. No paid campaigns or partnership claims are part of this release.

## Stop or roll back

For failed contact, incorrect prices, public private data, broken routes or unusable mobile controls, pause the cutover. If already switched, restore the previous Vercel deployment and domain assignment. Recheck home, pricing, contact, a missing address and WhatsApp routing. Retain redacted evidence and reconcile any in-flight enquiries. A code rollback cannot undo sent messages, database writes, schema or rules changes.

For January 1, if the review or inbox check is incomplete, keep the current website and use the approved limited social launch. Use Facebook first, then LinkedIn only after a human checks replies and the contact route.
