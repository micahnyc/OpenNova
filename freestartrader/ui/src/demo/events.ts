// The little of node:events that GameClock uses, for the online demo.
type Listener = (...args: any[]) => void;

export class EventEmitter<_Events = unknown> {
  private readonly listeners = new Map<string, Listener[]>();

  on(event: string, listener: Listener): this {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
    return this;
  }

  emit(event: string, ...args: unknown[]): boolean {
    for (const listener of this.listeners.get(event) ?? []) listener(...args);
    return true;
  }
}
