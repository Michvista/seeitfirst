/** A number written on paper, as the viewer holds it up in a live check. */
export function Note({ code, size = "medium" }: { code: string; size?: "small" | "medium" | "large" }) {
  return (
    <span className={`note note--${size}`} role="img" aria-label={`The number ${code}`}>
      {code}
    </span>
  );
}
