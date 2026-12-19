// Pixel spectators are drawn once per matchup. Each small stand is
// projected at its own yard line so the crowd stays planted as play moves.
export function stand(kit: string, trim: string, snow: boolean) {
  const art = document.createElement("canvas");
  art.width = 64;
  art.height = 33;
  const c = art.getContext("2d")!;
  const ink = "#132140";
  const box = (x: number, y: number, w: number, h: number, fill: string) => {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  };
  box(3, 17, 58, 13, ink);
  for (let row = 0; row < 2; row++) {
    const y = 4 + row * 10;
    box(0, y + 9, 64, 3, "#27375b");
    box(0, y + 8, 64, 2, snow ? "#fff" : "#b2c2cb");
    for (let i = 0; i < 7; i++) {
      const x = 3 + 8 * i + row * 2;
      const color = [kit, trim, "#fdf6d5", kit, "#ff6b33"][(i + row * 3) % 5];
      box(x, y, 6, 9, ink);
      box(
        x + 1,
        y + 1,
        4,
        4,
        ["#f2a568", "#b3653c", "#ffcea2"][(2 * i + row) % 3],
      );
      box(x, y - 1, 6, 2, i % 3 ? "#432a32" : color);
      box(x + 1, y + 5, 4, 4, color);
      if ((i + row) % 3 === 0) {
        box(x - 1, y + 1, 1, 5, color);
        box(x + 6, y, 1, 6, color);
      }
      if (row === 0 && i === 5) {
        box(x - 2, 0, 1, 10, ink);
        box(x - 1, 0, 8, 3, kit);
        box(x, 1, 4, 1, trim);
      }
    }
  }
  box(1, 25, 62, 6, ink);
  box(2, 25, 60, 5, kit);
  for (let i = 3; i < 61; i += 8) {
    box(i, 26, 5, 1, trim);
    box(i + 1, 27, 3, 1, trim);
    box(i + 2, 28, 1, 1, trim);
  }
  box(2, 31, 2, 2, ink);
  box(60, 31, 2, 2, ink);
  return art;
}
