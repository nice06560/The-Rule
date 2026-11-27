import React, { useState } from 'react';
import { isValidTerminalClock } from '../game/rules';
import { ActivePuzzleId, HudSnapshot } from '../game/types';

interface PuzzleModalProps {
  puzzleId: ActivePuzzleId;
  hud: HudSnapshot;
  onClose: () => void;
  onResolve: (action: {
    puzzleId: ActivePuzzleId;
    success: boolean;
    ruleBreakId?: number;
    ruleBreakMessage?: string;
    curseReleased?: boolean;
  }) => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzleId,
  hud,
  onClose,
  onResolve,
}) => {
  // Event 03: Library spine digits (3-7-2)
  const [libCode, setLibCode] = useState(['0', '0', '0']);
  // Event 04: Admin record cipher selection
  const [adminAnswer, setAdminAnswer] = useState('');
  // Event 05: Terminal clock & Input -> Process -> Output ordering
  const [selectedClock, setSelectedClock] = useState<string | null>(null);
  const [ipoOrder, setIpoOrder] = useState<string[]>([]);
  // Event 06: Industrial Breaker switches [Power, Relay, Line]
  const [breakerSymbols, setBreakerSymbols] = useState([0, 1, 2]);
  // Event 07: Workshop 3 station quizzes
  const [workshopChoice, setWorkshopChoice] = useState('');
  // Event 09: Supply Lockers matching (Locker #2 knocks 3 times -> TRAP!)
  const [selectedSafeLockers, setSelectedSafeLockers] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!puzzleId) return null;

  const wrapper = (title: string, subtitle: string, content: React.ReactNode) => (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#07080c]/84 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-xl bg-[#13151b] border border-[#443934] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#2b2a30] bg-[#181a21]">
          <div>
            <div className="text-[10px] font-mono-hud uppercase tracking-[0.2em] text-[#d67a67]">
              {subtitle}
            </div>
            <h2 className="text-lg font-bold text-[#f4ede0] mt-0.5">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างภารกิจ"
            className="px-2.5 py-1 text-xs font-mono-hud bg-[#22252e] hover:bg-[#303441] text-[#e5ddd0] border border-[#3e404a] cursor-pointer"
          >
            ปิด [Esc]
          </button>
        </div>

        <div className="p-5 space-y-4">
          {content}
          {feedback && (
            <div className="p-2.5 text-xs bg-[#3a1a18] border border-[#b94a3e] text-[#f5d5ce]">
              {feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // =========================================================================
  // EVENT 03: LIBRARY (Rule 03 Whisper Trap + 3-Book Spine Code)
  // =========================================================================
  if (puzzleId === 'EVENT_03_LIBRARY') {
    const cycleDigit = (idx: number) => {
      setLibCode((prev) => {
        const next = [...prev];
        next[idx] = String((Number(next[idx]) + 1) % 10);
        return next;
      });
    };
    const submitCode = () => {
      if (libCode.join('') === '372') {
        onResolve({ puzzleId, success: true });
      } else {
        setFeedback('รหัสสันหนังสือไม่ถูกต้อง — อ่านเลขคำใบ้จากหนังสือวิทยาลัยทั้ง 3 เล่มด้านบนอีกครั้ง');
      }
    };
    return wrapper(
      'สมุดของผู้สูญหาย · กล่องรหัสตึกวิทยบริการ',
      'EVENT 03 · 20:00 น. · กฎข้อ 03',
      <>
        <div className="p-3 bg-[#1a171c] border border-[#4a3234] text-xs text-[#e2d4ce]">
          <div className="font-semibold text-[#e69888] mb-1">
            เสียงกระซิบจากชั้นหนังสือว่าง: “ครั้งนี้... เธอจะออกไปได้หรือเปล่า?”
          </div>
          <button
            type="button"
            onClick={() =>
              onResolve({
                puzzleId,
                success: false,
                ruleBreakId: 3,
                ruleBreakMessage: 'ฝ่าฝืนกฎข้อ 03! คุณขานรับเสียงกระซิบ เงามือพุ่งออกจากชั้นหนังสือ!',
              })
            }
            className="mt-1 px-3 py-1.5 text-[11px] bg-[#2a191a] hover:bg-[#4a2020] border border-[#7c3732] text-[#e6b3aa] cursor-pointer"
          >
            ขานรับเสียงเรียก: “ใครอยู่ตรงนั้น?”
          </button>
        </div>

        <div className="space-y-1.5 text-xs text-[#d6cfc3]">
          <div className="font-semibold text-[#e8c588]">คำใบ้สันหนังสือ 3 เล่มเกี่ยวกับวิทยาลัยเทคนิคสุวรรณภูมิ:</div>
          <div className="p-2 bg-[#1a1d24] border border-[#2d3039]">
            เล่มที่ 1: คู่มือวิชาชีพพื้นฐาน (<span className="font-mono-hud text-[#f0c778]">รหัสสัน: 3</span>)
          </div>
          <div className="p-2 bg-[#1a1d24] border border-[#2d3039]">
            เล่มที่ 2: ประวัติการก่อตั้งวิทยาลัย (<span className="font-mono-hud text-[#f0c778]">รหัสสัน: 7</span>)
          </div>
          <div className="p-2 bg-[#1a1d24] border border-[#2d3039]">
            เล่มที่ 3: บันทึกงานเปิดบ้านวิชาการ (<span className="font-mono-hud text-[#f0c778]">รหัสสัน: 2</span>)
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 py-2">
          {libCode.map((digit, i) => (
            <button
              key={i}
              type="button"
              onClick={() => cycleDigit(i)}
              className="w-16 h-16 font-mono-hud text-3xl font-bold bg-[#1d2028] hover:bg-[#272b36] border-2 border-[#c88d55] text-[#f7f0e2] cursor-pointer"
            >
              {digit}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={submitCode}
          className="w-full py-2.5 bg-[#9e382e] hover:bg-[#b84439] text-sm font-semibold text-[#fff5ea] cursor-pointer"
        >
          ปลดล็อกกล่องเก็บเอกสาร (กดปุ่มเลขเพื่อหมุนรหัส)
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 04: ADMIN BUILDING (College History/Admissions Board Puzzle)
  // =========================================================================
  if (puzzleId === 'EVENT_04_ADMIN') {
    const options = [
      { id: 'SWTC-PR', label: 'เปิดประตูสู่โลกอาชีพ — ปวช. / ปวส. สาขาช่างอุตสาหกรรมและพาณิชยกรรม' },
      { id: 'WRONG-1', label: 'ปิดทำการถาวรเวลา 18:00 น. และอนุญาตให้เข้าแถวกลางคืน' },
      { id: 'WRONG-2', label: 'เปิดประตูข้างห้องที่มีรอยมือดำเพื่อรับใบอนุญาตกลับบ้าน' },
    ];
    return wrapper(
      'ทะเบียนคนสุดท้าย · ตู้เอกสารตึกอำนวยการ',
      'EVENT 04 · 21:00 น. · กฎข้อ 04',
      <>
        <p className="text-xs text-[#d6cec2] leading-relaxed">
          เครื่องพิมพ์ส่งเสียงดังแล้วพิมพ์กระดาษที่มีชื่อของคุณพร้อมคำว่า{' '}
          <span className="text-[#e6796c] font-semibold">“ยังไม่อนุญาตให้กลับ”</span>{' '}
          เลือกข้อมูลที่ถูกต้องจากบอร์ดประชาสัมพันธ์วิทยาลัยเทคนิคสุวรรณภูมิเพื่อยืนยันรหัสรับตรา DISCIPLINE:
        </p>

        <div className="space-y-2">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAdminAnswer(opt.id)}
              className={`w-full p-3 text-left text-xs border transition-colors cursor-pointer ${
                adminAnswer === opt.id
                  ? 'bg-[#2a231c] border-[#d4a359] text-[#f8f1e4]'
                  : 'bg-[#1a1d24] border-[#2e313b] text-[#cfc7ba] hover:border-[#6a635a]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            if (adminAnswer === 'SWTC-PR') {
              onResolve({ puzzleId, success: true });
            } else {
              setFeedback('ข้อมูลทะเบียนไม่ตรงกับบอร์ดประวัติวิทยาลัย ลองตรวจสอบอีกครั้ง');
            }
          }}
          className="w-full py-2.5 bg-[#b5813a] hover:bg-[#c99245] text-sm font-semibold text-[#12100d] cursor-pointer"
        >
          ยืนยันข้อมูลรับตรา DISCIPLINE / วินัย
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 05: COMMERCE TERMINAL 00 (Rule 05 Clock Match + Input->Process->Output)
  // =========================================================================
  if (puzzleId === 'EVENT_05_TERMINAL') {
    const clocks = ['03:00', '22:00', '06:00'];
    const steps = ['Input (รับข้อมูลธุรกิจดิจิทัล)', 'Process (ประมวลผลระบบ)', 'Output (แสดงรายงานผลลัพธ์)'];

    const toggleStep = (step: string) => {
      setIpoOrder((prev) => (prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step]));
    };

    return wrapper(
      'Terminal 00 · เครื่องที่มองเห็นผี',
      'EVENT 05 · 22:00 น. · กฎข้อ 05',
      <>
        <p className="text-xs text-[#d6cec2]">
          หน้าจอคอมพิวเตอร์ 3 เครื่องเปิดขึ้นพร้อมกัน นาฬิกาข้อมือของคุณตอนนี้คือ{' '}
          <span className="font-mono-hud font-bold text-[#7fc4e8]">{hud.hourLabel} น.</span>{' '}
          เลือกเฉพาะเครื่องที่เวลาตรงกันเท่านั้น!
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          {clocks.map((clk) => (
            <button
              key={clk}
              type="button"
              onClick={() => {
                setSelectedClock(clk);
                setFeedback(null);
              }}
              className={`py-4 font-mono-hud text-xl font-bold border cursor-pointer ${
                selectedClock === clk
                  ? 'bg-[#1a2b36] border-[#5fa8d3] text-[#e8f6ff]'
                  : 'bg-[#171a21] border-[#2e313c] text-[#9eb0bd] hover:border-[#5b6675]'
              }`}
            >
              {clk}
            </button>
          ))}
        </div>

        <div className="pt-2 border-t border-[#282b34]">
          <div className="text-xs font-semibold text-[#e6c38c] mb-2">
            คลิกเรียงลำดับกระบวนการคอมพิวเตอร์: Input → Process → Output ({ipoOrder.length}/3)
          </div>
          <div className="space-y-1.5">
            {[steps[2], steps[0], steps[1]].map((st) => {
              const orderIdx = ipoOrder.indexOf(st);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStep(st)}
                  className={`w-full px-3 py-2 text-left text-xs border flex items-center justify-between cursor-pointer ${
                    orderIdx >= 0
                      ? 'bg-[#1a2832] border-[#5fa8d3] text-[#eef6fc]'
                      : 'bg-[#1a1d24] border-[#2e313b] text-[#ccc4b8]'
                  }`}
                >
                  <span>{st}</span>
                  {orderIdx >= 0 && (
                    <span className="font-mono-hud font-bold text-[#7fc4e8]">#{orderIdx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!selectedClock) {
              setFeedback('กรุณาเลือกหน้าจอคอมพิวเตอร์ก่อน');
              return;
            }
            if (!isValidTerminalClock(selectedClock, hud.hourLabel)) {
              onResolve({
                puzzleId,
                success: false,
                ruleBreakId: 5,
                ruleBreakMessage: 'ฝ่าฝืนกฎข้อ 05! คุณยืนยันเครื่องที่เวลาไม่ตรง เงาไร้หน้าโผล่สะท้อนในจอ!',
              });
              return;
            }
            if (ipoOrder.length === 3 && ipoOrder[0] === steps[0] && ipoOrder[1] === steps[1] && ipoOrder[2] === steps[2]) {
              onResolve({ puzzleId, success: true });
            } else {
              setFeedback('ลำดับ Input → Process → Output ยังไม่ถูกต้อง กดเลือกใหม่ตามลำดับ');
              setIpoOrder([]);
            }
          }}
          className="w-full py-2.5 bg-[#3b7ea3] hover:bg-[#4992ba] text-sm font-semibold text-[#fff] cursor-pointer"
        >
          ยืนยันเครื่องคอมพิวเตอร์ & รับตรา INNOVATION
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 06: INDUSTRIAL BREAKER PANEL (Align all 3 circuit symbols to ⚡)
  // =========================================================================
  if (puzzleId === 'EVENT_06_BREAKER') {
    const syms = ['⚡ ไฟฉุกเฉิน', '✕ ตัดวงจร', '◯ สแตนด์บาย'];
    const cycle = (i: number) => {
      setBreakerSymbols((prev) => {
        const next = [...prev];
        next[i] = (next[i] + 1) % 3;
        return next;
      });
    };
    return wrapper(
      'แผงไฟปริศนาจำลอง · ตึกอุตสาหกรรม',
      'EVENT 06 · 23:00 น. · THE BLACKOUT',
      <>
        <p className="text-xs text-[#d6cec2]">
          สลับสัญลักษณ์ทั้ง 3 ช่องบนแผงจำลองให้เป็น <span className="text-[#f0c778] font-bold">⚡ ไฟฉุกเฉิน</span>{' '}
          ทั้งหมด เพื่อคืนแสงสว่างให้เส้นทางกลุ่มแผนกช่าง (ห้ามไปจับเครื่องจักรที่ทำงานเอง!)
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          {breakerSymbols.map((val, i) => (
            <button
              key={i}
              type="button"
              onClick={() => cycle(i)}
              className={`py-5 px-2 text-xs font-semibold border cursor-pointer ${
                val === 0
                  ? 'bg-[#2c2516] border-[#e6b355] text-[#fae0a8]'
                  : 'bg-[#191c22] border-[#31343e] text-[#9b968e]'
              }`}
            >
              <div className="font-mono-hud text-[10px] mb-1">BREAKER 0{i + 1}</div>
              <div>{syms[val]}</div>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (breakerSymbols.every((v) => v === 0)) {
              onResolve({ puzzleId, success: true });
            } else {
              setFeedback('ต้องตั้งค่าทั้ง 3 ช่องเป็น ⚡ ไฟฉุกเฉิน จึงจะจ่ายไฟได้');
            }
          }}
          className="w-full py-2.5 bg-[#c48235] hover:bg-[#d89342] text-sm font-semibold text-[#14110c] cursor-pointer"
        >
          สับคันโยกคืนแสงสว่างฉุกเฉิน
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 07: 3 WORKSHOP STATIONS (Construction / Welding / Machining)
  // =========================================================================
  if (
    puzzleId === 'EVENT_07_CONSTRUCTION' ||
    puzzleId === 'EVENT_07_WELDING' ||
    puzzleId === 'EVENT_07_MACHINING'
  ) {
    const config =
      puzzleId === 'EVENT_07_CONSTRUCTION'
        ? {
            title: 'โต๊ะปริศนา 1: แผนกวิชาก่อสร้าง',
            prompt: 'เลือกขั้นตอนการประกอบแบบแปลนโครงสร้างอาคารที่ถูกต้อง:',
            correct: 'A',
            opts: [
              { id: 'A', label: 'ฐานราก (Foundation) → เสาและคาน (Column & Beam) → โครงหลังคา (Roof Truss)' },
              { id: 'B', label: 'โครงหลังคา → ทาสีผนัง → วางฐานรากทีหลัง' },
            ],
          }
        : puzzleId === 'EVENT_07_WELDING'
          ? {
              title: 'โต๊ะปริศนา 2: แผนกวิชาช่างเชื่อมโลหะ (โลหการ)',
              prompt: 'จับคู่อุปกรณ์ความปลอดภัยหลักสำหรับงานเชื่อมไฟฟ้า (SMAW):',
              correct: 'B',
              opts: [
                { id: 'A', label: 'แว่นกันแดดทั่วไปและมือเปล่า' },
                { id: 'B', label: 'หน้ากากเชื่อมกรองแสง + ถุงมือหนังกันความร้อน + เสื้อคลุมเชื่อม' },
              ],
            }
          : {
              title: 'โต๊ะปริศนา 3: แผนกวิชาช่างกลโรงงาน',
              prompt: 'จับคู่ชิ้นงานเพลาทรงกระบอกกับเครื่องมือกลที่เหมาะสม:',
              correct: 'A',
              opts: [
                { id: 'A', label: 'เครื่องกลึง (Lathe Machine) — สำหรับกลึงปอกและกลึงเกลียวเพลาทรงกระบอก' },
                { id: 'B', label: 'เลื่อยฉลุไม้ — สำหรับตัดชิ้นงานเหล็กกล้าแข็ง' },
              ],
            };

    return wrapper(
      config.title,
      'EVENT 07 · 00:00 น. · กลุ่มแผนกช่าง',
      <>
        <p className="text-xs text-[#d6cec2]">{config.prompt}</p>
        <div className="space-y-2">
          {config.opts.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setWorkshopChoice(o.id)}
              className={`w-full p-3 text-left text-xs border cursor-pointer ${
                workshopChoice === o.id
                  ? 'bg-[#2d1e1a] border-[#e07a5f] text-[#fff3ec]'
                  : 'bg-[#1a1d24] border-[#2e313b] text-[#d2cabd]'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (workshopChoice === config.correct) {
              onResolve({ puzzleId, success: true });
            } else {
              setFeedback('คำตอบไม่ถูกต้อง — ลองตรวจดูหลักวิชาช่างอีกครั้ง');
            }
          }}
          className="w-full py-2.5 bg-[#c45b43] hover:bg-[#d6684f] text-sm font-semibold text-[#fff] cursor-pointer"
        >
          บันทึกงานโต๊ะปริศนา
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 09: SUPPLY LOCKERS (Rule 08 Knocking 3 Times Trap!)
  // =========================================================================
  if (puzzleId === 'EVENT_09_LOCKERS') {
    const lockers = [
      { id: 1, code: 'กล่อง #01', tag: 'ภาพกิจกรรมจิตอาสา', knocking: false },
      { id: 2, code: 'กล่อง #02', tag: '(ก๊อก... ก๊อก... ก๊อก... เสียงเคาะสามครั้งจากด้านใน!)', knocking: true },
      { id: 3, code: 'กล่อง #03', tag: 'ภาพแข่งขันทักษะวิชาชีพ', knocking: false },
      { id: 4, code: 'กล่อง #04', tag: 'ภาพแข่งขันอีสปอร์ต RoV', knocking: false },
    ];

    const handleLockerClick = (l: (typeof lockers)[number]) => {
      if (l.knocking) {
        onResolve({
          puzzleId,
          success: false,
          ruleBreakId: 8,
          ruleBreakMessage: 'ฝ่าฝืนกฎข้อ 08! คุณเปิดตู้ที่มีเสียงเคาะสามครั้ง เงามืดพุ่งผ่านช่องประตู!',
        });
        return;
      }
      setSelectedSafeLockers((prev) =>
        prev.includes(l.id) ? prev : [...prev, l.id],
      );
    };

    const allThreeSafeOpened =
      selectedSafeLockers.includes(1) &&
      selectedSafeLockers.includes(3) &&
      selectedSafeLockers.includes(4);

    return wrapper(
      'กล่องที่ไม่ควรเปิด · ตู้พัสดุอาคารพัสดุ',
      'EVENT 09 · 02:00 น. · กฎข้อ 08',
      <>
        <p className="text-xs text-[#d6cec2]">
          ใช้บัตรกิจกรรม 3 ใบจากโรงอาหารเปิดกล่องที่ปลอดภัยทั้ง 3 ใบ{' '}
          <span className="text-[#e6796c] font-semibold">
            ห้ามเปิดตู้ที่มีเสียงเคาะสามครั้งจากด้านใน!
          </span>
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          {lockers.map((l) => {
            const opened = selectedSafeLockers.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => handleLockerClick(l)}
                className={`p-3.5 text-left border cursor-pointer transition-colors ${
                  l.knocking
                    ? 'bg-[#261617] border-[#78312c] hover:border-[#c94a3f] text-[#e6b3ab]'
                    : opened
                      ? 'bg-[#1a2e24] border-[#81b29a] text-[#e3f5eb]'
                      : 'bg-[#191c23] border-[#31343e] hover:border-[#81b29a] text-[#ded6ca]'
                }`}
              >
                <div className="font-mono-hud text-xs font-bold">{l.code}</div>
                <div className="text-[11px] mt-1">{l.tag}</div>
                {opened && <div className="text-[10px] font-mono-hud text-[#9cd1b4] mt-1">✓ จับคู่บัตรสำเร็จ</div>}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!allThreeSafeOpened}
          onClick={() => onResolve({ puzzleId, success: true })}
          className={`w-full py-2.5 text-sm font-semibold ${
            allThreeSafeOpened
              ? 'bg-[#5c8f76] hover:bg-[#6ca388] text-[#0d1410] cursor-pointer'
              : 'bg-[#23262e] text-[#6d7078] cursor-not-allowed'
          }`}
        >
          {allThreeSafeOpened
            ? 'รับตรา VOLUNTEER / จิตอาสา + เบาะแสลับ 2'
            : `เปิดกล่องปลอดภัยแล้ว ${selectedSafeLockers.length}/3`}
        </button>
      </>,
    );
  }

  // =========================================================================
  // EVENT 12: FINAL RITUAL BOX AT GUARD HOUSE (Good vs Secret Ending)
  // =========================================================================
  if (puzzleId === 'EVENT_12_RITUAL') {
    const hasAllStamps = hud.stamps.length >= 4;
    const hasAllEvidence = hud.evidence.length >= 3;
    return wrapper(
      'กล่องพิธีจำลอง · พิสูจน์รุ่งเช้า (05:00 → 06:00 น.)',
      'EVENT 12 · กฎข้อ 12 · THE FALSE SUNRISE',
      <>
        <p className="text-xs text-[#d6cec2] leading-relaxed">
          ภายนอกประตูสว่างผิดธรรมชาติทั้งที่นาฬิกายังเป็น 05:00 น. — วางตราทั้ง 4 ดวงลงบนกล่องพิธีจำลอง
          เพื่อหยุดรุ่งเช้าปลอมและรอเวลา 06:00 น. พร้อมคำยืนยันจากวิทยุ SWTC-00
        </p>

        <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-hud">
          <div className="p-3 bg-[#181b22] border border-[#343741]">
            <div className="text-[#a59d93]">ตราประจำวิทยาลัย</div>
            <div className="text-lg font-bold text-[#e6c38c] mt-0.5">{hud.stamps.length} / 4 ดวง</div>
          </div>
          <div className="p-3 bg-[#181b22] border border-[#343741]">
            <div className="text-[#a59d93]">เบาะแสลับคลายคำสาป</div>
            <div className="text-lg font-bold text-[#81b29a] mt-0.5">{hud.evidence.length} / 3 ชิ้น</div>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={!hasAllStamps}
            onClick={() => onResolve({ puzzleId, success: true, curseReleased: false })}
            className={`w-full py-2.5 text-sm font-semibold ${
              hasAllStamps
                ? 'bg-[#b5813a] hover:bg-[#ca9446] text-[#14100a] cursor-pointer'
                : 'bg-[#252830] text-[#6d7078] cursor-not-allowed'
            }`}
          >
            วางตราทั้ง 4 ดวง และรอเวลา 06:00 น. (Good Ending Path)
          </button>

          {hasAllStamps && hasAllEvidence && (
            <button
              type="button"
              onClick={() => onResolve({ puzzleId, success: true, curseReleased: true })}
              className="w-full py-3 bg-[#4d876c] hover:bg-[#5ca080] text-sm font-bold text-[#0b1410] border border-[#96d4b6] cursor-pointer"
            >
              ★ วางตราทั้ง 4 + ใช้บทคลายคำสาปสมมติจากเบาะแสลับ 3 ชิ้น (Secret Ending Path)
            </button>
          )}
        </div>
      </>,
    );
  }

  return null;
};
