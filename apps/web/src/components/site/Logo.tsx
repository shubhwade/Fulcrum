/** Fulcrum mark: a lever balanced on a fulcrum, with the balance point in accent. */
export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="9" fill="none" stroke="var(--line-2)" />
      <path d="M6 13.5 26 10.5" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 12.2 11 23h10z" fill="var(--text)" />
      <circle cx="16" cy="12" r="2.2" fill="var(--accent)" />
    </svg>
  );
}
