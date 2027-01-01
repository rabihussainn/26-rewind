import CameraRoll from './CameraRoll'
import { useEffect, useRef, useState } from "react";
import { anchorDownload, needsTapToSave } from "../saveFile";
import { create } from "zustand";
import { useText } from "../store";

const periods = [
  "jan feb",
  "mar apr",
  "may jun",
  "jul aug",
  "sep oct",
  "nov dec",
];
const colors = [
  "#f0322b",
  "#ff6fae",
  "#2450e6",
  "#ffc400",
  "#00945e",
  "#7b2ff7",
];
const W = 1080,
  H = 1920;
const ROLL = 12,
  ROLL_FRAMES = ROLL * 30;
const PER_PHOTO = 0.3; // seconds
import { useRecap } from "../store";
import "./reel.css";
const labels = [
  "A story about",
  "Starring",
  "Featuring",
  "Filmed In",
  "With",
  "Special Appearances By",
  "Soundtrack by",
  "Special Thanks",
  "And Finally",
];
const defaults = [
  ["existential crisis in 20's"],
  ["Me", "My friends", "Indecisiveness"],
  ["Breakdowns", "Good days", "Slow days"],
  ["Lahore", "Murree", "Karachi"],
  ["Late Nights", "Overworking", "Birthdays"],
  ["Impromptu trips", "Last-minute decisions"],
  ["Tame Impala", "Billie Eilish"],
  ["Instagram Reels", "Johny and Jugnu"],
  ["Thank you for being part", "Of my year"],
];
const fresh = () => ({
  photos: periods.map(() => [] as HTMLImageElement[]),
  active: 0,
  starts: {} as Record<string, number>,
  clips: [] as HTMLVideoElement[],
  credits: [...defaults],
  title: "The last chapter",
  end: false,
  flash: true,
  song: null as File | null,
  busy: "",
  error: "",
  progress: 0,
});
type State = ReturnType<typeof fresh>;
let epoch = 0;
function release(v: HTMLVideoElement) {
  v.pause();
  URL.revokeObjectURL(v.src);
  v.removeAttribute("src");
  v.load();
}
export const useReel = create<State & { clear: () => void }>((set, get) => ({
  ...fresh(),
  clear: () => {
    epoch++;
    get().clips.forEach(release);
    set(fresh());
  },
}));
const set = useReel.setState;
function inPoint(s: State, i: number) {
  const v = s.clips[i];
  return Math.min(
    s.starts[v.src] || 0,
    Math.max(0, v.duration - ROLL / s.clips.length),
  );
}
const complete = (s: State) => s.photos.every((a) => a.length >= 3);
const intro = (s: State) =>
  Math.round((framesFor(s.photos).length * PER_PHOTO + 1.5 + 0.2) * 30) / 30;
