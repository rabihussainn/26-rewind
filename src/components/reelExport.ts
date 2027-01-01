import {
  Output,
  BufferTarget,
  Mp4OutputFormat,
  CanvasSource,
  AudioBufferSource,
  canEncodeAudio,
  canEncodeVideo,
} from "mediabunny";
export async function exportFilm(
  canvas: HTMLCanvasElement,
  count: number,
  song: File | null,
  frame: (i: number) => Promise<void>,
) {
  const dimensions = { width: canvas.width, height: canvas.height };
  const supported =
    (await canEncodeVideo("avc", dimensions)) &&
    (!song || (await canEncodeAudio("aac",{sampleRate:48000,numberOfChannels:2})));
  if (!supported) return recordMP4(canvas, count, song, frame);
  const target = new BufferTarget();
  const output = new Output({
    target,
    format: new Mp4OutputFormat({fastStart:"in-memory"}),
  });
  const source = new CanvasSource(canvas, {
    codec: "avc",
    bitrate: 7_000_000,
    keyFrameInterval: 1,
  });
  output.addVideoTrack(source, { frameRate: 30 });
  const audio = song
    ? new AudioBufferSource({ codec: "aac", bitrate: 160000 })
    : null;
  if (audio) output.addAudioTrack(audio);
  await output.start();
  try {
    async function addAudio() {
      if (!audio || !song) return;
      const ac = new OfflineAudioContext(
        2,
        Math.round((count / 30) * 48000),
        48000,
      );
      const src = ac.createBufferSource();
      src.buffer = await ac.decodeAudioData(await song.arrayBuffer());
      src.loop = true;
      src.connect(ac.destination);
      src.start();
      await audio.add(await ac.startRendering());
      audio.close();
    }
    async function addVideo() {
      for (let i = 0; i < count; i++) {
        await frame(i);
        await source.add(i / 30, 1 / 30);
      }
      source.close();
    }
    // Let the muxer interleave packets without waiting on an idle track.
    await Promise.all([addAudio(), addVideo()]);
    await output.finalize();
    return new Blob([target.buffer!], { type: "video/mp4" });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
}

// Some phones expose H.264/AAC through MediaRecorder but not WebCodecs.
async function recordMP4(
  canvas: HTMLCanvasElement,
  count: number,
  song: File | null,
  frame: (i: number) => Promise<void>,
) {
  const mimeType = typeof MediaRecorder !== "undefined" && [
    song ? "video/mp4;codecs=avc1.42E028,mp4a.40.2" : "video/mp4;codecs=avc1.42E028",
    "video/mp4",
  ].find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType || !canvas.captureStream) {
    throw new Error("MP4 recording is unavailable here. Open this site over HTTPS in Chrome or Safari and try again.");
  }
  await frame(0);
  const stream = canvas.captureStream(30);
  let context: AudioContext | undefined;
  let recorder: MediaRecorder | undefined;
  try {
    let music: AudioBufferSourceNode | undefined;
    if (song) {
      context = new AudioContext();
      await context.resume();
      music = context.createBufferSource();
      music.buffer = await context.decodeAudioData(await song.arrayBuffer());
      music.loop = true;
      const audio = context.createMediaStreamDestination();
      music.connect(audio);
      stream.addTrack(audio.stream.getAudioTracks()[0]);
    }
    const chunks: Blob[] = [];
    recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 7000000 });
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    let failed = false;
    recorder.onerror = () => { failed = true; };
    const stopped = new Promise<void>(resolve => { recorder!.onstop = () => resolve(); });
    recorder.start();
    music?.start();
    const start = performance.now();
    // Stay in sync with the audio clock when decoding a frame takes over 33ms.
    for (let i = 0; i < count;) {
      if (failed || document.hidden) throw Error("Keep the Reel tab open while saving.");
      await frame(i);
      const delay = start + (i + 1) * 1000 / 30 - performance.now();
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
      i = Math.max(i + 1, Math.floor((performance.now() - start) * 30 / 1000));
    }
    recorder.stop();
    await stopped;
    if (failed || !chunks.length) throw Error("The browser could not finish recording the MP4.");
    return new Blob(chunks, { type: "video/mp4" });
  } finally {
    if (recorder?.state === "recording") recorder.stop();
    stream.getTracks().forEach(track => track.stop());
    await context?.close();
  }
}
