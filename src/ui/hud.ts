// Text flight data (hidden until asked for) and the one-line prompt.
import type { Telemetry } from '../physics/sim';
import type { Prompt } from './prompt';

const FT = 3.28084;
const KT = 1.94384;
const PSF = 1 / 47.8803;
const deg = (r: number) => (r * 180) / Math.PI;
const fmt = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

const FLASH_MS = 1500;

export class Hud {
  private el: HTMLElement;
  private status: HTMLElement;
  private flashText = '';
  private flashUntil = 0;

  constructor(el: HTMLElement, status: HTMLElement) {
    this.el = el;
    this.status = status;
  }

  update(t: Telemetry): void {
    const rows: [string, string][] = [
      ['MACH', fmt(t.mach, 2)],
      ['ALT', `${fmt(t.altitude * FT)} ft`],
      ['AGL', `${fmt(t.agl * FT)} ft`],
      ['TAS', `${fmt(t.speed * KT)} kt`],
      ['V/S', `${fmt(t.verticalSpeed * FT * 60)} fpm`],
      ['α / β', `${fmt(deg(t.alpha), 1)}° / ${fmt(deg(t.beta), 1)}°`],
      ['PITCH', `${fmt(deg(t.theta), 1)}°`],
      ['BANK', `${fmt(deg(t.phi), 1)}°`],
      ['Nz', `${fmt(t.nz, 1)} g`],
      ['q', `${fmt(t.qbar * PSF)} psf`],
      ['ENGINE', `${t.engine.toUpperCase()} ${fmt(t.throttle * 100)}%`],
      ['THRUST', `${fmt(t.thrust * 0.224809)} lbf`],
      ['PROP', `${fmt((t.mainProp / 8750) * 100)}%`],
      ['RCS', `${t.rcsOn ? 'ON' : 'OFF'} ${fmt((t.rcsProp / 50) * 100)}%`],
      ['SAS', t.sasOn ? 'ON' : 'OFF'],
      ['GEAR / FIN', `${t.gearDown ? 'DOWN' : 'UP'} / ${t.ventralAttached ? 'ON' : 'GONE'}`],
      ['T+', `${fmt(t.t, 1)} s`],
      ['MAX', `M${fmt(t.max.mach, 2)} · ${fmt(t.max.altitude * FT)} ft · ${fmt(t.max.nz, 1)} g`],
    ];
    this.el.innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  }

  /** Confirm a key press that has no other visible effect. */
  flash(text: string, now: number, ms = FLASH_MS): void {
    this.flashText = text;
    this.flashUntil = now + ms;
  }

  /** Show the prompt, or nothing. Warnings win over a key-press confirmation. */
  prompt(p: Prompt | null, now: number): void {
    const flash = !p?.warn && now < this.flashUntil ? this.flashText : '';
    const text = p ? flash || p.text : '';
    if (this.status.textContent !== text) this.status.textContent = text;
    this.status.classList.toggle('warn', !!p?.warn);
  }
}
