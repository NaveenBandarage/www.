import { pane as glass } from "./glass";
import { type Brush, paper, pen } from "./ink";

const neon = "#ffe7a1",
  mint = "#8fc7ae",
  tomato = "#ea7053",
  ochre = "#dfa447",
  blue = "#7194a5";
const colors = [tomato, ochre, mint, paper, blue, "#cc8185"];

// One 89 x 170 pane. The display is behind the pane, so the glass, flyers
// and the shadow of the awning can run across all of its contents.
export function display(
  c: Brush,
  shop: number,
  pane: number,
  x: number,
  accent: string,
  rand: () => number,
) {
  c.save();
  c.translate(x, 62);
  c.beginPath();
  c.rect(0, 0, 89, 170);
  c.clip();
  c.lineJoin = "round";
  const box = (
    u: number,
    v: number,
    w: number,
    h: number,
    col: string,
    outline = true,
  ) => {
    c.fillStyle = col;
    c.fillRect(u, v, w, h);
    if (outline) {
      c.strokeStyle = pen;
      c.lineWidth = 1.45;
      c.strokeRect(u, v, w, h);
    }
  };
  const dot = (
    u: number,
    v: number,
    r: number,
    col: string,
    outline = true,
  ) => {
    c.beginPath();
    c.arc(u, v, r, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
    if (outline) {
      c.lineWidth = 1.3;
      c.strokeStyle = pen;
      c.stroke();
    }
  };
  const oval = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  function text(
    label: string,
    u: number,
    v: number,
    size: number,
    color: string = paper,
  ) {
    c.font = "900 " + size + "px Arial,sans-serif";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(label, u, v, 81);
  }
  const palette = () => colors[Math.floor(rand() * colors.length)];
  box(
    0,
    0,
    89,
    170,
    [
      "#614747",
      "#3e5953",
      "#6e5346",
      "#46405b",
      "#475c79",
      "#674044",
      "#446057",
      "#604654",
      "#4e4542",
      "#645568",
      "#875d50",
    ][shop],
    false,
  );
  // Rear wall, overhead fixtures and a chalkboard.
  box(0, 58, 89, 1, pen, false);
  box(0, 61, 89, 57, "#262d4085", false);
  const arch = pane % 2 === 0;
  if (arch) {
    for (const u of [17, 68]) {
      box(u, 0, 1, 40, pen, false);
      dot(u, 47, 7, neon);
      box(u - 11, 37, 22, 9, accent);
      box(u - 12, 45, 24, 2, paper, false);
    }
  } else {
    box(13, 33, 63, 41, "#293241");
    for (let j = 0; j < 5; j++) {
      box(18, 39 + j * 6, rand() * 19 + 16, 1.4, "#ccd2bd", false);
      box(58, 39 + j * 6, 12, 1.4, "#c99e68", false);
    }
  }
  box(0, 145, 89, 25, "#474252");
  if (arch) {
    for (const x of [17, 68]) {
      const pool = c.createLinearGradient(0, 48, 0, 131);
      pool.addColorStop(0, "#ffb25158");
      pool.addColorStop(1, "#ffc77b00");
      c.fillStyle = pool;
      c.beginPath();
      c.moveTo(x - 11, 47);
      c.lineTo(x + 11, 47);
      c.lineTo(x + 36, 132);
      c.lineTo(x - 36, 132);
      c.fill();
    }
  }
  if (shop === 7 || shop === 3) {
    for (let j = 0; j < (shop === 7 ? 4 : 0); j++) {
      let u = -4;
      while (u < 89) {
        const h = 10 + rand() * 18,
          w = 4 + rand() * 6;
        box(u, 80 + j * 28 - h, w, h, palette());
        box(u + 1, 74 + j * 28, w - 2, 1.4, pen, false);
        u += w + 1;
      }
      box(0, 80 + j * 28, 89, 4, "#b4875d");
    }
    if (shop === 3) {
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 2; k++) {
          const u = 4 + k * 42,
            v = 68 + j * 41;
          box(u, v, 37, 37, palette());
          dot(u + 18, v + 18, 15, pen);
          dot(u + 18, v + 18, 11, "#4e4556");
          dot(u + 18, v + 18, 9, pen);
          dot(u + 18, v + 18, 5, palette());
          box(u + 2, v + 3, 8, 3, paper, false);
        }
    }
  } else if (shop === 4 && pane === 3) {
    // Folded laundry above a checkerboard counter and a rolling hamper.
    for (let j = 0; j < 5; j++)
      box(14 + j * 13, 61, 5, 35, j % 2 ? "#a37e56" : paper);
    box(0, 97, 89, 5, "#a09e92");
    box(0, 102, 89, 65, "#507180");
    for (let j = 0; j < 6; j++) {
      box(4 + rand() * 5, 92 - j * 5, 24 + rand() * 9, 5, j % 2 ? mint : paper);
    }
    box(38, 117, 47, 29, "#596c77");
    for (let j = 0; j < 7; j++) box(40 + j * 7, 119, 1.7, 26, paper, false);
    for (let j = 0; j < 4; j++) box(39, 120 + j * 8, 45, 1.2, paper, false);
    for (const x of [43, 79]) dot(x, 151, 5, pen, false);
    for (let j = 0; j < 12; j++)
      dot(43 + rand() * 32, 113 - rand() * 6, 4 + rand() * 3, palette());
    box(37, 116, 49, 3, ochre);
  } else if (shop === 4) {
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2; k++) {
        const u = k * 45,
          v = 70 + j * 46;
        box(u, v, 44, 46, "#b4bcaf");
        box(u + 3, v + 3, 38, 7, blue);
        dot(u + 22, v + 27, 16, paper);
        dot(u + 22, v + 27, 13, pen);
        dot(u + 22, v + 28, 10, blue);
        dot(u + 18, v + 27, 5, mint, false);
        box(u + 30, v + 5, 7, 2, tomato, false);
      }
  } else if (shop === 1 || shop === 6) {
    // Different shipments in each bay, with labels on the moving crate lids.
    if (pane === 2 || (pane === 1 && shop === 6)) {
      for (let j = 0; j < 10; j++) box(j * 10, 67, 1, 85, "#1e2a33", false);
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 3; k++) {
          const x = k * 30,
            y = 94 + row * 26;
          box(x + 1, y - 10, 28, 21, "#82513b");
          const skin = [
            tomato,
            ochre,
            "#95ac52",
            "#cd5641",
            "#a3839e",
            "#80a960",
          ][(k + row * 2 + pane) % 6];
          for (let n = 0; n < 8; n++) {
            const u = x + 4 + (n % 3) * 9 + rand() * 3,
              v = y - Math.floor(n / 3) * 8;
            dot(u, v, 5, skin);
            dot(u - 1, v - 2, 1.4, "#fff5bfaa", false);
          }
          box(x, y + 3, 30, 8, "#c18754");
          if (k === (row + 1) % 3) {
            box(x + 6, y + 2, 18, 9, paper);
            text(["$2", "99¢", "$3"][row], x + 15, y + 10, 7, pen);
          }
        }
      }
    } else {
      // Deli fridge and layered fruit boxes.
      for (let row = 0; row < 2; row++) {
        for (let k = 0; k < 8; k++) {
          const u = k * 11 + 1,
            y = 76 + 27 * row;
          const tone = palette();
          const neck = rand() > 0.52 ? 6 : 3;
          box(u + 2, y - neck, 4, neck, tone);
          box(u, y, 9, 16, tone);
          box(u, y + 5, 9, 7, neon, false);
        }
        box(0, 92 + 27 * row, 89, 4, pen);
      }
      for (let k = 0; k < 3; k++) {
        box(k * 30, 143, 30, 23, "#ae744b");
        const tone = [tomato, ochre, "#8da85f"][(pane + k) % 3];
        for (let j = 0; j < 8; j++)
          dot(
            k * 30 + 5 + (j % 3) * 9 + rand() * 3,
            146 - 9 * Math.floor(j / 3) + rand() * 4,
            5,
            tone,
          );
        box(k * 30, 149, 30, 8, "#d3a269");
      }
    }
  } else if (shop === 0 || shop === 2) {
    // Tiled kitchen, steel oven and a counter seen through the cases.
    for (let row = 0; row < 5; row++)
      for (let k = -1; k < 7; k++) {
        box(
          k * 15 + (row % 2) * 7,
          75 + row * 7,
          14,
          6,
          rand() < 0.73 ? "#ae8764" : "#c6a685",
          false,
        );
      }
    if (pane === 2) {
      box(8, 56, 74, 67, "#969895");
      for (let j = 0; j < 2; j++) {
        const y = 61 + j * 28;
        box(13, y, 64, 22, "#393440");
        box(20, y + 7, 42, 12, "#9b4231");
        box(20, y + 15, 42, 3, "#fd923f", false);
        box(16, y + 4, 50, 2, paper, false);
        dot(72, y + 15, 3, tomato);
      }
    } else if (pane === 1) {
      for (let j = 0; j < 6; j++) {
        box(7 + rand() * 3, 103 - j * 5, 51, 5, "#edc392");
        box(12, 104 - j * 5, 9, 2, accent, false);
      }
      for (const x of [66, 76]) {
        box(x, 89, 8, 19, accent);
        box(x + 2, 84, 4, 6, paper);
        box(x, 94, 8, 7, paper, false);
      }
    } else {
      // Booths at the ends of the store.
      box(6, 90, 81, 51, "#932e31");
      for (let j = 0; j < 8; j++) box(9 + j * 10, 92, 2, 38, "#bd694e", false);
      box(0, 109, 89, 4, paper);
      for (const x of [9, 18, 31]) {
        box(x, 98, 7, 11, x === 9 ? tomato : paper);
        box(x + 1, 95, 5, 4, "#6f7570");
      }
    }
    if (pane === 0 || pane === 1 || (pane === 3 && shop === 2)) {
      box(0, 108, 89, 59, "#473e3f");
      const tray = (v: number) => {
        oval(44, v + 4, 42, 11, pen);
        oval(44, v + 2, 41, 11, "#b8b5a4");
        if (shop === 0) {
          oval(44, v, 36, 10, "#944023");
          oval(44, v - 3, 36, 10, "#d48036");
          oval(44, v - 4, 33, 8, "#ffda89");
          for (let i = 0; i < 15; i++) {
            const a = i * 2.401,
              r = Math.sqrt(i / 15);
            oval(
              44 + 29 * r * Math.cos(a),
              v - 4 + 6 * r * Math.sin(a),
              2.9,
              1.45,
              i % 4 === 0 ? "#65804b" : "#c24133",
            );
          }
        } else {
          for (let j = 0; j < 2; j++)
            for (let k = 0; k < 4; k++) {
              const x = k * 18 + 13 + j * 4,
                y = v + j * 7 - 4;
              oval(x, y, 8, 5, "#bb6736");
              oval(x, y - 1, 7, 4, "#ecad58");
              oval(x, y - 1, 2.5, 1.6, "#7e4e42");
              dot(x - 3, y - 3, 0.9, paper, false);
            }
        }
      };
      tray(122);
      tray(150);
      for (const y of [105, 134, 161]) {
        box(0, y, 89, 4, "#778689");
        box(0, y, 89, 1.5, paper, false);
      }
      box(4, 109, 2, 52, "#ecffe6a0", false);
    } else {
      box(0, 114, 89, 7, "#df9f66");
      box(0, 121, 89, 47, "#aa6746");
      for (let i = 0; i < 12; i++) box(i * 8, 121, 1.5, 47, "#6a4141", false);
      if (pane === 3) {
        oval(44, 132, 19, 6, "#211b2a");
        oval(44, 129, 19, 5, "#cc4639");
        box(41, 136, 6, 33, blue);
        box(28, 159, 32, 2, pen, false);
      }
    }
  } else {
    box(0, 113, 89, 8, "#b78b6c");
    box(0, 121, 89, 41, "#875e49");
    for (let j = 0; j < 5; j++) {
      const u = 9 + 17 * j;
      if (shop === 9) {
        box(u - 4, 100, 9, 12, "#bb865b");
        dot(u, 96, 8, palette());
        dot(u, 86, 6, palette());
      } else if (shop === 10) {
        // Tea tins and a little clay pot behind the glass.
        if (j === 2) {
          dot(u + 6, 104, 6, "#ab553a");
          dot(u + 6, 104, 3, "#875d50", false);
          box(u - 13, 101, 8, 4, "#ab553a");
          dot(u - 1, 105, 8, "#ab553a");
          box(u - 7, 96, 12, 3, "#ab553a");
          dot(u - 1, 94, 2, "#ab553a");
        } else {
          box(u - 6, 85, 12, 27, j % 2 ? mint : tomato);
          box(u - 7, 85, 14, 4, ochre);
          box(u - 4, 93, 8, 12, paper);
          dot(u, 98, 2, tomato, false);
        }
      } else if (shop === 5) {
        dot(u, 106, 8, paper);
        box(u - 10, 94, 20, 9, "#594141", false);
        box(u - 9, 102, 17, 3, tomato);
        box(u - 3, 88, 1, 13, ochre, false);
        box(u + 1, 85, 1, 17, ochre, false);
      } else {
        dot(u + 6, 106, 5, paper);
        box(u - 6, 99, 11, 14, paper);
        box(u - 7, 98, 13, 3, pen);
        box(u - 6, 105, 11, 4, accent, false);
      }
      box(u, 123, 1, 37, "#694b40", false);
    }
  }
  // The paper notices sit outside the glass. Keep their ink intact even
  // when the reflected sky crosses the window at a grazing angle.
  const falloff = c.createLinearGradient(0, 0, 89, 0);
  falloff.addColorStop(0, "#10182c6b");
  falloff.addColorStop(0.25, "#171a2d00");
  falloff.addColorStop(0.8, "#171a2d00");
  falloff.addColorStop(1, "#14132664");
  c.fillStyle = falloff;
  c.fillRect(0, 0, 89, 170);
  const shade = c.createLinearGradient(0, 0, 0, 170);
  shade.addColorStop(0, "#151835e8");
  shade.addColorStop(0.42, "#20213d52");
  shade.addColorStop(0.75, "#674e4710");
  shade.addColorStop(1, "#2c294282");
  c.fillStyle = shade;
  c.fillRect(0, 0, 89, 170);
  glass(c, 0, 0, 89, 170, 0.38);
  box(2, 166, 88, 4, "#dbb589", false);
  if (pane === 0 || pane === 3) {
    c.translate(45, 60);
    c.rotate(pane === 0 ? -0.067 : 0.048);
    const words = [
      "SLICES",
      "24 HRS",
      "FRESH",
      "VINYL",
      "WASH",
      "RAMEN",
      "FRUIT",
      "USED",
      "ESPRESSO",
      "SUNDAES",
      "OOLONG",
    ];
    if (pane === 0) {
      box(-38, -13, 76, 27, accent);
      box(-36, -11, 72, 1, paper, false);
      box(-36, 11, 72, 1, paper, false);
      text(words[shop], 0, 6, shop === 8 ? 12 : 16);
    } else {
      box(-23, -16, 47, 47, paper);
      text(
        [
          "HOT",
          "SALE",
          "RYE",
          "LIVE",
          "DRY",
          "SOUP",
          "SALE",
          "READ",
          "BREW",
          "COLD",
          "TEA",
        ][shop],
        0,
        -1,
        13,
        accent,
      );
      for (let i = 0; i < 3; i++)
        box(-17, 6 + i * 6, 29 + rand() * 8, 2, pen, false);
      box(-9, -19, 18, 6, "#d6c6a7aa", false);
    }
  }
  c.restore();
}
