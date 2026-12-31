import { decals } from "./sheets";
export const titles = [
  "Cover",
  "Photo diary",
  "A little note",
  "Camera roll",
  "Postcard",
];
export const prompts = [
  "little things that made me happy",
  "just us",
  "a note to myself",
  "days like these",
  "with love,",
];
export const notes = [
  "my year in pictures",
  "stay a little longer",
  "I want to remember how good it felt to be exactly where I was.",
  "laughing until our cheeks hurt",
  "me",
];
const palettes = [
  ["#214d9a", "#f0ae38", "#cf3439"],
  ["#265a44", "#bfd689", "#bd354c"],
  ["#88324b", "#ffb9c2", "#344892"],
];
type Frame = [number, number, number, number, number];
export const frames: Frame[][] = [
  [
    [0, 0, 1080, 675, 0],
    [0, 675, 1080, 675, 0],
  ],
  [
    [55, 73, 600, 410, -3],
    [468, 867, 552, 398, 2],
    [307, 390, 461, 472, 7],
  ],
  [[0, 0, 1080, 675, 0]],
  [
    [53, 238, 420, 498, 2],
    [532, 56, 493, 556, -3],
    [94, 786, 873, 446, -1],
  ],
  [[0, 0, 1080, 1350, 0]],
];
export type Piece = {
  kind: string;
  x: number;
  y: number;
  size: number;
  r: number;
};
export function pieces(): Piece[][] {
  return [
    [
      ["Flowers 20", 90, 677, 255, -16],
      ["Flowers 8", 229, 748, 152, 8],
      ["Stars 2", 268, 595, 124, -8],
      ["Stars 7", 889, 161, 155, 16],
      ["Hearts 1", 933, 692, 233, -14],
      ["Stars 14", 812, 799, 99, 5],
      ["Flowers 26", 125, 1246, 241, 11],
      ["Stars 8", 200, 1106, 107, 12],
    ],
    [
      ["Flowers 1", 889, 256, 320, 10],
      ["Flowers 7", 763, 136, 178, -12],
      ["Stars 2", 965, 443, 125, 15],
      ["Hearts 14", 245, 843, 200, -10],
      ["Stars 7", 102, 949, 115, -12],
      ["Stars 14", 681, 399, 94, 5],
      ["Flowers 19", 934, 1220, 227, 14],
    ],
    [
      ["Hearts 6", 908, 659, 198, 12],
      ["Flowers 11", 103, 690, 203, -18],
      ["Stars 7", 215, 780, 110, 0],
      ["Stars 2", 958, 1174, 131, 8],
      ["Stars 1", 94, 195, 94, -11],
    ],
    [
      ["Hearts 15", 486, 671, 162, 8],
      ["Flowers 24", 952, 1165, 253, 10],
      ["Flowers 17", 803, 1241, 156, -8],
      ["Stars 14", 106, 830, 130, -12],
      ["Flowers 18", 980, 84, 183, 11],
      ["Stars 2", 842, 94, 96, 15],
    ],
    [
      ["Flowers 6", 97, 147, 288, -18],
      ["Flowers 19", 253, 77, 184, 9],
      ["Stars 2", 97, 348, 157, 3],
      ["Stars 14", 928, 241, 152, -10],
      ["Hearts 1", 916, 974, 258, 13],
      ["Flowers 25", 1015, 1247, 293, -6],
      ["Flowers 8", 827, 1249, 193, 9],
      ["Stars 7", 742, 1128, 104, -9],
      ["Stars 1", 315, 247, 105, 12],
    ],
  ].map((list) =>
    list.map(([kind, x, y, size, r]) => ({
      kind: String(kind),
      x: +x,
      y: +y,
      size: +size,
      r: +r,
    })),
  );
}
export type Photo = {
  img: HTMLCanvasElement;
  x: number;
  y: number;
  zoom: number;
};
let grain: HTMLCanvasElement;
function texture() {
  if (!grain) {
    grain = document.createElement("canvas");
    grain.width = grain.height = 350;
    const g = grain.getContext("2d")!,
      d = g.createImageData(350, 350);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 255 : 0;
      d.data[i + 3] = Math.random() * 28;
    }
    g.putImageData(d, 0, 0);
  }
  return grain;
}
export type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  size: number;
  r: number;
  color: string;
  script: boolean;
  zoom: number;
};
export function boxes(): Box[][] {
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    size: number,
    r: number,
    color: string,
    script = false,
  ) => ({ x, y, w, h, size, r, color, script, zoom: 1 });
  return [
    [
      box(345, 204, 565, 277, 68, -6, "#ffffac", true),
      box(637, 1230, 730, 126, 60, -4, "#fffdf2", true),
      box(802, 1092, 389, 179, 149, -7, "#fffdf2"),
    ],
    [
      box(484, 916, 401, 96, 53, 7, "#28201c", true),
      box(213, 1150, 351, 241, 74, -9, "#204799"),
    ],
    [
      box(540, 1240, 590, 105, 44, -4, "#25221e", true),
      box(540, 1020, 639, 327, 82, -2, "#25221e"),
    ],
    [
      box(256, 114, 455, 171, 85, -4, "#25221e"),
      box(793, 697, 438, 123, 58, 2, "#25221e"),
    ],
    [
      box(388, 1054, 661, 186, 91, -8, "#fffbb4", true),
      box(496, 1214, 468, 174, 133, -6, "#fffdf2"),
    ],
  ];
}
export function draw(
  canvas: HTMLCanvasElement,
  p: number,
  photos: (Photo | null)[],
  heading: string,
  note: string,
  year: string,
  tone: number,
  story: boolean,
  thumb = false,
  stickers: Piece[] = [],
  overlay: Photo | null = null,
  layout = boxes()[p],
) {
  const scale = thumb ? 0.15 : 1;
  canvas.width = 1080 * scale;
  canvas.height = (story ? 1920 : 1350) * scale;
  const c = canvas.getContext("2d")!,
    [ink, gold, red] = palettes[tone],
    paper = "#fffdf2",
    pen = "#25221e",
    hand = '"Reenie Beanie"',
    script = '"Homemade Apple"';
  c.scale(scale, scale);
  c.fillStyle = [ink, "#f6f5ec", gold, "#fcf9f2", ink][p];
  c.fillRect(0, 0, 1080, 1920);
  if (story) c.translate(0, 285);
  function group(x: number, y: number, r: number, f: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate((r * Math.PI) / 180);
    f();
    c.restore();
  }
  function type(
    t: string,
    x: number,
    y: number,
    size: number,
    color: string,
    w: number,
    font = hand,
    r = 0,
  ) {
    group(x, y, r, () => {
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "400 " + size + "px " + font;
      c.fillText(t, 0, 0, w);
    });
  }
  function path(d: string, color: string, line = 0) {
    const a = new Path2D(d);
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = color;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.stroke(a);
    } else {
      c.fillStyle = color;
      c.fill(a);
    }
  }
  function picture(
    [x, y, w, h, r]: Frame,
    i: number,
    pic: Photo | null,
    edge = 0,
    bottom = edge,
  ) {
    group(x + w / 2, y + h / 2, r, () => {
      c.translate(-w / 2, -h / 2);
      if (edge) {
        c.shadowColor = "#31221850";
        c.shadowBlur = 17;
        c.shadowOffsetY = 7;
        c.fillStyle = p === 1 && i < 2 ? ink : paper;
        c.fillRect(-edge, -edge, w + edge * 2, h + edge + bottom);
        c.shadowColor = "transparent";
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      if (pic) {
        const { img, zoom } = pic,
          scale = Math.max(w / img.width, h / img.height) * zoom,
          sw = w / scale,
          sh = h / scale;
        c.drawImage(
          img,
          (img.width - sw) * pic.x,
          (img.height - sh) * pic.y,
          sw,
          sh,
          0,
          0,
          w,
          h,
        );
      } else {
        const grad = c.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, i % 2 ? "#ce9385" : "#89b7d2");
        grad.addColorStop(0.65, "#ffdfb6");
        grad.addColorStop(1, "#f89774");
        c.fillStyle = grad;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#ffedaa";
        c.beginPath();
        c.arc(w * (i % 2 ? 0.29 : 0.76), h * 0.3, Math.min(w, h) * 0.105, 0, 7);
        c.fill();
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          c.moveTo(0, h);
          for (let a = 0; a <= w; a += 2)
            c.lineTo(
              a,
              h *
                (0.59 +
                  k * 0.12 +
                  0.09 * Math.sin((a / w) * 5 + k * 2 + i + p)),
            );
          c.lineTo(w, h);
          c.fillStyle = ["#939f84", "#527869", "#264a46"][k];
          c.fill();
        }
        type(
          "+ Add photo",
          w / 2,
          h * (p === 0 ? 0.56 : 0.46),
          Math.min(70, w / 8),
          "#342821",
          w * 0.85,
        );
      }
      c.restore();
    });
  }
  function words(
    t: string,
    width: number,
    height: number,
    start: number,
    x: number,
    y: number,
    font: string,
    color: string,
    angle: number,
  ) {
    if (!t.trim()) return;
    let size = start,
      lines: string[] = [];
    for (; size >= 14; size -= 2) {
      c.font = size + "px " + font;
      lines = [];
      for (const block of t.trim().split(/\n+/)) {
        let a = "";
        for (const word of block.trim().split(/\s+/)) {
          if (a && c.measureText(a + " " + word).width > width) {
            lines.push(a);
            a = "";
          }
          a += (a ? " " : "") + word;
        }
        lines.push(a);
      }
      if (
        lines.length * size * 1.18 <= height &&
        lines.every((l) => c.measureText(l).width <= width)
      )
        break;
    }
    group(x, y, angle, () =>
      lines.forEach((l, j) =>
        type(
          l,
          0,
          (j - (lines.length - 1) / 2) * size * 1.18,
          size,
          color,
          width,
          font,
          j % 2 ? 1 : -1,
        ),
      ),
    );
  }
  if (p === 1) {
    group(540, 675, -6, () => {
      c.fillStyle = "#599ab54d";
      for (let i = -1000; i <= 1000; i += 72) {
        c.fillRect(i, -1100, 2, 2200);
        c.fillRect(-900, i, 1800, 2);
      }
    });
    group(645, 889, -4, () => {
      c.fillStyle = "#efe4c8";
      c.fillRect(-297, -133, 682, 365);
      c.fillStyle = "#71685559";
      for (let i = -100; i < 220; i += 32) c.fillRect(-297, i, 682, 2);
    });
  }
  frames[p].forEach((f, i) =>
    picture(
      f,
      i,
      photos[i],
      p === 1 && i === 2 ? 14 : 0,
      p === 1 && i === 2 ? 112 : 0,
    ),
  );
  if (!p && overlay) picture([669, 424, 310, 410, 9], 3, overlay, 6, 6);
  if (p === 2) {
    const coords = [
      [75, 190, 34],
      [279, 110, 48],
      [457, 85, 31],
      [759, 116, 46],
      [930, 292, 66],
      [145, 458, 52],
      [175, 562, 31],
      [878, 476, 35],
      [1018, 581, 25],
      [69, 588, 23],
    ];
    for (const [x, y, s] of coords)
      for (const dy of [675, 0]) {
        group(x, y + dy, x % 63, () => {
          c.beginPath();
          for (let j = 0; j < 10; j++) {
            const a = (j * Math.PI) / 5,
              d = s * (j % 2 ? 0.53 : 1);
            c.lineTo(d * Math.sin(a), -d * Math.cos(a));
          }
          c.closePath();
          if (!dy) {
            c.fillStyle = gold;
            c.fill();
          } else {
            c.clip();
            c.rotate((-(x % 63) * Math.PI) / 180);
            c.drawImage(
              canvas,
              0,
              0,
              canvas.width,
              canvas.height,
              -x,
              -y - (story ? 285 : 0),
              1080,
              story ? 1920 : 1350,
            );
          }
        });
      }
  }
  for (const { x, y, r, size, kind } of stickers) {
    const tile = decals[kind];
    if (!tile) continue;
    group(x, y, r, () => {
      const f = size / Math.max(tile.width, tile.height),
        w = tile.width * f,
        h = tile.height * f;
      c.shadowBlur = 5;
      c.shadowColor = "#15070950";
      c.shadowOffsetY = 4;
      c.drawImage(tile, -w / 2, -h / 2, w, h);
    });
  }
  layout.forEach(({ x, y, w, h, size, r, color, script: joined, zoom }, i) =>
    group(x, y, r, () => {
      c.scale(zoom, zoom);
      if (p === 0 || p === 4) {
        c.shadowColor = "#201313";
        c.shadowBlur = 10;
        c.shadowOffsetY = 3;
      }
      words(
        [heading, note, year][i],
        w,
        h,
        size,
        0,
        0,
        joined ? script : hand,
        color,
        0,
      );
    }),
  );
  c.fillStyle = c.createPattern(texture(), "repeat")!;
  c.fillRect(0, -285, 1080, 1920);
}
