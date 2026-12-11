export function CrayonTextureFilter() {
  return (
    <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
      <defs>
        <filter id="crayon-texture" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.04"
            numOctaves="3"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export default function AnimatedAnimals({ variant = 'auth' }) {
  const isCanvas = variant === 'canvas';
  const baseOpacity = isCanvas ? 'opacity-25' : 'opacity-80';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${baseOpacity}`}
      aria-hidden="true"
    >
      {/* 1. Hopping Bunny (Bottom-Left) */}
      <svg
        className="animate-hop absolute bottom-8 left-6 hidden h-28 w-28 sm:block lg:left-12"
        viewBox="0 0 120 120"
        fill="none"
        style={{ filter: 'url(#crayon-texture)' }}
      >
        {/* Ears */}
        <path
          d="M44 48 C38 20, 48 12, 54 38"
          fill="var(--surface-lavender)"
          stroke="var(--border-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M66 46 C70 18, 82 16, 74 44"
          fill="var(--surface-lavender)"
          stroke="var(--border-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Body & Head */}
        <ellipse
          cx="60"
          cy="82"
          rx="24"
          ry="20"
          fill="var(--surface)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        <circle
          cx="58"
          cy="56"
          r="19"
          fill="var(--surface)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        {/* Tail */}
        <circle
          cx="86"
          cy="86"
          r="7"
          fill="var(--surface-mint)"
          stroke="var(--border-ink)"
          strokeWidth="2.5"
        />
        {/* Face */}
        <circle cx="51" cy="54" r="2.2" fill="var(--ink)" />
        <circle cx="64" cy="54" r="2.2" fill="var(--ink)" />
        <path d="M56 60 Q58 63 61 60" stroke="var(--coral)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="47" cy="59" r="3" fill="var(--coral)" opacity="0.45" />
        <circle cx="68" cy="59" r="3" fill="var(--coral)" opacity="0.45" />
      </svg>

      {/* 2. Wiggling Fox (Bottom-Right) */}
      <svg
        className="animate-wiggle absolute right-6 bottom-10 hidden h-28 w-28 sm:block lg:right-12"
        viewBox="0 0 120 120"
        fill="none"
        style={{ filter: 'url(#crayon-texture)' }}
      >
        {/* Tail */}
        <path
          d="M84 88 C108 82, 114 58, 96 58 C84 58, 80 74, 80 86"
          fill="var(--coral)"
          stroke="var(--border-ink)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Body */}
        <ellipse
          cx="58"
          cy="84"
          rx="22"
          ry="18"
          fill="var(--coral)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        {/* Ears */}
        <path d="M36 48 L32 22 L52 38 Z" fill="var(--coral)" stroke="var(--border-ink)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M78 48 L84 22 L64 38 Z" fill="var(--coral)" stroke="var(--border-ink)" strokeWidth="3" strokeLinejoin="round" />
        {/* Head */}
        <ellipse
          cx="57"
          cy="54"
          rx="23"
          ry="18"
          fill="var(--coral)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        {/* Cheeks */}
        <path d="M36 56 Q48 72 57 68 Q66 72 78 56 Q68 62 57 62 Q46 62 36 56 Z" fill="var(--surface)" />
        <circle cx="49" cy="51" r="2.2" fill="var(--ink)" />
        <circle cx="65" cy="51" r="2.2" fill="var(--ink)" />
        <circle cx="57" cy="59" r="3" fill="var(--ink)" />
      </svg>

      {/* 3. Fluttering Butterfly (Top-Left) */}
      <svg
        className="animate-flutter absolute top-20 left-8 hidden h-20 w-20 md:block lg:left-20"
        viewBox="0 0 100 100"
        fill="none"
        style={{ filter: 'url(#crayon-texture)' }}
      >
        <path
          d="M48 48 C24 22, 12 42, 32 56 C16 68, 28 84, 48 64"
          fill="var(--teal)"
          fillOpacity="0.8"
          stroke="var(--border-ink)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M52 48 C76 22, 88 42, 68 56 C84 68, 72 84, 52 64"
          fill="var(--marigold)"
          fillOpacity="0.85"
          stroke="var(--border-ink)"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <line x1="50" y1="34" x2="50" y2="72" stroke="var(--border-ink)" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M48 34 Q42 22 36 24" stroke="var(--border-ink)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M52 34 Q58 22 64 24" stroke="var(--border-ink)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {/* 4. Floating Duck / Bird (Top-Right) */}
      <svg
        className="animate-float absolute top-24 right-10 hidden h-24 w-24 md:block lg:right-24"
        viewBox="0 0 110 110"
        fill="none"
        style={{ filter: 'url(#crayon-texture)' }}
      >
        <ellipse
          cx="52"
          cy="66"
          rx="26"
          ry="18"
          fill="var(--marigold)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        <circle
          cx="70"
          cy="44"
          r="15"
          fill="var(--marigold)"
          stroke="var(--border-ink)"
          strokeWidth="3"
        />
        {/* Beak */}
        <path
          d="M84 42 L98 46 L84 51 Z"
          fill="var(--coral)"
          stroke="var(--border-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Wing */}
        <path
          d="M38 64 Q52 54 62 68 Q48 76 38 64 Z"
          fill="var(--surface)"
          stroke="var(--border-ink)"
          strokeWidth="2.5"
        />
        <circle cx="74" cy="40" r="2.2" fill="var(--ink)" />
      </svg>

      {/* 5. Peeking Hedgehog / Turtle (Bottom-Center-Left, subtle) */}
      {!isCanvas && (
        <svg
          className="animate-peek absolute bottom-2 left-1/4 hidden h-20 w-24 xl:block"
          viewBox="0 0 120 90"
          fill="none"
          style={{ filter: 'url(#crayon-texture)' }}
        >
          {/* Spikes */}
          <path
            d="M20 72 L24 44 L36 52 L44 28 L56 44 L68 26 L78 46 L94 38 L92 72 Z"
            fill="var(--violet)"
            fillOpacity="0.85"
            stroke="var(--border-ink)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Face */}
          <ellipse
            cx="78"
            cy="66"
            rx="24"
            ry="17"
            fill="var(--surface)"
            stroke="var(--border-ink)"
            strokeWidth="3"
          />
          <circle cx="84" cy="61" r="2.2" fill="var(--ink)" />
          <circle cx="101" cy="65" r="3" fill="var(--coral)" />
        </svg>
      )}
    </div>
  );
}
