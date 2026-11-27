import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRuleBreakPenalty,
  computeObjectiveBearing,
  detectCurrentZone,
  evaluateDoubleBellOutcome,
  evaluateGhostEncounterTick,
  GHOST_HIDE_WINDOW_SECONDS,
  GHOST_VARIANT_LABELS,
  getUnlockedRuleIdsForEvent,
  getWatcherPhaseForHour,
  isAuthenticRadioMessage,
  isValidTerminalClock,
  pickRandomGhostVariant,
  resolveExitAttempt,
  resolvePlayerCollisions,
} from './rules';
import { CHALK_CIRCLES, CAMPUS_BOUNDS } from './data';

test('Rule 11: authentic radio messages require SWTC-00 prefix and must not contradict rules', () => {
  assert.equal(isAuthenticRadioMessage('SWTC-00 รอให้ถึงหกโมง แล้วฟังคำยืนยันจากผม'), true);
  assert.equal(isAuthenticRadioMessage('ออกมาได้แล้ว ทุกอย่างจบแล้ว'), false);
  assert.equal(isAuthenticRadioMessage('SWTC-00 ออกก่อนเวลาได้เลย ไม่ต้องรอหกโมง'), false);
});

test('Sanity penalty deducts 25% per rule break and triggers checkpoint reset at 0%', () => {
  assert.deepEqual(applyRuleBreakPenalty(100), { nextSanity: 75, triggeredCheckpointReset: false });
  assert.deepEqual(applyRuleBreakPenalty(50), { nextSanity: 25, triggeredCheckpointReset: false });
  assert.deepEqual(applyRuleBreakPenalty(25), { nextSanity: 0, triggeredCheckpointReset: true });
  assert.deepEqual(applyRuleBreakPenalty(10), { nextSanity: 0, triggeredCheckpointReset: true });
});

test('Rule 01: Double Bell survival succeeds inside any Chalk Star circle and fails outside', () => {
  const guardCircle = CHALK_CIRCLES[0];
  assert.equal(
    evaluateDoubleBellOutcome({ playerPos: { x: guardCircle.x + 0.5, z: guardCircle.z - 0.4 } }).survived,
    true,
  );
  assert.equal(
    evaluateDoubleBellOutcome({ playerPos: { x: 42, z: 42 } }).survived,
    false,
  );
});

test('Rule 12: Event 12 ending matrix matches GDD pseudocode (BAD / GOOD / SECRET)', () => {
  // Leaving before 06:00 -> BAD
  assert.equal(
    resolveExitAttempt({
      hourNum: 5,
      exitConfirmed: false,
      stamps: ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'],
      evidence: ['NOTEBOOK', 'PHOTO', 'VIDEO'],
      curseReleased: true,
    }),
    'BAD',
  );

  // Leaving at 06:00 without radio confirmation -> BAD
  assert.equal(
    resolveExitAttempt({
      hourNum: 6,
      exitConfirmed: false,
      stamps: ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'],
      evidence: [],
      curseReleased: false,
    }),
    'BAD',
  );

  // 06:00 + confirmed + 4 stamps (without curse release) -> GOOD
  assert.equal(
    resolveExitAttempt({
      hourNum: 6,
      exitConfirmed: true,
      stamps: ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'],
      evidence: ['NOTEBOOK'],
      curseReleased: false,
    }),
    'GOOD',
  );

  // 06:00 + confirmed + 4 stamps + 3 evidences + curseReleased -> SECRET
  assert.equal(
    resolveExitAttempt({
      hourNum: 6,
      exitConfirmed: true,
      stamps: ['DISCIPLINE', 'INNOVATION', 'SKILL', 'VOLUNTEER'],
      evidence: ['NOTEBOOK', 'PHOTO', 'VIDEO'],
      curseReleased: true,
    }),
    'SECRET',
  );
});

test('Watcher AI phase progresses across the night per GDD Page 11', () => {
  assert.equal(getWatcherPhaseForHour(18, 1), 'DISTANT_SIGHTING');
  assert.equal(getWatcherPhaseForHour(21, 4), 'CORNER_PEEK');
  assert.equal(getWatcherPhaseForHour(0, 7), 'PATROL_VIOLATION');
  assert.equal(getWatcherPhaseForHour(3, 10), 'STALKING');
  assert.equal(getWatcherPhaseForHour(4, 11), 'CHASE');
});

test('Rule 05: Terminal clock matches player watch time', () => {
  assert.equal(isValidTerminalClock('22:00', '22:00'), true);
  assert.equal(isValidTerminalClock('03:00', '22:00'), false);
  assert.equal(isValidTerminalClock('06:00', '22:00'), false);
});

