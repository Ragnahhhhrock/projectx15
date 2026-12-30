// The one line of text shown over a clean flight view. Empty unless the pilot must act or the sim is
// not running normally; everything else lives in panels that stay hidden until asked for.
import type { Telemetry } from '../physics/sim';
import { GEAR_AGL_FT } from './coach';
import { warnings } from './warnings';

const FT = 3.28084;
/** Remind the pilot to drop the ventral fin below this height, ft */
const VENTRAL_AGL_FT = 10_000;

export interface PromptState {
  paused: boolean;
  timescale: number;
  /** The flight guide is open and already says what to do next */
  guided: boolean;
  /** Replayable highlights of a finished flight */
  highlights: number;
}

export interface Prompt {
  text: string;
  warn: boolean;
}

export function promptFor(t: Telemetry, s: PromptState): Prompt {
  const say = (text: string, warn = false): Prompt => ({ text, warn });
  if (t.crashed || t.landed) {
    const what = t.crashed ? (t.crashReason ?? (t.brokeUp ? 'Airframe failure' : 'Crashed')) : '';
    return say([what, s.highlights ? 'Y · Replay highlights' : ''].filter(Boolean).join('   '));
  }
  if (s.paused) return say('Paused · P to resume');

  const w = warnings(t);
  if (w.terrain) return say('Sink rate · Pull up', true);
  if (w.gearUnsafe) return say('Gear up · Press L', true);
  if (w.gHigh) return say('Over g · Ease off', true);
  if (w.qHigh) return say('Overspeed · Raise the nose', true);

  if (!s.guided && !t.touchdown) {
    if (t.attached) return say('Space · Release');
    if (t.engine === 'off' && t.mainProp > 0 && t.t < 60) return say('I · Ignite');
    const agl = t.agl * FT;
    const gliding = t.engine !== 'running' && t.engine !== 'igniting' && t.verticalSpeed < 0;
    if (gliding && t.ventralAttached && agl < VENTRAL_AGL_FT) return say('K · Drop ventral fin');
    if (gliding && !t.gearDown && agl < GEAR_AGL_FT) return say('L · Landing gear');
  }
  return say(s.timescale === 1 ? '' : `${s.timescale}× time`);
}
