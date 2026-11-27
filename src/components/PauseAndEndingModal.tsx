import React from 'react';
import { ENDING_CONTENT } from '../game/data';
import { GameSettings, HudSnapshot } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResume: () => void;
  onReloadCheckpoint: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onReloadCheckpoint,
  onRestart,
  onTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#07080c]/86 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="พักเกม"
    >
      <div className="w-full max-w-md bg-[#12141a] border border-[#3c3634] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.9)]">
        <div className="text-[10px] font-mono-hud tracking-[0.22em] uppercase text-[#c87a6a]">
          THE RULE · SWTC AFTER DARK
        </div>
        <h2 className="text-2xl font-bold text-[#f3ece0] mt-1 mb-5">พักเกม · PAUSED</h2>

        {/* Accessibility Settings from GDD Page 12 */}
        <div className="space-y-3 pb-5 mb-5 border-b border-[#2a2c34]">
          <div className="text-xs font-mono-hud uppercase tracking-wider text-[#a9a196]">
            การตั้งค่าการเข้าถึงและเสียง
          </div>

          <label className="flex items-center justify-between text-sm text-[#e0d8cc] cursor-pointer">
            <span>ลดแสงวาบและแฟลช (Reduce Flash)</span>
            <input
              type="checkbox"
              checked={settings.reduceFlash}
              onChange={(e) => onUpdateSettings({ reduceFlash: e.target.checked })}
              className="w-4 h-4 accent-[#b94a3e]"
            />
          </label>

          <label className="flex items-center justify-between text-sm text-[#e0d8cc] cursor-pointer">
            <span>ปิดเสียงทั้งหมด (Mute Audio)</span>
            <input
              type="checkbox"
              checked={settings.muted}
              onChange={(e) => onUpdateSettings({ muted: e.target.checked })}
              className="w-4 h-4 accent-[#b94a3e]"
            />
          </label>

          <div>
            <div className="flex justify-between text-xs text-[#cfc7ba] mb-1">
              <span>ระดับเสียงตกใจ (Scare Volume)</span>
              <span className="font-mono-hud">{Math.round(settings.scareVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(settings.scareVolume * 100)}
              onChange={(e) => onUpdateSettings({ scareVolume: Number(e.target.value) / 100 })}
              className="w-full accent-[#b94a3e]"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 bg-[#9e382e] hover:bg-[#b84439] text-sm font-semibold text-[#fff5ea] cursor-pointer"
          >
            เล่นต่อ · RESUME
          </button>
          <button
            type="button"
            onClick={onReloadCheckpoint}
            className="w-full py-2.5 bg-[#1d2029] hover:bg-[#282c38] text-sm text-[#ece5d8] border border-[#343742] cursor-pointer"
          >
            กลับ Checkpoint ล่าสุด
          </button>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onRestart}
              className="py-2 bg-[#171920] hover:bg-[#232630] text-xs font-mono-hud text-[#cfc7ba] border border-[#2f323c] cursor-pointer"
            >
              เริ่มคืนใหม่
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-2 bg-[#171920] hover:bg-[#232630] text-xs font-mono-hud text-[#cfc7ba] border border-[#2f323c] cursor-pointer"
            >
              หน้าหลัก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EndingModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  hud,
  onPlayAgain,
  onTitle,
}) => {
  const type = hud.ending ?? 'GOOD';
  const data = ENDING_CONTENT[type];
  const stats = hud.endingStats;
  const mins = stats ? Math.floor(stats.elapsedSeconds / 60) : 0;
  const secs = stats ? stats.elapsedSeconds % 60 : 0;
  const accent = type === 'SECRET' ? '#81b29a' : type === 'GOOD' ? '#d4a359' : '#c94a3f';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#07080c]/92 pointer-events-auto overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={data.title}
    >
      <div
        className="w-full max-w-2xl bg-[#12141a] border p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.92)]"
        style={{ borderColor: accent }}
      >
        <div className="font-mono-hud text-xs tracking-[0.22em] uppercase" style={{ color: accent }}>
          {data.code} · {data.subtitle}
        </div>
        <h2 className="text-3xl font-bold text-[#f5efe2] mt-1">{data.title}</h2>

        <p className="mt-4 text-sm text-[#d9d1c4] leading-relaxed">{data.body}</p>

        <blockquote
          className="mt-4 px-4 py-3 bg-[#181a21] border-l-2 text-sm italic text-[#ede4d4]"
          style={{ borderColor: accent }}
        >
          {data.quote}
        </blockquote>

        {/* Run Summary Metrics */}
        {stats && (
          <div className="grid grid-cols-3 gap-2.5 mt-5 font-mono-hud">
            <div className="bg-[#171920] border border-[#2c2e36] p-3">
              <div className="text-[10px] text-[#9c9489]">เวลาที่ใช้</div>
              <div className="text-lg font-bold text-[#f3ece0]">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
            </div>
            <div className="bg-[#171920] border border-[#2c2e36] p-3">
              <div className="text-[10px] text-[#9c9489]">ตรา / เบาะแสลับ</div>
              <div className="text-lg font-bold text-[#f3ece0]">
                {stats.stampsCount}/4 · {stats.evidenceCount}/3
              </div>
            </div>
            <div className="bg-[#171920] border border-[#2c2e36] p-3">
              <div className="text-[10px] text-[#9c9489]">จำนวนครั้งที่ผิดกฎ</div>
              <div className="text-lg font-bold text-[#f3ece0]">{stats.rulesBroken}</div>
            </div>
          </div>
        )}

        {/* GDD Page 13 Suwannaphum Technical College PR Banner */}
        <div className="mt-6 p-4 bg-[#1a1515] border border-[#5b332d] text-center">
          <div className="text-[10px] font-mono-hud tracking-[0.2em] text-[#d68574]">
            {type === 'BAD' ? '18:00 PM / LOOP RESTARTED' : '06:00 AM / YOU SURVIVED'}
          </div>
          <div className="text-lg sm:text-xl font-bold text-[#f5efe2] mt-1">
            กลางคืน คุณต้องเอาชีวิตรอด · กลางวัน คุณต้องสร้างอนาคต
          </div>
          <div className="text-xs text-[#d0c5b8] mt-1">
            วิทยาลัยเทคนิคสุวรรณภูมิ · SUWANNAPHUM TECHNICAL COLLEGE — เปิดประตูสู่โลกอาชีพ
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 py-3 bg-[#9e382e] hover:bg-[#b84439] text-sm font-semibold text-[#fff5ea] cursor-pointer"
          >
            {type === 'BAD' ? 'ลองอีกครั้ง · TRY AGAIN' : 'เล่นอีกครั้ง · PLAY AGAIN'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="px-6 py-3 bg-[#1b1e27] hover:bg-[#262a36] text-sm text-[#ece5d8] border border-[#353844] cursor-pointer"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    </div>
  );
};
