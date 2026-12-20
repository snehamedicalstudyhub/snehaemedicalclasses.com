import { Link } from "react-router-dom";

function NurseCapSvg({ className = "w-9 h-6" }) {
  return (
    <svg viewBox="0 0 64 40" aria-hidden="true" className={className}>
      <path
        d="M8 32 L14 10 Q32 4 50 10 L56 32 Q32 36 8 32 Z"
        fill="#ffffff"
        stroke="#0c2d57"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect x="29.5" y="13" width="5" height="13" rx="1" fill="#e11d48" />
      <rect x="25.5" y="17" width="13" height="5" rx="1" fill="#e11d48" />
    </svg>
  );
}

function StudyingStudentSvg() {
  return (
    <svg
      viewBox="0 0 240 245"
      aria-hidden="true"
      className="w-[205px] xl:w-[230px] h-auto drop-shadow-sm select-none"
    >
      {/* Soft sky aura */}
      <circle cx="115" cy="115" r="78" fill="#cbe8fb" opacity="0.7" />
      {/* Botanical leaves */}
      <path d="M52 175 Q35 145 48 122" stroke="#0c6e8a" strokeWidth="2.5" fill="none" />
      <ellipse cx="40" cy="144" rx="7" ry="4" fill="#0f8ba8" transform="rotate(-30 40 144)" />
      <ellipse cx="52" cy="134" rx="7" ry="4" fill="#0f8ba8" transform="rotate(20 52 134)" />
      <path d="M188 170 Q200 120 192 84" stroke="#0c5973" strokeWidth="2.5" fill="none" />
      <ellipse cx="182" cy="128" rx="8" ry="4" fill="#147996" transform="rotate(-28 182 128)" />
      <ellipse cx="198" cy="114" rx="8" ry="4" fill="#147996" transform="rotate(28 198 114)" />
      <ellipse cx="186" cy="98" rx="7" ry="4" fill="#147996" transform="rotate(-24 186 98)" />

      {/* Ponytail & Hair back */}
      <path d="M128 45 Q172 48 164 118 Q144 128 134 102 Z" fill="#133a63" />
      <circle cx="114" cy="34" r="17" fill="#133a63" />
      <path d="M98 30 Q114 22 130 30" stroke="#f59e0b" strokeWidth="3.5" fill="none" strokeLinecap="round" />

      {/* Head & Face */}
      <path
        d="M84 62 Q82 38 114 38 Q142 38 140 68 Q138 96 112 99 Q86 98 84 62 Z"
        fill="#f6bd96"
        stroke="#133a63"
        strokeWidth="2.2"
      />
      {/* Hair front */}
      <path
        d="M82 68 Q78 36 116 36 Q142 38 142 66 Q128 48 106 54 Q92 58 82 68 Z"
        fill="#133a63"
      />
      {/* Glasses */}
      <circle cx="101" cy="70" r="9.5" fill="#ffffff55" stroke="#133a63" strokeWidth="2.4" />
      <circle cx="125" cy="70" r="9.5" fill="#ffffff55" stroke="#133a63" strokeWidth="2.4" />
      <line x1="110.5" y1="70" x2="115.5" y2="70" stroke="#133a63" strokeWidth="2.4" />
      <path d="M97 70 Q101 73 105 70" stroke="#133a63" strokeWidth="2" fill="none" />
      <path d="M121 70 Q125 73 129 70" stroke="#133a63" strokeWidth="2" fill="none" />
      <path d="M108 86 Q113 89 118 86" stroke="#b45309" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Yellow Shirt & Arms */}
      <path
        d="M72 152 L82 106 Q112 99 144 106 L156 152 Z"
        fill="#fde047"
        stroke="#133a63"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M100 105 Q113 116 126 105"
        fill="#f6bd96"
        stroke="#133a63"
        strokeWidth="2.2"
      />
      {/* Writing Arm */}
      <path
        d="M80 120 Q68 148 92 162 L114 166"
        fill="none"
        stroke="#f6bd96"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <line x1="94" y1="156" x2="115" y2="173" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />

      {/* Desk oval */}
      <ellipse cx="122" cy="182" rx="108" ry="16" fill="#0d4a7a" />
      <ellipse cx="122" cy="179" rx="105" ry="12" fill="#186094" />

      {/* Pen Holder */}
      <rect x="34" y="146" width="22" height="32" rx="4" fill="#fbbf24" stroke="#133a63" strokeWidth="2" />
      <line x1="40" y1="146" x2="36" y2="128" stroke="#0c2d57" strokeWidth="3" strokeLinecap="round" />
      <line x1="46" y1="146" x2="47" y2="125" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" />
      <line x1="51" y1="146" x2="55" y2="131" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />

      {/* Open Notebook */}
      <path
        d="M66 177 Q94 162 120 175 Q146 162 174 177 L166 186 Q142 178 120 185 Q98 178 74 186 Z"
        fill="#ffffff"
        stroke="#133a63"
        strokeWidth="2.2"
      />
      <line x1="120" y1="175" x2="120" y2="185" stroke="#94a3b8" strokeWidth="1.5" />

      {/* Small Stacked Books */}
      <rect x="174" y="168" width="44" height="10" rx="2" fill="#0284c7" stroke="#133a63" strokeWidth="1.8" />
      <rect x="176" y="157" width="42" height="10" rx="2" fill="#f59e0b" stroke="#133a63" strokeWidth="1.8" />
      <rect x="178" y="146" width="38" height="10" rx="2" fill="#bae6fd" stroke="#133a63" strokeWidth="1.8" />
    </svg>
  );
}

