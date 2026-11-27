import { CHALK_CIRCLES, EVENTS, ZONES } from './data';
import {
  Aabb2D,
  EndingType,
  EvidenceId,
  GhostVariant,
  StampId,
  Vec2,
  WatcherPhase,
  ZoneDef,
} from './types';

export const SANITY_PENALTY_RULE_BREAK = 25;
export const DOUBLE_BELL_WINDOW_SECONDS = 8.0;
export const GHOST_HIDE_WINDOW_SECONDS = 10.0;
export const GHOST_SAFE_VANISH_HOLD_SECONDS = 1.4;

export const GHOST_VARIANT_LABELS: Record<GhostVariant, string> = {
  teacher: 'ผีครู (ชุดข้าราชการสีกากีเปื้อนเลือด)',
  student_white: 'ผีนักเรียนชาย (เสื้อเชิ้ตขาวเปื้อนเลือด)',
  student_shop: 'ผีนักเรียนช่าง (เสื้อช็อปสีน้ำตาลเปื้อนเลือด)',
  student_female: 'ผีนักเรียนหญิง (ชุดนักศึกษาเปื้อนเลือด)',
};

export function pickRandomGhostVariant(rng = Math.random): GhostVariant {
  const r = rng();
  if (r < 0.34) return 'teacher';
  if (r < 0.56) return 'student_white';
  if (r < 0.78) return 'student_shop';
  return 'student_female';
}

/**
 * Pure simulation step for a periodic roaming ghost encounter:
 * Player has 10 seconds upon sighting to run into any streetlamp safe light pool.
 * Once safely inside light for GHOST_SAFE_VANISH_HOLD_SECONDS, the ghost vanishes.
 * If 10s expires outside safe light, the ghost catches the player.
 */
export function evaluateGhostEncounterTick(params: {
  timeLeft: number;
  safeHold: number;
  dt: number;
  inSafeLight: boolean;
}): {
  status: 'active' | 'vanished_safe' | 'caught';
  nextTimeLeft: number;
  nextSafeHold: number;
} {
  const nextTimeLeft = Math.max(0, params.timeLeft - params.dt);
  if (params.inSafeLight) {
    const nextSafeHold = params.safeHold + params.dt;
    if (nextSafeHold >= GHOST_SAFE_VANISH_HOLD_SECONDS || nextTimeLeft <= 0) {
      return { status: 'vanished_safe', nextTimeLeft: 0, nextSafeHold };
    }
    return { status: 'active', nextTimeLeft, nextSafeHold };
  }
  if (nextTimeLeft <= 0) {
    return { status: 'caught', nextTimeLeft: 0, nextSafeHold: 0 };
  }
  return { status: 'active', nextTimeLeft, nextSafeHold: 0 };
}

/**
 * Checks whether a radio message is authentic according to Rule 11:
 * Must begin with "SWTC-00" and not directly contradict the exit rule.
 */
export function isAuthenticRadioMessage(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed.startsWith('SWTC-00')) return false;
  // Rule 11: authentic SWTC-00 transmissions never tell the player to leave before 06:00
  const contradictsExit = /ไม่ต้องรอหกโมง|ออกก่อนเวลา|ไม่ต้องรอ\s*06/i.test(trimmed);
  return !contradictsExit;
}

/**
 * Applies a rule violation (-25% sanity). Returns updated sanity and whether
 * the player must revert to the latest checkpoint (sanity <= 0).
 */
export function applyRuleBreakPenalty(currentSanity: number): {
  nextSanity: number;
  triggeredCheckpointReset: boolean;
} {
  const raw = Math.max(0, Math.round(currentSanity - SANITY_PENALTY_RULE_BREAK));
  return {
    nextSanity: raw,
    triggeredCheckpointReset: raw <= 0,
  };
}

/**
 * Resolves the Event 12 exit attempt directly matching the GDD Page 12 pseudocode:
 * - Exiting before 06:00 OR before SWTC-00 confirmation -> BAD ending
 * - At 06:00 + confirmed + 4 stamps + 3 evidences + curseReleased -> SECRET ending
 * - At 06:00 + confirmed + 4 stamps -> GOOD ending
 */
export function resolveExitAttempt(params: {
  hourNum: number;
  exitConfirmed: boolean;
  stamps: StampId[];
  evidence: EvidenceId[];
  curseReleased: boolean;
}): EndingType {
  const { hourNum, exitConfirmed, stamps, evidence, curseReleased } = params;
  const reachedSixAm = hourNum === 6;
  if (!reachedSixAm || !exitConfirmed || stamps.length < 4) {
    return 'BAD';
  }
  if (evidence.length >= 3 && curseReleased) {
    return 'SECRET';
  }
  return 'GOOD';
}

/**
 * Evaluates Double Bell survival when the 8-second countdown finishes.
 * Rule 01: Must stand inside any Chalk Star Safe Circle before timer hits 0.
 */
export function evaluateDoubleBellOutcome(params: {
  playerPos: Vec2;
  circles?: { x: number; z: number; radius: number }[];
}): { survived: boolean } {
  const circles = params.circles ?? CHALK_CIRCLES;
  return { survived: isInsideAnyChalkCircle(params.playerPos, circles) };
}

