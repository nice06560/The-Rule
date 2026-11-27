import React, { useState } from 'react';
import {
  EVIDENCE_META,
  EVENTS,
  STAMP_META,
  SURVIVAL_RULES,
  ZONES,
} from '../game/data';
import { EvidenceId, HudSnapshot, StampId } from '../game/types';

interface RulebookModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

const ALL_STAMPS: StampId[] = ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'];
const ALL_EVIDENCE: EvidenceId[] = ['NOTEBOOK', 'PHOTO', 'VIDEO'];

export const RulebookModal: React.FC<RulebookModalProps> = ({ hud, onClose }) => {
  const [tab, setTab] = useState<'rules' | 'map' | 'items'>('rules');
  const currentEvent = EVENTS.find((e) => e.id === hud.currentEventId) ?? EVENTS[0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#07080c]/82 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="สมุดกฎและแผนที่วิทยาลัย"
    >
      <div className="w-full max-w-3xl max-h-[86vh] flex flex-col bg-[#12141a] border border-[#3c3633] shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#2b292c] bg-[#171920]">
          <div>
            <div className="text-[10px] font-mono-hud tracking-[0.2em] uppercase text-[#c87a6a]">
              SWTC FIELD NOTEBOOK · ป้อมยามวิทยาลัยเทคนิคสุวรรณภูมิ
            </div>
            <h2 className="text-lg font-bold text-[#f3ece0]">
              สมุดกฎต้องห้ามและแผนที่วิทยาลัย
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดสมุดกฎ"
            className="px-3 py-1.5 text-xs font-mono-hud bg-[#22252f] hover:bg-[#323642] text-[#ece5d8] border border-[#3e404a] cursor-pointer"
          >
            ปิด [Tab / Esc]
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#2b292c] bg-[#14161c] text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`px-5 py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'rules'
                ? 'border-[#b94a3e] text-[#f5eee2] bg-[#1b1d24]'
                : 'border-transparent text-[#9d968d] hover:text-[#e0d8cc]'
            }`}
          >
            กฎต้องห้ามทั้ง 12 ข้อ
          </button>
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`px-5 py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'map'
                ? 'border-[#b94a3e] text-[#f5eee2] bg-[#1b1d24]'
                : 'border-transparent text-[#9d968d] hover:text-[#e0d8cc]'
            }`}
          >
            แผนที่ 6 โซน & ภารกิจ
          </button>
          <button
            type="button"
            onClick={() => setTab('items')}
            className={`px-5 py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'items'
                ? 'border-[#b94a3e] text-[#f5eee2] bg-[#1b1d24]'
                : 'border-transparent text-[#9d968d] hover:text-[#e0d8cc]'
            }`}
          >
            ตรา ({hud.stamps.length}/4) & เบาะแสลับ ({hud.evidence.length}/3)
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto swtc-scroll flex-1">
          {tab === 'rules' && (
            <div className="space-y-2.5">
              <div className="p-3 bg-[#1a1617] border border-[#592c27] text-xs text-[#dfc6bc] mb-3">
                “ถ้าคุณอ่านถึงตรงนี้ แปลว่าคืนนี้คุณคือคนสุดท้าย อย่าขานรับเสียงเรียก อย่าเดินตามเงา
                และอย่ากลับบ้านก่อนที่แสงอาทิตย์จริงจะขึ้น” — ฝ่าฝืนกฎลดสติ 25% (ยกเว้นออกก่อนเวลา = Bad Ending ทันที)
              </div>

              {SURVIVAL_RULES.map((rule) => {
                const isActive = currentEvent.ruleId === rule.id;
                return (
                  <div
                    key={rule.id}
                    className="p-3 border transition-colors"
                    style={{
                      backgroundColor: isActive ? 'rgba(66, 26, 24, 0.42)' : 'rgba(20, 22, 28, 0.72)',
                      borderColor: isActive ? '#b94a3e' : '#2a2c34',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono-hud text-sm font-bold text-[#d66853]">
                          {rule.code}
                        </span>
                        <span className="text-sm font-semibold text-[#f3ece0]">
                          {rule.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-hud text-[#a99e94]">
                        {rule.location}
                      </span>
                    </div>
                    <p className="mt-1 pl-7 text-xs text-[#d0c8bc] leading-relaxed">
                      {rule.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'map' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-[#181b22] border border-[#3a3531]">
                <div className="text-[11px] font-mono-hud text-[#d69553] uppercase">
                  ภารกิจปัจจุบัน · {currentEvent.hourLabel} น. ({currentEvent.act})
                </div>
                <div className="text-base font-bold text-[#f3ece0] mt-0.5">
                  Event {String(currentEvent.id).padStart(2, '0')}: {currentEvent.titleTh} ({currentEvent.titleEn})
                </div>
                <p className="text-xs text-[#d6cec1] mt-1">{currentEvent.objectiveText}</p>
                <p className="text-xs text-[#9fb8a8] mt-1.5">คำใบ้: {currentEvent.hintText}</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {ZONES.map((z) => {
                  const isTargetZone = currentEvent.zoneId === z.id;
                  return (
                    <div
                      key={z.id}
                      className="p-3 border"
                      style={{
                        backgroundColor: isTargetZone ? 'rgba(64, 38, 22, 0.4)' : 'rgba(20, 22, 28, 0.7)',
                        borderColor: isTargetZone ? '#d89b4e' : '#2b2d35',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-hud text-xs font-bold text-[#d66853]">{z.code}</span>
                        {isTargetZone && (
                          <span className="text-[10px] font-mono-hud text-[#f0bf74]">
                            ◆ เป้าหมายปัจจุบัน
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-[#f2eadc] mt-0.5">{z.name}</div>
                      <div className="text-[11px] text-[#a59d93] mt-0.5">{z.buildings}</div>
                    </div>
                  );
                })}
              </div>

              <div className="text-xs text-[#9c958b] pt-2 border-t border-[#292b33]">
                ทิศเหนือ (บนแผนที่): ตึกองค์การ / อาคารพัสดุ / กลุ่มแผนกช่าง · ทิศใต้ (ล่างแผนที่): ป้อมยาม / ประตูทางออกวิทยาลัย · ทิศตะวันออก (ขวา): สนามบอล / ตึกอุตสาหกรรม / โรงอาหาร
              </div>
            </div>
          )}

          {tab === 'items' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-mono-hud uppercase tracking-wider text-[#c7806e] mb-2.5">
                  ตราประจำวิทยาลัยทั้ง 4 ดวง (จำเป็นสำหรับเปิดทางออกเวลา 06:00 น.)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ALL_STAMPS.map((sid) => {
                    const owned = hud.stamps.includes(sid);
                    const meta = STAMP_META[sid];
                    return (
                      <div
                        key={sid}
                        className="p-3 border text-center"
                        style={{
                          borderColor: owned ? meta.color : '#2c2e36',
                          backgroundColor: owned ? 'rgba(30, 28, 26, 0.9)' : 'rgba(16, 18, 23, 0.6)',
                        }}
                      >
                        <div
                          className="text-xs font-mono-hud font-bold"
                          style={{ color: owned ? meta.color : '#686b74' }}
                        >
                          {meta.labelEn}
                        </div>
                        <div className="text-sm font-semibold mt-0.5 text-[#f2eadc]">
                          ตรา{meta.labelTh}
                        </div>
                        <div className="text-[11px] mt-1 text-[#9e968b]">
                          {owned ? 'ได้รับแล้ว' : 'ยังไม่พบ'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-mono-hud uppercase tracking-wider text-[#c7806e] mb-2.5">
                  เบาะแสลับ 3 ชิ้น (ปลดล็อกบทคลายคำสาปสำหรับ Secret Ending)
                </h3>
                <div className="space-y-2.5">
                  {ALL_EVIDENCE.map((eid) => {
                    const owned = hud.evidence.includes(eid);
                    const meta = EVIDENCE_META[eid];
                    return (
                      <div
                        key={eid}
                        className="p-3 border"
                        style={{
                          borderColor: owned ? '#81b29a' : '#2c2e36',
                          backgroundColor: owned ? 'rgba(22, 36, 30, 0.55)' : 'rgba(16, 18, 23, 0.6)',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#f3ece0]">
                            {owned ? meta.title : `เบาะแสลับ (Event ${String(meta.eventNum).padStart(2, '0')}) — ยังไม่ค้นพบ`}
                          </span>
                          <span className="text-[10px] font-mono-hud text-[#9e968b]">
                            {owned ? 'FOUND' : 'LOCKED'}
                          </span>
                        </div>
                        {owned && (
                          <p className="text-xs text-[#d1cbc0] mt-1 leading-relaxed">{meta.detail}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
