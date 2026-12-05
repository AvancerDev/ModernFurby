/**
 * Original thick-outlined cartoon item illustrations (Hasbro Furby BOOM! style).
 * Replaces platform-dependent emoji with crisp procedural SVGs so pantry,
 * Juice Bar, Sickbay, Poop Station, Spa and mini-games look identical on
 * iOS, Android, Windows, macOS and bare Linux.
 *
 * Every inner drawing is designed in a 64 × 64 box.
 */

const INK = '#120a24';

const ART = {
  /* ===== Pantry & Juice Bar foods ===== */
  water: `
    <path d="M16 12 H48 L44 56 H20Z" fill="#e0f2fe" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M18 26 H46 L44 54 H20Z" fill="#38bdf8"/>
    <path d="M18 26 Q25 22 32 26 Q39 30 46 26" fill="none" stroke="${INK}" stroke-width="2.5"/>
    <path d="M23 31 L25 49" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>
    <circle cx="36" cy="38" r="2.5" fill="#bae6fd"/>
    <circle cx="31" cy="45" r="1.8" fill="#bae6fd"/>
    <path d="M16 12 H48" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,

  peanuts: `
    <path d="M20 22 C12 26 14 38 22 40 C18 48 28 56 36 50 C44 44 40 36 38 32 C46 26 42 14 32 14 C26 14 24 18 20 22Z" fill="#d9a066" stroke="${INK}" stroke-width="3.5"/>
    <path d="M20 28 l6 2 M18 34 l6 2 M28 18 l5 3 M34 26 l5 2 M26 44 l6 2 M30 49 l4 -2" stroke="#8c5230" stroke-width="2.2" stroke-linecap="round"/>`,

  banana: `
    <path d="M26 28 C20 42 26 54 40 56 C30 50 30 38 34 30Z" fill="#fde047" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M30 30 C18 32 10 42 10 52 C22 48 30 42 34 32Z" fill="#facc15" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 30 C42 34 50 44 52 54 C40 50 32 42 30 32Z" fill="#eab308" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M27 8 C32 6 36 8 35 14 L34 30 C32 36 27 34 27 28Z" fill="#fffbeb" stroke="${INK}" stroke-width="3.5"/>
    <path d="M26 8 L35 8 L34 12 L27 12Z" fill="#a16207" stroke="${INK}" stroke-width="2.5"/>`,

  spaghetti: `
    <ellipse cx="32" cy="28" rx="22" ry="11" fill="#fde047" stroke="${INK}" stroke-width="3"/>
    <path d="M16 26 q6 -6 12 0 q6 6 12 0 q6 -6 10 0 M18 30 q6 -5 12 0 q6 5 14 -1" fill="none" stroke="#d97706" stroke-width="2.2"/>
    <circle cx="26" cy="24" r="4.5" fill="#dc2626" stroke="${INK}" stroke-width="2"/>
    <circle cx="38" cy="27" r="4.5" fill="#dc2626" stroke="${INK}" stroke-width="2"/>
    <path d="M8 30 C10 48 20 54 32 54 C44 54 54 48 56 30 C44 38 20 38 8 30Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5"/>
    <path d="M14 38 Q32 46 50 38" fill="none" stroke="#38bdf8" stroke-width="3"/>`,

  milkshake: `
    <path d="M18 18 H46 L42 56 H22Z" fill="#fbcfe8" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M20 32 H44" stroke="#f472b6" stroke-width="5"/>
    <path d="M36 20 L44 6" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M36 20 L44 6" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M20 18 C18 10 26 10 28 12 C30 4 40 6 40 12 C46 10 48 16 44 18Z" fill="#ffffff" stroke="${INK}" stroke-width="3"/>
    <circle cx="33" cy="9" r="4" fill="#e11d48" stroke="${INK}" stroke-width="2.5"/>`,

  burger: `
    <path d="M10 26 C10 10 54 10 54 26Z" fill="#f59e0b" stroke="${INK}" stroke-width="3.5"/>
    <path d="M20 18 l2 1 M30 15 l2 1 M40 18 l2 1 M26 21 l2 1" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M8 28 L18 25 L26 30 L36 25 L46 30 L56 27 L54 33 H10Z" fill="#4ade80" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12 33 L32 38 L52 33 V37 H12Z" fill="#fde047" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <rect x="10" y="37" width="44" height="9" rx="4.5" fill="#7c2d12" stroke="${INK}" stroke-width="3.2"/>
    <path d="M10 47 H54 C54 56 10 56 10 47Z" fill="#f59e0b" stroke="${INK}" stroke-width="3.5"/>`,

  cake: `
    <ellipse cx="32" cy="55" rx="26" ry="5" fill="#cbd5e1" stroke="${INK}" stroke-width="3"/>
    <rect x="12" y="36" width="40" height="17" rx="3" fill="#c4b5fd" stroke="${INK}" stroke-width="3.2"/>
    <path d="M12 38 q5 5 10 0 q5 5 10 0 q5 5 10 0 q5 5 10 0" fill="none" stroke="#f8fafc" stroke-width="4"/>
    <rect x="18" y="23" width="28" height="14" rx="3" fill="#ddd6fe" stroke="${INK}" stroke-width="3.2"/>
    <path d="M18 25 q4.5 4 9 0 q4.5 4 9 0 q4.5 4 10 0" fill="none" stroke="#f8fafc" stroke-width="3.5"/>
    <rect x="24" y="13" width="16" height="11" rx="2" fill="#ede9fe" stroke="${INK}" stroke-width="3"/>
    <circle cx="28" cy="11" r="3.5" fill="#7e22ce" stroke="${INK}" stroke-width="2"/>
    <circle cx="34" cy="10" r="3.8" fill="#9333ea" stroke="${INK}" stroke-width="2"/>
    <circle cx="37" cy="13" r="3" fill="#6b21a8" stroke="${INK}" stroke-width="2"/>`,

  candy: `
    <path d="M18 24 L6 18 L10 32 L6 46 L18 40Z M46 24 L58 18 L54 32 L58 46 L46 40Z" fill="#a7f3d0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="17" y="20" width="30" height="24" rx="10" fill="#34d399" stroke="${INK}" stroke-width="3.5"/>
    <path d="M24 24 L38 40 M32 22 L44 36" stroke="#ecfdf5" stroke-width="4" stroke-linecap="round"/>`,
  mint: `
    <path d="M18 24 L6 18 L10 32 L6 46 L18 40Z M46 24 L58 18 L54 32 L58 46 L46 40Z" fill="#a7f3d0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="17" y="20" width="30" height="24" rx="10" fill="#34d399" stroke="${INK}" stroke-width="3.5"/>
    <path d="M24 24 L38 40 M32 22 L44 36" stroke="#ecfdf5" stroke-width="4" stroke-linecap="round"/>`,

  cookie: `
    <g transform="rotate(-14 32 32)">
      <rect x="10" y="16" width="44" height="10" rx="5" fill="#78350f" stroke="${INK}" stroke-width="3"/>
      <rect x="12" y="25" width="40" height="13" rx="4" fill="#f8fafc" stroke="${INK}" stroke-width="3"/>
      <rect x="10" y="37" width="44" height="10" rx="5" fill="#78350f" stroke="${INK}" stroke-width="3"/>
      <path d="M18 20 h4 M28 20 h4 M38 20 h4 M18 42 h4 M30 42 h4 M40 42 h4" stroke="#451a03" stroke-width="2.5" stroke-linecap="round"/>
    </g>`,

  strawberry: `
    <path d="M14 22 C14 14 50 14 50 22 C50 36 38 54 32 56 C26 54 14 36 14 22Z" fill="#ef4444" stroke="${INK}" stroke-width="3.5"/>
    <path d="M32 16 L26 6 L33 10 L40 5 L39 14 L50 13 L43 20 L22 20 L15 13 L25 14Z" fill="#22c55e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <g fill="#fef08a">
      <ellipse cx="24" cy="28" rx="1.5" ry="2.3"/><ellipse cx="33" cy="27" rx="1.5" ry="2.3"/><ellipse cx="41" cy="28" rx="1.5" ry="2.3"/>
      <ellipse cx="27" cy="37" rx="1.5" ry="2.3"/><ellipse cx="37" cy="37" rx="1.5" ry="2.3"/><ellipse cx="32" cy="46" rx="1.5" ry="2.3"/>
    </g>
    <path d="M19 23 C19 28 21 32 23 35" stroke="#fca5a5" stroke-width="3" stroke-linecap="round" fill="none"/>`,

  icecream: `
    <path d="M21 28 H43 L33 58 H31Z" fill="#d97706" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M24 34 L39 44 M23 42 L36 50 M40 34 L25 44" stroke="#92400e" stroke-width="2"/>
    <path d="M19 28 C15 22 22 18 26 19 C22 13 30 10 33 12 C30 7 37 4 39 8 C42 12 36 14 39 17 C46 17 49 25 44 28Z" fill="#ffffff" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M24 23 Q32 20 41 23" fill="none" stroke="#e2e8f0" stroke-width="2.5"/>`,

  icecubes: `
    <g transform="rotate(-10 24 28)">
      <rect x="10" y="14" width="26" height="26" rx="5" fill="#bae6fd" stroke="${INK}" stroke-width="3.2"/>
      <rect x="15" y="19" width="14" height="14" rx="3" fill="#e0f2fe"/>
    </g>
    <g transform="rotate(12 40 40)">
      <rect x="27" y="27" width="27" height="27" rx="5" fill="#7dd3fc" stroke="${INK}" stroke-width="3.2"/>
      <rect x="32" y="32" width="14" height="14" rx="3" fill="#e0f2fe"/>
    </g>`,
  ice: `
    <g transform="rotate(-10 24 28)">
      <rect x="10" y="14" width="26" height="26" rx="5" fill="#bae6fd" stroke="${INK}" stroke-width="3.2"/>
      <rect x="15" y="19" width="14" height="14" rx="3" fill="#e0f2fe"/>
    </g>
    <g transform="rotate(12 40 40)">
      <rect x="27" y="27" width="27" height="27" rx="5" fill="#7dd3fc" stroke="${INK}" stroke-width="3.2"/>
      <rect x="32" y="32" width="14" height="14" rx="3" fill="#e0f2fe"/>
    </g>`,

  lemon: `
    <path d="M8 34 C12 18 34 10 50 18 L56 24 L52 30 C44 46 22 52 10 44 L5 39Z" fill="#fde047" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M16 34 C22 24 34 20 44 22" fill="none" stroke="#fef9c3" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M48 18 C50 10 58 8 60 10 C58 16 54 18 48 18Z" fill="#22c55e" stroke="${INK}" stroke-width="2.5"/>`,

  chili: `
    <path d="M40 16 C46 24 46 42 28 54 C20 58 12 56 8 52 C24 50 30 40 30 24Z" fill="#ef4444" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 22 C30 14 36 10 42 12 L48 8 L46 16 L40 22Z" fill="#22c55e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M34 26 C36 34 32 42 26 46" fill="none" stroke="#fca5a5" stroke-width="3" stroke-linecap="round"/>`,

  wasabi: `
    <circle cx="22" cy="22" r="6" fill="#84cc16" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="33" cy="18" r="6" fill="#65a30d" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="43" cy="23" r="6" fill="#84cc16" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="28" cy="29" r="6" fill="#a3e635" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="39" cy="30" r="6" fill="#65a30d" stroke="${INK}" stroke-width="2.8"/>
    <path d="M10 32 C12 48 22 54 32 54 C42 54 52 48 54 32Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5"/>`,

  soup: `
    <path d="M24 16 C20 10 28 8 24 3 M34 16 C30 10 38 8 34 3" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
    <path d="M12 24 H46 V40 C46 50 18 50 18 40 V24Z" fill="#fb923c" stroke="${INK}" stroke-width="3.5"/>
    <path d="M46 28 H52 C58 28 58 38 46 38" fill="none" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="29" cy="24" rx="17" ry="4" fill="#b45309" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="30" cy="52" rx="20" ry="4" fill="#fdba74" stroke="${INK}" stroke-width="3"/>`,

  teapot: `
    <path d="M38 16 C34 10 42 8 38 3" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>
    <path d="M20 24 L8 18 L12 32 L20 36Z" fill="#fb923c" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M44 26 C58 22 58 44 44 44" fill="none" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="32" cy="36" rx="15" ry="14" fill="#f97316" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 23 H42 L38 17 H26Z" fill="#fdba74" stroke="${INK}" stroke-width="3"/>
    <circle cx="32" cy="16" r="3" fill="#fde047" stroke="${INK}" stroke-width="2.5"/>
    <path d="M25 32 C24 36 25 40 27 42" stroke="#fed7aa" stroke-width="3" fill="none" stroke-linecap="round"/>`,

  soda: `
    <path d="M16 16 H48 L44 56 H20Z" fill="#ef4444" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M19 24 H45 L43 52 H21Z" fill="#7c2d12"/>
    <path d="M23 30 H41" stroke="#ffffff" stroke-width="5"/>
    <path d="M34 16 L40 5 H48" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M34 16 L40 5 H48" fill="none" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  cola: `
    <path d="M16 16 H48 L44 56 H20Z" fill="#ef4444" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M19 24 H45 L43 52 H21Z" fill="#451a03"/>
    <path d="M23 30 H41" stroke="#ffffff" stroke-width="5"/>
    <path d="M34 16 L40 5 H48" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M34 16 L40 5 H48" fill="none" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,

  minttea: `
    <path d="M16 18 H48 L44 56 H20Z" fill="#a7f3d0" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M19 26 H45 L43 52 H21Z" fill="#10b981"/>
    <path d="M36 22 L42 6" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M36 22 L42 6" stroke="#fde047" stroke-width="2" stroke-linecap="round"/>
    <path d="M30 18 C24 8 36 6 38 14 C42 6 52 12 44 18Z" fill="#22c55e" stroke="${INK}" stroke-width="2.8"/>`,

  bone: `
    <path d="M18 22 C10 14 4 24 12 30 C4 36 12 46 20 40 L44 42 C52 48 60 38 52 32 C60 24 50 16 44 24Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M22 31 L42 33" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>`,

  asparagus: `
    <g stroke="${INK}" stroke-width="3" stroke-linejoin="round">
      <path d="M22 54 L18 16 L24 6 L30 16 L28 54Z" fill="#4ade80"/>
      <path d="M32 54 L30 12 L36 4 L42 12 L38 54Z" fill="#22c55e"/>
      <path d="M40 54 L42 18 L48 10 L52 20 L46 54Z" fill="#4ade80"/>
    </g>
    <path d="M18 38 L48 40 L46 47 L20 45Z" fill="#f472b6" stroke="${INK}" stroke-width="3"/>`,

  rubberchicken: `
    <path d="M26 22 C14 26 16 44 28 46 L22 56 M34 46 L36 56" fill="#fde047" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M30 22 C36 18 34 10 40 8 C46 6 50 12 46 16 L54 18 L46 22 C44 28 38 28 34 26" fill="#fde047" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M38 8 L40 3 L44 7Z" fill="#ef4444" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="42" cy="13" r="2" fill="${INK}"/>`,

  toiletpaper: `
    <path d="M18 14 H44 V52 L40 49 L36 53 L32 49 L28 53 L24 49 L20 53 V14Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="44" cy="22" rx="8" ry="8" fill="#e2e8f0" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="44" cy="22" rx="3" ry="3" fill="#a16207" stroke="${INK}" stroke-width="2"/>`,
  toiletroll: `
    <path d="M18 14 H44 V52 L40 49 L36 53 L32 49 L28 53 L24 49 L20 53 V14Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="44" cy="22" rx="8" ry="8" fill="#e2e8f0" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="44" cy="22" rx="3" ry="3" fill="#a16207" stroke="${INK}" stroke-width="2"/>`,

  oyster: `
    <path d="M8 38 C8 22 24 12 34 12 C46 12 56 24 56 38 C44 48 20 48 8 38Z" fill="#a78bfa" stroke="${INK}" stroke-width="3.5"/>
    <path d="M32 14 V36 M22 18 L28 36 M42 18 L36 36 M14 26 L24 37 M50 26 L40 37" stroke="#7c3aed" stroke-width="2.5"/>
    <path d="M8 38 C18 34 46 34 56 38 C52 52 14 52 8 38Z" fill="#c4b5fd" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="32" cy="37" r="6.5" fill="#ffffff" stroke="${INK}" stroke-width="2.8"/>`,

  /* ===== Sickbay ingredients & germs ===== */
  honey: `
    <path d="M20 16 H44 L48 26 V50 C48 55 16 55 16 50 V26Z" fill="#fbbf24" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="19" y="10" width="26" height="8" rx="2" fill="#f8fafc" stroke="${INK}" stroke-width="3"/>
    <rect x="18" y="28" width="28" height="16" rx="3" fill="#fef3c7" stroke="${INK}" stroke-width="2.5"/>
    <path d="M32 31 L37 34 V39 L32 42 L27 39 V34Z" fill="#f59e0b" stroke="${INK}" stroke-width="2"/>`,

  heart: `
    <path d="M32 54 C10 38 6 24 14 16 C21 10 29 14 32 20 C35 14 43 10 50 16 C58 24 54 38 32 54Z" fill="#f43f5e" stroke="${INK}" stroke-width="3.5"/>
    <path d="M17 20 C20 17 24 18 26 21" fill="none" stroke="#fda4af" stroke-width="3.5" stroke-linecap="round"/>`,
  rainbowheart: `
    <path d="M32 54 C10 38 6 24 14 16 C21 10 29 14 32 20 C35 14 43 10 50 16 C58 24 54 38 32 54Z" fill="#fde047" stroke="${INK}" stroke-width="3.5"/>
    <path d="M14 22 Q32 30 50 22 M12 30 Q32 38 52 30 M20 41 Q32 46 44 41" fill="none" stroke="#ec4899" stroke-width="4"/>
    <path d="M12 26 Q32 34 52 26 M16 36 Q32 42 48 36" fill="none" stroke="#22d3ee" stroke-width="4"/>`,

  difurrhea: `
    <circle cx="32" cy="32" r="17" fill="#84cc16" stroke="${INK}" stroke-width="3.5"/>
    <path d="M32 15 V8 M32 49 V56 M15 32 H8 M49 32 H56 M20 20 L14 14 M44 44 L50 50 M44 20 L50 14 M20 44 L14 50" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="26" cy="29" r="3" fill="#fff"/><circle cx="38" cy="29" r="3" fill="#fff"/>
    <path d="M25 39 Q32 34 39 39" fill="none" stroke="${INK}" stroke-width="3"/>`,
  hypofurbia: `
    <path d="M32 6 V58 M10 19 L54 45 M10 45 L54 19" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    <path d="M32 6 V58 M10 19 L54 45 M10 45 L54 19" stroke="#7dd3fc" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="8" fill="#e0f2fe" stroke="${INK}" stroke-width="3"/>`,
  furlorn: `
    <path d="M32 6 C44 22 50 32 50 40 C50 50 42 56 32 56 C22 56 14 50 14 40 C14 32 20 22 32 6Z" fill="#818cf8" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="26" cy="38" r="2.5" fill="${INK}"/><circle cx="38" cy="38" r="2.5" fill="${INK}"/>
    <path d="M26 46 Q32 41 38 46" fill="none" stroke="${INK}" stroke-width="3"/>`,
  furbilitis: `
    <path d="M20 46 C12 30 22 14 38 12 C52 12 56 26 48 36 C40 46 30 50 20 46Z" fill="#fb7185" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="32" cy="28" r="4" fill="#fecdd3" stroke="${INK}" stroke-width="2"/>
    <path d="M14 14 l4 4 M50 48 l-4 -4 M12 50 l5 -2 M50 12 l-4 4" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>`,
  furtigue: `
    <path d="M36 4 L12 36 H30 L26 60 L52 26 H34Z" fill="#facc15" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,

  /* ===== Poop Station surprises ===== */
  duck: `
    <path d="M10 40 C10 30 24 28 32 32 C30 24 32 14 40 14 C48 14 50 22 46 27 L54 29 L46 33 C48 44 38 50 24 50 C14 50 8 46 10 40Z" fill="#fde047" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M46 23 L55 26 L46 29Z" fill="#f97316" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="41" cy="21" r="2.2" fill="${INK}"/>
    <path d="M20 39 Q28 34 34 40" fill="none" stroke="#eab308" stroke-width="3" stroke-linecap="round"/>`,
  poop: `
    <path d="M12 48 C10 40 18 36 22 36 C18 30 24 25 29 25 C27 19 33 13 38 16 C41 19 37 24 40 25 C48 26 48 34 44 36 C54 38 54 50 46 52 H18 C14 52 12 50 12 48Z" fill="#92400e" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="26" cy="42" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>
    <circle cx="38" cy="42" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>
    <circle cx="26.5" cy="42.5" r="1.8" fill="${INK}"/><circle cx="37.5" cy="42.5" r="1.8" fill="${INK}"/>
    <path d="M24 32 Q32 29 39 32" fill="none" stroke="#b45309" stroke-width="3" stroke-linecap="round"/>`,
  submarine: `
    <ellipse cx="32" cy="36" rx="24" ry="13" fill="#fde047" stroke="${INK}" stroke-width="3.5"/>
    <path d="M24 24 V15 H36 V24" fill="#facc15" stroke="${INK}" stroke-width="3.2"/>
    <path d="M30 15 V9 H40" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M8 36 L3 28 V44Z" fill="#f59e0b" stroke="${INK}" stroke-width="3"/>
    <circle cx="24" cy="36" r="3.5" fill="#38bdf8" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="34" cy="36" r="3.5" fill="#38bdf8" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="44" cy="36" r="3.5" fill="#38bdf8" stroke="${INK}" stroke-width="2.2"/>`,
  pufferfish: `
    <path d="M32 8 L35 15 L43 10 L44 18 L53 17 L50 25 L58 30 L51 35 L56 43 L47 44 L46 53 L38 49 L32 57 L26 49 L18 53 L17 44 L8 43 L13 35 L6 30 L14 25 L11 17 L20 18 L21 10 L29 15Z"
      fill="#fbbf24" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="32" cy="33" r="15" fill="#fde047"/>
    <circle cx="26" cy="30" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>
    <circle cx="38" cy="30" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>
    <circle cx="32" cy="39" r="3.5" fill="#f97316" stroke="${INK}" stroke-width="2"/>`,

  /* ===== Spa items ===== */
  mud: `
    <ellipse cx="32" cy="28" rx="20" ry="9" fill="#78350f" stroke="${INK}" stroke-width="3"/>
    <path d="M18 26 C18 16 28 20 32 14 C36 20 46 16 46 26Z" fill="#92400e" stroke="${INK}" stroke-width="3"/>
    <path d="M10 28 C12 46 20 54 32 54 C44 54 52 46 54 28 C42 36 22 36 10 28Z" fill="#38bdf8" stroke="${INK}" stroke-width="3.5"/>`,
  puff: `
    <path d="M14 32 C8 20 20 10 30 14 C38 8 52 16 48 26 C56 34 46 48 36 44 C28 52 12 44 16 36Z" fill="#f9a8d4" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 24 Q32 30 42 24 M20 34 Q32 28 44 36 M28 18 Q32 32 26 42" fill="none" stroke="#db2777" stroke-width="2.5"/>
    <path d="M34 46 L46 58" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M34 46 L46 58" stroke="#fbcfe8" stroke-width="2.5" stroke-linecap="round"/>`,
  mic: `
    <rect x="22" y="6" width="20" height="30" rx="10" fill="#cbd5e1" stroke="${INK}" stroke-width="3.5"/>
    <path d="M26 14 H38 M26 20 H38 M26 26 H38" stroke="#64748b" stroke-width="2.2"/>
    <path d="M15 26 C15 44 49 44 49 26 M32 44 V56 M22 56 H42" fill="none" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>`,
  glitter: `
    <polygon points="32,4 39,23 59,25 43,38 48,58 32,46 16,58 21,38 5,25 25,23" fill="#fde047" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="3" fill="#f472b6" stroke="${INK}" stroke-width="2"/>
    <circle cx="53" cy="10" r="2.5" fill="#22d3ee" stroke="${INK}" stroke-width="2"/>
    <circle cx="54" cy="50" r="3" fill="#a855f7" stroke="${INK}" stroke-width="2"/>`,
  candyfloss: `
    <path d="M30 34 L26 58 H32 L35 34Z" fill="#f8fafc" stroke="${INK}" stroke-width="3"/>
    <path d="M16 28 C10 18 20 8 28 10 C34 2 48 8 46 18 C54 24 46 36 36 34 C28 40 18 36 16 28Z" fill="#f9a8d4" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 22 Q32 16 40 22" fill="none" stroke="#fbcfe8" stroke-width="3" stroke-linecap="round"/>`,
  ketchup: `
    <path d="M25 12 H39 V20 L44 28 V54 H20 V28 L25 20Z" fill="#ef4444" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="25" y="6" width="14" height="7" rx="1.5" fill="#f8fafc" stroke="${INK}" stroke-width="3"/>
    <rect x="22" y="32" width="20" height="14" rx="2" fill="#fef08a" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="32" cy="39" r="4" fill="#dc2626"/>`,

  dryer: `
    <path d="M8 16 H42 C52 16 52 36 42 36 H8Z" fill="#c084fc" stroke="${INK}" stroke-width="3.5"/>
    <path d="M28 36 L34 56 H24 L18 36Z" fill="#a855f7" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="44" cy="26" rx="5" ry="10" fill="#7e22ce" stroke="${INK}" stroke-width="3"/>
    <path d="M54 22 H61 M54 30 H61" stroke="#67e8f9" stroke-width="3" stroke-linecap="round"/>`,
  hairspray: `
    <path d="M46 12 L58 8 M48 18 L60 18 M46 24 L58 28" stroke="#67e8f9" stroke-width="3" stroke-linecap="round"/>
    <rect x="14" y="20" width="24" height="36" rx="5" fill="#f472b6" stroke="${INK}" stroke-width="3.5"/>
    <rect x="18" y="12" width="16" height="9" rx="2" fill="#cbd5e1" stroke="${INK}" stroke-width="3"/>
    <path d="M32 14 H40" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="26" cy="38" r="6" fill="#fde047" stroke="${INK}" stroke-width="2.5"/>`,
  shaver: `
    <rect x="20" y="18" width="24" height="38" rx="8" fill="#38bdf8" stroke="${INK}" stroke-width="3.5"/>
    <rect x="16" y="8" width="32" height="12" rx="4" fill="#e2e8f0" stroke="${INK}" stroke-width="3.2"/>
    <path d="M22 12 V18 M28 12 V18 M34 12 V18 M40 12 V18" stroke="#64748b" stroke-width="2"/>
    <circle cx="32" cy="34" r="4" fill="#fde047" stroke="${INK}" stroke-width="2.5"/>`,
  comb: `
    <path d="M10 18 H54 V30 H10Z" fill="#22d3ee" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M15 30 V48 M21 30 V48 M27 30 V48 M33 30 V48 M39 30 V48 M45 30 V48 M51 30 V44" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M15 30 V48 M21 30 V48 M27 30 V48 M33 30 V48 M39 30 V48 M45 30 V48" stroke="#22d3ee" stroke-width="1.8"/>`,

  swatter: `
    <rect x="24" y="6" width="24" height="26" rx="4" transform="rotate(20 36 19)" fill="#f87171" stroke="${INK}" stroke-width="3.2"/>
    <path d="M28 32 L12 58" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M28 32 L12 58" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M32 14 l10 4 M30 20 l10 4" stroke="${INK}" stroke-width="1.8"/>`,

  toothpaste: `
    <path d="M12 14 L44 10 L46 24 L14 28Z" fill="#f8fafc" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 13 L24 26" stroke="#ef4444" stroke-width="4"/>
    <rect x="44" y="11" width="8" height="12" rx="2" fill="#38bdf8" stroke="${INK}" stroke-width="2.8"/>
    <path d="M8 44 H56 V52 H8Z" fill="#38bdf8" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M38 44 V36 H54 V44" fill="#f8fafc" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,

  /* ===== UI, games & personalities ===== */
  dice: `
    <rect x="8" y="8" width="48" height="48" rx="11" fill="#f8fafc" stroke="${INK}" stroke-width="4"/>
    <circle cx="20" cy="20" r="4.5" fill="#ec4899" stroke="${INK}" stroke-width="2"/>
    <circle cx="44" cy="20" r="4.5" fill="#ec4899" stroke="${INK}" stroke-width="2"/>
    <circle cx="32" cy="32" r="4.5" fill="#22d3ee" stroke="${INK}" stroke-width="2"/>
    <circle cx="20" cy="44" r="4.5" fill="#ec4899" stroke="${INK}" stroke-width="2"/>
    <circle cx="44" cy="44" r="4.5" fill="#ec4899" stroke="${INK}" stroke-width="2"/>`,

  ball: `
    <circle cx="32" cy="32" r="25" fill="#f8fafc" stroke="${INK}" stroke-width="3.8"/>
    <polygon points="32,20 42,27 38,39 26,39 22,27" fill="${INK}"/>
    <path d="M32 20 L32 8 M42 27 L55 22 M38 39 L47 51 M26 39 L17 51 M22 27 L9 22" stroke="${INK}" stroke-width="3"/>`,

  balloon: `
    <path d="M32 50 C16 40 12 26 16 16 C21 5 43 5 48 16 C52 26 48 40 32 50Z" fill="#ec4899" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 16 C20 22 21 27 23 31" fill="none" stroke="#fbcfe8" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M29 50 L35 50 L32 55Z M32 55 Q28 59 33 62" fill="#ec4899" stroke="${INK}" stroke-width="2.8"/>`,

  note: `
    <path d="M24 44 V12 L50 6 V38" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M24 20 L50 14" stroke="#22d3ee" stroke-width="5"/>
    <ellipse cx="18" cy="45" rx="8" ry="6.5" transform="rotate(-18 18 45)" fill="#fde047" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="44" cy="39" rx="8" ry="6.5" transform="rotate(-18 44 39)" fill="#ec4899" stroke="${INK}" stroke-width="3.5"/>`,

  burst: `
    <polygon points="32,4 38,20 55,12 45,27 60,32 44,38 52,55 36,45 30,60 25,44 9,52 19,37 4,30 21,25 13,9 28,19"
      fill="#fde047" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="6" fill="#f97316" stroke="${INK}" stroke-width="2.5"/>`,

  bubble: `
    <circle cx="28" cy="32" r="19" fill="#bae6fd" fill-opacity=".55" stroke="${INK}" stroke-width="3"/>
    <path d="M18 26 C20 20 25 18 29 18" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="48" cy="16" r="8" fill="#e0f2fe" fill-opacity=".6" stroke="${INK}" stroke-width="2.5"/>`,

  thermometer: `
    <path d="M26 10 C26 4 38 4 38 10 V36 C46 42 42 56 32 56 C22 56 18 42 26 36Z" fill="#f8fafc" stroke="${INK}" stroke-width="3.5"/>
    <path d="M32 18 V44" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>
    <circle cx="32" cy="46" r="6" fill="#ef4444"/>`,

  droplet: `
    <path d="M32 6 C44 22 50 32 50 40 C50 50 42 56 32 56 C22 56 14 50 14 40 C14 32 20 22 32 6Z" fill="#38bdf8" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 38 C22 44 25 47 29 48" fill="none" stroke="#e0f2fe" stroke-width="3.5" stroke-linecap="round"/>`,

  flower: `
    <circle cx="32" cy="16" r="9" fill="#f9a8d4" stroke="${INK}" stroke-width="3"/>
    <circle cx="46" cy="28" r="9" fill="#f9a8d4" stroke="${INK}" stroke-width="3"/>
    <circle cx="41" cy="44" r="9" fill="#f9a8d4" stroke="${INK}" stroke-width="3"/>
    <circle cx="23" cy="44" r="9" fill="#f9a8d4" stroke="${INK}" stroke-width="3"/>
    <circle cx="18" cy="28" r="9" fill="#f9a8d4" stroke="${INK}" stroke-width="3"/>
    <circle cx="32" cy="31" r="8" fill="#fde047" stroke="${INK}" stroke-width="3"/>`,

  lock: `
    <rect x="14" y="26" width="36" height="30" rx="7" fill="#facc15" stroke="${INK}" stroke-width="3.5"/>
    <path d="M22 26 V18 C22 6 42 6 42 18 V26" fill="none" stroke="${INK}" stroke-width="4.5"/>
    <circle cx="32" cy="38" r="4" fill="${INK}"/><path d="M32 40 V47" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,

  /* Personalities 1..5 (+0 easygoing) */
  'pers-0': `
    <circle cx="32" cy="32" r="24" fill="#c4b5fd" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="23" cy="28" r="3" fill="${INK}"/><circle cx="41" cy="28" r="3" fill="${INK}"/>
    <path d="M22 38 Q32 46 42 38" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`,
  'pers-1': `
    <circle cx="32" cy="32" r="24" fill="#f87171" stroke="${INK}" stroke-width="3.5"/>
    <path d="M16 20 L27 26 M48 20 L37 26" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/>
    <circle cx="24" cy="30" r="3" fill="${INK}"/><circle cx="40" cy="30" r="3" fill="${INK}"/>
    <path d="M22 43 Q32 36 42 43" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  'pers-2': `
    <circle cx="32" cy="32" r="24" fill="#fde047" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="23" cy="27" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="41" cy="27" r="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="24" cy="28" r="2.5" fill="${INK}"/><circle cx="40" cy="26" r="2" fill="${INK}"/>
    <path d="M20 38 Q32 50 44 38 Q32 42 20 38Z" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
  'pers-3': `
    <circle cx="32" cy="32" r="24" fill="#f472b6" stroke="${INK}" stroke-width="3.5"/>
    <path d="M16 18 L36 22 L34 33 L18 31Z M28 22 L48 18 L46 31 L30 33Z" fill="#0f172a" stroke="${INK}" stroke-width="2.8"/>
    <path d="M22 42 Q32 46 42 40" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <polygon points="48,4 50,9 56,10 51,13 52,19 48,15 43,18 45,12 41,9 46,9" fill="#fde047" stroke="${INK}" stroke-width="2"/>`,
  'pers-4': `
    <circle cx="32" cy="32" r="24" fill="#f9a8d4" stroke="${INK}" stroke-width="3.5"/>
    <path d="M23 31 C17 27 17 21 21 21 C23 21 24 23 24 24 C25 22 27 21 29 22 C32 25 28 29 23 31Z" fill="#e11d48" stroke="${INK}" stroke-width="2"/>
    <path d="M41 31 C35 27 35 21 39 21 C41 21 42 23 42 24 C43 22 45 21 47 22 C50 25 46 29 41 31Z" fill="#e11d48" stroke="${INK}" stroke-width="2"/>
    <path d="M23 39 Q32 47 41 39" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`,
  'pers-5': `
    <circle cx="32" cy="32" r="24" fill="#4ade80" stroke="${INK}" stroke-width="3.5"/>
    <path d="M18 27 Q23 22 28 27 M36 27 Q41 22 46 27" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M20 36 Q32 50 44 36Z" fill="#7f1d1d" stroke="${INK}" stroke-width="3"/>
    <path d="M28 44 Q33 40 38 45 Q33 50 28 44Z" fill="#fb7185"/>`,
};

const EMOJI_ALIAS = {
  '🥜': 'peanuts', '🍌': 'banana', '🍝': 'spaghetti', '🥛': 'milkshake', '🍔': 'burger',
  '🍰': 'cake', '🍬': 'candy', '🍪': 'cookie', '🍓': 'strawberry', '🍦': 'icecream',
  '🧊': 'icecubes', '🍋': 'lemon', '🌶️': 'chili', '🟢': 'wasabi', '🍵': 'soup',
  '🥤': 'soda', '🌿': 'minttea', '🦴': 'bone', '🥦': 'asparagus', '🐔': 'rubberchicken',
  '🧻': 'toiletpaper', '🦪': 'oyster', '🍯': 'honey', '🫖': 'teapot',
  '🦆': 'duck', '💩': 'poop', '🚤': 'submarine', '🌈': 'rainbowheart', '🐡': 'pufferfish',
  '💖': 'heart', '🎲': 'dice', '⚽': 'ball', '🎈': 'balloon', '🎵': 'note', '🎤': 'mic',
  '🎸': 'pers-3', '😤': 'pers-1', '🤪': 'pers-2', '🥰': 'pers-4', '😋': 'pers-5', '😊': 'pers-0',
  '🧽': 'puff', '🟤': 'mud', '🍭': 'candyfloss', '🍅': 'ketchup', '💨': 'dryer',
  '🪒': 'shaver', '💇': 'hairspray', '💈': 'comb', '🏸': 'swatter', '🪥': 'toothpaste',
};

function resolveKey(keyOrEmoji) {
  if (!keyOrEmoji) return null;
  if (ART[keyOrEmoji]) return keyOrEmoji;
  const alias = EMOJI_ALIAS[keyOrEmoji];
  if (alias && ART[alias]) return alias;
  return null;
}

/** Inner <g> content in a 64×64 coordinate space (for embedding inside other SVGs). */
export function itemArtInner(keyOrEmoji) {
  const key = resolveKey(keyOrEmoji);
  return key ? ART[key] : '';
}

export function hasItemArt(keyOrEmoji) {
  return resolveKey(keyOrEmoji) !== null;
}

/** Standalone <svg> string for an item id or legacy emoji. */
export function itemArtSvg(keyOrEmoji, size = 44, className = '') {
  const key = resolveKey(keyOrEmoji);
  if (!key) return '';
  return `<svg class="item-art ${className}" viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="overflow:visible">${ART[key]}</svg>`;
}

export function personalityArt(personalityId, size = 26) {
  const id = personalityId >= 0 && personalityId <= 5 ? personalityId : 0;
  return itemArtSvg(`pers-${id}`, size);
}
