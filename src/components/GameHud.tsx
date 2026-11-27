import React, { useEffect, useRef, useState } from 'react';
import { CHALK_CIRCLES, STAMP_META } from '../game/data';
import { computeObjectiveBearing } from '../game/rules';
import { HudSnapshot, StampId } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenNotebook: () => void;
  onPause: () => void;
  onInteractClick: () => void;
}

const STAMP_ORDER: StampId[] = ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'];

const MINIMAP_BUILDINGS: [number, number, number, number][] = [
  [68, 200, 14, 14],       // Guard House (ป้อมยาม)
  [54, 166, 44, 24],       // Parking Dome (โดมจอดรถ)
  [72, 112, 14, 26],       // Welfare Shop (ร้านสวัสดิการ)
  [16, 116, 68, 28],       // Library (ตึกวิทยบริการ)
  [-96, 120, 64, 28],      // Flagpole Dome (โดมหน้าเสาธง)
  [-101, 24, 78, 66],      // Admin (ตึกอำนวยการ)
  [18, 24, 96, 66],        // Commerce (ตึกพาณิชยกรรม)
  [-54, -42, 48, 16],      // Faculty Parking (โรงจอดรถคณะครู)
  [162, 4, 94, 42],        // Industrial (ตึกอุตสาหกรรม)
  [148, -164, 96, 24],     // Construction Dept (แผนกวิชาก่อสร้าง)
  [118, -121, 42, 26],     // Metallurgy Dept (แผนกโลหะการ)
  [172, -121, 54, 26],     // Machining Dept (แผนกช่างกลโรงงาน)
  [148, -84, 96, 20],      // Canteen Dome (โรงอาหาร)
  [132, -54, 52, 14],      // Food Stalls Row (ร้านขายอาหาร)
  [184, -54, 22, 14],      // Jay Sri Drinks (ร้านเจ๊ศรี)
  [-24, -88, 108, 54],     // Chompoo Dome (โดมชมพูพันธุ์ทิพย์)
  [16, -138, 68, 22],      // Student Org (ตึกองค์การ)
  [-96, -134, 78, 24],     // Supply (อาคารพัสดุ)
  [162, 124, 96, 142],     // Regulation Football Field (สนามบอล) — last index
];

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onOpenNotebook,
  onPause,
  onInteractClick,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [ghostSanity, setGhostSanity] = useState(hud.sanity);

  // Delayed trailing sanity drain ghost bar
  useEffect(() => {
    if (hud.sanity < ghostSanity) {
      const id = window.setTimeout(() => setGhostSanity(hud.sanity), 480);
      return () => clearTimeout(id);
    }
    setGhostSanity(hud.sanity);
    return undefined;
  }, [hud.sanity, ghostSanity]);

  // Draw live projected SWTC campus radar minimap
  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Dark slate circular radar backdrop
    ctx.fillStyle = 'rgba(12, 14, 19, 0.90)';
    ctx.fillRect(0, 0, w, h);

    const toMapX = (wx: number) => ((wx + 230) / 470) * w;
    const toMapY = (wz: number) => ((wz + 260) / 520) * h;

    // Exact SWTC Satellite Road Network (9 road segments matching user's diagram)
    ctx.fillStyle = 'rgba(72, 116, 86, 0.56)';
    // Lower Spine Road (Main Entrance -> Central Junction)
    ctx.fillRect(toMapX(86), toMapY(-28), (12 / 470) * w, (266 / 520) * h);
    // Upper Spine Road (Central Junction -> North)
    ctx.fillRect(toMapX(60), toMapY(-248), (12 / 470) * w, (228 / 520) * h);
    // Central Horizontal Road (North of Admin/Commerce)
    ctx.fillRect(toMapX(-160), toMapY(-28.75), (258 / 470) * w, (9.5 / 520) * h);
    // South-Central Horizontal Road (South of Admin/Commerce, North of Flagpole/Library)
    ctx.fillRect(toMapX(-160), toMapY(67.25), (258 / 470) * w, (9.5 / 520) * h);
    // West Vertical Loop Road (West of Admin)
    ctx.fillRect(toMapX(-160.25), toMapY(-28), (8.5 / 470) * w, (104 / 520) * h);
    // Middle Vertical Road (Between Admin & Commerce)
    ctx.fillRect(toMapX(-50.25), toMapY(-28), (8.5 / 470) * w, (104 / 520) * h);
    // Workshop Road 1 (Between Construction & Metallurgy/Machining)
    ctx.fillRect(toMapX(66), toMapY(-146.25), (158 / 470) * w, (8.5 / 520) * h);
    // Workshop Road 2 (Between Metallurgy/Machining & Canteen)
    ctx.fillRect(toMapX(66), toMapY(-104.25), (158 / 470) * w, (8.5 / 520) * h);
    // Canteen Inner Lane (Between Canteen Dome & Food Stalls/Jay Sri)
    ctx.fillRect(toMapX(98), toMapY(-73.25), (126 / 470) * w, (6.5 / 520) * h);

    // Campus buildings & regulation football field
    MINIMAP_BUILDINGS.forEach(([bx, bz, bw, bd], idx) => {
      const rx = toMapX(bx - bw / 2);
      const ry = toMapY(bz - bd / 2);
      const rw = (bw / 470) * w;
      const rh = (bd / 520) * h;
      ctx.fillStyle =
        idx === MINIMAP_BUILDINGS.length - 1
          ? 'rgba(34, 72, 44, 0.58)'
          : idx === 3
            ? 'rgba(178, 102, 198, 0.78)' // ตึกวิทยบริการ (ม่วง-น้ำเงิน ยกสูง)
            : idx === 5
              ? 'rgba(222, 174, 42, 0.76)' // ตึกอำนวยการ (เหลืองทอง)
              : idx === 6
                ? 'rgba(154, 52, 60, 0.76)' // ตึกพาณิชยกรรม (แดงเลือดหมู-เหลือง)
                : idx === 8
                  ? 'rgba(42, 134, 224, 0.78)' // ตึกอุตสาหกรรม (ฟ้า-น้ำเงิน)
                  : 'rgba(136, 130, 122, 0.54)';
      ctx.fillRect(rx, ry, rw, rh);
    });

    // Safe Streetlamp Light Pools (warm amber glowing dots)
    const urgentShelter = hud.bellActive || hud.ghostEncounterActive;
    CHALK_CIRCLES.forEach((c) => {
      const cx = toMapX(c.x);
      const cy = toMapY(c.z);
      ctx.fillStyle = urgentShelter ? 'rgba(255, 224, 130, 0.96)' : 'rgba(255, 206, 122, 0.78)';
      ctx.beginPath();
      ctx.arc(cx, cy, urgentShelter ? 3.8 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Roaming Ghost Sighting Marker (pulsing crimson dot when ghost appears)
    if (hud.ghostEncounterActive && hud.ghostEncounterPos) {
      const gx = toMapX(hud.ghostEncounterPos.x);
      const gy = toMapY(hud.ghostEncounterPos.z);
      ctx.fillStyle = 'rgba(224, 52, 52, 0.35)';
      ctx.beginPath();
      ctx.arc(gx, gy, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f03e3e';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Objective target marker (amber diamond)
    const tx = toMapX(hud.targetPos.x);
    const ty = toMapY(hud.targetPos.z);
    ctx.fillStyle = '#e8a24a';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 4.5);
    ctx.lineTo(tx + 4.5, ty);
    ctx.lineTo(tx, ty + 4.5);
    ctx.lineTo(tx - 4.5, ty);
    ctx.closePath();
    ctx.fill();

    // Player position & heading cone
    const px = toMapX(hud.playerPos.x);
    const py = toMapY(hud.playerPos.z);
    const dirX = -Math.sin(hud.playerYaw);
    const dirY = -Math.cos(hud.playerYaw);

    ctx.strokeStyle = 'rgba(244, 232, 200, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + dirX * 11, py + dirY * 11);
    ctx.stroke();

    ctx.fillStyle = '#f5eee0';
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }, [
    hud.playerPos.x,
    hud.playerPos.z,
    hud.playerYaw,
    hud.targetPos.x,
    hud.targetPos.z,
    hud.bellActive,
    hud.ghostEncounterActive,
    hud.ghostEncounterPos?.x,
    hud.ghostEncounterPos?.z,
  ]);

  const lowSanityOpacity = hud.sanity <= 50 ? (1 - hud.sanity / 50) * 0.42 : 0;
  const objectiveBearing = computeObjectiveBearing(hud.playerPos, hud.playerYaw, hud.targetPos);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Low Sanity Crimson Vignette */}
      {lowSanityOpacity > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 110px rgba(140, 22, 22, ${lowSanityOpacity.toFixed(2)})`,
          }}
        />
      )}

      {/* Scare Flash Overlay */}
      {hud.scareFlashIntensity > 0.02 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            backgroundColor: `rgba(145, 24, 20, ${(hud.scareFlashIntensity * 0.48).toFixed(2)})`,
          }}
        />
      )}

      {/* TOP-LEFT CLUSTER: Watch Clock, Event Objective & 4 Stamp Sockets */}
      <div className="fixed top-4 left-4 max-w-[330px] flex flex-col gap-2">
        <div className="bg-[#0e1015]/88 border-l-[3px] border-[#b94a3e] px-3.5 py-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono-hud text-2xl font-bold tracking-wider text-[#f4eee2] leading-none">
              {hud.hourLabel}
            </span>
            <span className="text-[11px] font-mono-hud uppercase tracking-wider text-[#c78675]">
              {hud.zoneName}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-[#e6c38c] tracking-wide">
              {hud.eventTitle}
            </span>
            <span className="text-[11px] font-mono-hud text-[#d4a86e]">
              {hud.objectiveDistance}m
            </span>
          </div>
          <div className="mt-0.5 text-[12px] leading-snug text-[#dcd4c6]">
            {hud.objectiveText}
          </div>
          {hud.currentEventId === 7 && (
            <div className="mt-1 text-[11px] font-mono-hud text-[#e07a5f]">
              โต๊ะปริศนาแผนกช่าง: {hud.workshopSolvedCount}/3
            </div>
          )}
          {hud.currentEventId === 8 && (
            <div className="mt-1 text-[11px] font-mono-hud text-[#81b29a]">
              บัตรกิจกรรม: {hud.canteenCardsCount}/3
            </div>
          )}
        </div>

        {/* 4 Stamps + 3 Secret Evidence Pips */}
        <div className="flex items-center gap-1.5 bg-[#0e1015]/86 px-2.5 py-1.5 border border-[#2a2b32]">
          {STAMP_ORDER.map((sid) => {
            const owned = hud.stamps.includes(sid);
            const meta = STAMP_META[sid];
            return (
              <div
                key={sid}
                title={meta.labelTh}
                className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono-hud border"
                style={{
                  borderColor: owned ? meta.color : '#2e3038',
                  backgroundColor: owned ? 'rgba(32, 30, 28, 0.95)' : 'rgba(14, 15, 20, 0.7)',
                  color: owned ? meta.color : '#686b75',
                }}
              >
                <svg viewBox="0 0 16 16" className="w-3 h-3 fill-current">
                  {owned ? (
                    <polygon points="8,1 10.2,5.6 15,6.2 11.4,9.6 12.4,14.5 8,12 3.6,14.5 4.6,9.6 1,6.2 5.8,5.6" />
                  ) : (
                    <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  )}
                </svg>
                <span>{meta.labelTh}</span>
              </div>
            );
          })}
          <div className="ml-auto pl-2 border-l border-[#2e3038] flex items-center gap-1 text-[10px] font-mono-hud text-[#c8bfb0]">
            <span>ลับ</span>
            <span className="font-bold text-[#e6c38c]">{hud.evidence.length}/3</span>
          </div>
        </div>
      </div>

      {/* TOP-RIGHT CLUSTER: Compact Utility Buttons + Campus Radar Minimap */}
      <div className="fixed top-4 right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenNotebook();
            }}
            aria-label="เปิดสมุดกฎและแผนที่ [Tab]"
            className="h-9 px-2.5 flex items-center gap-1.5 bg-[#0e1015]/90 border border-[#32343d] hover:border-[#d66853] text-xs font-mono-hud text-[#ece5d8] transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none" strokeWidth="1.8">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span>สมุดกฎ [Tab]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'เปิดเสียง [M]' : 'ปิดเสียง [M]'}
            className="w-9 h-9 flex items-center justify-center bg-[#0e1015]/90 border border-[#32343d] hover:border-[#d66853] text-[#ece5d8] transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-current fill-none" strokeWidth="1.8">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {muted ? (
                <path d="M23 9l-6 6M17 9l6 6" />
              ) : (
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="พักเกม [P]"
            className="w-9 h-9 flex items-center justify-center bg-[#0e1015]/90 border border-[#32343d] hover:border-[#d66853] text-[#ece5d8] transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          </button>
        </div>

        {/* Live 168-Rai SWTC Minimap */}
        <div className="relative border border-[#32343d] bg-[#0c0e13]/92 p-1 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <canvas ref={minimapRef} width={140} height={154} className="block w-[140px] h-[154px]" />
          <div className="mt-0.5 flex items-center justify-between text-[9px] font-mono-hud text-[#9e978d] px-0.5">
            <span>168 ไร่ · ● เสาไฟ</span>
            <span className="text-[#e8a24a]">◆ ภารกิจ</span>
          </div>
        </div>
      </div>

      {/* TOP-CENTER: On-Screen Event Waypoint Arrow + Emergency / Banner Alerts */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[460px] w-[90vw]">
        {!hud.activePuzzle && (
          <div
            data-testid="event-waypoint-arrow"
            className="flex items-center gap-3 px-3.5 py-2 bg-[#0e1015]/90 border border-[#3a342c] border-t-2 shadow-[0_6px_22px_rgba(0,0,0,0.75)]"
            style={{
              borderTopColor: objectiveBearing.isAhead ? '#f2c16b' : '#d68246',
            }}
          >
            {/* Live Rotating Directional Compass Arrow */}
            <div className="relative w-10 h-10 flex items-center justify-center bg-[#151821] border border-[#3e372d] shrink-0">
              <svg
                viewBox="0 0 36 36"
                className="w-8 h-8"
                aria-hidden="true"
                style={{
                  transform: `rotate(${objectiveBearing.angleDeg.toFixed(1)}deg)`,
                }}
              >
                <polygon
                  points="18,3 28,29 18,23 8,29"
                  fill={objectiveBearing.isAhead ? '#f5c76e' : '#e38d4b'}
                  stroke="#121010"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="min-w-0 text-left">
              <div className="flex items-baseline gap-2">
                <span className="text-[11px] font-mono-hud uppercase tracking-wider text-[#d8b47c]">
                  ทิศทาง Event ถัดไป
                </span>
                <span className="font-mono-hud text-sm font-bold text-[#f6e3ba]">
                  {objectiveBearing.distance}m
                </span>
                <span
                  className="text-[11px] font-semibold"
                  style={{
                    color: objectiveBearing.isAhead ? '#8fd1a8' : '#f0b67a',
                  }}
                >
                  · {objectiveBearing.directionLabelTh}
                </span>
              </div>
              <div className="text-xs font-medium text-[#eee6d8] truncate max-w-[310px]">
                {hud.eventTitle}
              </div>
            </div>
          </div>
        )}

        {hud.bellActive && (
          <div
            className="w-full px-4 py-2.5 border-2 text-center shadow-[0_8px_28px_rgba(0,0,0,0.8)]"
            style={{
              backgroundColor: hud.inSafeCircle ? 'rgba(20, 48, 36, 0.94)' : 'rgba(92, 20, 18, 0.94)',
              borderColor: hud.inSafeCircle ? '#81b29a' : '#e05347',
            }}
          >
            <div className="flex items-center justify-center gap-3">
              <span className="font-mono-hud text-2xl font-bold text-[#fff5e6]">
                {hud.bellTimeLeft.toFixed(1)}s
              </span>
              <div className="text-left">
                <div className="text-xs font-bold tracking-wide text-[#fff2e2]">
                  {hud.inSafeCircle
                    ? 'อยู่ใต้แสงเสาไฟปลอดภัยแล้ว — รอจนเสียงกริ่งสิ้นสุด'
                    : 'เสียงกริ่งสองครั้ง! รีบวิ่งหลบใต้แสงเสาไฟให้ทัน!'}
                </div>
                <div className="text-[10px] font-mono-hud text-[#e6c8bd]">
                  กฎข้อ 01 · DOUBLE BELL PROTOCOL
                </div>
              </div>
            </div>
          </div>
        )}

        {hud.ghostEncounterActive && !hud.bellActive && (
          <div
            className="w-full px-4 py-2.5 border-2 text-center shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
            style={{
              backgroundColor: hud.inSafeCircle ? 'rgba(20, 48, 36, 0.94)' : 'rgba(96, 14, 18, 0.94)',
              borderColor: hud.inSafeCircle ? '#81b29a' : '#e03e3e',
            }}
          >
            <div className="flex items-center justify-center gap-3">
              <span className="font-mono-hud text-2xl font-bold text-[#fff5e6]">
                {hud.ghostEncounterTimeLeft.toFixed(1)}s
              </span>
              <div className="text-left">
                <div className="text-xs font-bold tracking-wide text-[#fff2e2]">
                  {hud.inSafeCircle
                    ? 'อยู่ใต้แสงไฟปลอดภัยแล้ว — ผีกำลังเลือนหายไป...'
                    : `พบเห็น${hud.ghostEncounterLabel}! รีบเข้าหลบในแสงไฟภายใน 10 วินาที!`}
                </div>
                <div className="text-[10px] font-mono-hud text-[#f0c4bc]">
                  วิ่งเข้าใต้แสงเสาไฟให้ทันเพื่อความปลอดภัย
                </div>
              </div>
            </div>
          </div>
        )}

        {hud.bannerAlert && !hud.bellActive && !hud.ghostEncounterActive && (
          <div
            className="px-4 py-2 text-xs font-medium text-center border shadow-[0_6px_18px_rgba(0,0,0,0.7)]"
            style={{
              backgroundColor:
                hud.bannerAlert.tone === 'danger'
                  ? 'rgba(84, 22, 20, 0.92)'
                  : hud.bannerAlert.tone === 'success'
                    ? 'rgba(22, 46, 36, 0.92)'
                    : 'rgba(18, 20, 26, 0.92)',
              borderColor:
                hud.bannerAlert.tone === 'danger'
                  ? '#d65a4e'
                  : hud.bannerAlert.tone === 'success'
                    ? '#81b29a'
                    : '#5c554c',
              color: '#f5eee2',
            }}
          >
            {hud.bannerAlert.text}
          </div>
        )}
      </div>

      {/* CENTER RETICLE & CONTEXTUAL INTERACT PROMPT */}
      {!hud.activePuzzle && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div
            className="w-2 h-2 rounded-full border border-black/80"
            style={{
              backgroundColor: hud.interactPrompt
                ? hud.interactPrompt.danger
                  ? '#e85d50'
                  : '#f2c879'
                : 'rgba(244, 238, 226, 0.72)',
            }}
          />

          {hud.interactPrompt && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onInteractClick();
              }}
              className="pointer-events-auto mt-5 px-4 py-2 bg-[#111319]/92 border text-left shadow-[0_8px_24px_rgba(0,0,0,0.75)] cursor-pointer hover:bg-[#191c25]"
              style={{
                borderColor: hud.interactPrompt.danger ? '#d65448' : '#d8a657',
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="px-1.5 py-0.5 text-[11px] font-mono-hud font-bold"
                  style={{
                    backgroundColor: hud.interactPrompt.danger ? '#9e2f26' : '#c98e3a',
                    color: '#121010',
                  }}
                >
                  E
                </span>
                <span className="text-sm font-semibold text-[#f5efe4]">
                  {hud.interactPrompt.label}
                </span>
              </div>
              {hud.interactPrompt.sublabel && (
                <div className="mt-0.5 text-[11px] text-[#bcb4a8]">
                  {hud.interactPrompt.sublabel}
                </div>
              )}
            </button>
          )}
        </div>
      )}

      {/* BOTTOM-LEFT CLUSTER: Mental Stability (4x25% segments), Flashlight Battery & Stamina */}
      <div className="fixed bottom-4 left-4 w-[248px] bg-[#0e1015]/88 border border-[#2a2c34] px-3.5 py-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.7)]">
        {/* Mental Stability Header */}
        <div className="flex items-baseline justify-between mb-1">
          <span className="text-[10px] font-mono-hud uppercase tracking-wider text-[#b5ada1]">
            ความมั่นคงทางจิตใจ · SANITY
          </span>
          <span
            className="font-mono-hud text-base font-bold"
            style={{ color: hud.sanity <= 25 ? '#e85d50' : '#f2eadc' }}
          >
            {hud.sanity}%
          </span>
        </div>

        {/* 4 Discrete 25% Segments with Delayed Trailing Ghost Drain */}
        <div className="relative h-2.5 bg-[#1b1d24] overflow-hidden mb-2.5">
          <div
            className="absolute inset-y-0 left-0 bg-[#d48b7e]/60 transition-all duration-300"
            style={{ width: `${ghostSanity}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 transition-all duration-150"
            style={{
              width: `${hud.sanity}%`,
              backgroundColor: hud.sanity <= 25 ? '#d6453a' : hud.sanity <= 50 ? '#c97a3a' : '#b94a3e',
            }}
          />
          {/* Segment Dividers (25%, 50%, 75%) */}
          <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
            <div className="border-r border-[#0e1015]" />
            <div className="border-r border-[#0e1015]" />
            <div className="border-r border-[#0e1015]" />
            <div />
          </div>
        </div>

        {/* Flashlight Battery & Stamina */}
        <div className="grid grid-cols-2 gap-3 text-[10px] font-mono-hud">
          <div>
            <div className="flex justify-between text-[#a9a196] mb-1">
              <span>ไฟฉาย [F]</span>
              <span className={hud.flashlightOn ? 'text-[#f0c778]' : 'text-[#6c707a]'}>
                {hud.flashlightOn ? `${hud.battery}%` : 'OFF'}
              </span>
            </div>
            <div className="h-1.5 bg-[#1b1d24]">
              <div
                className="h-full bg-[#e3b764]"
                style={{ width: `${hud.battery}%`, opacity: hud.flashlightOn ? 1 : 0.35 }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[#a9a196] mb-1">
              <span>วิ่ง [Shift]</span>
              <span className="text-[#c5d4c2]">{hud.stamina}%</span>
            </div>
            <div className="h-1.5 bg-[#1b1d24]">
              <div className="h-full bg-[#81b29a]" style={{ width: `${hud.stamina}%` }} />
            </div>
          </div>
        </div>

        {hud.inSafeCircle && (
          <div className="mt-2 pt-1.5 border-t border-[#262a30] text-[10px] font-mono-hud text-[#f0d08a]">
            ● อยู่ใต้แสงเสาไฟปลอดภัย (ชาร์จไฟฉายอัตโนมัติ)
          </div>
        )}
      </div>

      {/* BOTTOM-CENTER: Radio Transmission Ticker (Rule 11) */}
      {hud.radioMessage && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 max-w-[480px] w-[86vw] px-4 py-2.5 bg-[#0f1117]/94 border-l-[3px] shadow-[0_8px_26px_rgba(0,0,0,0.8)]"
          style={{
            borderColor: hud.radioMessage.isAuthentic ? '#81b29a' : '#c95c50',
          }}
        >
          <div className="flex items-center justify-between text-[10px] font-mono-hud uppercase tracking-wider mb-0.5">
            <span style={{ color: hud.radioMessage.isAuthentic ? '#9cd1b4' : '#e08378' }}>
              {hud.radioMessage.sender}
            </span>
            <span className="text-[#87827b]">
              {hud.radioMessage.isAuthentic ? 'SWTC-00 VERIFIED' : 'UNVERIFIED SIGNAL'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#f0e8db] leading-snug">
            “{hud.radioMessage.text}”
          </p>
        </div>
      )}

      {/* Subtle Bottom-Right Look Hint when Pointer not locked */}
      {!hud.pointerLocked && !hud.activePuzzle && (
        <div className="fixed bottom-4 right-4 text-[11px] font-mono-hud text-[#a29b90] bg-[#0e1015]/80 px-2.5 py-1 border border-[#282a31]">
          คลิกหน้าจอ/ลากเมาส์ หรือ Q·R เพื่อหันมอง
        </div>
      )}
    </div>
  );
};
