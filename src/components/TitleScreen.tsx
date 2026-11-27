import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  muted,
  onToggleMute,
}) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(10, 11, 15, 0.90) 0%, rgba(10, 11, 15, 0.62) 42%, rgba(10, 11, 15, 0.14) 76%, rgba(10, 11, 15, 0.38) 100%)',
      }}
    >
      {/* Top Bar: Minimal Sound Toggle only (no navbar chrome) */}
      <div className="flex items-start justify-between">
        <div className="text-[11px] tracking-[0.22em] uppercase text-[#c7806e] font-mono-hud hud-text-shadow">
          SUWANNAPHUM TECHNICAL COLLEGE · 18:00 — 06:00
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 text-xs font-mono-hud tracking-wider text-[#ece5d8] bg-[#14161c]/90 border border-[#3a3636] hover:border-[#b94a3e] transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none" strokeWidth="1.8">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            {muted ? (
              <path d="M23 9l-6 6M17 9l6 6" />
            ) : (
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
            )}
          </svg>
          <span>{muted ? 'MUTED' : 'AUDIO'}</span>
        </button>
      </div>

      {/* Main Left-Third Negative-Space Title Lockup & Primary CTA */}
      <div className="max-w-lg my-auto">
        {/* Bespoke Inline SVG Title Lockup */}
        <svg
          viewBox="0 0 460 156"
          className="w-full max-w-[430px] h-auto mb-3 overflow-visible"
          role="img"
          aria-label="THE RULE: SWTC AFTER DARK"
        >
          {/* Streetlamp safe-light crest accent */}
          <g transform="translate(26, 26)" opacity="0.92">
            <circle cx="0" cy="0" r="20" fill="none" stroke="#b94a3e" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d="M-7,12 L-7,-9 L4,-9" fill="none" stroke="#ece5d8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="4,-7 -3,11 11,11" fill="#f0c778" opacity="0.32" />
            <circle cx="4" cy="-8" r="2.6" fill="#ffdf9e" />
          </g>
          <line x1="58" y1="26" x2="210" y2="26" stroke="#b94a3e" strokeWidth="1.4" opacity="0.7" />
          <text
            x="222"
            y="30"
            fill="#d67f6b"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="3.4"
          >
            HORROR EDITION
          </text>

          {/* Main Display Title */}
          <text
            x="0"
            y="102"
            fill="#f4eee1"
            fontSize="66"
            fontWeight="800"
            fontFamily="Cinzel, serif"
            letterSpacing="6"
            style={{ paintOrder: 'stroke fill' }}
            stroke="#0b0c0f"
            strokeWidth="4"
          >
            THE RULE
          </text>

          {/* Subtitle Bar */}
          <rect x="2" y="118" width="44" height="3" fill="#b94a3e" />
          <text
            x="56"
            y="126"
            fill="#d88a78"
            fontSize="20"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="5.5"
          >
            SWTC AFTER DARK
          </text>
        </svg>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#f2eadb] tracking-wide mb-2 hud-text-shadow">
          คืนต้องห้ามในวิทยาลัย
        </h1>
        <p className="text-sm sm:text-base text-[#cfc6b8] italic mb-6 hud-text-shadow">
          “เมื่อเสียงกริ่งดังขึ้นสองครั้ง จงวิ่งหลบใต้แสงเสาไฟให้ทัน”
        </p>

        {/* Compact GDD Pillars */}
        <div className="grid grid-cols-3 gap-2.5 max-w-sm mb-7 font-mono-hud">
          <div className="bg-[#12141a]/90 border-t-2 border-[#b94a3e] px-3 py-2">
            <div className="text-lg font-bold text-[#f2eadb]">12 กฎ</div>
            <div className="text-[11px] text-[#a79f93]">กฎเอาชีวิตรอด</div>
          </div>
          <div className="bg-[#12141a]/90 border-t-2 border-[#b94a3e] px-3 py-2">
            <div className="text-lg font-bold text-[#f2eadb]">12 บท</div>
            <div className="text-[11px] text-[#a79f93]">18:00–06:00</div>
          </div>
          <div className="bg-[#12141a]/90 border-t-2 border-[#b94a3e] px-3 py-2">
            <div className="text-lg font-bold text-[#f2eadb]">3 ฉากจบ</div>
            <div className="text-[11px] text-[#a79f93]">ทางเลือกผู้เล่น</div>
          </div>
        </div>

        {/* Primary Start CTA */}
        <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-7 py-3.5 bg-[#9e382e] hover:bg-[#b9453a] active:bg-[#822c24] text-[#f8f3ea] font-semibold tracking-wider text-base border border-[#d66853] shadow-[0_6px_24px_rgba(0,0,0,0.65)] transition-colors cursor-pointer"
          >
            เข้าสู่คืนต้องห้าม · START
          </button>
        </div>

        <p className="mt-5 text-[11px] leading-relaxed text-[#958d84] max-w-md hud-text-shadow">
          เรื่องผี คำสาป ตัวละคร และเหตุการณ์ทั้งหมดเป็นเรื่องสมมติเพื่อความบันเทิงและประชาสัมพันธ์
          ไม่ใช่ประวัติหรือเหตุการณ์จริงของสถานศึกษา
        </p>
      </div>

      {/* Bottom Safe Margin: Single flat borderless control-hint line */}
      <div className="text-[12px] font-mono-hud text-[#b7aea1] tracking-wide hud-text-shadow">
        WASD เดิน · Shift วิ่ง · เมาส์/Q·R หันมอง · E สำรวจ · F ไฟฉาย · Tab สมุดกฎ/แผนที่ · P พักเกม · Enter เริ่มเกม
      </div>
    </div>
  );
};
