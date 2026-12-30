// Clean view: the prompt line is empty unless the pilot must act.
import { describe, expect, it } from 'vitest';
import { Sim, type Telemetry } from '../src/physics/sim';
import { promptFor } from '../src/ui/prompt';

const idle = { paused: false, timescale: 1, guided: false, highlights: 0 };
const base = new Sim().telemetry();
const t = (o: Partial<Telemetry>): Telemetry => ({ ...base, attached: false, engine: 'burnout', agl: 30_000, verticalSpeed: 0, ...o });

describe('prompt line', () => {
  it('asks for release, then ignition, then goes quiet under power', () => {
    expect(promptFor(base, idle).text).toBe('Space · Release');
    expect(promptFor(t({ engine: 'off' }), idle).text).toBe('I · Ignite');
    expect(promptFor(t({ engine: 'running' }), idle).text).toBe('');
  });
  it('leaves next steps to the flight guide when it is open', () => {
    expect(promptFor(base, { ...idle, guided: true }).text).toBe('');
  });
  it('asks for the ventral fin and gear on the way down', () => {
    expect(promptFor(t({ agl: 2500, verticalSpeed: -40, ventralAttached: true }), idle).text).toContain('ventral');
    expect(promptFor(t({ agl: 450, verticalSpeed: -20, ventralAttached: false, gearDown: false, speed: 250 }), idle).text).toContain('gear');
  });
  it('shows limit warnings even with the guide open', () => {
    expect(promptFor(t({ nz: 8 }), { ...idle, guided: true })).toEqual({ text: 'Over g · Ease off', warn: true });
  });
  it('says so when paused', () => {
    expect(promptFor(t({}), { ...idle, paused: true }).text).toContain('Paused');
  });
});
