/** The Slotrr mark: a puffer fish peeking up from the bottom of a tile. */
export default function Mascot({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="mascot">
      <rect width="100" height="100" rx="24" fill="#1f5fbf" />
      {/* spikes around the puffed-up body */}
      <path fill="#d9dee5" d="M17 72 4 66l16-3zM21 61 10 49l17 5zM30 52l-5-16 14 11zM42 47l3-17 8 16zM56 46l13-13-2 17zM68 51l17-7-10 14zM77 60l16 2-14 8zM82 71l13 9-14 2z" />
      {/* side fins */}
      <path fill="#d9dee5" d="M19 80 4 76q1 11 8 18l9-5zM81 80l15-4q-1 11-8 18l-9-5z" />
      {/* body stays inside the rounded bottom corners */}
      <path fill="#d9dee5" d="M18 99Q15 91 15 81C15 61 31 45 50 45s35 16 35 36q0 10-3 18-3 1-8 1H26q-5 0-8-1z" />
      <g fill="#1f5fbf">
        <circle cx="45" cy="52" r="2.8" /><circle cx="55" cy="51" r="2" />
      </g>
      <g fill="#d9dee5" stroke="#1f5fbf" strokeWidth="5">
        <circle cx="36" cy="70" r="11" />
        <circle cx="64" cy="70" r="11" />
      </g>
      <g fill="#1f5fbf">
        <circle cx="39" cy="69" r="4" />
        <circle cx="67" cy="69" r="4" />
      </g>
      <ellipse cx="50" cy="89" rx="6" ry="4.5" fill="#d9dee5" stroke="#1f5fbf" strokeWidth="2.5" />
    </svg>
  );
}
