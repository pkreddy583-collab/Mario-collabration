import React from 'react';

export const CardThumbnail: React.FC<{ gameId: string }> = ({ gameId }) => {
  if (gameId === 'limbless-sky-islands') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-sky-500 via-cyan-400 to-teal-700">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="60%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>
            <linearGradient id="wf1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a5f3fc" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#sky1)" />
          <circle cx="325" cy="52" r="28" fill="#fef9c3" opacity="0.85" />

          {/* Distant floating islands */}
          <g opacity="0.55">
            <ellipse cx="70" cy="88" rx="34" ry="8" fill="#22c55e" />
            <polygon points="44,88 96,88 70,126" fill="#475569" />
            <ellipse cx="330" cy="108" rx="28" ry="7" fill="#16a34a" />
            <polygon points="308,108 352,108 330,140" fill="#475569" />
          </g>

          {/* Main floating island */}
          <polygon points="105,152 295,152 238,214 162,214" fill="#57463b" />
          <ellipse cx="200" cy="150" rx="98" ry="22" fill="#22c55e" />
          <ellipse cx="200" cy="146" rx="86" ry="15" fill="#4ade80" />

          {/* Glowing Waterfall */}
          <rect x="242" y="152" width="20" height="72" rx="4" fill="url(#wf1)" />

          {/* Mossy Stone Ruin Pillar */}
          <rect x="122" y="102" width="18" height="44" rx="2" fill="#94a3b8" />
          <rect x="118" y="98" width="26" height="7" rx="2" fill="#cbd5e1" />
          <polygon points="131,82 138,91 131,97 124,91" fill="#38bdf8" />

          {/* Glowing Yellow Lums (animated float) */}
          <g className="animate-bounce" style={{ animationDuration: '2.4s' }}>
            <circle cx="110" cy="74" r="11" fill="#facc15" opacity="0.35" />
            <circle cx="110" cy="74" r="6" fill="#fef08a" />
            <ellipse cx="101" cy="71" rx="6" ry="3" fill="#fef9c3" opacity="0.85" />
            <ellipse cx="119" cy="71" rx="6" ry="3" fill="#fef9c3" opacity="0.85" />
          </g>
          <g className="animate-bounce" style={{ animationDuration: '2.9s', animationDelay: '0.4s' }}>
            <circle cx="282" cy="84" r="11" fill="#facc15" opacity="0.35" />
            <circle cx="282" cy="84" r="6" fill="#fef08a" />
            <ellipse cx="273" cy="81" rx="6" ry="3" fill="#fef9c3" opacity="0.85" />
            <ellipse cx="291" cy="81" rx="6" ry="3" fill="#fef9c3" opacity="0.85" />
          </g>

          {/* Limbless Hero */}
          <g transform="translate(200, 108)">
            {/* Floating Sneakers */}
            <ellipse cx="-14" cy="30" rx="11" ry="6" fill="#facc15" />
            <ellipse cx="14" cy="27" rx="11" ry="6" fill="#facc15" />
            {/* Purple Tunic Torso */}
            <path d="M-13,-2 Q0,-8 13,-2 L16,18 Q0,22 -16,18 Z" fill="#6d28d9" />
            <circle cx="0" cy="8" r="5" fill="none" stroke="#fef08a" strokeWidth="2.5" />
            <ellipse cx="0" cy="-4" rx="13" ry="5" fill="#ef4444" />
            {/* Head */}
            <circle cx="0" cy="-20" r="12" fill="#fdba8c" />
            <circle cx="-4" cy="-22" r="2.5" fill="#1e3a8a" />
            <circle cx="4" cy="-22" r="2.5" fill="#1e3a8a" />
            <ellipse cx="2" cy="-17" rx="5" ry="3.5" fill="#f5a373" />
            {/* Spinning Hair Helicopter */}
            <ellipse cx="-12" cy="-34" rx="13" ry="4" fill="#fbbf24" transform="rotate(-12 -12 -34)" />
            <ellipse cx="12" cy="-34" rx="13" ry="4" fill="#fbbf24" transform="rotate(12 12 -34)" />
            {/* Floating Gloves (one extended punching) */}
            <circle cx="-24" cy="8" r="7" fill="#ffffff" />
            <circle cx="34" cy="4" r="8" fill="#ffffff" />
            <circle cx="34" cy="4" r="12" fill="#fde047" opacity="0.35" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'temple-fist-25d') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-purple-950 via-rose-700 to-amber-500">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sunset2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2e1065" />
              <stop offset="55%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#sunset2)" />
          <circle cx="240" cy="112" r="46" fill="#fde047" opacity="0.9" />

          {/* Distant mountain silhouettes */}
          <polygon points="0,165 75,92 160,165" fill="#451a30" opacity="0.85" />
          <polygon points="120,165 215,82 310,165" fill="#3b0722" opacity="0.8" />
          <polygon points="250,165 340,95 415,165" fill="#451a30" opacity="0.85" />

          {/* Pagoda Temple Pillars & Lanterns */}
          <rect x="0" y="34" width="400" height="14" fill="#1e293b" />
          <rect x="44" y="48" width="16" height="118" fill="#991b1b" />
          <rect x="192" y="48" width="16" height="118" fill="#991b1b" />
          <rect x="340" y="48" width="16" height="118" fill="#991b1b" />
          <circle cx="118" cy="68" r="10" fill="#fef08a" />
          <circle cx="272" cy="68" r="10" fill="#fef08a" />

          {/* Temple Floor & Crimson Carpet */}
          <rect x="0" y="165" width="400" height="60" fill="#292524" />
          <rect x="0" y="176" width="400" height="18" fill="#991b1b" />
          <rect x="0" y="175" width="400" height="2" fill="#fbbf24" />

          {/* Dark Hooded Opponent Silhouette */}
          <g transform="translate(298, 128)" opacity="0.92">
            <ellipse cx="-10" cy="34" rx="10" ry="5" fill="#3f3f46" />
            <ellipse cx="10" cy="34" rx="10" ry="5" fill="#3f3f46" />
            <path d="M-14,0 L14,0 L18,22 L-18,22 Z" fill="#18181b" />
            <circle cx="0" cy="-16" r="12" fill="#27272a" />
            <circle cx="-4" cy="-16" r="2.5" fill="#f43f5e" />
            <circle cx="4" cy="-16" r="2.5" fill="#f43f5e" />
          </g>

          {/* Limbless Martial-Arts Hero throwing glowing telescopic punch */}
          <g transform="translate(132, 126)">
            <ellipse cx="-14" cy="36" rx="11" ry="5.5" fill="#facc15" />
            <ellipse cx="16" cy="34" rx="11" ry="5.5" fill="#facc15" />
            <path d="M-14,-2 L14,-2 L18,20 L-18,20 Z" fill="#5b21b6" />
            <rect x="-15" y="10" width="30" height="5" fill="#ef4444" />
            <circle cx="0" cy="-18" r="12" fill="#fdba8c" />
            <rect x="-12" y="-26" width="24" height="5" fill="#ef4444" />
            <circle cx="5" cy="-18" r="2.5" fill="#1e3a8a" />
            <ellipse cx="12" cy="-15" rx="4.5" ry="3" fill="#f5a373" />

            {/* Telescopic Glowing Punch Trail */}
            <circle cx="42" cy="4" r="5" fill="none" stroke="#fde047" strokeWidth="2.5" opacity="0.7" />
            <circle cx="66" cy="4" r="6" fill="none" stroke="#fde047" strokeWidth="2.5" opacity="0.85" />
            <circle cx="94" cy="4" r="17" fill="#fde047" opacity="0.35" />
            <circle cx="94" cy="4" r="9.5" fill="#ffffff" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'sky-gauntlet-2p') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sgBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#020617" />
              <stop offset="55%" stopColor="#082f49" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#sgBg)" />
          {/* Dual 2P Perspective Sky Tracks */}
          <polygon points="155,75 196,75 182,225 40,225" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.5" />
          <polygon points="204,75 245,75 360,225 218,225" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" />

          {/* Incoming Gold Target & Laser */}
          <rect x="108" y="108" width="28" height="28" rx="4" fill="#facc15" />
          <rect x="255" y="102" width="52" height="10" rx="5" fill="#e879f9" />

          {/* P1 & P2 Strikers */}
          <g transform="translate(115, 178)">
            <circle cx="0" cy="-20" r="11" fill="#f8fafc" />
            <rect x="-11" y="-9" width="22" height="24" rx="5" fill="#d97706" />
            <circle cx="18" cy="-4" r="7" fill="#fbbf24" />
          </g>
          <g transform="translate(285, 178)">
            <circle cx="0" cy="-20" r="11" fill="#f8fafc" />
            <rect x="-11" y="-9" width="22" height="24" rx="5" fill="#0891b2" />
            <circle cx="-18" cy="-4" r="7" fill="#22d3ee" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'iron-slug-reloaded') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="slugSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="65%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#slugSky)" />
          {/* Canyon Road & Steel Gantry */}
          <rect x="0" y="165" width="400" height="60" fill="#451a03" />
          <rect x="0" y="164" width="400" height="4" fill="#fbbf24" />
          <rect x="210" y="112" width="120" height="10" fill="#475569" />

          {/* SV-01 Mini-Tank & Commando */}
          <g transform="translate(115, 144)">
            <rect x="-26" y="4" width="54" height="18" rx="6" fill="#1e293b" />
            <rect x="-20" y="-12" width="42" height="18" rx="4" fill="#34d399" />
            <rect x="16" y="-8" width="28" height="7" rx="2" fill="#334155" />
            <circle cx="0" cy="-20" r="10" fill="#fdba8c" />
            <rect x="-10" y="-26" width="20" height="5" fill="#ef4444" />
          </g>

          {/* Heavy Blaster Tracer Stream & Explosion */}
          <line x1="168" y1="136" x2="295" y2="130" stroke="#fde047" strokeWidth="4" strokeDasharray="10 6" />
          <circle cx="315" cy="130" r="24" fill="#f97316" opacity="0.7" />
          <circle cx="315" cy="130" r="12" fill="#fef08a" />
        </svg>
      </div>
    );
  }

  if (gameId === 'shadow-ops-4p') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="opsBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#020617" />
              <stop offset="60%" stopColor="#0c1b2e" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#opsBg)" />
          {/* Arctic Bunker & Helipad */}
          <rect x="35" y="135" width="75" height="55" rx="4" fill="#334155" />
          <rect x="285" y="128" width="85" height="62" rx="4" fill="#334155" />
          <rect x="0" y="185" width="400" height="40" fill="#cbd5e1" opacity="0.2" />

          {/* Sweeping Volumetric Guard Vision Cone */}
          <polygon points="280,145 145,105 145,188" fill="#22d3ee" opacity="0.24" />
          <circle cx="280" cy="145" r="9" fill="#475569" />
          <circle cx="277" cy="143" r="3" fill="#f43f5e" />

          {/* Cardboard Box Operative & P1-P4 Squad Visors */}
          <g transform="translate(120, 152)">
            <rect x="-20" y="-14" width="40" height="32" rx="2" fill="#b78952" stroke="#292524" strokeWidth="2" />
            <text x="0" y="5" textAnchor="middle" fill="#1c1917" fontSize="8" fontWeight="bold">
              ORANGE
            </text>
          </g>
          {/* Squad Visor Dots */}
          <circle cx="72" cy="158" r="7" fill="#22d3ee" />
          <circle cx="88" cy="158" r="7" fill="#f43f5e" />
          <circle cx="156" cy="158" r="7" fill="#34d399" />
          <circle cx="172" cy="158" r="7" fill="#fbbf24" />

          {/* Soliton Radar Pulse Ring */}
          <circle cx="200" cy="120" r="68" fill="none" stroke="#10b981" strokeWidth="1.5" opacity="0.45" />
          <circle cx="200" cy="120" r="38" fill="none" stroke="#22d3ee" strokeWidth="1.5" opacity="0.55" />
        </svg>
      </div>
    );
  }

  if (gameId === 'plumber-odyssey-25d') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-sky-500">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="marioSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#marioSky)" />
          {/* Clouds & Rolling Hills */}
          <circle cx="82" cy="52" r="18" fill="#ffffff" opacity="0.9" />
          <circle cx="102" cy="48" r="22" fill="#ffffff" opacity="0.9" />
          <circle cx="122" cy="54" r="16" fill="#ffffff" opacity="0.9" />
          <ellipse cx="105" cy="188" rx="95" ry="52" fill="#16a34a" />
          <ellipse cx="315" cy="192" rx="105" ry="44" fill="#15803d" />

          {/* Ground & Warp Pipe */}
          <rect x="0" y="182" width="400" height="43" fill="#92400e" />
          <rect x="0" y="176" width="400" height="10" fill="#22c55e" />
          <rect x="292" y="130" width="38" height="46" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
          <rect x="286" y="122" width="50" height="14" rx="3" fill="#22c55e" stroke="#14532d" strokeWidth="2" />

          {/* Brick & ? Mystery Blocks */}
          <rect x="135" y="88" width="28" height="28" rx="3" fill="#b45309" stroke="#451a03" strokeWidth="2" />
          <rect x="165" y="88" width="28" height="28" rx="3" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
          <text x="179" y="108" textAnchor="middle" fill="#fef3c7" fontSize="18" fontWeight="900">
            ?
          </text>
          <rect x="195" y="88" width="28" height="28" rx="3" fill="#b45309" stroke="#451a03" strokeWidth="2" />

          {/* Jumping Coins */}
          <ellipse cx="179" cy="60" rx="8" ry="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <ellipse cx="250" cy="105" rx="8" ry="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />

          {/* 2.5D Jumping Plumber Hero */}
          <g transform="translate(110, 134)">
            <circle cx="0" cy="-16" r="13" fill="#fdba8c" />
            <path d="M-13,-22 Q0,-34 14,-22 Z" fill="#ef4444" />
            <rect x="-12" y="-3" width="24" height="26" rx="8" fill="#2563eb" />
            <circle cx="15" cy="-4" r="6" fill="#ffffff" />
            <ellipse cx="8" cy="28" rx="10" ry="6" fill="#78350f" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'mario-run-race') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-sky-400">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="marioRunSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="68%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#marioRunSky)" />
          {/* Birthday Airplane Banner */}
          <g transform="translate(95, 28)">
            <rect x="0" y="0" width="138" height="24" rx="4" fill="#dc2626" stroke="#facc15" strokeWidth="2" />
            <text x="69" y="16" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="900">
              GO MARIO RACE!
            </text>
            <line x1="138" y1="12" x2="162" y2="12" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="176" cy="12" rx="16" ry="7" fill="#ef4444" />
            <rect x="172" y="2" width="7" height="20" rx="2" fill="#facc15" />
          </g>
          {/* Snowy Rolling Hills */}
          <ellipse cx="90" cy="186" rx="110" ry="50" fill="#7dd3fc" />
          <ellipse cx="320" cy="190" rx="115" ry="48" fill="#38bdf8" />
          {/* Continuous Zero-Drop Snowy Track */}
          <rect x="0" y="182" width="400" height="43" fill="#92400e" />
          <rect x="0" y="170" width="400" height="16" fill="#f8fafc" />
          <rect x="0" y="176" width="400" height="4" fill="#ef4444" opacity="0.65" />
          {/* Speed Boost Pad */}
          <polygon points="105,178 135,178 148,172 118,172" fill="#facc15" />
          <polygon points="145,178 175,178 188,172 158,172" fill="#f59e0b" />
          {/* Checkered Finish Gate */}
          <rect x="342" y="92" width="10" height="82" fill="#facc15" />
          <rect x="334" y="80" width="46" height="22" rx="3" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <text x="357" y="95" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900">
            FINISH
          </text>
          {/* Coin Arc Above Jump */}
          <ellipse cx="165" cy="96" rx="8" ry="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <ellipse cx="205" cy="76" rx="8" ry="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <ellipse cx="245" cy="96" rx="8" ry="11" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          {/* Floating Heart */}
          <path
            d="M292,88 C292,78 278,78 278,88 C278,98 292,106 292,106 C292,106 306,98 306,88 C306,78 292,78 292,88 Z"
            fill="#f43f5e"
          />
          {/* Rolling Speed Trail */}
          <path d="M58,128 A44,44 0 0,1 132,106" fill="none" stroke="#facc15" strokeWidth="6" strokeLinecap="round" opacity="0.85" />
          {/* Dashing Hero */}
          <g transform="translate(115, 134) rotate(-18)">
            <circle cx="0" cy="-16" r="13" fill="#fdba8c" />
            <path d="M-13,-22 Q0,-34 14,-22 Z" fill="#ef4444" />
            <rect x="-12" y="-3" width="24" height="24" rx="8" fill="#2563eb" />
            <circle cx="14" cy="-4" r="6" fill="#ffffff" />
            <ellipse cx="8" cy="24" rx="10" ry="6" fill="#78350f" />
          </g>
          {/* Rival Runners */}
          <g transform="translate(215, 146) scale(0.75)">
            <circle cx="0" cy="-16" r="12" fill="#fdba8c" />
            <path d="M-12,-22 Q0,-33 13,-22 Z" fill="#16a34a" />
            <rect x="-11" y="-3" width="22" height="22" rx="7" fill="#1d4ed8" />
          </g>
          <g transform="translate(268, 148) scale(0.7)">
            <circle cx="0" cy="-16" r="12" fill="#fdba8c" />
            <path d="M-12,-22 Q0,-33 13,-22 Z" fill="#f472b6" />
            <rect x="-11" y="-3" width="22" height="22" rx="7" fill="#ec4899" />
          </g>
          {/* Snowflakes */}
          <circle cx="44" cy="40" r="3" fill="#ffffff" opacity="0.85" />
          <circle cx="295" cy="34" r="2.5" fill="#ffffff" opacity="0.8" />
          <circle cx="188" cy="48" r="2" fill="#ffffff" opacity="0.9" />
        </svg>
      </div>
    );
  }

  if (gameId === 'winter-village-kids') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-sky-200">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wvSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="45%" stopColor="#ddd6fe" />
              <stop offset="78%" stopColor="#fce7f3" />
              <stop offset="100%" stopColor="#fef3c7" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#wvSky)" />
          {/* Dreamy Snow Valley Hills */}
          <ellipse cx="95" cy="182" rx="120" ry="52" fill="#e2eefc" />
          <ellipse cx="320" cy="186" rx="125" ry="48" fill="#dbeafe" />
          {/* Island Platform */}
          <rect x="18" y="176" width="364" height="26" rx="10" fill="#8b6246" />
          <rect x="14" y="166" width="372" height="16" rx="8" fill="#f8fbff" />
          {/* Snowy Cottage */}
          <g transform="translate(82, 108)">
            <rect x="0" y="24" width="66" height="36" rx="3" fill="#b45309" />
            <polygon points="-8,26 33,-6 74,26" fill="#b91c1c" />
            <polygon points="-6,20 33,-10 72,20 62,24 33,2 4,24" fill="#f8fbff" />
            <rect x="14" y="34" width="14" height="26" rx="2" fill="#9f1239" />
            <rect x="38" y="32" width="18" height="16" rx="2" fill="#fde68a" stroke="#5c2d16" strokeWidth="2" />
            <rect x="49" y="-2" width="10" height="16" fill="#94a3b8" />
          </g>
          {/* Decorated Christmas Tree */}
          <g transform="translate(274, 88)">
            <rect x="16" y="64" width="12" height="18" fill="#6b3f23" />
            <polygon points="0,66 22,30 44,66" fill="#166534" />
            <polygon points="5,48 22,16 39,48" fill="#15803d" />
            <polygon points="10,30 22,4 34,30" fill="#166534" />
            <polygon points="16,12 22,2 28,12" fill="#f8fbff" />
            <circle cx="14" cy="52" r="3.2" fill="#ef4444" />
            <circle cx="30" cy="48" r="3.2" fill="#facc15" />
            <circle cx="22" cy="32" r="3" fill="#38bdf8" />
            <polygon points="22,-2 24,4 30,4 25,8 27,13 22,10 17,13 19,8 14,4 20,4" fill="#facc15" />
          </g>
          {/* Candy Cane */}
          <path d="M338,166 L338,136 C338,124 352,124 352,134" fill="none" stroke="#e11d48" strokeWidth="6" strokeLinecap="round" />
          <path d="M338,166 L338,136 C338,124 352,124 352,134" fill="none" stroke="#ffffff" strokeWidth="6" strokeDasharray="5 6" strokeLinecap="round" />
          {/* Snowman */}
          <g transform="translate(228, 130)">
            <circle cx="0" cy="24" r="12" fill="#f8fbff" />
            <circle cx="0" cy="8" r="9" fill="#f8fbff" />
            <circle cx="0" cy="-4" r="7" fill="#f8fbff" />
            <rect x="-7" y="-12" width="14" height="3" fill="#1e293b" />
            <rect x="-5" y="-20" width="10" height="9" fill="#1e293b" />
            <polygon points="2,-4 10,-2 2,-1" fill="#f97316" />
          </g>
          {/* Winter Child Hero jumping toward floating Golden Star */}
          <g transform="translate(182, 126)">
            <circle cx="0" cy="-16" r="11" fill="#fcd5b5" />
            <path d="M-11,-19 Q0,-31 11,-19 Z" fill="#e11d48" />
            <circle cx="0" cy="-29" r="4" fill="#fff8f0" />
            <rect x="-10" y="-5" width="20" height="22" rx="8" fill="#0d9488" />
            <rect x="-11" y="13" width="22" height="5" rx="2.5" fill="#fff8f0" />
          </g>
          {/* Golden Star & Wrapped Present */}
          <polygon points="184,64 188,74 198,74 190,80 193,90 184,84 175,90 178,80 170,74 180,74" fill="#facc15" stroke="#fefce8" strokeWidth="1.5" />
          <g transform="translate(248, 150)">
            <rect x="0" y="2" width="20" height="16" rx="2" fill="#e11d48" />
            <rect x="8" y="2" width="4" height="16" fill="#facc15" />
            <rect x="0" y="8" width="20" height="4" fill="#facc15" />
          </g>
          {/* Soft Snowflakes */}
          <circle cx="48" cy="36" r="3" fill="#ffffff" opacity="0.9" />
          <circle cx="145" cy="28" r="2.5" fill="#ffffff" opacity="0.85" />
          <circle cx="242" cy="40" r="3" fill="#ffffff" opacity="0.9" />
          <circle cx="348" cy="52" r="2.5" fill="#ffffff" opacity="0.85" />
          <circle cx="305" cy="24" r="2" fill="#ffffff" opacity="0.8" />
        </svg>
      </div>
    );
  }

  if (gameId === 'aarav-birthday-adventure') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-sky-400 via-sky-200 to-amber-100 select-none">
        <img
          src="/assets/aarav_bday/cloud_a.png"
          alt=""
          className="pointer-events-none absolute top-2 left-3 h-10 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/cloud_b.png"
          alt=""
          className="pointer-events-none absolute top-3 right-6 h-8 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_hills.png"
          alt=""
          className="pointer-events-none absolute bottom-5 left-0 w-44 object-contain opacity-95"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_hills.png"
          alt=""
          className="pointer-events-none absolute bottom-5 right-0 w-44 object-contain opacity-95"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_tree.png"
          alt=""
          className="pointer-events-none absolute bottom-7 left-2 h-24 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/pennant_banner.png"
          alt=""
          className="pointer-events-none absolute bottom-10 left-24 h-20 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 left-0 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 left-36 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 right-0 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/aarav_jump.png"
          alt=""
          className="pointer-events-none absolute bottom-9 left-16 h-24 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/maya_celebrate.png"
          alt=""
          className="pointer-events-none absolute bottom-8 left-36 h-20 w-auto object-contain drop-shadow-lg"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/birthday_cake.png"
          alt=""
          className="pointer-events-none absolute bottom-8 right-6 h-22 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/balloons.png"
          alt=""
          className="pointer-events-none absolute top-5 right-2 h-16 w-auto object-contain drop-shadow-md"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/star_coin.png"
          alt=""
          className="pointer-events-none absolute top-9 left-28 h-8 w-8 object-contain drop-shadow-md"
          draggable={false}
        />
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <img key={i} src="/assets/aarav_bday/heart.png" alt="" className="h-5 w-5 object-contain" draggable={false} />
          ))}
        </div>
      </div>
    );
  }

  if (gameId === 'aarav-birthday-adventure') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-sky-400 via-sky-200 to-amber-100 select-none">
        <img
          src="/assets/aarav_bday/cloud_a.png"
          alt=""
          className="pointer-events-none absolute top-2 left-3 h-10 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/cloud_b.png"
          alt=""
          className="pointer-events-none absolute top-3 right-6 h-8 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_hills.png"
          alt=""
          className="pointer-events-none absolute bottom-5 left-0 w-44 object-contain opacity-95"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_hills.png"
          alt=""
          className="pointer-events-none absolute bottom-5 right-0 w-44 object-contain opacity-95"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/green_tree.png"
          alt=""
          className="pointer-events-none absolute bottom-7 left-2 h-24 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/pennant_banner.png"
          alt=""
          className="pointer-events-none absolute bottom-10 left-24 h-20 w-auto object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 left-0 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 left-36 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/ground_block.png"
          alt=""
          className="pointer-events-none absolute -bottom-2 right-0 w-40 object-contain"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/aarav_jump.png"
          alt=""
          className="pointer-events-none absolute bottom-9 left-16 h-24 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/maya_celebrate.png"
          alt=""
          className="pointer-events-none absolute bottom-8 left-36 h-20 w-auto object-contain drop-shadow-lg"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/birthday_cake.png"
          alt=""
          className="pointer-events-none absolute bottom-8 right-6 h-22 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/balloons.png"
          alt=""
          className="pointer-events-none absolute top-5 right-2 h-16 w-auto object-contain drop-shadow-md"
          draggable={false}
        />
        <img
          src="/assets/aarav_bday/star_coin.png"
          alt=""
          className="pointer-events-none absolute top-9 left-28 h-8 w-8 object-contain drop-shadow-md"
          draggable={false}
        />
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <img key={i} src="/assets/aarav_bday/heart.png" alt="" className="h-5 w-5 object-contain" draggable={false} />
          ))}
        </div>
      </div>
    );
  }

  if (gameId === 'turtle-heroes-rooftop-adventure') {
    const atlasCell = (src: string, col: number, row: number): React.CSSProperties => ({
      backgroundImage: `url("${src}")`,
      backgroundSize: '400% 300%',
      backgroundPosition: `${(col * 100) / 3}% ${(row * 100) / 2}%`,
      backgroundRepeat: 'no-repeat',
    });
    const goldAtlas = '/assets/aistudio/277ADCF2-AE82-49A1-8125-2AFB8C74DE63_70fd4b5d.png';
    const violetAtlas = '/assets/aistudio/2B2BFACE-C9DE-46AD-81B7-1C284821586E_2f48bcae.png';
    const envAtlas = '/assets/aistudio/404BF8F3-5C71-436B-B02C-4A345164E896_ba1aaac9.png';
    const robotAtlas = '/assets/aistudio/35D0F615-C853-40F3-80A0-8AECFC3E8EA2_f682d8ae.png';
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950 select-none">
        <img
          src="/assets/aistudio/63AEF3A0-D979-42A6-8BB5-DE0A307CAAAA_05080626.png"
          alt=""
          className="h-full w-full object-cover"
          draggable={false}
        />
        <div
          className="pointer-events-none absolute -top-2 left-0 h-20 w-20 opacity-95"
          style={atlasCell(envAtlas, 3, 2)}
        />
        <div
          className="pointer-events-none absolute top-3 left-14 h-16 w-16 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
          style={atlasCell(envAtlas, 0, 2)}
        />
        <div
          className="pointer-events-none absolute -bottom-8 -left-4 h-28 w-44"
          style={atlasCell(envAtlas, 0, 0)}
        />
        <div
          className="pointer-events-none absolute -bottom-8 left-28 h-28 w-44"
          style={atlasCell(envAtlas, 0, 0)}
        />
        <div
          className="pointer-events-none absolute -bottom-8 -right-6 h-28 w-40"
          style={atlasCell(envAtlas, 2, 0)}
        />
        <div
          className="pointer-events-none absolute bottom-4 left-7 h-28 w-28 drop-shadow-xl"
          style={atlasCell(violetAtlas, 3, 1)}
        />
        <div
          className="pointer-events-none absolute bottom-6 left-28 h-32 w-32 drop-shadow-xl"
          style={atlasCell(goldAtlas, 2, 1)}
        />
        <div
          className="pointer-events-none absolute bottom-6 right-5 h-24 w-24 drop-shadow-lg"
          style={{ ...atlasCell(robotAtlas, 1, 0), transform: 'scaleX(-1)' }}
        />
        <img
          src="/assets/turtle_heroes/star.png"
          alt=""
          className="pointer-events-none absolute top-7 right-24 h-9 w-9 object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]"
          draggable={false}
        />
        <img
          src="/assets/turtle_heroes/power_orb.png"
          alt=""
          className="pointer-events-none absolute top-11 right-10 h-8 w-8 object-contain drop-shadow-[0_0_12px_rgba(167,139,250,0.9)]"
          draggable={false}
        />
        <img
          src="/assets/aistudio/BD276F4A-8724-47AA-B29B-A1B6EED0CAAF_8b09b170.png"
          alt=""
          className="pointer-events-none absolute inset-x-0 -bottom-1 h-16 w-full object-cover object-bottom opacity-90"
          draggable={false}
        />
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <img key={i} src="/assets/turtle_heroes/heart_full.png" alt="" className="h-5 w-5 object-contain" draggable={false} />
          ))}
        </div>
      </div>
    );
  }

  if (gameId === 'sunset-turtle-rooftops') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950 select-none">
        <img
          src="/assets/turtle_bundle/sunset_sky_bg.jpg"
          alt=""
          className="h-full w-full object-cover"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/roof_jade_gold.png"
          alt=""
          className="pointer-events-none absolute -top-2 right-0 w-36 object-contain drop-shadow-lg"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/wisteria_ivy.png"
          alt=""
          className="pointer-events-none absolute top-0 left-2 w-20 object-contain drop-shadow-md"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/paper_lantern.png"
          alt=""
          className="pointer-events-none absolute top-4 left-24 w-9 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/stone_platform_tile.png"
          alt=""
          className="pointer-events-none absolute -bottom-3 -left-4 w-72 object-contain"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/stone_platform_tile.png"
          alt=""
          className="pointer-events-none absolute -bottom-3 -right-8 w-52 object-contain"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/hero_turtle_purple.png"
          alt=""
          className="pointer-events-none absolute bottom-6 left-10 h-24 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/hero_turtle_gold.png"
          alt=""
          className="pointer-events-none absolute bottom-9 left-28 h-28 w-auto object-contain drop-shadow-xl"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/golden_star.png"
          alt=""
          className="pointer-events-none absolute bottom-20 right-24 h-10 w-10 object-contain drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]"
          draggable={false}
        />
        <img
          src="/assets/turtle_bundle/mini_robot.png"
          alt=""
          className="pointer-events-none absolute bottom-10 right-6 h-16 w-auto object-contain drop-shadow-lg"
          draggable={false}
        />
        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <img key={i} src="/assets/turtle_bundle/glossy_heart.png" alt="" className="h-5 w-5" draggable={false} />
          ))}
        </div>
      </div>
    );
  }

  if (gameId === 'royal-chess-academy') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chessBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090d24" />
              <stop offset="55%" stopColor="#1e1038" />
              <stop offset="100%" stopColor="#0f2b38" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#chessBg)" />

          {/* Glowing Palace Arch Silhouette */}
          <path
            d="M40,120 Q200,14 360,120"
            fill="none"
            stroke="#fbbf24"
            strokeOpacity="0.22"
            strokeWidth="2"
          />

          {/* Perspective Jaipur Marble & Peacock Emerald Board */}
          <polygon points="82,118 318,118 378,225 22,225" fill="#1e1024" stroke="#fbbf24" strokeWidth="2.5" />
          <polygon points="94,126 146,126 130,154 68,154" fill="#fbf4e2" />
          <polygon points="146,126 200,126 196,154 130,154" fill="#0f5156" />
          <polygon points="200,126 254,126 270,154 196,154" fill="#fbf4e2" />
          <polygon points="254,126 306,126 332,154 270,154" fill="#0f5156" />

          <polygon points="68,154 130,154 108,190 38,190" fill="#0f5156" />
          <polygon points="130,154 196,154 192,190 108,190" fill="#fbf4e2" />
          <polygon points="196,154 270,154 292,190 192,190" fill="#0f5156" />
          <polygon points="270,154 332,154 362,190 292,190" fill="#fbf4e2" />

          {/* Glowing Tactical Fork Arcs */}
          <path
            d="M158,158 Q182,92 278,108"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="3.5"
            strokeDasharray="6 4"
          />
          <polygon points="282,108 270,101 272,115" fill="#22d3ee" />
          <path
            d="M158,158 Q125,112 108,128"
            fill="none"
            stroke="#f472b6"
            strokeWidth="3"
            strokeDasharray="6 4"
          />

          {/* Modern Indian Peacock Sapphire Maharaja King with Golden Kalash Crown */}
          <g transform="translate(292, 118)">
            <ellipse cx="0" cy="18" rx="15" ry="5" fill="#132a4a" stroke="#fbbf24" strokeWidth="1.6" />
            <path d="M-11,16 L-7,-10 L7,-10 L11,16 Z" fill="#132a4a" stroke="#fbbf24" strokeWidth="1.5" />
            <path d="M-9,-10 Q0,-26 9,-10 Z" fill="#fbbf24" />
            <circle cx="0" cy="-22" r="3" fill="#fde047" />
          </g>

          {/* Sculpted Pearl Onyx Marwari Knight with Lotus Rose-Gold Plume */}
          <g transform="translate(154, 152)">
            <ellipse cx="0" cy="20" rx="16" ry="6" fill="#faf5ea" stroke="#ec4899" strokeWidth="1.6" />
            <path
              d="M-11,17 C-14,4 -11,-14 -2,-20 L5,-27 L7,-18 C16,-14 18,-6 12,0 L4,-2 L8,17 Z"
              fill="#fffbeb"
              stroke="#db2777"
              strokeWidth="1.8"
            />
            <circle cx="4" cy="-12" r="2.2" fill="#0f172a" />
          </g>

          {/* Lotus Jewel Sparkle */}
          <circle cx="154" cy="108" r="14" fill="#ec4899" opacity="0.25" />
          <polygon points="154,94 158,105 169,109 158,113 154,124 150,113 139,109 150,105" fill="#fde047" />
        </svg>
      </div>
    );
  }

  if (gameId === 'royal-checkers-academy') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg
          viewBox="0 0 400 225"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="checkersBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#08161a" />
              <stop offset="55%" stopColor="#142938" />
              <stop offset="100%" stopColor="#090d20" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#checkersBg)" />

          {/* Perspective Jaipur Marble & Peacock Emerald Board */}
          <polygon points="82,118 318,118 378,225 22,225" fill="#1e1024" stroke="#fbbf24" strokeWidth="2.5" />
          <polygon points="94,126 146,126 130,154 68,154" fill="#fbf4e2" />
          <polygon points="146,126 200,126 196,154 130,154" fill="#0f5156" />
          <polygon points="200,126 254,126 270,154 196,154" fill="#fbf4e2" />
          <polygon points="254,126 306,126 332,154 270,154" fill="#0f5156" />

          <polygon points="68,154 130,154 108,190 38,190" fill="#0f5156" />
          <polygon points="130,154 196,154 192,190 108,190" fill="#fbf4e2" />
          <polygon points="196,154 270,154 292,190 192,190" fill="#0f5156" />
          <polygon points="270,154 332,154 362,190 292,190" fill="#fbf4e2" />

          {/* Glowing Double-Jump Arc */}
          <path
            d="M84,170 Q135,96 184,132 Q245,86 302,138"
            fill="none"
            stroke="#34d399"
            strokeWidth="3.5"
            strokeDasharray="6 4"
          />
          <polygon points="306,142 293,138 302,127" fill="#34d399" />

          {/* Peacock Sapphire Enemy Discs */}
          <g transform="translate(164, 140)">
            <ellipse cx="0" cy="4" rx="22" ry="9" fill="#0b1d36" stroke="#fbbf24" strokeWidth="1.8" />
            <ellipse cx="0" cy="0" rx="22" ry="8" fill="#132a4a" stroke="#fbbf24" strokeWidth="1.5" />
          </g>
          <g transform="translate(234, 140)">
            <ellipse cx="0" cy="4" rx="22" ry="9" fill="#0b1d36" stroke="#fbbf24" strokeWidth="1.8" />
            <ellipse cx="0" cy="0" rx="22" ry="8" fill="#132a4a" stroke="#fbbf24" strokeWidth="1.5" />
          </g>

          {/* Stacked Pearl Ivory Maharaja King Checkers Disc */}
          <g transform="translate(84, 166)">
            <ellipse cx="0" cy="8" rx="24" ry="9.5" fill="#d6cbb4" stroke="#ec4899" strokeWidth="1.8" />
            <ellipse cx="0" cy="3" rx="24" ry="9" fill="#faf5ea" stroke="#ec4899" strokeWidth="1.6" />
            <ellipse cx="0" cy="-4" rx="24" ry="9" fill="#fffbeb" stroke="#ec4899" strokeWidth="1.8" />
            <path d="M-8,-6 Q0,-19 8,-6 Z" fill="#fbbf24" />
            <circle cx="0" cy="-16" r="2.8" fill="#fde047" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'ice-climber-3d') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-cyan-950">
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="iceBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#082f49" />
              <stop offset="60%" stopColor="#0e7490" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#iceBg)" />
          <path d="M0,185 Q120,120 200,150 T400,140 L400,225 L0,225 Z" fill="#0c4a6e" />
          {/* Ice Brick Tiers */}
          <g fill="#38bdf8" stroke="#bae6fd" strokeWidth="2">
            <rect x="45" y="168" width="46" height="16" rx="2" />
            <rect x="93" y="168" width="46" height="16" rx="2" />
            <rect x="141" y="168" width="46" height="16" rx="2" />
            <rect x="215" y="168" width="46" height="16" rx="2" />
            <rect x="263" y="168" width="46" height="16" rx="2" />
            <rect x="75" y="106" width="46" height="16" rx="2" />
            <rect x="123" y="106" width="46" height="16" rx="2" />
            <rect x="235" y="106" width="46" height="16" rx="2" />
            <rect x="283" y="106" width="46" height="16" rx="2" />
          </g>
          {/* Summit Giant Condor */}
          <g transform="translate(200, 42)">
            <path d="M-36,6 Q-14,-14 0,0 Q14,-14 36,6 Q12,2 0,10 Q-12,2 -36,6 Z" fill="#f59e0b" />
            <circle cx="0" cy="-2" r="7" fill="#fef3c7" />
          </g>
          {/* Popo (Blue) & Nana (Pink) */}
          <g transform="translate(150, 146)">
            <path d="M-12,18 L-6,-10 L6,-10 L12,18 Z" fill="#0ea5e9" stroke="#fef3c7" strokeWidth="2" />
            <circle cx="0" cy="-14" r="9" fill="#fdba8c" />
            <rect x="10" y="-22" width="14" height="8" rx="2" fill="#92400e" />
          </g>
          <g transform="translate(250, 146)">
            <path d="M-12,18 L-6,-10 L6,-10 L12,18 Z" fill="#f472b6" stroke="#fef3c7" strokeWidth="2" />
            <circle cx="0" cy="-14" r="9" fill="#fdba8c" />
            <rect x="-24" y="-22" width="14" height="8" rx="2" fill="#92400e" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'contra-squad-4p') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="contraBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e0b2b" />
              <stop offset="55%" stopColor="#7f1d1d" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#contraBg)" />
          <rect x="0" y="176" width="400" height="49" fill="#1e293b" />
          <rect x="190" y="114" width="145" height="10" fill="#475569" />
          {/* Spread Shot 5-Way Laser Fan */}
          <g strokeWidth="3.5" strokeLinecap="round">
            <line x1="175" y1="146" x2="310" y2="68" stroke="#f43f5e" />
            <line x1="175" y1="146" x2="340" y2="108" stroke="#fb7185" />
            <line x1="175" y1="146" x2="355" y2="146" stroke="#fde047" />
            <line x1="175" y1="146" x2="340" y2="180" stroke="#fb7185" />
          </g>
          {/* Flying [S] Pod */}
          <g transform="translate(275, 58)">
            <polygon points="0,-16 18,0 0,16 -18,0" fill="#f43f5e" stroke="#fef08a" strokeWidth="2" />
            <text x="0" y="5" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900">S</text>
          </g>
          {/* 4 Same-Screen Squad Commandos */}
          {[
            { x: 52, c: '#22d3ee' },
            { x: 92, c: '#f43f5e' },
            { x: 132, c: '#34d399' },
            { x: 168, c: '#fbbf24' },
          ].map((u) => (
            <g key={u.x} transform={`translate(${u.x}, 152)`}>
              <rect x="-9" y="-8" width="18" height="26" rx="3" fill={u.c} />
              <circle cx="0" cy="-16" r="8" fill="#fdba8c" />
              <rect x="-8" y="-21" width="16" height="4" fill={u.c} />
              <rect x="6" y="-4" width="16" height="5" fill="#334155" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (gameId === 'sonic-velocity-25d') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-sky-600">
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="sonicSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#sonicSky)" />
          <rect x="0" y="176" width="400" height="49" fill="#92400e" />
          <rect x="0" y="168" width="400" height="12" fill="#22c55e" />
          {/* 360 Loop-de-Loop */}
          <circle cx="235" cy="116" r="54" fill="none" stroke="#0369a1" strokeWidth="18" />
          <circle cx="235" cy="116" r="54" fill="none" stroke="#38bdf8" strokeWidth="10" strokeDasharray="14 10" />
          {/* Golden Rings */}
          {[78, 114, 150, 290, 326].map((rx) => (
            <circle key={rx} cx={rx} cy={146} r="10" fill="none" stroke="#facc15" strokeWidth="4" />
          ))}
          {/* Supersonic Spin-Ball Trail & Blue Hedgehog */}
          <circle cx="195" cy="145" r="24" fill="#2563eb" opacity="0.35" />
          <circle cx="205" cy="145" r="16" fill="#2563eb" stroke="#93c5fd" strokeWidth="3" />
          {/* Amber Twin-Tail Fox */}
          <g transform="translate(115, 146)">
            <circle cx="0" cy="-10" r="11" fill="#f59e0b" />
            <ellipse cx="-14" cy="4" rx="11" ry="4" fill="#fbbf24" />
            <rect x="-8" y="0" width="16" height="16" rx="5" fill="#f59e0b" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'turbo-twin-racer-2p') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        <svg viewBox="0 0 400 225" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="raceBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090d24" />
              <stop offset="50%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="400" height="225" fill="url(#raceBg)" />
          {/* Perspective Circuit Asphalt & Curbs */}
          <polygon points="150,76 250,76 385,225 15,225" fill="#334155" />
          <polygon points="145,76 154,76 25,225 8,225" fill="#ef4444" />
          <polygon points="246,76 255,76 392,225 375,225" fill="#f8fafc" />
          <line x1="200" y1="80" x2="200" y2="225" stroke="#fbbf24" strokeWidth="4" strokeDasharray="14 10" />
          {/* Checkered Gantry */}
          <rect x="135" y="46" width="130" height="14" rx="2" fill="#facc15" />
          {/* P1 Cyan Racer */}
          <g transform="translate(132, 166)">
            <rect x="-26" y="-12" width="52" height="22" rx="6" fill="#22d3ee" />
            <rect x="-12" y="-18" width="24" height="12" rx="4" fill="#0f172a" />
            <ellipse cx="0" cy="14" rx="18" ry="5" fill="#38bdf8" opacity="0.55" />
          </g>
          {/* P2 Crimson Racer */}
          <g transform="translate(268, 152)">
            <rect x="-24" y="-11" width="48" height="20" rx="6" fill="#f43f5e" />
            <rect x="-11" y="-16" width="22" height="11" rx="4" fill="#0f172a" />
            <ellipse cx="0" cy="13" rx="16" ry="5" fill="#fb7185" opacity="0.55" />
          </g>
        </svg>
      </div>
    );
  }

  if (gameId === 'birthy-mario-v13') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#13acdb]">
        <img
          src="/games/birthy-mario/assets/reference.png"
          alt="Birthy Mario Adventure"
          className="h-full w-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sky-950/60 via-transparent to-transparent" />
        <img
          src="/games/birthy-mario/assets/cake.png"
          alt=""
          className="pointer-events-none absolute bottom-1.5 right-2.5 h-14 w-auto object-contain drop-shadow-md"
        />
      </div>
    );
  }

  // Custom Starter Slot / 4-Lane Run & Gun Thumbnail
  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <svg
        viewBox="0 0 400 225"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="grid3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#020617" />
            <stop offset="55%" stopColor="#082f49" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>
        <rect width="400" height="225" fill="url(#grid3)" />
        {/* Horizon glow */}
        <ellipse cx="200" cy="96" rx="140" ry="22" fill="#22d3ee" opacity="0.18" />
        {/* 4 Perspective Lanes */}
        <line x1="200" y1="96" x2="20" y2="225" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
        <line x1="200" y1="96" x2="115" y2="225" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
        <line x1="200" y1="96" x2="200" y2="225" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
        <line x1="200" y1="96" x2="285" y2="225" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
        <line x1="200" y1="96" x2="380" y2="225" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
        <line x1="0" y1="130" x2="400" y2="130" stroke="#38bdf8" strokeWidth="1" opacity="0.3" />
        <line x1="0" y1="165" x2="400" y2="165" stroke="#38bdf8" strokeWidth="1.5" opacity="0.35" />
        <line x1="0" y1="200" x2="400" y2="200" stroke="#38bdf8" strokeWidth="2" opacity="0.4" />

        {/* 4 Hovering Runner Diamonds */}
        <polygon points="88,162 100,176 88,190 76,176" fill="#38bdf8" />
        <polygon points="162,162 174,176 162,190 150,176" fill="#f43f5e" />
        <polygon points="238,162 250,176 238,190 226,176" fill="#facc15" />
        <polygon points="312,162 324,176 312,190 300,176" fill="#4ade80" />
      </svg>
    </div>
  );
};
