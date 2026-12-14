export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Logo PAUD Al Wahid">
      <rect width="64" height="64" rx="18" className="fill-primary" />
      <path d="M12 28c7-3 14-3 20 1v20c-6-4-13-4-20-1z" className="fill-card" />
      <path d="M52 28c-7-3-14-3-20 1v20c6-4 13-4 20-1z" className="fill-cream" />
      <circle cx="32" cy="16" r="6" className="fill-blush" />
    </svg>
  );
}
