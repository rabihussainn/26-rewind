import flowers from "./IMG_6414.webp";
import stars from "./IMG_6415.webp";
import hearts from "./IMG_6416.webp";
export const decals: Record<string, HTMLCanvasElement> = {};
export const categories = ["Flowers", "Stars", "Hearts"];
export const thumbs: Record<string, string> = {};
// Sample disconnected regions of each original sheet at load time.
async function load(url: string, n: number) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const w = 1080,
    h = 1920,
    c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data,
    m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) {
    const x = i % w,
      y = (i / w) | 0;
    if (n === 1 && (x < 48 || x > 1030 || y > 1792)) continue;
    if (
      !n &&
      ((y < 265 && x === Math.round(811 - y * 0.075)) ||
        (y > 580 && y < 870 && x === Math.round(806 + (y - 600) * 0.104)))
    )
      continue;
    if (
      n === 1 &&
      y > 270 &&
      y < 410 &&
      Math.abs(
        x -
          891 +
          (y - 350) * 0.36 +
          Math.min(0, y - 330) * 1.6 +
          Math.max(0, y - 375) * 1.6,
      ) < 1.3
    )
      continue;
    m[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 241 ? 1 : 0;
  }
  let id = 0;
  for (let i = 0; i < m.length; i++)
    if (m[i]) {
      const q = [i];
      let x = w,
        y = h,
        X = 0,
        Y = 0;
      m[i] = 0;
      for (let j = 0; j < q.length; j++) {
        const k = q[j],
          a = k % w,
          b = (k / w) | 0;
        x = Math.min(x, a);
        X = Math.max(X, a);
        y = Math.min(y, b);
        Y = Math.max(Y, b);
        for (const l of [k - w, k + w, a ? k - 1 : -1, a < w - 1 ? k + 1 : -1])
          if (m[l]) {
            q.push(l);
            m[l] = 0;
          }
      }
      if (q.length < 2500) continue;
      const tile = document.createElement("canvas");
      tile.width = X - x + 1;
      tile.height = Y - y + 1;
      const t = tile.getContext("2d")!,
        data = t.createImageData(tile.width, tile.height);
      for (const k of q) {
        const j = ((k % w) - x + (((k / w) | 0) - y) * tile.width) * 4;
        for (let l = 0; l < 3; l++) data.data[j + l] = d[k * 4 + l];
        data.data[j + 3] = Math.min(
          255,
          (248 - Math.min(d[k * 4], d[k * 4 + 1], d[k * 4 + 2])) * 9,
        );
      }
      // The white lily has a separate printed outline.
      if (n === 0 && x < 30 && y > 890 && y < 925) continue;
      // Preserve enclosed highlights and printed dots while keeping button holes open.
      const W = tile.width,
        H = tile.height,
        mask = new Uint8Array(W * H),
        stack: number[] = [];
      function visit(j: number) {
        if (!mask[j] && !data.data[4 * j + 3]) {
          mask[j] = 1;
          stack.push(j);
        }
      }
      for (let a = 0; a < W; a++) {
        visit(a);
        visit((H - 1) * W + a);
      }
      for (let a = 0; a < H; a++) {
        visit(a * W);
        visit(a * W + W - 1);
      }
      for (let j = 0; j < stack.length; j++) {
        const k = stack[j];
        if (k >= W) visit(k - W);
        if (k < W * (H - 1)) visit(k + W);
        if (k % W) visit(k - 1);
        if (k % W < W - 1) visit(k + 1);
      }
      for (let j = 0; j < W * H; j++) {
        const a = j % W,
          b = (j / W) | 0;
        if (
          !mask[j] &&
          !data.data[4 * j + 3] &&
          !(
            n === 2 &&
            x > 390 &&
            x < 430 &&
            a > W * 0.28 &&
            a < W * 0.72 &&
            b > H * 0.22 &&
            b < H * 0.73
          )
        ) {
          const k = ((y + b) * w + x + a) * 4;
          data.data.set(d.subarray(k, k + 4), j * 4);
        }
        if (mask[j]) continue;
        if (
          (mask[j - 1] || mask[j + 1] || mask[j + W] || mask[j - W]) &&
          n !== 1
        ) {
          const k = j * 4;
          data.data[k + 3] = Math.min(
            data.data[k + 3],
            (246 - Math.min(data.data[k], data.data[k + 1], data.data[k + 2])) *
              3,
          );
        }
      }
      t.putImageData(data, 0, 0);
      const key = categories[n] + " " + ++id;
      decals[key] = tile;
      thumbs[key] = tile.toDataURL();
    }
}
let sheets: Promise<void[]> | undefined;
export function ready() {
  return sheets ??= Promise.all([flowers, stars, hearts].map(load));
}