function StackedBooksAndStethoscope() {
  return (
    <div className="flex flex-col items-center select-none">
      {/* Stacked Books */}
      <div className="space-y-1 w-[178px] lg:w-[195px]">
        <div className="bg-gradient-to-r from-[#0284c7] to-[#2563eb] text-white font-extrabold text-[12px] py-1.5 px-3.5 rounded-l-lg rounded-r-sm border-2 border-[#0c2d57] shadow-sm transform -rotate-1">
          Study Smart
        </div>
        <div className="bg-gradient-to-r from-[#f59e0b] to-[#ea580c] text-white font-extrabold text-[12px] py-1.5 px-3.5 rounded-l-lg rounded-r-sm border-2 border-[#0c2d57] shadow-sm ml-2">
          Score High
        </div>
        <div className="bg-gradient-to-r from-[#16a34a] to-[#0d9488] text-white font-extrabold text-[12px] py-1.5 px-3.5 rounded-l-lg rounded-r-sm border-2 border-[#0c2d57] shadow-sm transform rotate-1">
          Achieve More
        </div>
      </div>

      {/* Stethoscope SVG */}
      <svg viewBox="0 0 180 56" aria-hidden="true" className="w-[150px] h-auto mt-1.5">
        <path
          d="M25 18 Q55 6 88 22 Q125 40 155 18"
          fill="none"
          stroke="#0c2d57"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="24" cy="19" r="9" fill="#e2e8f0" stroke="#0c2d57" strokeWidth="3" />
        <circle cx="24" cy="19" r="4" fill="#64748b" />
        <path d="M136 10 Q152 22 158 38" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M150 6 Q164 18 168 34" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="158" cy="39" r="3" fill="#0c2d57" />
        <circle cx="168" cy="35" r="3" fill="#0c2d57" />
      </svg>
    </div>
  );
}