export const reelFiles = new WeakMap<HTMLImageElement | HTMLVideoElement, File>()
export async function loadPhoto(file: File) {
  const img = new Image(),
    url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas"),
      s = Math.min(1, 1440 / Math.max(img.width, img.height));
    c.width = Math.max(1, img.width * s);
    c.height = Math.max(1, img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    img.src = c.toDataURL("image/jpeg", 0.93);
    await img.decode();
    reelFiles.set(img, file);
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function waitVideo(v: HTMLVideoElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    const finish = () => {
      clearTimeout(id);
      v.removeEventListener(event, finish);
      v.removeEventListener("error", finish);
      if (v.error || v.readyState < 2 || v.seeking)
        reject(Error("Try a different video file."));
      else resolve();
    };
    const id = setTimeout(finish, 12000);
    v.addEventListener(event, finish);
    v.addEventListener("error", finish);
  });
}
export async function loadClip(file: File) {
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  try {
    const loaded = waitVideo(v, "loadeddata");
    v.src = URL.createObjectURL(file);
    await loaded;
    if (!Number.isFinite(v.duration) || !v.duration) throw Error();
    const thumb = document.createElement("canvas");
    thumb.width = 108;
    thumb.height = Math.max(
      1,
      Math.round((108 * v.videoHeight) / v.videoWidth),
    );
    thumb.getContext("2d")!.drawImage(v, 0, 0, 108, thumb.height);
    v.poster = thumb.toDataURL("image/jpeg");
    reelFiles.set(v, file);
    return v;
  } catch (e) {
    release(v);
    throw e;
  }
}
async function add(files: File[], p = -1) {
  const s = useReel.getState(),
    id = epoch;
  if (s.busy || !files.length) return;
  set({ busy: "Loading", error: "" });
  const clips = s.clips.slice(),
    photos = s.photos.map((a) => a.slice());
  let skipped = 0;
  const long: string[] = [];
  for (const file of files) {
    if (id !== epoch) return;
    try {
      if (p < 0) {
        if (clips.length >= 10) {
          skipped++;
          continue;
        }
        const v = await loadClip(file);
        if (id !== epoch) {
          release(v);
          return;
        }
        if (v.duration > 10) {
          long.push(file.name);
          release(v);
          continue;
        }
        clips.push(v);
      } else photos[p].push(await loadPhoto(file));
    } catch {
      skipped++;
    }
  }
  if (id === epoch)
    set({
      photos,
      clips,
      busy: "",
      error: long.length
        ? long.join(", ") + " exceeds 10 seconds. Shorten before uploading."
        : skipped
          ? skipped + " skipped. Check the file format or 10-clip limit."
          : "",
    });
}
// one entry per photo; a period with no photos gets three colour blocks
const framesFor = (photos: HTMLImageElement[][]) =>
  photos.flatMap((list, p) =>
    (list.length ? list : [null, null, null]).map((img) => ({ img, p })),
  );

