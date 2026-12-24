export function HeroBackdropVines() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
      viewBox="0 0 400 220"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* Soft ambient orbs */}
      <circle cx="345" cy="36" r="68" fill="#A78BFA" fillOpacity="0.25" className="animate-pulse-halo" />
      <circle cx="48" cy="185" r="74" fill="#38BDF8" fillOpacity="0.22" className="animate-float-reverse" />

      {/* Hanging botanical vine 1 (like reference) */}
      <g className="animate-sway-vine">
        <path d="M215 -4 C214 26 218 52 212 86" stroke="#7AE582" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="204" cy="24" rx="9" ry="4.5" transform="rotate(-28 204 24)" fill="#86EFAC" />
        <ellipse cx="223" cy="38" rx="9.5" ry="4.5" transform="rotate(24 223 38)" fill="#4ADE80" />
        <ellipse cx="205" cy="56" rx="8.5" ry="4.2" transform="rotate(-22 205 56)" fill="#86EFAC" />
        <ellipse cx="221" cy="70" rx="8" ry="4" transform="rotate(28 221 70)" fill="#4ADE80" />
        <ellipse cx="211" cy="88" rx="6" ry="3.5" transform="rotate(-12 211 88)" fill="#BBF7D0" />
      </g>

      {/* Hanging botanical vine 2 */}
      <g className="animate-sway-vine-delayed">
        <path d="M248 -4 C250 18 245 36 250 58" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="240" cy="18" rx="7.5" ry="3.6" transform="rotate(-25 240 18)" fill="#A7F3D0" />
        <ellipse cx="256" cy="32" rx="7.5" ry="3.6" transform="rotate(22 256 32)" fill="#6EE7B7" />
        <ellipse cx="243" cy="48" rx="6.5" ry="3.2" transform="rotate(-20 243 48)" fill="#A7F3D0" />
      </g>

      {/* Floating sparkles */}
      <g className="animate-twinkle">
        <path
          d="M174 36 L176.5 41.5 L182 44 L176.5 46.5 L174 52 L171.5 46.5 L166 44 L171.5 41.5 Z"
          fill="#E0F2FE"
        />
      </g>
      <g className="animate-twinkle-delayed">
        <path
          d="M366 92 L368 96 L372 98 L368 100 L366 104 L364 100 L360 98 L364 96 Z"
          fill="#FDE68A"
        />
      </g>
      <circle cx="156" cy="72" r="3" fill="#BAE6FD" fillOpacity="0.8" className="animate-float-slow" />
      <circle cx="272" cy="112" r="2.5" fill="#DDD6FE" fillOpacity="0.85" className="animate-float-reverse" />
    </svg>
  );
}

export function HeroCharacterIllustration() {
  return (
    <svg
      className="w-28 h-28 shrink-0 drop-shadow-md select-none"
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
    >
      {/* Circular pastel shelf / halo backdrop */}
      <circle cx="76" cy="74" r="50" fill="#FFFFFF" fillOpacity="0.14" className="animate-pulse-halo" />
      <circle cx="76" cy="74" r="41" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4" />

      {/* Floating mini checklist badge */}
      <g className="animate-float-slow">
        <rect x="10" y="28" width="34" height="24" rx="8" fill="#FFFFFF" fillOpacity="0.95" />
        <circle cx="20" cy="40" r="5" fill="#38BDF8" />
        <path d="M17.8 40 L19.4 41.6 L22.4 38.4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="28" y="37" width="11" height="2.4" rx="1.2" fill="#C4B5FD" />
        <rect x="28" y="41.5" width="8" height="2.2" rx="1.1" fill="#E2E8F0" />
      </g>

      {/* Floating water/energy bubble */}
      <g className="animate-float-reverse">
        <circle cx="118" cy="34" r="11" fill="#38BDF8" fillOpacity="0.92" />
        <path d="M118 27 C118 27 123 32.5 123 35.8 C123 38.5 120.8 40.5 118 40.5 C115.2 40.5 113 38.5 113 35.8 C113 32.5 118 27 118 27 Z" fill="#FFFFFF" />
      </g>

      {/* Stylized Cheerful Character (flat illustration matching reference) */}
      <g className="animate-float-slow">
        {/* Hair back */}
        <path d="M62 46 C54 54 53 74 58 84 L96 84 C101 72 98 50 86 45 Z" fill="#3B1D5E" />

        {/* Torso / Lavender-Pink Top */}
        <path d="M56 126 C57 104 63 92 77 92 C91 92 98 104 99 126 Z" fill="#F0ABFC" />
        <path d="M68 92 L77 104 L86 92" fill="#FDBA9A" />

        {/* Neck */}
        <rect x="72" y="81" width="10" height="13" rx="5" fill="#FDBA9A" />

        {/* Head */}
        <circle cx="77" cy="68" r="16" fill="#FDBA9A" />
        {/* Hair bangs */}
        <path d="M61 65 C63 53 74 49 85 52 C92 54 94 61 93 67 C88 61 81 59 73 61 C67 62 64 64 61 65 Z" fill="#3B1D5E" />
        {/* Eyes & happy smile */}
        <circle cx="72" cy="69" r="1.6" fill="#2E1065" />
        <circle cx="82" cy="69" r="1.6" fill="#2E1065" />
        <path d="M74 74.5 Q77 77.5 80.5 74.5" stroke="#9D174D" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        {/* Rosy cheeks */}
        <circle cx="68.5" cy="72" r="2.2" fill="#FDA4AF" fillOpacity="0.6" />
        <circle cx="85.5" cy="72" r="2.2" fill="#FDA4AF" fillOpacity="0.6" />

        {/* Animated raised arm holding glowing energy star/bottle */}
        <g className="animate-wave-arm">
          <path d="M59 104 C48 99 42 89 45 77" stroke="#FDBA9A" strokeWidth="8" strokeLinecap="round" />
          {/* Glowing Sky-Blue Tumbler / Spark */}
          <rect x="34" y="60" width="14" height="20" rx="5" transform="rotate(-14 34 60)" fill="#38BDF8" />
          <rect x="36" y="56" width="10" height="4" rx="2" transform="rotate(-14 36 56)" fill="#E0F2FE" />
          <path d="M39 66 L44 65" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Right arm resting */}
        <path d="M96 104 C103 110 105 118 103 126" stroke="#FDBA9A" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Bottom potted plant accent */}
      <g>
        <path d="M110 124 L126 124 L123 135 L113 135 Z" fill="#BAE6FD" />
        <path d="M118 124 C114 114 109 111 106 108" stroke="#4ADE80" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M118 124 C121 113 125 109 129 107" stroke="#86EFAC" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="107" cy="109" rx="5" ry="2.6" transform="rotate(30 107 109)" fill="#4ADE80" />
        <ellipse cx="128" cy="108" rx="5" ry="2.6" transform="rotate(-28 128 108)" fill="#86EFAC" />
      </g>
    </svg>
  );
}