test('Collision resolution slides player smoothly outside building AABBs and within 168-rai campus bounds', () => {
  const colliders = [{ id: 'test-bldg', minX: -5, maxX: 5, minZ: -5, maxZ: 5 }];
  const resolved = resolvePlayerCollisions({ x: 4.8, z: 0 }, 0.6, colliders, CAMPUS_BOUNDS);
  assert.ok(resolved.x >= 5.59, `Expected x >= 5.59, got ${resolved.x}`);

  const clamped = resolvePlayerCollisions({ x: 900, z: -900 }, 0.6, [], CAMPUS_BOUNDS);
  assert.ok(clamped.x <= CAMPUS_BOUNDS.maxX - 0.6);
  assert.ok(clamped.z >= CAMPUS_BOUNDS.minZ + 0.6);

  // Verify realistic 168-rai scale (~460m x 510m playable enclosure >= 230,000 sq.m.)
  const width = CAMPUS_BOUNDS.maxX - CAMPUS_BOUNDS.minX;
  const length = CAMPUS_BOUNDS.maxZ - CAMPUS_BOUNDS.minZ;
  assert.ok(width * length >= 230000, `Expected realistic 168-rai campus area, got ${width * length}`);
  assert.ok(CHALK_CIRCLES.length >= 16, 'Expected sufficient chalk star safe circles across 168 rai');
});

test('Zone detection and rule unlocking track player location and event progress across 168 rai', () => {
  assert.equal(detectCurrentZone({ x: 90, z: 210 }).id, 'ZONE_01_GATE');
  assert.equal(detectCurrentZone({ x: 162, z: 124 }).id, 'ZONE_06_FIELD');
  const rulesAtEv1 = getUnlockedRuleIdsForEvent(1);
  assert.ok(rulesAtEv1.includes(1) && rulesAtEv1.includes(11) && rulesAtEv1.includes(12));
  const rulesAtEv12 = getUnlockedRuleIdsForEvent(12);
  assert.equal(rulesAtEv12.length, 12);
});

test('Roaming Ghost Encounter: hiding under streetlamp light within 10s vanishes ghost; staying out catches player', () => {
  assert.equal(GHOST_HIDE_WINDOW_SECONDS, 10.0);
  assert.equal(Object.keys(GHOST_VARIANT_LABELS).length, 4);
  assert.equal(pickRandomGhostVariant(() => 0.1), 'teacher');
  assert.equal(pickRandomGhostVariant(() => 0.45), 'student_white');
  assert.equal(pickRandomGhostVariant(() => 0.65), 'student_shop');
  assert.equal(pickRandomGhostVariant(() => 0.9), 'student_female');

  // Entering safe light with time remaining -> holds briefly then safely vanishes
  const step1 = evaluateGhostEncounterTick({ timeLeft: 6.0, safeHold: 0, dt: 0.8, inSafeLight: true });
  assert.equal(step1.status, 'active');
  const step2 = evaluateGhostEncounterTick({
    timeLeft: step1.nextTimeLeft,
    safeHold: step1.nextSafeHold,
    dt: 0.8,
    inSafeLight: true,
  });
  assert.equal(step2.status, 'vanished_safe');

  // Staying outside light until 10s runs out -> caught!
  const caught = evaluateGhostEncounterTick({ timeLeft: 0.4, safeHold: 0, dt: 0.5, inSafeLight: false });
  assert.equal(caught.status, 'caught');
});

test('On-screen Event Directional Arrow computes exact clockwise bearing & Thai direction labels', () => {
  const origin = { x: 0, z: 0 };
  // Facing North (-Z, yaw = 0)
  const ahead = computeObjectiveBearing(origin, 0, { x: 0, z: -20 });
  assert.ok(Math.abs(ahead.angleDeg) < 0.01);
  assert.equal(ahead.distance, 20);
  assert.equal(ahead.isAhead, true);
  assert.equal(ahead.directionLabelTh, 'ตรงไปข้างหน้า');

  const right = computeObjectiveBearing(origin, 0, { x: 15, z: 0 });
  assert.ok(Math.abs(right.angleDeg - 90) < 0.01);
  assert.equal(right.directionLabelTh, 'ทางขวา');

  const left = computeObjectiveBearing(origin, 0, { x: -15, z: 0 });
  assert.ok(Math.abs(left.angleDeg + 90) < 0.01);
  assert.equal(left.directionLabelTh, 'ทางซ้าย');

  const behind = computeObjectiveBearing(origin, 0, { x: 0, z: 12 });
  assert.ok(Math.abs(Math.abs(behind.angleDeg) - 180) < 0.01);
  assert.equal(behind.directionLabelTh, 'ด้านหลัง');

  // Facing West (-X, yaw = +PI/2): target to the North (-Z) is now on the player's RIGHT (+90°)
  const turnedRight = computeObjectiveBearing(origin, Math.PI / 2, { x: 0, z: -10 });
  assert.ok(Math.abs(turnedRight.angleDeg - 90) < 0.01);
  assert.equal(turnedRight.directionLabelTh, 'ทางขวา');
});

