export function PlaceholderTab({ label }: { label: string }) {
  return (
    <p className="text-sm leading-relaxed text-ink-muted">
      {label} is coming soon. This trip’s details are in Info and Group for now.
    </p>
  );
}