export function isInsideAnyChalkCircle(
  pos: Vec2,
  circles: { x: number; z: number; radius: number }[] = CHALK_CIRCLES,
): boolean {
  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    if (dx * dx + dz * dz <= c.radius * c.radius) {
      return true;
    }
  }
  return false;
}

export function findNearestChalkCircle(
  pos: Vec2,
  circles = CHALK_CIRCLES,
): { circle: (typeof CHALK_CIRCLES)[number]; distance: number } {
  let best = circles[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < circles.length; i++) {
    const c = circles[i];
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = c;
    }
  }
  return { circle: best, distance: Math.sqrt(bestDistSq) };
}

/**
 * Maps game hour (18..23, 0..6) to The Watcher's GDD Page 11 AI phase.
 */
export function getWatcherPhaseForHour(hourNum: number, eventId: number): WatcherPhase {
  if (eventId === 11 || hourNum === 4 || hourNum === 5) return 'CHASE';
  if (hourNum === 3) return 'STALKING';
  if (hourNum >= 0 && hourNum < 3) return 'PATROL_VIOLATION';
  if (hourNum >= 21 && hourNum <= 23) return 'CORNER_PEEK';
  return 'DISTANT_SIGHTING';
}

/**
 * Determines which SWTC campus zone the player is currently closest to.
 */
export function detectCurrentZone(pos: Vec2): ZoneDef {
  let best = ZONES[0];
  let bestScore = Infinity;
  for (let i = 0; i < ZONES.length; i++) {
    const z = ZONES[i];
    const dx = pos.x - z.center.x;
    const dz = pos.z - z.center.z;
    const dist = Math.hypot(dx, dz) - z.radius * 0.4;
    if (dist < bestScore) {
      bestScore = dist;
      best = z;
    }
  }
  return best;
}

/**
 * Circle-vs-AABB 2D collision resolution for smooth sliding along campus buildings & fences.
 */
export function resolvePlayerCollisions(
  pos: Vec2,
  playerRadius: number,
  colliders: Aabb2D[],
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
): Vec2 {
  let x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, pos.x));
  let z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, pos.z));

  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    const closestX = Math.max(b.minX, Math.min(x, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < playerRadius * playerRadius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = playerRadius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        // Center is inside box; push out along shortest axis
        const penLeft = Math.abs(x - b.minX);
        const penRight = Math.abs(b.maxX - x);
        const penTop = Math.abs(z - b.minZ);
        const penBottom = Math.abs(b.maxZ - z);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) x = b.minX - playerRadius;
        else if (minPen === penRight) x = b.maxX + playerRadius;
        else if (minPen === penTop) z = b.minZ - playerRadius;
        else z = b.maxZ + playerRadius;
      }
    }
  }

  return { x, z };
}

/**
 * Checks whether Event 05 computer terminal selection matches the player's current clock (22:00).
 */
export function isValidTerminalClock(selectedClock: string, playerClock: string): boolean {
  return selectedClock.trim() === playerClock.trim();
}

/**
 * Computes unlocked rule IDs up through the current event.
 */
export function getUnlockedRuleIdsForEvent(eventId: number): number[] {
  const base = [1, 11, 12];
  const set = new Set<number>(base);
  for (const ev of EVENTS) {
    if (ev.id <= eventId) {
      set.add(ev.ruleId);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

/**
 * Computes clockwise on-screen compass arrow angle (in degrees, [-180, 180])
 * pointing from the player's position & facing yaw toward the active Event target.
 * Player facing convention (matching Three.js camera & minimap):
 *   forward = (-sin(yaw), -cos(yaw)), right = (cos(yaw), -sin(yaw)).
 * Result: 0° = straight ahead (up), +90° = right, -90° = left, ±180° = behind.
 */
export function computeObjectiveBearing(
  playerPos: Vec2,
  playerYaw: number,
  targetPos: Vec2,
): {
  angleDeg: number;
  distance: number;
  directionLabelTh: string;
  isAhead: boolean;
} {
  const dx = targetPos.x - playerPos.x;
  const dz = targetPos.z - playerPos.z;
  const distance = Math.round(Math.hypot(dx, dz));
  if (distance < 0.01) {
    return {
      angleDeg: 0,
      distance: 0,
      directionLabelTh: 'ถึงจุดหมายแล้ว',
      isAhead: true,
    };
  }
  const forwardDot = dx * -Math.sin(playerYaw) + dz * -Math.cos(playerYaw);
  const rightDot = dx * Math.cos(playerYaw) + dz * -Math.sin(playerYaw);
  const angleDeg = (Math.atan2(rightDot, forwardDot) * 180) / Math.PI;
  const absDeg = Math.abs(angleDeg);
  const isAhead = absDeg <= 22;

  let directionLabelTh = 'ด้านหลัง';
  if (isAhead) {
    directionLabelTh = 'ตรงไปข้างหน้า';
  } else if (angleDeg > 22 && angleDeg < 135) {
    directionLabelTh = 'ทางขวา';
  } else if (angleDeg < -22 && angleDeg > -135) {
    directionLabelTh = 'ทางซ้าย';
  }

  return {
    angleDeg,
    distance,
    directionLabelTh,
    isAhead,
  };
}