export default function HeroBanner() {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-[#092f61]"
      style={{
        background:
          "radial-gradient(circle at 12% 35%, #d9efff 0%, #fffdf5 46%, #e7f6ee 100%)",
      }}
    >
      {/* Subtle Medical Watermark Icons */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 420"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
        preserveAspectRatio="xMidYMid slice"
      >
        <g stroke="#648db3" strokeWidth="2.2" fill="none">
          <circle cx="220" cy="60" r="24" />
          <line x1="220" y1="60" x2="220" y2="44" />
          <line x1="220" y1="60" x2="231" y2="66" />
          <circle cx="1115" cy="65" r="26" fill="#dbeafe" />
          <path d="M1115 51 v28 M1101 65 h28" stroke="#648db3" strokeWidth="6" />
          <path d="M980 135 C972 122 954 126 958 142 C963 156 980 166 980 166 C980 166 997 156 1002 142 C1006 126 988 122 980 135 Z" fill="#dbeafe" />
          <path d="M963 145 h8 l4 -7 l5 14 l4 -7 h11" stroke="#3b82f6" strokeWidth="2" />
        </g>
        <text x="26" y="75" fontSize="42" opacity="0.7">💡</text>
        <text x="1035" y="78" fontSize="34" opacity="0.45">💉</text>
      </svg>

      <div className="wrap relative z-10 pt-4 pb-10 sm:pt-7 sm:pb-16 lg:pb-14">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_190px] lg:grid-cols-[215px_1fr_215px] items-center gap-4 xl:gap-6">
          {/* Left Student Illustration (Desktop) */}
          <div className="hidden lg:flex justify-center items-end">
            <StudyingStudentSvg />
          </div>

          {/* Center Core Brand & Offerings */}
          <div className="text-center max-w-[700px] mx-auto w-full">
            {/* Brand Title + Curved Orange Arc */}
            <div className="inline-block">
              <h1 className="text-[24px] sm:text-[40px] lg:text-[46px] font-extrabold text-[#0c2d57] leading-[1.1] tracking-tight">
                Sneha E Medical Classes
              </h1>
              <svg
                viewBox="0 0 420 18"
                aria-hidden="true"
                className="w-[88%] max-w-[390px] h-3 sm:h-3.5 mx-auto -mt-0.5"
              >
                <path
                  d="M12 14 Q210 1 408 14"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Tagline */}
            <div className="flex items-center justify-center gap-2 sm:gap-3 mt-0.5 mb-3.5 sm:mb-5">
              <span className="h-[1.5px] w-7 sm:w-14 bg-[#2f6690]/45" />
              <span className="text-[12.5px] sm:text-[17px] font-bold italic text-[#0c2d57]">
                Learn &nbsp;•&nbsp; Prepare &nbsp;•&nbsp; Excel
              </span>
              <span className="h-[1.5px] w-7 sm:w-14 bg-[#2f6690]/45" />
            </div>

            {/* Dual Navy Stitched Feature Boxes (compact 2-column on mobile) */}
            <div className="grid grid-cols-2 sm:flex items-stretch sm:items-center justify-center gap-2 sm:gap-2 mb-3 sm:mb-5">
              <a
                href="#course-finder"
                className="relative sm:w-auto sm:min-w-[205px] bg-[#0e3562] hover:bg-[#09274a] text-white rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-[0_6px_16px_#0c2d5726] transition-transform hover:-translate-y-0.5 flex flex-col"
              >
                <NurseCapSvg className="w-7 h-4 sm:w-9 sm:h-6 mx-auto -mt-3 sm:-mt-4 mb-0.5 drop-shadow-xs shrink-0" />
                <div className="flex-1 flex flex-col justify-center border border-dashed sm:border-2 border-[#ffffff80] rounded-lg sm:rounded-xl px-2 py-2 sm:px-5 sm:py-2.5">
                  <span className="block text-[13.5px] sm:text-[21px] font-extrabold leading-tight">
                    Nursing
                  </span>
                  <span className="block text-[13.5px] sm:text-[20px] font-extrabold text-[#ffd75e] leading-tight">
                    Notes
                  </span>
                </div>
              </a>

              {/* Heartbeat ECG Connector */}
              <div
                aria-hidden="true"
                className="hidden sm:flex items-center justify-center px-1 shrink-0"
              >
                <svg viewBox="0 0 68 38" className="w-14 h-9">
                  <path
                    d="M2 20 H18 L23 11 L28 29 L33 17 L37 20 H66"
                    fill="none"
                    stroke="#0c2d57"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M34 14 C31 9 23 10 24 17 C25 23 34 29 34 29 C34 29 43 23 44 17 C45 10 37 9 34 14 Z"
                    fill="#e11d48"
                  />
                </svg>
              </div>

              <a
                href="#competitive-exams"
                className="relative sm:w-auto sm:min-w-[235px] bg-[#0e3562] hover:bg-[#09274a] text-white rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-[0_6px_16px_#0c2d5726] transition-transform hover:-translate-y-0.5 flex flex-col"
              >
                <NurseCapSvg className="w-7 h-4 sm:w-9 sm:h-6 mx-auto -mt-3 sm:-mt-4 mb-0.5 drop-shadow-xs shrink-0" />
                <div className="flex-1 flex flex-col justify-center border border-dashed sm:border-2 border-[#ffffff80] rounded-lg sm:rounded-xl px-2 py-2 sm:px-4 sm:py-2.5">
                  <span className="block text-[12px] sm:text-[18px] font-extrabold leading-tight">
                    Nursing Competition
                  </span>
                  <span className="block text-[13px] sm:text-[20px] font-extrabold text-[#ffd75e] leading-tight">
                    Notes
                  </span>
                </div>
              </a>
            </div>

            {/* Cream Pill Strip of Courses */}
            <a
              href="#course-finder"
              className="block bg-[#fff9e8] hover:bg-[#fff4d6] border-2 border-[#d9483b] rounded-xl sm:rounded-2xl px-3 py-2 sm:px-5 sm:py-3 shadow-sm transition-colors"
            >
              <div className="text-[11px] sm:text-[14.5px] font-extrabold text-[#0c2d57] leading-relaxed">
                BSc Nursing | MSc Nursing | PhD Nursing
                <span className="hidden sm:inline"> | </span>
                <br className="sm:hidden" />
                P.B.B.Sc. Nursing | GNM | ANM
              </div>
              <div className="flex items-center justify-center gap-2 sm:gap-2.5 mt-0.5 sm:mt-1">
                <span className="h-[2px] w-6 sm:w-12 bg-[#d9483b]" />
                <span className="text-[11.5px] sm:text-[15.5px] font-extrabold text-[#0c2d57]">
                  Competitive Exams
                </span>
                <span className="h-[2px] w-6 sm:w-12 bg-[#d9483b]" />
              </div>
            </a>

            {/* Mobile-Friendly Quick Action Buttons */}
            <div className="grid grid-cols-2 sm:flex items-center justify-center gap-2 sm:gap-3 mt-3 sm:mt-4">
              <a
                href="#notes"
                className="col-span-2 sm:col-auto rounded-lg px-4 py-2.5 sm:px-5 sm:py-3 font-extrabold text-[12.5px] sm:text-[13px] bg-[#0e3562] hover:bg-[#09274a] text-[#ffd75e] shadow-sm transition"
              >
                Buy Notes Now →
              </a>
              <a
                href="https://www.youtube.com/channel/UCMyHE7Ih6jkNhC40ryf3FGg"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg px-3 py-2 sm:px-4 sm:py-2.5 font-bold text-[12px] sm:text-[12.5px] bg-[#f12c40] hover:brightness-95 text-white shadow-xs transition"
              >
                ▶ YouTube
              </a>
              <Link
                to="/recover"
                className="rounded-lg px-3 py-2 sm:px-4 sm:py-2.5 font-bold text-[12px] sm:text-[12.5px] bg-white hover:bg-[#eaf4fb] border border-[#b9d6ee] text-[#0c2d57] shadow-xs transition"
              >
                Find My Order
              </Link>
            </div>
          </div>

          {/* Right Tagline, Stacked Books & Stethoscope (Tablet/Desktop) */}
          <div className="hidden md:flex flex-col items-center justify-center text-center gap-3">
            <div className="transform -rotate-2">
              <div className="text-[16px] lg:text-[18px] font-extrabold italic text-[#0c2d57] leading-snug">
                Your Success
                <br />
                Our Mission...
              </div>
              <svg viewBox="0 0 130 10" aria-hidden="true" className="w-28 h-2.5 mx-auto mt-0.5">
                <path
                  d="M4 7 Q65 1 126 7"
                  fill="none"
                  stroke="#e11d48"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <StackedBooksAndStethoscope />
          </div>
        </div>
      </div>

      {/* Bottom Curved Golden & Deep Navy Wave */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-9 sm:h-12 pointer-events-none"
      >
        <path
          d="M0,26 C320,68 740,-4 1440,36 L1440,72 L0,72 Z"
          fill="#f9b218"
        />
        <path
          d="M0,42 C360,8 880,68 1440,28 L1440,72 L0,72 Z"
          fill="#092f61"
        />
      </svg>
    </section>
  );
}
