/** The mark: a note with a number on it, seen through a viewfinder. */
export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M3 12V3h9M28 3h9v9M37 28v9h-9M12 37H3v-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-8 20 20)">
        <rect x="10" y="10" width="20" height="20" rx="2" fill="var(--note)" />
        <path d="M14.5 17.5l3-2.5v10M21 17c1-2 5-2 5 1 0 2.5-5 4.5-5 7h5" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** A number written on paper, as the viewer holds it up in a live check. */
export function Note({ code, size = "medium" }: { code: string; size?: "small" | "medium" | "large" }) {
  return (
    <span className={`note note--${size}`} aria-label={`The number ${code}`}>
      {code}
    </span>
  );
}
