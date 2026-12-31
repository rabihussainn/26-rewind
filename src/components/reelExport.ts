import {
  Output,
  BufferTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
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
  const mp4 =
    (await canEncodeVideo("avc", dimensions)) &&
    (!song || (await canEncodeAudio("aac")));
  const codec = mp4
    ? "avc"
    : (await canEncodeVideo("vp9", dimensions))
      ? "vp9"
      : "vp8";
  const target = new BufferTarget();
  const output = new Output({
    target,
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
  });
  const source = new CanvasSource(canvas, {
    codec,
    bitrate: 7_000_000,
    keyFrameInterval: 1,
  });
  output.addVideoTrack(source, { frameRate: 30 });
  const audio = song
    ? new AudioBufferSource({ codec: mp4 ? "aac" : "opus", bitrate: 160000 })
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
    return {
      blob: new Blob([target.buffer!], {
        type: mp4 ? "video/mp4" : "video/webm",
      }),
      ext: mp4 ? "mp4" : "webm",
    };
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
}
