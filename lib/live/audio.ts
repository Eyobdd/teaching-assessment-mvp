/** Browser audio plumbing for Gemini Live: 16kHz PCM mic capture and 24kHz PCM playback. */

const MIC_WORKLET = `
class MicCapture extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0]?.[0];
    if (channel) this.port.postMessage(channel.slice(0));
    return true;
  }
}
registerProcessor("mic-capture", MicCapture);
`;

export function floatTo16BitPcmBase64(samples: Float32Array): string {
  const buf = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function base64ToFloat32(b64: string): Float32Array {
  const binary = atob(b64);
  const view = new DataView(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) view.setUint8(i, binary.charCodeAt(i));
  const out = new Float32Array(binary.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}

export interface MicCapture {
  stop: () => void;
  setMuted: (muted: boolean) => void;
}

export async function startMicCapture(
  onChunk: (base64Pcm: string) => void,
  onLevel?: (level: number) => void,
): Promise<MicCapture> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const ctx = new AudioContext({ sampleRate: 16000 });
  const workletUrl = URL.createObjectURL(
    new Blob([MIC_WORKLET], { type: "application/javascript" }),
  );
  await ctx.audioWorklet.addModule(workletUrl);
  URL.revokeObjectURL(workletUrl);

  const source = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, "mic-capture");
  let muted = false;
  node.port.onmessage = (e: MessageEvent<Float32Array>) => {
    if (muted) {
      onLevel?.(0);
      return;
    }
    onChunk(floatTo16BitPcmBase64(e.data));
    let sum = 0;
    for (const sample of e.data) sum += sample * sample;
    onLevel?.(Math.min(1, Math.sqrt(sum / e.data.length) * 5));
  };
  source.connect(node);

  return {
    setMuted: (m) => {
      muted = m;
    },
    stop: () => {
      node.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    },
  };
}

/** Queues 24kHz PCM chunks for gapless playback and reports speaking state. */
export class PcmPlayer {
  private ctx: AudioContext | null = null;
  private nextStart = 0;
  private activeSources = new Set<AudioBufferSourceNode>();

  constructor(private onSpeakingChange: (speaking: boolean) => void) {}

  /**
   * Must run directly from the Start button click. Creating/resuming the
   * context after Gemini replies can be blocked by browser autoplay policy.
   */
  async prepare() {
    this.ctx ??= new AudioContext({ sampleRate: 24000 });
    await this.ctx.resume();
  }

  enqueue(base64Pcm: string) {
    this.ctx ??= new AudioContext({ sampleRate: 24000 });
    if (this.ctx.state === "suspended") void this.ctx.resume();
    const samples = base64ToFloat32(base64Pcm);
    const buffer = this.ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(new Float32Array(samples), 0);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    const startAt = Math.max(this.ctx.currentTime, this.nextStart);
    source.start(startAt);
    this.nextStart = startAt + buffer.duration;

    if (this.activeSources.size === 0) this.onSpeakingChange(true);
    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) this.onSpeakingChange(false);
    };
  }

  isPlaying() {
    return this.activeSources.size > 0;
  }

  /** Stop playback immediately (barge-in). */
  flush() {
    for (const s of this.activeSources) {
      s.onended = null;
      s.stop();
    }
    this.activeSources.clear();
    this.nextStart = 0;
    this.onSpeakingChange(false);
  }

  close() {
    this.flush();
    void this.ctx?.close();
    this.ctx = null;
  }
}
