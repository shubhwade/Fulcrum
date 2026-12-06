/**
 * The Fulcrum mark: a lever in motion over its fulcrum, on a banker's-blue tile. The
 * accent ring marks the balance point. Drawn on a 32-unit grid with a single 2.2 stroke
 * weight so it stays crisp from 16px favicons to large banners.
 */
export function Logo({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="32" height="32" rx="7" fill="#0c1a38" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="6.5"
        fill="none"
        stroke="#dbe4ff"
        strokeOpacity="0.14"
      />
      <path d="M6.6 13.9 25.4 10.3" stroke="#eceae3" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 12.5 21.2 23H10.8Z" fill="#eceae3" />
      <path
        d="M8.2 24.6h15.6"
        stroke="#eceae3"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="12.1" r="2.35" fill="#9cb4ff" stroke="#0c1a38" strokeWidth="1.3" />
    </svg>
  );
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={size} />
      <span className="display text-[1.35rem] leading-none text-text">Fulcrum</span>
    </span>
  );
}
