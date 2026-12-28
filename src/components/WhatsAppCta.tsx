import type { ReactNode } from 'react';

const sizes = {
  sm: 'cta-sm',
  md: 'cta-md',
} as const;

export function WhatsAppCta({
  href,
  children,
  className = '',
  size = 'md',
}: {
  href: string;
  children: ReactNode;
  className?: string;
  size?: keyof typeof sizes;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`cta ${sizes[size]} ${className}`.trim()}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="cta-icon h-4 w-4"
      >
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </svg>
      <span>{children}</span>
    </a>
  );
}
