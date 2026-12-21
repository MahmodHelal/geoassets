/** Prototype brand mark (DS §1). */
export function Brand({ size = 28, label }: { size?: number; label?: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontWeight: 700,
        fontSize: 18,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="7" fill="#0f6b74" />
        <path
          d="M14 6c-3.3 0-6 2.6-6 5.9C8 16.3 14 22 14 22s6-5.7 6-10.1C20 8.6 17.3 6 14 6zm0 8.2a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6z"
          fill="#fff"
        />
      </svg>
      {label}
    </span>
  );
}
