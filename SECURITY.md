# Security and data handling

Report concerns privately to the studio using the contact published on its website. Include the affected route, time and a redacted description. Never attach secrets, private records or raw request bodies to a public issue.

* Keep server values outside Git. All VITE_ variables are visible to browsers. Only use Firebase web client identifiers there. Review project restrictions and enforce authorization through Firebase Auth and rules. An unlisted route and noindex do not control access.
* Optional email alerts contain personal contact details. Set a retention period, inbox owner, deletion process and permitted providers before enabling them. Keep model providers disabled until the relevant data-processing review is complete. Do not include sensitive material in chat or WhatsApp URLs.
* Client database writes and server email are independent. Per-process limits do not cover separate functions, instances or direct Firestore writes. Review provider quotas, abuse controls and monitoring before public activation.
* Removal of a configuration file does not erase history. If a secret was exposed, revoke it at its provider, replace it in the relevant environments, review access and follow the incident process.