function grid(
  ctx: CanvasRenderingContext2D,
  t: number,
  year: string,
  s: State,
) {
  const frames = framesFor(s.photos);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#171513";
  ctx.font = '700 100px "Reel Bricolage"';
  ctx.fillText(`that was ${year}.`, W / 2, 170);

  const interval = PER_PHOTO + 1.5 / frames.length;
  const now = Math.floor((t + 1e-7) / interval);
  const settled: (typeof frames)[number][] = [];
  frames.slice(0, now).forEach((f) => (settled[f.p] = f));
  const paint = (f: (typeof frames)[number], k: number) => {
    // k: 0 = big in the middle, 1 = in its grid cell
    const cx = 60 + (f.p % 2) * 500,
      cy = 260 + Math.floor(f.p / 2) * 540;
    const mix = (a: number, b: number) => a + (b - a) * k;
    const x = mix(90, cx),
      y = mix(360, cy),
      w = mix(900, 460),
      h = mix(1200, 460);
    if (f.img) {
      const s = Math.max(w / f.img.width, h / f.img.height);
      ctx.drawImage(
        f.img,
        (f.img.width - w / s) / 2,
        (f.img.height - h / s) / 2,
        w / s,
        h / s,
        x,
        y,
        w,
        h,
      );
    } else {
      ctx.fillStyle = colors[f.p];
      ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = "#171513";
    ctx.font = `${mix(90, 40)}px "Reel Bricolage"`;
    ctx.fillText(periods[f.p], x + w / 2, y + h + mix(100, 52));
  };
  settled.forEach((f) => f && paint(f, 1));
  if (frames[now]) {
    // jump between four sizes instead of gliding, for the stop-motion feel
    const step = Math.max(0, Math.min(4, Math.floor((t / interval - now) * 5)));
    paint(frames[now], [0, 0, 0.4, 0.75, 1][step]);
  }
}

const font = "Arial, Helvetica, sans-serif";
let noise: HTMLCanvasElement;
function finale(
  c: CanvasRenderingContext2D,
  s: State,
  u: number,
  year: string,
) {
  const n = s.clips.length,
    k = Math.min(n - 1, Math.floor((u * n) / ROLL + 1e-8)),
    v = s.clips[k],
    local = n ? u - (k * ROLL) / n : 0;
  c.fillStyle = "#9a294a";
  c.fillRect(0, 0, W, H);
  if (v?.videoWidth && v.readyState >= 2) {
    const a =
      Math.max(W / v.videoWidth, H / v.videoHeight) * (1 + 0.035 * local);
    c.drawImage(
      v,
      (W - v.videoWidth * a) / 2,
      (H - v.videoHeight * a) / 2,
      v.videoWidth * a,
      v.videoHeight * a,
    );
  }
  c.fillStyle = "rgba(15,5,8,.66)";
  c.fillRect(0, 0, W, H);
  if (!noise) {
    noise = document.createElement("canvas");
    noise.width = noise.height = 180;
    const g = noise.getContext("2d")!,
      d = g.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255;
      d.data[i + 3] = 21;
    }
    g.putImageData(d, 0, 0);
  }
  c.save();
  c.scale(2, 2);
  c.translate(-Math.floor(u * 517) % 160, 0);
  c.fillStyle = c.createPattern(noise, "repeat")!;
  c.fillRect(0, 0, 730, 960);
  c.restore();
  if (s.flash && k > 0 && local < 0.21) {
    const glow = c.createLinearGradient(k % 2 ? 0 : W, 0, k % 2 ? W : 0, H);
    glow.addColorStop(0, "#fffac0");
    glow.addColorStop(0.34, "#ffa45b");
    glow.addColorStop(0.8, "#ff517b55");
    c.save();
    c.globalAlpha = (1 - local / 0.21) ** 2 * 0.92;
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  // end credits
  const muted = "#cdb9aa";
  const rows: {
    str: string;
    x: number;
    y: number;
    align: CanvasTextAlign;
    size: number;
    weight: number;
    color: string;
    gap: number;
    max: number;
  }[] = [];
  let y = 0;
  const put = (
    str: string,
    x: number,
    align: CanvasTextAlign,
    size: number,
    weight = 400,
    color = "#fff",
    gap = 0,
    max = 900,
  ) => rows.push({ str, x, y, align, size, weight, color, gap, max });
  const wrap = (str: string, len: number) =>
    (
      str.match(
        new RegExp(`.{1,${len}}(?:\\s|$)|.{1,${len}}`, "gu"),
      ) || []
    ).map((part) => part.trim());

  // title card
  put(
    (s.title.trim() || "The last chapter").toUpperCase(),
    540,
    "center",
    68,
    700,
    "#fff",
    8,
  );
  y += 80;
  put(year, 540, "center", 34, 400, muted, 14);
  y += 160;

  s.credits.forEach((list, i) => {
    const names = list.map((t) => t.trim()).filter(Boolean);
    if (!names.length) return; // hide empty sections
    const label = labels[i].toUpperCase();

    if (i === 0 || i >= 7) {
      // opening line and closing thanks are centred
      put(label, 540, "center", 28, 400, muted, 5);
      y += 62;
      for (const name of names.flatMap((t) => wrap(t, 31))) {
        put(name, 540, "center", 42, 700);
        y += 56;
      }
    } else {
      // role | name columns
      put(label, 516, "right", 26, 400, muted, 2, 440);
      for (const name of names.flatMap((t) => wrap(t, 20))) {
        put(name, 564, "left", 40, 700, "#fff", 0, 440);
        y += 56;
      }
    }
    y += 76;
  });

  const top = H * 0.79 - ((y + H * 0.39) * u) / ROLL;
  c.save();
  c.shadowColor = "rgba(0,0,0,.8)";
  c.shadowBlur = 5;
  for (const r of rows) {
    const py = top + r.y;
    const fade = Math.min(1, (py - 120) / 220, (H - 60 - py) / 220);
    if (fade <= 0) continue;
    c.globalAlpha = fade;
    c.textAlign = r.align;
    c.fillStyle = r.color;
    c.letterSpacing = r.gap + "px";
    c.font = `${r.weight} ${r.size}px ${font}`;
    c.fillText(r.str, r.x, py, r.max);
  }
  c.restore();
}
function render(
  c: CanvasRenderingContext2D,
  s: State,
  t: number,
  year: string,
) {
  const d = intro(s),
    u = Math.max(0, t - d);
  c.save();
  if (t < d) grid(c, t, year, s);
  else if (t < d + 0.23) {
    const a = (t - d) / 0.23,
      r = H * a * a * (3 - 2 * a);
    c.translate(0, -r);
    grid(c, d, year, s);
    c.translate(0, H);
    finale(c, s, u, year);
  } else finale(c, s, u, year);
  c.restore();
}
async function seek(v: HTMLVideoElement, time: number) {
  const pos = Math.min(time, Math.max(0, v.duration - 0.035));
  if (Math.abs(v.currentTime - pos) < 0.001 && v.readyState >= 2 && !v.seeking)
    return;
  const ready = waitVideo(v, "seeked");
  v.currentTime = pos;
  await ready;
}
function step(end: boolean) {
  if (!useReel.getState().busy) set({ end, error: "" });
}
function Trimmer({ s }: { s: State }) {
  const i = s.active,
    v = s.clips[i],
    ref = useRef<HTMLVideoElement>(null);
  const start = v ? inPoint(s, i) : 0,
    length = v ? Math.min(v.duration, ROLL / s.clips.length) : 0,
    end = start + length;
  useEffect(() => {
    const el = ref.current;
    if (!el || !v) return;
    el.pause();
    el.currentTime = start;
    let id = 0;
    const tick = () => {
      if (el.currentTime >= end - 0.012) {
        el.pause();
        return;
      }
      if (!el.paused) id = requestAnimationFrame(tick);
    };
    el.onplay = () => {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(tick);
    };
    return () => {
      cancelAnimationFrame(id);
      el.pause();
      el.onplay = null;
    };
  }, [v, start, end, s.busy]);
  if (!v) return null;
  const max = Math.max(0, v.duration - length);
  return (
    <div className="cutBox">
      <div>
        <strong>Trim clip {i + 1}</strong>
        <span>{v.duration.toFixed(2)}s original</span>
      </div>
      <video
        ref={ref}
        key={v.src}
        muted
        playsInline
        preload="auto"
        src={v.src}
      />
      <div>
        <b>
          {start.toFixed(2)}s – {end.toFixed(2)}s
        </b>
        <span>{length.toFixed(2)}s selected</span>
      </div>
      <input
        type="range"
        aria-label="Clip start"
        min={0}
        max={max}
        step="any"
        value={start}
        disabled={!max}
        style={{
          background:
            "linear-gradient(to right,#ead9ca " +
            (start / v.duration) * 100 +
            "%,#b32a3d 0 " +
            (end / v.duration) * 100 +
            "%,#ead9ca 0)",
        }}
        onChange={(e) => {
          const val = +e.target.value;
          set({ starts: { ...s.starts, [v.src]: val } });
        }}
      />
      <p>
        {max
          ? "Slide to choose your favourite moment."
          : "Using the full clip."}{" "}
        {v.duration < ROLL / s.clips.length
          ? "The final frame holds for the remaining time."
          : ""}
      </p>
      <div>
        <button
          onClick={() => {
            const el = ref.current!;
            el.pause();
            el.currentTime = start;
            el.play().catch(() =>
              set({ error: "Could not preview this clip." }),
            );
          }}
        >
          ▶ Play selection
        </button>
        <button
          onClick={() => {
            release(v);
            set({
              clips: s.clips.filter((a) => a !== v),
              active: Math.max(0, i - 1),
            });
          }}
        >
          Remove clip
        </button>
      </div>
    </div>
  );
}

export function ReelEditor() {
  const s = useReel(),
    { photos, clips, end } = s,
    year = useRecap((a) => a.year),
    update = useRecap((a) => a.update);
  const start = useRef(0);
  return (
    <fieldset className="reelFields" disabled={!!s.busy}>
      <div className="filmTabs">
        <button aria-pressed={!end} onClick={() => step(false)}>
          01 · Photos
        </button>
        <button
          disabled={!complete(s)}
          aria-pressed={end}
          onClick={() => step(true)}
        >
          02 · Credits
        </button>
      </div>
      {!end ? (
        <>
          <label className="year">
            Reel year
            <input
              type="text"
              maxLength={4}
              inputMode="numeric"
              value={year}
              onChange={(e) =>
                update({ year: e.target.value.replace(/\D/g, "") })
              }
            />
          </label>
          <h3>
            Six chapters{" "}
            <small>{photos.filter((a) => a.length >= 3).length} / 6</small>
          </h3>
          <p>Add at least 3 photos per pair, in playback order.</p>
          <div className="periods">
            {photos.map((list, i) => (
              <div key={i} style={{ borderTopColor: colors[i] }}>
                <label>
                  <strong>{periods[i].replace(" ", " – ")}</strong>
                  <span>
                    {list.length >= 3 ? "✓ " + list.length : list.length + "/3"}{" "}
                    ＋
                  </span>
                  <input
                    className="sr-file"
                    multiple
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      add(Array.from(e.target.files || []), i);
                      e.target.value = "";
                    }}
                  />
                </label>
                <div className="filmstrip">
                  {list.map((img, j) => (
                    <button
                      key={j}
                      aria-label={"Remove " + periods[i] + " photo " + (j + 1)}
                      onClick={() =>
                        set({
                          photos: photos.map((a, k) =>
                            k === i ? a.filter((_, l) => l !== j) : a,
                          ),
                        })
                      }
                    >
                      <img src={img.src} alt="" />×
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button
            className="filmNext"
            disabled={!complete(s)}
            style={{ touchAction: complete(s) ? "none" : "auto" }}
            onPointerDown={(e) => {
              start.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (start.current - e.clientY > 30) step(true);
            }}
            onClick={() => step(true)}
          >
            ↑ Swipe up or tap for credits
          </button>
        </>
      ) : (
        <>
          <h3>
            After December <small>{clips.length} / 10</small>
          </h3>
          <label className="upload-box">
            {clips.length === 10 ? "All 10 clips added" : "＋ Add 5–10 videos"}
            <small>10 seconds max per clip · {ROLL}s total · muted</small>
            <input
              type="file"
              className="sr-file"
              accept="video/*"
              multiple
              disabled={clips.length >= 10}
              onChange={(e) => {
                add(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
          </label>
          <div className="rollClips">
            {clips.map((v, i) => (
              <button
                key={v.src}
                aria-label={"Trim clip " + (i + 1)}
                aria-pressed={i === s.active}
                onClick={() => set({ active: i })}
              >
                <img src={v.poster} alt="" />
                <span>{i + 1}</span>
              </button>
            ))}
          </div>
          <div role="alert">{s.error}</div>
          <Trimmer s={s} />
          <p>
            {clips.length
              ? "Each clip gets " +
                (ROLL / clips.length).toFixed(2) +
                "s. Adding or removing clips adjusts the selections."
              : "Clips play in upload order."}
          </p>
          <label>
            <input
              type="checkbox"
              checked={s.flash}
              onChange={(e) => set({ flash: e.target.checked })}
            />{" "}
            Retro flash between clips
          </label>
          <h3>Roll the credits</h3>
          <label>
            Opening title
            <input
              type="text"
              value={s.title}
              maxLength={30}
              onChange={(e) => set({ title: e.target.value })}
            />
          </label>
          {labels.map((name, i) => {
            const lines = s.credits[i];
            const edit = (next: string[]) =>
              set({
                credits: s.credits.map((list, k) => (i === k ? next : list)),
              });
            return (
              <section key={name} className="creditLines">
                <div>
                  <strong>{name}</strong>
                  <button
                    onClick={() => {
                      edit([...lines, ""]);
                      requestAnimationFrame(() =>
                        document
                          .getElementById("credit-" + i + "-" + lines.length)
                          ?.focus(),
                      );
                    }}
                  >
                    ＋ Add line
                  </button>
                </div>
                {lines.map((line, j) => (
                  <div key={j}>
                    <input
                      type="text"
                      id={"credit-" + i + "-" + j}
                      aria-label={name + " line " + (j + 1)}
                      value={line}
                      placeholder="Write a line…"
                      onChange={(e) =>
                        edit(
                          lines.map((v, k) => (k === j ? e.target.value : v)),
                        )
                      }
                    />
                    <button
                      aria-label={"Remove " + name + " line " + (j + 1)}
                      onClick={() => edit(lines.filter((_, k) => k !== j))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </section>
            );
          })}
          <button
            onClick={() =>
              set({ credits: defaults, title: "The last chapter" })
            }
          >
            Restore default credits
          </button>
        </>
      )}
      <div role="status">
        {s.busy === "Loading" ? "Loading media…" : s.end ? "" : s.error}
      </div>
    </fieldset>
  );
}
export default function Reel() {
  const s = useReel(),
    canvas = useRef<HTMLCanvasElement>(null),
    cancel = useRef(() => {}),
    [saved, setSaved] = useState<{ file: File; url: string } | null>(null),
    { year } = useText();
  const d = intro(s),
    total = d + ROLL,
    ready = complete(s) && s.clips.length >= 5;
  useEffect(() => {
    let live = true;
    const show = () => {
      if (live && canvas.current && !s.busy)
        render(
          canvas.current.getContext("2d")!,
          s,
          s.end ? d + 5 : d - 0.1,
          year,
        );
    };
    show();
    document.fonts.ready.then(show);
    return () => {
      live = false;
    };
  }, [s, year]);
  useEffect(() => () => cancel.current(), []);
  useEffect(() => () => {
    if (saved) URL.revokeObjectURL(saved.url);
  }, [saved]);
  useEffect(() => {
    setSaved(null);
  }, [s.photos, s.clips, s.starts, s.credits, s.title, s.flash, s.song, year]);

  async function run(save: boolean, only = false) {
    // Keep the on-screen preview still while encoding the actual video.
    const el = save ? document.createElement("canvas") : canvas.current!;
    if (save) { el.width = W; el.height = H; }
    const ctx = el.getContext("2d")!;
    const id = epoch;
    let stopped = false,
      raf = 0,
      song: HTMLAudioElement | undefined,
      last = -1;
    const invalid = () => stopped || epoch !== id;
    const finish = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      s.clips.forEach((v) => v.pause());
      if (song) {
        song.pause();
        URL.revokeObjectURL(song.src);
      }
      if (id === epoch) set({ busy: "", progress: 0 });
    };
    cancel.current = finish;
    set({ busy: save ? "Creating MP4" : "Playing", error: "", progress: 0 });
    try {
      if (!save && s.song) {
        song = new Audio(URL.createObjectURL(s.song));
        song.loop = true;
        await song.play();
      }
      await document.fonts.ready;
      await Promise.all(s.clips.map((v, i) => seek(v, inPoint(s, i))));
      if (invalid()) return;
      const count = Math.round(total * 30);
      if (save) {
        const { exportFilm } = await import("./reelExport");
        if (invalid()) return;
        const blob = await exportFilm(el, count, s.song, async (i) => {
          if (invalid()) throw Error("Cancelled");
          const j = i - (count - ROLL_FRAMES),
            index = Math.floor((j * s.clips.length) / ROLL_FRAMES);
          if (j >= 0)
            await seek(
              s.clips[index],
              inPoint(s, index) +
                (j - Math.ceil((index * ROLL_FRAMES) / s.clips.length)) / 30,
            );
          render(ctx, s, i / 30, year);
          if (i % 5 === 0) set({ progress: i / count });
        });
        if (!invalid()) {
          if (!blob.size) throw Error("The exported MP4 was empty. Please try again.");
          const file = new File([blob], "26-rewind-" + year + "-credits.mp4", {type:"video/mp4"});
          setSaved({ file, url: URL.createObjectURL(file) });
          if (!needsTapToSave()) anchorDownload(file, file.name);
        }
        finish();
        return;
      }
      const start = performance.now();
      function tick() {
        if (invalid()) {
          finish();
          return;
        }
        const t = (performance.now() - start) / 1000 + (only ? d : 0);
        if (t >= total) {
          finish();
          return;
        }
        if (t >= d) {
          const i = Math.min(
            s.clips.length - 1,
            Math.floor(((t - d) * s.clips.length) / ROLL),
          );
          if (i !== last) {
            s.clips[last]?.pause();
            last = i;
            s.clips[i].play().catch(() => {
              if (!invalid()) {
                finish();
                set({
                  error: "Playback blocked. Try another browser or video.",
                });
              }
            });
          }
        }
        render(ctx, s, t, year);
        if (Math.abs(t / total - useReel.getState().progress) > 0.01)
          set({ progress: t / total });
        raf = requestAnimationFrame(tick);
      }
      tick();
    } catch (e) {
      if (!invalid()) {
        console.error(e);
        finish();
        set({
          error: save && e instanceof Error ? "Couldn’t export MP4. " + e.message :
            "Unable to finish. Try a compatible video or song in desktop Chrome.",
        });
      }
    }
  }
  return (
    <div className="projection">
      <div className="filmBar">
        <b>● {s.end ? "END CREDITS" : "CAMERA ROLL"}</b>
        <span>{total.toFixed(1)} SEC · 9:16</span>
      </div>
      <canvas width={W} height={H} ref={canvas} />
      {s.error && <small role="alert">{s.error}</small>}
      {s.busy && s.busy !== "Loading" ? (
        <>
          <progress max="1" value={s.progress} />
          <button onClick={() => cancel.current()}>
            {s.busy} · {Math.round(s.progress * 100)}%　■ Stop
          </button>
        </>
      ) : (
        <>
          <label className="music">
            ♫ {s.song?.name || "Add a song · optional"}
            <input
              type="file"
              accept="audio/*"
              className="sr-file"
              disabled={!!s.busy}
              onChange={(e) => {
                set({ song: e.target.files?.[0] || null });
                e.target.value = "";
              }}
            />
          </label>
          {s.song && (
            <button onClick={() => set({ song: null })}>Remove song</button>
          )}
          <div className="playbar">
            <button disabled={!ready || !!s.busy} onClick={() => run(false)}>
              ▶ Play reel
            </button>
            {saved ? (
              <a className="mp4-download" href={saved.url} download={saved.file.name}>Download MP4 ↓</a>
            ) : (
              <button disabled={!ready || !!s.busy} onClick={() => run(true)}>
                {needsTapToSave() ? "Create MP4" : "Download MP4 ↓"}
              </button>
            )}
          </div>
          {saved && (
            <div className="mp4-ready" role="status">
              <strong>MP4 ready · {(saved.file.size / 1e6).toFixed(1)} MB</strong>
              <CameraRoll label="Save video to Camera Roll" media={saved.file} />
            </div>
          )}
          {ready ? (
            <button disabled={!!s.busy} onClick={() => run(false, true)}>
              Preview credits · {ROLL}s
            </button>
          ) : (
            <small>
              {complete(s)
                ? "Add " + (5 - s.clips.length) + " more clips to preview."
                : "Complete all six pairs to unlock the finale."}
            </small>
          )}
        </>
      )}
    </div>
  );
}