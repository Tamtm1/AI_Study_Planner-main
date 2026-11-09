/** Foreground reading estimate. No attention or anti-cheating claim is inferred. */
export class InteractionClock {
  sampledAt: number;
  lastInteraction: number;
  foreground: boolean;
  pendingMillis = 0;
  constructor(now: number, foreground: boolean) {
    this.sampledAt = now; this.lastInteraction = now; this.foreground = foreground;
  }
  sample(now: number, foreground: boolean, interaction = false) {
    now = Math.max(this.sampledAt, now);
    if (this.foreground) {
      const end = Math.min(now, this.lastInteraction + 90_000);
      this.pendingMillis = Math.min(35_000, this.pendingMillis + Math.max(0, end - this.sampledAt));
    }
    this.sampledAt = now; this.foreground = foreground;
    if (interaction) this.lastInteraction = now;
  }
  get active() { return this.foreground && this.sampledAt - this.lastInteraction < 90_000; }
  takeSeconds() {
    const seconds = Math.floor(this.pendingMillis / 1000);
    this.pendingMillis -= seconds * 1000;
    return seconds;
  }
}
