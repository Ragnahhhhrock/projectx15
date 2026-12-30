// The single on-screen menu. Every panel is hidden on load; the menu (or its key) shows one at a time or together.
// The button itself fades out in flight until the mouse moves or the screen is touched.
export type PanelId = 'speed' | 'data' | 'controls' | 'logbook';

const IDLE_MS = 2500;

export class Menu {
  private shown = new Set<PanelId>(['speed']);
  private btn = document.getElementById('menuBtn') as HTMLButtonElement;
  private el = document.getElementById('menu')!;
  private idle = 0;
  /** The flight guide has its own on/off state; the menu only drives it. */
  onGuide: () => void = () => {};
  onPanel: (id: PanelId, on: boolean) => void = () => {};

  constructor() {
    this.btn.addEventListener('click', (e) => {
      this.setOpen(!this.open);
      if (e.detail) this.btn.blur(); // mouse or touch: keep flight keys going to the sim
    });
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      if (b.dataset.panel === 'guide') this.onGuide();
      else this.toggle(b.dataset.panel as PanelId);
      if (e.detail) b.blur();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      this.setOpen(!this.open);
      this.wake();
    });
    document.addEventListener('pointerdown', (e) => {
      if (this.open && !(e.target as HTMLElement).closest('#menu, #menuBtn')) this.setOpen(false);
    });
    for (const ev of ['pointermove', 'pointerdown'] as const) window.addEventListener(ev, () => this.wake());
    this.sync();
    this.wake();
  }

  get open(): boolean { return !this.el.hidden; }

  has(id: PanelId): boolean { return this.shown.has(id); }

  toggle(id: PanelId): void {
    const on = !this.shown.has(id);
    if (on) this.shown.add(id);
    else this.shown.delete(id);
    this.sync();
    this.onPanel(id, on);
  }

  setGuide(on: boolean): void { this.press('guide', on); }

  setOpen(open: boolean): void {
    this.el.hidden = !open;
    this.btn.setAttribute('aria-expanded', String(open));
  }

  private press(id: string, on: boolean): void {
    this.el.querySelector(`[data-panel="${id}"]`)?.setAttribute('aria-pressed', String(on));
  }

  private sync(): void {
    for (const id of ['speed', 'data', 'controls', 'logbook'] as const) {
      document.body.classList.toggle(`show-${id}`, this.shown.has(id));
      this.press(id, this.shown.has(id));
    }
  }

  private wake(): void {
    document.body.classList.remove('idle');
    clearTimeout(this.idle);
    this.idle = window.setTimeout(() => document.body.classList.add('idle'), IDLE_MS);
  }
}
