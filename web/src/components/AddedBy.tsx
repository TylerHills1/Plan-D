/** Quiet attribution line. Renders nothing when the creator is unknown. */
export function AddedBy({ name, className = '' }: { name: string | null; className?: string }) {
  if (!name) return null;
  return <p className={`text-xs text-ink-muted ${className}`}>Added by {name}</p>;
}
