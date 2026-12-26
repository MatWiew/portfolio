export function MicToPcDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-[#0e0e0e] ${compact ? "p-4" : "p-8"}`}
    >
      <svg
        viewBox="0 0 600 220"
        className="h-auto w-full max-w-[540px]"
        role="img"
        aria-label="MicToPC architecture diagram: Android phone streams audio over Wi-Fi to C# PC receiver and VB-Cable virtual microphone"
      >
        {/* Subtle grid */}
        <defs>
          <pattern
            id="retro-dot"
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1" fill="rgba(244,241,232,0.14)" />
          </pattern>
        </defs>
        <rect width="600" height="220" fill="url(#retro-dot)" />

        {/* Node 1: Android Phone */}
        <g transform="translate(24,52)">
          <rect
            width="112"
            height="116"
            fill="#f4f1e8"
            stroke="#0033ff"
            strokeWidth="3"
          />
          <rect width="112" height="22" fill="#0033ff" />
          <text
            x="56"
            y="15"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
          >
            ANDROID
          </text>
          <rect
            x="38"
            y="38"
            width="36"
            height="54"
            rx="4"
            fill="none"
            stroke="#0e0e0e"
            strokeWidth="2.5"
          />
          <circle cx="56" cy="58" r="7" fill="#0033ff" />
          <line x1="56" y1="65" x2="56" y2="78" stroke="#0e0e0e" strokeWidth="2" />
          <line x1="48" y1="78" x2="64" y2="78" stroke="#0e0e0e" strokeWidth="2" />
          <text
            x="56"
            y="106"
            textAnchor="middle"
            fill="#0e0e0e"
            fontSize="9"
            fontFamily="monospace"
          >
            MIC CAPTURE
          </text>
        </g>

        {/* Link 1: Wi-Fi */}
        <line
          x1="142"
          y1="110"
          x2="232"
          y2="110"
          stroke="#f4f1e8"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        <polygon points="236,110 226,104 226,116" fill="#f4f1e8" />
        <rect x="156" y="84" width="62" height="18" fill="#0e0e0e" stroke="#f4f1e8" strokeWidth="1" />
        <text
          x="187"
          y="96"
          textAnchor="middle"
          fill="#f4f1e8"
          fontSize="9"
          fontFamily="monospace"
          fontWeight="700"
        >
          WI-FI LAN
        </text>

        {/* Node 2: C# PC Receiver */}
        <g transform="translate(242,52)">
          <rect
            width="130"
            height="116"
            fill="#f4f1e8"
            stroke="#f4f1e8"
            strokeWidth="3"
          />
          <rect width="130" height="22" fill="#0e0e0e" />
          <text
            x="65"
            y="15"
            textAnchor="middle"
            fill="#f4f1e8"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
          >
            PC RECEIVER
          </text>
          <text
            x="65"
            y="62"
            textAnchor="middle"
            fill="#0033ff"
            fontSize="24"
            fontFamily="monospace"
            fontWeight="700"
          >
            C#
          </text>
          <text
            x="65"
            y="84"
            textAnchor="middle"
            fill="#0e0e0e"
            fontSize="9"
            fontFamily="monospace"
          >
            AUDIO BUFFER
          </text>
          <text
            x="65"
            y="100"
            textAnchor="middle"
            fill="#4b4942"
            fontSize="8.5"
            fontFamily="monospace"
          >
            NO DRIVERS REQ.
          </text>
        </g>

        {/* Link 2: Audio Stream */}
        <line
          x1="378"
          y1="110"
          x2="454"
          y2="110"
          stroke="#0033ff"
          strokeWidth="2.5"
        />
        <polygon points="458,110 448,104 448,116" fill="#0033ff" />
        <text
          x="416"
          y="96"
          textAnchor="middle"
          fill="#93b4ff"
          fontSize="9"
          fontFamily="monospace"
        >
          PCM
        </text>

        {/* Node 3: VB-Cable */}
        <g transform="translate(464,52)">
          <rect
            width="112"
            height="116"
            fill="#0033ff"
            stroke="#f4f1e8"
            strokeWidth="3"
          />
          <rect width="112" height="22" fill="#0e0e0e" />
          <text
            x="56"
            y="15"
            textAnchor="middle"
            fill="#f4f1e8"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
          >
            VIRTUAL MIC
          </text>
          <text
            x="56"
            y="64"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
            fontFamily="monospace"
            fontWeight="700"
          >
            VB-CABLE
          </text>
          <text
            x="56"
            y="88"
            textAnchor="middle"
            fill="#e2e8ff"
            fontSize="8.5"
            fontFamily="monospace"
          >
            DISCORD / OBS
          </text>
          <text
            x="56"
            y="102"
            textAnchor="middle"
            fill="#e2e8ff"
            fontSize="8.5"
            fontFamily="monospace"
          >
            ANY WIN APP
          </text>
        </g>
      </svg>
    </div>
  );
}
