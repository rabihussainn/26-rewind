import CameraRoll, {pngFile} from './CameraRoll'
import { categories, ready, thumbs } from "./sheets";
import { boxes, type Box } from "./art";
import { useState, useEffect, useRef } from "react";
import { create } from "zustand";
import { zipSync } from "fflate";
import {
  pieces,
  type Piece,
  draw,
  frames,
  titles,
  prompts,
  notes,
  type Photo,
} from "./art";
import "@fontsource/reenie-beanie/latin-400.css";
import "@fontsource/homemade-apple/latin-400.css";
import "./book.css";
export const samples = Array.from({ length: 6 }, (_, i) => "/" + i + ".jpg");
const offsets = frames.map((_, i) => frames.slice(0, i).flat().length);
const fresh = () => ({
  p: 0,
  slot: 0,
  photos: Array<Photo | null>(10).fill(null),
  heads: [...prompts],
  quotes: [...notes],
  tone: 0,
  stickers: pieces(),
  selected: -1,
  editing: -1,
  layout: boxes(),
  overlay: null as Photo | null,
  year: "2026",
  story: false,
  busy: false,
  msg: "",
});
type Book = ReturnType<typeof fresh>;
export const useBook = create<Book>(() => fresh());
const set = useBook.setState;
let revision = 0;
export function resetBook() {
  revision++;
  set(fresh());
}
function go(p: number) {
  set({ p, editing: -1, selected: -1, slot: 0, msg: "" });
}
async function fonts() {
  await ready();
  await Promise.all(
    ["Homemade Apple", "Reenie Beanie"].map((f) =>
      document.fonts.load("400 60px " + f),
    ),
  );
}
function paint(c: HTMLCanvasElement, b: Book, p: number, thumb = false) {
  draw(
    c,
    p,
    b.photos.slice(offsets[p]),
    b.heads[p],
    b.quotes[p],
    b.year,
    b.tone,
    b.story,
    thumb,
    b.stickers[p],
    b.overlay,
    b.layout[p],
  );
}
export const bookFiles = new WeakMap<HTMLCanvasElement, File>()
export async function loadBookPhoto(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const img = document.createElement("canvas"),
        s = Math.min(1, 1920 / Math.max(image.width, image.height));
      img.width = Math.max(1, Math.round(image.width * s));
      img.height = Math.max(1, Math.round(image.height * s));
      img.getContext("2d")!.drawImage(image, 0, 0, img.width, img.height);
      bookFiles.set(img, file)
      return img
    } finally {
      URL.revokeObjectURL(url)
    }
}
async function upload(files: File[], index?: number) {
  const b = useBook.getState(),
    token = revision;
  if (b.busy || !files.length) return;
  const photos = b.photos.slice(),
    slots =
      index === undefined ? photos.flatMap((v, i) => (v ? [] : [i])) : [index];
  set({ busy: true, msg: "Adding photos…" });
  let n = 0;
  for (const file of files) {
    if (n >= slots.length || revision !== token) break;
    try {
      const img = await loadBookPhoto(file)
      photos[slots[n++]] = { img, x: 0.5, y: 0.5, zoom: 1 };
    } catch {
      // Skip unreadable photos.
    }
  }
  if (token === revision)
    set({
      ...(index === 10 ? { overlay: photos[10] || b.overlay } : { photos }),
      busy: false,
      msg:
        n < files.length
          ? "Added " +
            n +
            " of " +
            files.length +
            ". Check available spaces or try JPEG or PNG."
          : "",
    });
}
async function pageFiles(b: Book, all: boolean) {
  const token = revision;
  await fonts();
  const prefix = "recap-" + b.year + (b.story ? "-story" : "-feed");
  const canvas = document.createElement("canvas");
  const files: File[] = [];
  for (const p of all ? [0, 1, 2, 3, 4] : [b.p]) {
    if (token !== revision) throw Error("Reset");
    paint(canvas, b, p);
    files.push(await pngFile(canvas, prefix + "-0" + (p + 1) + ".png"));
  }
  if (token !== revision) throw Error("Reset");
  return files;
}
async function save(all: boolean) {
  const b = useBook.getState(), token = revision;
  if (b.busy) return;
  set({ busy: true, msg: "Preparing download…" });
  try {
    const files = await pageFiles(b, all);
    let blob: Blob = files[0], name = files[0].name;
    if (all) {
      const out: Record<string, Uint8Array> = {};
      for (const file of files) out[file.name] = new Uint8Array(await file.arrayBuffer());
      name = name.replace("-01.png", ".zip");
      blob = new Blob([new Uint8Array(zipSync(out, { level: 0 }))], {
        type: "application/zip",
      });
    }
    if (!blob || token !== revision) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    set({ msg: "" });
  } catch {
    if (token === revision)
      set({ msg: "Could not export. Try saving one page at a time." });
  } finally {
    if (token === revision) set({ busy: false });
  }
}
function Preview({ page, thumb = false }: { page: number; thumb?: boolean }) {
  const b = useBook(),
    ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true;
    const render = () => {
      if (live && ref.current) paint(ref.current, b, page, thumb);
    };
    render();
    fonts().then(render, render);
    return () => {
      live = false;
    };
  }, [
    b.photos,
    b.layout[page],
    b.stickers[page],
    b.overlay,
    b.heads[page],
    b.quotes[page],
    b.tone,
    b.story,
    b.year,
    page,
    thumb,
  ]);
  return <canvas ref={ref} aria-label={titles[page] + " preview"} />;
}
function change(list: Piece[], selected: number) {
  const { p, stickers } = useBook.getState();
  set({
    editing: -1,
    stickers: stickers.map((a, i) => (p === i ? list : a)),
    selected,
  });
}
function adjust(i: number, patch: Partial<Piece>) {
  const b = useBook.getState();
  change(
    b.stickers[b.p].map((v, j) => (j === i ? { ...v, ...patch } : v)),
    i,
  );
}
function updateBox(i: number, patch: Partial<Box>) {
  const { layout, p } = useBook.getState();
  set({
    layout: layout.map((page, j) =>
      j === p ? page.map((a, k) => (k === i ? { ...a, ...patch } : a)) : page,
    ),
  });
}
const labels = ["Title", "Caption", "Year"];
function TextLayers() {
  const b = useBook(),
    p = b.p;
  const drag = useRef({ x: 0, y: 0, px: 0, py: 0, zoom: 1, resize: false });
  return (
    <>
      {b.layout[p].map(({ x, y, w, h, zoom, r }, i) => {
        const active = b.editing === i;
        if (![b.heads[p], b.quotes[p], b.year][i].trim() && !active)
          return null;
        return (
          <button
            key={i}
            className="bk-layer"
            aria-label={"Edit " + labels[i]}
            aria-pressed={active}
            style={{
              left: x / 10.8 + "%",
              top: (y + (b.story ? 285 : 0)) / (b.story ? 19.2 : 13.5) + "%",
              width: (w * zoom) / 10.8 + "%",
              height: (h * zoom) / (b.story ? 19.2 : 13.5) + "%",
              transform: "translate(-50%,-50%) rotate(" + r + "deg)",
            }}
            onClick={() => set({ editing: i, selected: -1 })}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                x,
                y,
                zoom,
                px: e.clientX,
                py: e.clientY,
                resize: (e.target as Element).tagName === "I",
              };
              set({ editing: i, selected: -1 });
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const d = drag.current,
                f =
                  1080 /
                  e.currentTarget.parentElement!.getBoundingClientRect().width,
                dx = (e.clientX - d.px) * f,
                dy = (e.clientY - d.py) * f;
              if (d.resize)
                updateBox(i, {
                  zoom: Math.min(
                    2,
                    Math.max(
                      0.35,
                      d.zoom + (2 * (dx * w + dy * h)) / (w * w + h * h),
                    ),
                  ),
                });
              else
                updateBox(i, {
                  x: Math.min(1035, Math.max(45, d.x + dx)),
                  y: Math.min(1305, Math.max(45, d.y + dy)),
                });
            }}
          >
            {active && <i title="Resize">↘</i>}
          </button>
        );
      })}
    </>
  );
}
function TextTools() {
  const b = useBook(),
    i = b.editing,
    p = b.p,
    v = b.layout[p][i];
  if (!v) return null;
  return (
    <div className="bk-tools">
      <div className="bk-row">
        <strong>{labels[i]}</strong>
        <input
          aria-label="Ink"
          type="color"
          value={v.color}
          onChange={(e) => updateBox(i, { color: e.target.value })}
        />
        <button onClick={() => updateBox(i, { script: !v.script })}>
          Font
        </button>
        <button onClick={() => updateBox(i, boxes()[p][i])}>Reset</button>
        <button onClick={() => set({ editing: -1 })}>Done</button>
      </div>
      <textarea
        aria-label="Edit lettering"
        rows={1}
        maxLength={i === 2 ? 4 : i === 0 ? 26 : p === 2 ? 180 : 48}
        value={[b.heads[p], b.quotes[p], b.year][i]}
        onChange={(e) => {
          const t = e.target.value;
          if (i === 2) set({ year: t.replace(/\D/g, "") });
          else if (i === 0)
            set({ heads: b.heads.map((s, j) => (j === p ? t : s)) });
          else set({ quotes: b.quotes.map((s, j) => (j === p ? t : s)) });
        }}
      />
      <label className="bk-slider">
        Size
        <input
          type="range"
          min=".35"
          max="2"
          step=".01"
          value={v.zoom}
          onChange={(e) => updateBox(i, { zoom: +e.target.value })}
        />
      </label>
      <label className="bk-slider">
        Angle
        <input
          type="range"
          min="-90"
          max="90"
          value={v.r}
          onChange={(e) => updateBox(i, { r: +e.target.value })}
        />
      </label>
    </div>
  );
}
function StickerTray() {
  const [category, tab] = useState(0),
    [loaded, done] = useState(false);
  useEffect(() => {
    ready().then(() => done(true));
  }, []);
  const choices = loaded
    ? Object.keys(thumbs).filter((k) => k.startsWith(categories[category]))
    : [];
  const b = useBook(),
    list = b.stickers[b.p],
    i = b.selected,
    v = list[i];
  return (
    <div className="bk-tray">
      <b>Sticker sheet</b>
      <div className="bk-row">
        {categories.map((t, j) => (
          <button key={t} aria-pressed={category === j} onClick={() => tab(j)}>
            {t}
          </button>
        ))}
      </div>
      <div className="bk-grid">
        {choices.map((kind) => (
          <button
            key={kind}
            title={kind}
            onClick={() =>
              change(
                [
                  ...list,
                  {
                    kind,
                    x: 363 + (list.length % 4) * 116,
                    y: 565 + (list.length % 3) * 100,
                    size: 203,
                    r: -6,
                  },
                ],
                list.length,
              )
            }
          >
            <img src={thumbs[kind]} alt={kind} />
          </button>
        ))}
      </div>
      <small>Drag a sticker on the page or tap it to edit.</small>
      {v && (
        <>
          <label className="bk-slider">
            Size
            <input
              type="range"
              min={70}
              max={330}
              value={v.size}
              onChange={(e) => adjust(i, { size: +e.target.value })}
            />
          </label>
          <label className="bk-slider">
            Tilt
            <input
              type="range"
              min={-180}
              max={180}
              value={v.r}
              onChange={(e) => adjust(i, { r: +e.target.value })}
            />
          </label>
        </>
      )}
      <div className="bk-row">
        {v && (
          <button
            onClick={() =>
              change(
                list.filter((_, j) => j !== i),
                -1,
              )
            }
          >
            Remove {v.kind}
          </button>
        )}
        <button onClick={() => change([], -1)}>Clear stickers</button>
        <button onClick={() => change(pieces()[b.p], -1)}>Restore</button>
      </div>
    </div>
  );
}
export default function Scrapbook() {
  const b = useBook(),
    { p, photos, busy } = b;
  const left = photos.filter((v) => !v).length;
  return (
    <div className="bk">
      <div className="bk-row">
        {["Feed · 4:5", "Story · 9:16"].map((v, i) => (
          <button
            key={v}
            aria-pressed={b.story === !!i}
            onClick={() => set({ story: !!i })}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="bk-stage" style={{ maxWidth: b.story ? 305 : 454 }}>
        <Preview page={p} />
        {frames[p].map(([x, y, w, h, r], i) => {
          const k = offsets[p] + i;
          return (
            <label
              key={k}
              style={{
                left: x / 10.8 + "%",
                top: (y + (b.story ? 285 : 0)) / (b.story ? 19.2 : 13.5) + "%",
                width: w / 10.8 + "%",
                height: h / (b.story ? 19.2 : 13.5) + "%",
                transform: "rotate(" + r + "deg)",
              }}
            >
              <input
                type="file"
                disabled={busy}
                aria-label={"Change photo " + (k + 1)}
                accept="image/*"
                onChange={(e) => {
                  set({ slot: i });
                  upload(Array.from(e.target.files || []), k);
                  e.target.value = "";
                }}
              />
            </label>
          );
        })}
        {b.stickers[p].map(({ x, y, size, kind }, i) => (
          <button
            className="bk-piece"
            aria-label={"Move " + kind}
            aria-pressed={b.selected === i}
            key={i}
            style={{
              left: x / 10.8 + "%",
              top: (y + (b.story ? 285 : 0)) / (b.story ? 19.2 : 13.5) + "%",
              width: size / 10.8 + "%",
            }}
            onClick={() => set({ editing: -1, selected: i })}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              set({ editing: -1, selected: i });
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const a = e.currentTarget.parentElement!.getBoundingClientRect();
              adjust(i, {
                x: Math.max(
                  46,
                  Math.min(1034, ((e.clientX - a.left) * 1080) / a.width),
                ),
                y: Math.max(
                  46,
                  Math.min(
                    1304,
                    ((e.clientY - a.top) * (b.story ? 1920 : 1350)) / a.height -
                      (b.story ? 285 : 0),
                  ),
                ),
              });
            }}
          />
        ))}
        <TextLayers />
      </div>
      <TextTools />
      {b.editing === -1 && (
        <small className="bk-tip">
          Tap lettering to edit · Drag text and stickers to move
        </small>
      )}
      <div className="bk-strip">
        {titles.map((v, i) => (
          <button
            key={v}
            aria-label={v}
            aria-pressed={i === p}
            onClick={() => go(i)}
          >
            <Preview page={i} thumb />
            {i + 1}
          </button>
        ))}
      </div>
      <div className="bk-row">
        <button
          disabled={busy || frames[p].some((_, i) => !photos[offsets[p] + i])}
          onClick={() => save(false)}
        >
          Save page {p + 1}
        </button>
        <button
          className="bk-save"
          disabled={busy || !!left}
          onClick={() => save(true)}
        >
          Download all 5 ↓
        </button>
      </div>
      <CameraRoll label={`Save page ${p+1} to Camera Roll`}
        disabled={busy || frames[p].some((_, i) => !photos[offsets[p] + i])}
        media={() => pageFiles(b,false)} />
      {!left && <CameraRoll label="Save all 5 to Camera Roll" disabled={busy}
        media={() => pageFiles(b,true)} />}
      <small role="status">
        {b.msg ||
          (left
            ? left +
              " more photo" +
              (left === 1 ? "" : "s") +
              " to unlock the full carousel"
            : "5 PNGs in a ZIP · 1080 × " + (b.story ? 1920 : 1350))}
      </small>
    </div>
  );
}
export function BookControls() {
  const b = useBook(),
    { p, slot, photos } = b,
    k = offsets[p] + slot,
    pic = photos[k];
  function edit(value: Photo | null) {
    set({ photos: photos.map((v, i) => (i === k ? value : v)) });
  }
  return (
    <div className="bk bk-controls">
      <h3>
        Camera roll <small>{photos.filter(Boolean).length} / 10</small>
      </h3>
      <label
        className="bk-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(Array.from(e.dataTransfer.files));
        }}
      >
        {photos.every(Boolean)
          ? "Select a photo below to replace it"
          : "+ Add photos"}
        <small>Drop images here or tap a frame in the preview</small>
        <input
          hidden
          disabled={b.busy || photos.every(Boolean)}
          multiple
          type="file"
          accept="image/*"
          onChange={(e) => {
            upload(Array.from(e.target.files || []));
            e.target.value = "";
          }}
        />
      </label>
      <h3>
        {titles[p]} <small>Page {p + 1} of 5</small>
      </h3>
      <div className="bk-row">
        <button aria-label="Previous page" onClick={() => go((p + 4) % 5)}>
          ←
        </button>
        {frames[p].map((_, i) => (
          <button
            key={i}
            aria-pressed={slot === i}
            onClick={() => set({ slot: i })}
          >
            Photo {i + 1}
          </button>
        ))}
        <button aria-label="Next page" onClick={() => go((p + 1) % 5)}>
          →
        </button>
      </div>
      {pic &&
        (["zoom", "x", "y"] as const).map((key, i) => (
          <label className="bk-slider" key={key}>
            {["Zoom", "Left / right", "Up / down"][i]}
            <input
              type="range"
              min={i ? 0 : 1}
              max={i ? 1 : 3}
              step=".01"
              value={pic[key]}
              onChange={(e) => edit({ ...pic, [key]: +e.target.value })}
            />
          </label>
        ))}
      <div className="bk-row">
        <button
          disabled={b.busy}
          onClick={() => document.getElementById("bk-file")?.click()}
        >
          {pic ? "Replace" : "Add"} photo {slot + 1}
        </button>
        <input
          id="bk-file"
          hidden
          type="file"
          accept="image/*"
          onChange={(e) => {
            upload(Array.from(e.target.files || []), k);
            e.target.value = "";
          }}
        />
        {pic && (
          <button disabled={b.busy} onClick={() => edit(null)}>
            Remove
          </button>
        )}
      </div>
      {p === 0 && (
        <label className="year">
          Year
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={b.year}
            onChange={(e) => set({ year: e.target.value.replace(/\D/g, "") })}
          />
        </label>
      )}
      <label>
        {p === 2 ? "Sign-off" : p === 4 ? "Closing title" : "Handwritten title"}
        <input
          type="text"
          value={b.heads[p]}
          maxLength={26}
          onChange={(e) =>
            set({
              heads: b.heads.map((v, i) => (p === i ? e.target.value : v)),
            })
          }
        />
      </label>
      <label>
        Quote or caption · optional
        <textarea
          rows={p === 2 ? 5 : 2}
          placeholder="Leave a little note…"
          value={b.quotes[p]}
          maxLength={p === 2 ? 180 : 48}
          onChange={(e) =>
            set({
              quotes: b.quotes.map((v, i) => (p === i ? e.target.value : v)),
            })
          }
        />
      </label>
      {p === 0 && (
        <div className="bk-row">
          <input
            type="file"
            id="bk-extra"
            disabled={b.busy}
            hidden
            accept="image/*"
            onChange={(e) => {
              upload(Array.from(e.target.files || []), 10);
              e.target.value = "";
            }}
          />
          <button
            disabled={b.busy}
            onClick={() => document.getElementById("bk-extra")?.click()}
          >
            {b.overlay ? "Replace overlay" : "+ Overlay a third photo"}
          </button>
          {b.overlay && (
            <button disabled={b.busy} onClick={() => set({ overlay: null })}>
              Remove overlay
            </button>
          )}
        </div>
      )}
      <StickerTray />
      <b>Color palette</b>
      <div className="bk-row">
        {["Honey", "Matcha", "Rose"].map((v, i) => (
          <button
            key={v}
            aria-pressed={i === b.tone}
            onClick={() => set({ tone: i })}
          >
            <span style={{ color: ["#f0ae38", "#86a343", "#ce6681"][i] }}>
              ●
            </span>{" "}
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
