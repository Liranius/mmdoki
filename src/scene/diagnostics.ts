type Channel = 'camera' | 'joint';

function round(value: number) {
  return Math.round(value * 10) / 10;
}

export function mebibytes(bytes?: number) {
  return bytes !== undefined && Number.isFinite(bytes) && bytes >= 0
    ? round(bytes / 1048576)
    : null;
}

// Store a fixed number of intervals, never references to scenes or DOM events.
class Samples {
  private values: number[] = [];
  private cursor = 0;
  private sum = 0;

  add(ms: number) {
    this.sum += ms - (this.values[this.cursor] ?? 0);
    this.values[this.cursor] = ms;
    this.cursor = (this.cursor + 1) % 600;
  }

  get fps() {
    return this.sum > 0 ? round((1000 * this.values.length) / this.sum) : null;
  }

  summary() {
    const count = this.values.length;
    const sorted = this.values.slice().sort((a, b) => a - b);
    return {
      count,
      p95Ms: count ? round(sorted[Math.ceil(count * 0.95) - 1]!) : null,
      maxMs: count ? round(sorted[count - 1]!) : null,
    };
  }
}

function timings() {
  const frames = new Samples();
  const inputs = { camera: new Samples(), joint: new Samples() };
  const pending: Partial<Record<Channel, number>> = {};
  let last: number | undefined;

  return {
    frames,
    input(channel: Channel, timestamp: number) {
      // Several pointer moves may be coalesced into a single scene update.
      pending[channel] = timestamp;
    },
    interrupt() {
      last = undefined;
      pending.camera = pending.joint = undefined;
    },
    render(now: number) {
      if (last !== undefined && now > last) frames.add(now - last);
      last = now;
      for (const channel of ['camera', 'joint'] as const) {
        const start = pending[channel];
        if (start === undefined) continue;
        if (start > 0 && start <= now) inputs[channel].add(now - start);
        pending[channel] = undefined;
      }
    },
    summary() {
      return {
        fps: frames.fps,
        frames: frames.summary(),
        camera: inputs.camera.summary(),
        joint: inputs.joint.summary(),
      };
    },
  };
}

export function createDiagnostics<T>(readScene: () => T) {
  type Entry = { firstFrameMs: number | null; scene: T };
  const history: Entry[] = [];
  let current: ReturnType<typeof timings> | undefined;
  let firstFrame = false;
  let started: number | undefined;

  function beginScene(importStart?: number) {
    current = timings();
    firstFrame = true;
    started = importStart;
  }

  return {
    get running() {
      return !!current;
    },
    get fps() {
      return current?.frames.fps ?? null;
    },
    start() {
      history.length = 0;
      beginScene();
    },
    clear() {
      current = undefined;
      history.length = 0;
    },
    changed(importStart?: number) {
      if (current) beginScene(importStart);
    },
    interrupt(this: void) {
      current?.interrupt();
      started = undefined;
    },
    input(channel: Channel, timestamp: number) {
      current?.input(channel, timestamp);
    },
    render(now: number) {
      if (!current) return;
      current.render(now);
      if (!firstFrame) return;
      firstFrame = false;
      if (history.length === 20) history.shift();
      history.push({
        firstFrameMs: started === undefined ? null : round(now - started),
        scene: readScene(),
      });
    },
    report() {
      if (!current) return;
      return { ...current.summary(), scene: readScene(), history: history.slice() };
    },
  };
}
