/** Amir, the Slotrr assistant: a puffer fish face. */
export default function Amir({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Amir the puffer fish" className="amir">
      <g fill="#c98a2b">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d="M45 13 50 1l5 12z" transform={`rotate(${i * 22.5} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="39" fill="#f2c14e" />
      <path d="M13 58c9 6 20 3 37 3s28 3 37-3c-4 18-19 31-37 31S17 76 13 58z" fill="#fff6e0" />
      <g fill="#c98a2b">
        <circle cx="42" cy="21" r="2.6" /><circle cx="55" cy="18" r="1.8" /><circle cx="61" cy="26" r="2.2" /><circle cx="34" cy="28" r="1.7" />
      </g>
      <g fill="#fff" stroke="#7a4f14" strokeWidth="2">
        <circle cx="32" cy="44" r="11" /><circle cx="68" cy="44" r="11" />
      </g>
      <g fill="#101828">
        <circle cx="34" cy="45" r="6" /><circle cx="66" cy="45" r="6" />
      </g>
      <g fill="#fff">
        <circle cx="36" cy="42" r="2.2" /><circle cx="68" cy="42" r="2.2" />
      </g>
      <ellipse cx="50" cy="66" rx="8" ry="6.5" fill="#e07a5f" stroke="#7a4f14" strokeWidth="2" />
      <ellipse cx="50" cy="66" rx="3" ry="2.5" fill="#7a2e1f" />
    </svg>
  );
}
