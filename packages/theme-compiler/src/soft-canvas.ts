import type { Canvas2DLike, GradientLike, Raster, TextMetricsLike } from '@idv7lol/theme-engine';
import { parseColor } from '@idv7lol/theme-engine';
import { flattenContour, type TrueTypeFont } from './font/ttf.js';

/**
 * A small software 2D canvas: the part of CanvasRenderingContext2D the theme engine uses
 * (theme-engine canvas.ts Canvas2DLike), drawn into RGBA pixels with plain TypeScript, so the
 * build can picture a theme without a browser. Paths are flattened to polygons and filled with
 * the nonzero rule at 4 sub-rows a pixel; strokes are the union of each segment's box, its joins
 * and caps. Gradients (linear, radial, conic), clipping, dashes, global alpha, pictures and texts
 * (outlines of the project's own fonts) are drawn; shadows (glows) are not.
 */

type Mat = [number, number, number, number, number, number];
interface Paint {
  kind: 'linear' | 'radial' | 'conic';
  args: number[];
  stops: Array<{ at: number; rgba: [number, number, number, number] }>;
}
interface State {
  m: Mat;
  fillStyle: string | GradientLike | object;
  strokeStyle: string | GradientLike | object;
  lineWidth: number;
  lineCap: 'butt' | 'round' | 'square';
  lineJoin: 'round' | 'bevel' | 'miter';
  globalAlpha: number;
  font: string;
  textAlign: Canvas2DLike['textAlign'];
  textBaseline: Canvas2DLike['textBaseline'];
  letterSpacing: string;
  dash: number[];
  clip: Float32Array | null;
}
interface SubPath {
  pts: number[];
  closed: boolean;
}

/** Returns the outline font for a CSS font family list and weight (100 to 900), or null. */
export type FontSource = (stack: string, weight: number) => TrueTypeFont | null;

const SUB = 4;
const TAU = Math.PI * 2;

function colourOf(s: string): [number, number, number, number] {
  try {
    const c = parseColor(s);
    return [c.r, c.g, c.b, c.a];
  } catch {
    return [0, 0, 0, 0];
  }
}

export class SoftCanvas implements Canvas2DLike {
  readonly width: number;
  readonly height: number;
  /** Premultiplied RGBA, 0 to 1. */
  readonly px: Float32Array;
  shadowColor = 'rgba(0,0,0,0)';
  shadowBlur = 0;
  shadowOffsetX = 0;
  shadowOffsetY = 0;
  private s: State;
  private stack: State[] = [];
  private path: SubPath[] = [];
  private cur: SubPath | null = null;
  private readonly cov: Float32Array;

  constructor(
    width: number,
    height: number,
    private readonly fonts: FontSource = () => null,
  ) {
    this.width = width;
    this.height = height;
    this.px = new Float32Array(width * height * 4);
    this.cov = new Float32Array(width * height);
    this.s = {
      m: [1, 0, 0, 1, 0, 0],
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '10px sans-serif',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      letterSpacing: '0px',
      dash: [],
      clip: null,
    };
  }

  /* ----- state ----- */
  get fillStyle(): string | GradientLike | object {
    return this.s.fillStyle;
  }
  set fillStyle(v: string | GradientLike | object) {
    this.s.fillStyle = v;
  }
  get strokeStyle(): string | GradientLike | object {
    return this.s.strokeStyle;
  }
  set strokeStyle(v: string | GradientLike | object) {
    this.s.strokeStyle = v;
  }
  get lineWidth(): number {
    return this.s.lineWidth;
  }
  set lineWidth(v: number) {
    if (v > 0 && isFinite(v)) this.s.lineWidth = v;
  }
  get lineCap(): 'butt' | 'round' | 'square' {
    return this.s.lineCap;
  }
  set lineCap(v: 'butt' | 'round' | 'square') {
    this.s.lineCap = v;
  }
  get lineJoin(): 'round' | 'bevel' | 'miter' {
    return this.s.lineJoin;
  }
  set lineJoin(v: 'round' | 'bevel' | 'miter') {
    this.s.lineJoin = v;
  }
  get globalAlpha(): number {
    return this.s.globalAlpha;
  }
  set globalAlpha(v: number) {
    if (v >= 0 && v <= 1) this.s.globalAlpha = v;
  }
  get font(): string {
    return this.s.font;
  }
  set font(v: string) {
    this.s.font = v;
  }
  get textAlign(): Canvas2DLike['textAlign'] {
    return this.s.textAlign;
  }
  set textAlign(v: Canvas2DLike['textAlign']) {
    this.s.textAlign = v;
  }
  get textBaseline(): Canvas2DLike['textBaseline'] {
    return this.s.textBaseline;
  }
  set textBaseline(v: Canvas2DLike['textBaseline']) {
    this.s.textBaseline = v;
  }
  get letterSpacing(): string {
    return this.s.letterSpacing;
  }
  set letterSpacing(v: string) {
    this.s.letterSpacing = v;
  }

  save(): void {
    this.stack.push({ ...this.s, m: [...this.s.m] as Mat, dash: [...this.s.dash] });
  }
  restore(): void {
    const s = this.stack.pop();
    if (s) this.s = s;
  }

  /* ----- transform ----- */
  private mul(n: Mat): void {
    const [a, b, c, d, e, f] = this.s.m;
    this.s.m = [
      a * n[0] + c * n[1],
      b * n[0] + d * n[1],
      a * n[2] + c * n[3],
      b * n[2] + d * n[3],
      a * n[4] + c * n[5] + e,
      b * n[4] + d * n[5] + f,
    ];
  }
  translate(x: number, y: number): void {
    this.mul([1, 0, 0, 1, x, y]);
  }
  rotate(r: number): void {
    const c = Math.cos(r);
    const s = Math.sin(r);
    this.mul([c, s, -s, c, 0, 0]);
  }
  scale(x: number, y: number): void {
    this.mul([x, 0, 0, y, 0, 0]);
  }
  private tx(x: number, y: number): [number, number] {
    const m = this.s.m;
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  }
  /** How many device pixels one user unit is, about. */
  private unit(): number {
    const m = this.s.m;
    return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
  }

  /* ----- paths ----- */
  beginPath(): void {
    this.path = [];
    this.cur = null;
  }
  closePath(): void {
    if (!this.cur || this.cur.pts.length < 2) return;
    this.cur.closed = true;
    const x = this.cur.pts[0]!;
    const y = this.cur.pts[1]!;
    this.cur = { pts: [x, y], closed: false };
    this.path.push(this.cur);
  }
  private devMoveTo(x: number, y: number): void {
    this.cur = { pts: [x, y], closed: false };
    this.path.push(this.cur);
  }
  private devLineTo(x: number, y: number): void {
    if (!this.cur) return this.devMoveTo(x, y);
    const p = this.cur.pts;
    if (p[p.length - 2] === x && p[p.length - 1] === y) return;
    p.push(x, y);
  }
  moveTo(x: number, y: number): void {
    const [a, b] = this.tx(x, y);
    this.devMoveTo(a, b);
  }
  lineTo(x: number, y: number): void {
    const [a, b] = this.tx(x, y);
    this.devLineTo(a, b);
  }
  private lastUser(): [number, number] | null {
    if (!this.cur || !this.cur.pts.length) return null;
    const p = this.cur.pts;
    // back to user space through the inverse transform
    const m = this.s.m;
    const det = m[0] * m[3] - m[1] * m[2] || 1;
    const x = p[p.length - 2]! - m[4];
    const y = p[p.length - 1]! - m[5];
    return [(m[3] * x - m[2] * y) / det, (-m[1] * x + m[0] * y) / det];
  }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    const from = this.lastUser() ?? [cx, cy];
    if (!this.cur) this.moveTo(from[0], from[1]);
    const n = Math.max(
      4,
      Math.min(32, Math.ceil((Math.hypot(x - from[0], y - from[1]) * this.unit()) / 3)),
    );
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      this.lineTo(
        u * u * from[0] + 2 * u * t * cx + t * t * x,
        u * u * from[1] + 2 * u * t * cy + t * t * y,
      );
    }
  }
  ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    start: number,
    end: number,
    ccw = false,
  ): void {
    if (!(rx >= 0 && ry >= 0)) return;
    let sweep = end - start;
    if (!ccw) {
      if (sweep >= TAU) sweep = TAU;
      else {
        sweep %= TAU;
        if (sweep < 0) sweep += TAU;
      }
    } else if (sweep <= -TAU) sweep = -TAU;
    else {
      sweep %= TAU;
      if (sweep > 0) sweep -= TAU;
    }
    const r = Math.max(rx, ry) * this.unit();
    const n = Math.max(2, Math.min(720, Math.ceil((Math.abs(sweep) * Math.max(4, r)) / 2.5)));
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = start + (sweep * i) / n;
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      const px = x + ex * cr - ey * sr;
      const py = y + ex * sr + ey * cr;
      if (i === 0 && !this.cur) this.moveTo(px, py);
      else this.lineTo(px, py);
    }
  }
  arc(x: number, y: number, r: number, start: number, end: number, ccw = false): void {
    this.ellipse(x, y, r, r, 0, start, end, ccw);
  }
  rect(x: number, y: number, w: number, h: number): void {
    this.moveTo(x, y);
    this.lineTo(x + w, y);
    this.lineTo(x + w, y + h);
    this.lineTo(x, y + h);
    this.closePath();
  }
  roundRect(x: number, y: number, w: number, h: number, radii?: number | number[]): void {
    const list = Array.isArray(radii) ? radii : [radii ?? 0];
    const rr = (i: number): number =>
      Math.max(0, Math.min(Math.abs(w) / 2, Math.abs(h) / 2, Number(list[i % list.length]) || 0));
    const [tl, tr, br, bl] = [
      rr(0),
      rr(1),
      rr(list.length > 2 ? 2 : 0),
      rr(list.length > 3 ? 3 : 1),
    ];
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    if (tr) this.arc(x + w - tr, y + tr, tr, -Math.PI / 2, 0);
    this.lineTo(x + w, y + h - br);
    if (br) this.arc(x + w - br, y + h - br, br, 0, Math.PI / 2);
    this.lineTo(x + bl, y + h);
    if (bl) this.arc(x + bl, y + h - bl, bl, Math.PI / 2, Math.PI);
    this.lineTo(x, y + tl);
    if (tl) this.arc(x + tl, y + tl, tl, Math.PI, Math.PI * 1.5);
    this.closePath();
  }

  /* ----- rasterising ----- */

  /**
   * Coverage of polygons (device px, implicitly closed) by the nonzero rule, max-combined into
   * this.cov. Returns the box it touched, or null.
   */
  private raster(polys: number[][], box: number[] | null): number[] | null {
    const edges: number[] = [];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of polys) {
      const n = p.length >> 1;
      if (n < 3) continue;
      for (let i = 0; i < n; i++) {
        const ax = p[i * 2]!;
        const ay = p[i * 2 + 1]!;
        const j = (i + 1) % n;
        const bx = p[j * 2]!;
        const by = p[j * 2 + 1]!;
        if (!isFinite(ax + ay + bx + by)) continue;
        x0 = Math.min(x0, ax);
        x1 = Math.max(x1, ax);
        y0 = Math.min(y0, ay);
        y1 = Math.max(y1, ay);
        if (ay !== by) edges.push(ax, ay, bx, by);
      }
    }
    if (!edges.length) return box;
    const W = this.width;
    const ry0 = Math.max(0, Math.floor(y0));
    const ry1 = Math.min(this.height - 1, Math.ceil(y1));
    const rx0 = Math.max(0, Math.floor(x0));
    const rx1 = Math.min(W - 1, Math.ceil(x1));
    if (ry1 < ry0 || rx1 < rx0) return box;
    const row = new Float32Array(rx1 - rx0 + 2);
    const xs: Array<[number, number]> = [];
    for (let py = ry0; py <= ry1; py++) {
      row.fill(0);
      let any = false;
      for (let s = 0; s < SUB; s++) {
        const yy = py + (s + 0.5) / SUB;
        xs.length = 0;
        for (let e = 0; e < edges.length; e += 4) {
          const ay = edges[e + 1]!;
          const by = edges[e + 3]!;
          if ((yy < ay && yy < by) || (yy >= ay && yy >= by)) continue;
          const ax = edges[e]!;
          const bx = edges[e + 2]!;
          xs.push([ax + ((yy - ay) * (bx - ax)) / (by - ay), by > ay ? 1 : -1]);
        }
        if (xs.length < 2) continue;
        xs.sort((a, b) => a[0] - b[0]);
        let wind = 0;
        for (let k = 0; k < xs.length - 1; k++) {
          wind += xs[k]![1];
          if (!wind) continue;
          const a = Math.max(rx0, xs[k]![0]);
          const b = Math.min(rx1 + 1, xs[k + 1]![0]);
          if (b <= a) continue;
          any = true;
          const ia = Math.floor(a);
          const ib = Math.floor(b);
          if (ia === ib) row[ia - rx0]! += (b - a) / SUB;
          else {
            row[ia - rx0]! += (ia + 1 - a) / SUB;
            for (let q = ia + 1; q < ib; q++) row[q - rx0]! += 1 / SUB;
            if (ib <= rx1) row[ib - rx0]! += (b - ib) / SUB;
          }
        }
      }
      if (!any) continue;
      const base = py * W;
      for (let q = rx0; q <= rx1; q++) {
        const v = Math.min(1, row[q - rx0]!);
        if (v > this.cov[base + q]!) this.cov[base + q] = v;
      }
    }
    if (!box) return [rx0, ry0, rx1, ry1];
    return [
      Math.min(box[0]!, rx0),
      Math.min(box[1]!, ry0),
      Math.max(box[2]!, rx1),
      Math.max(box[3]!, ry1),
    ];
  }

  private paintOf(style: string | GradientLike | object): Paint | [number, number, number, number] {
    if (typeof style === 'string') return colourOf(style);
    const p = style as Partial<Paint>;
    if (p && p.kind && p.stops) return p as Paint;
    return [0, 0, 0, 1];
  }

  /** Paint this.cov over `box` with `style`, then clear the coverage. */
  private composite(box: number[] | null, style: string | GradientLike | object): void {
    if (!box) return;
    const paint = this.paintOf(style);
    const solid = Array.isArray(paint) ? paint : null;
    const grad = Array.isArray(paint) ? null : paint;
    const m = this.s.m;
    const det = m[0] * m[3] - m[1] * m[2] || 1;
    const ga = this.s.globalAlpha;
    const clip = this.s.clip;
    const W = this.width;
    const col: [number, number, number, number] = [0, 0, 0, 0];
    for (let y = box[1]!; y <= box[3]!; y++)
      for (let x = box[0]!; x <= box[2]!; x++) {
        const i = y * W + x;
        let c = this.cov[i]!;
        if (!c) continue;
        this.cov[i] = 0;
        if (clip) c *= clip[i]!;
        if (c <= 0) continue;
        let src = solid;
        if (grad) {
          const dx = x + 0.5 - m[4];
          const dy = y + 0.5 - m[5];
          gradientAt(grad, (m[3] * dx - m[2] * dy) / det, (-m[1] * dx + m[0] * dy) / det, col);
          src = col;
        }
        const a = src![3] * c * ga;
        if (a <= 0) continue;
        const o = i * 4;
        const k = 1 - a;
        this.px[o] = (src![0] / 255) * a + this.px[o]! * k;
        this.px[o + 1] = (src![1] / 255) * a + this.px[o + 1]! * k;
        this.px[o + 2] = (src![2] / 255) * a + this.px[o + 2]! * k;
        this.px[o + 3] = a + this.px[o + 3]! * k;
      }
  }

  private polygons(): number[][] {
    return this.path.filter((p) => p.pts.length >= 6).map((p) => p.pts);
  }

  fill(): void {
    this.composite(this.raster(this.polygons(), null), this.s.fillStyle);
  }

  clip(): void {
    const box = this.raster(this.polygons(), null);
    const next = new Float32Array(this.width * this.height);
    if (box)
      for (let y = box[1]!; y <= box[3]!; y++)
        for (let x = box[0]!; x <= box[2]!; x++) {
          const i = y * this.width + x;
          next[i] = this.cov[i]! * (this.s.clip ? this.s.clip[i]! : 1);
          this.cov[i] = 0;
        }
    this.s.clip = next;
  }

  /** The dashes of one polyline (device px): the pieces drawn. */
  private dashed(pts: number[], closed: boolean): number[][] {
    const pattern = this.s.dash.map((d) => d * this.unit());
    const line = closed ? [...pts, pts[0]!, pts[1]!] : pts;
    if (!pattern.length || pattern.every((d) => d <= 0)) return [line];
    const out: number[][] = [];
    let k = 0;
    let left = pattern[0]!;
    let on = true;
    let piece: number[] = [line[0]!, line[1]!];
    for (let i = 2; i < line.length; i += 2) {
      let ax = line[i - 2]!;
      let ay = line[i - 1]!;
      const bx = line[i]!;
      const by = line[i + 1]!;
      let len = Math.hypot(bx - ax, by - ay);
      while (len > left) {
        const t = left / len;
        ax += (bx - ax) * t;
        ay += (by - ay) * t;
        len -= left;
        if (on) {
          piece.push(ax, ay);
          out.push(piece);
        }
        piece = [ax, ay];
        on = !on;
        k = (k + 1) % pattern.length;
        left = pattern[k]! || 0.001;
      }
      left -= len;
      if (on) piece.push(bx, by);
      else piece = [bx, by];
    }
    if (on && piece.length >= 4) out.push(piece);
    return out;
  }

  stroke(): void {
    const hw = (this.s.lineWidth * this.unit()) / 2;
    const polys: number[][] = [];
    const disc = (x: number, y: number): void => {
      const n = Math.max(8, Math.min(48, Math.ceil(hw * 2)));
      const p: number[] = [];
      for (let i = 0; i < n; i++)
        p.push(x + Math.cos((i / n) * TAU) * hw, y + Math.sin((i / n) * TAU) * hw);
      polys.push(p);
    };
    for (const sp of this.path) {
      const dashOn = this.s.dash.length > 0;
      for (const pts of this.dashed(sp.pts, sp.closed)) {
        const n = pts.length >> 1;
        if (n < 2) continue;
        const closedLine = sp.closed && !dashOn;
        for (let i = 0; i < n - 1; i++) {
          let ax = pts[i * 2]!;
          let ay = pts[i * 2 + 1]!;
          let bx = pts[i * 2 + 2]!;
          let by = pts[i * 2 + 3]!;
          const len = Math.hypot(bx - ax, by - ay);
          if (!len) continue;
          const ux = (bx - ax) / len;
          const uy = (by - ay) / len;
          if (this.s.lineCap === 'square' && !closedLine) {
            if (i === 0) {
              ax -= ux * hw;
              ay -= uy * hw;
            }
            if (i === n - 2) {
              bx += ux * hw;
              by += uy * hw;
            }
          }
          const nx = -uy * hw;
          const ny = ux * hw;
          polys.push([ax + nx, ay + ny, bx + nx, by + ny, bx - nx, by - ny, ax - nx, ay - ny]);
          // the join at b with the next segment
          const last = i === n - 2;
          if (!last || closedLine) {
            const j = last ? 1 : i + 2;
            const cx = pts[j * 2]!;
            const cy = pts[j * 2 + 1]!;
            const l2 = Math.hypot(cx - bx, cy - by);
            if (!l2) continue;
            if (this.s.lineJoin === 'round') disc(bx, by);
            else {
              const mx = (-(cy - by) / l2) * hw;
              const my = ((cx - bx) / l2) * hw;
              polys.push([bx, by, bx + nx, by + ny, bx + mx, by + my]);
              polys.push([bx, by, bx - nx, by - ny, bx - mx, by - my]);
            }
          }
        }
        if (this.s.lineCap === 'round' && !closedLine) {
          disc(pts[0]!, pts[1]!);
          disc(pts[(n - 1) * 2]!, pts[(n - 1) * 2 + 1]!);
        }
      }
    }
    let box: number[] | null = null;
    // each piece by itself (they are convex), max-combined: their union
    for (const p of polys) box = this.raster([p], box);
    this.composite(box, this.s.strokeStyle);
  }

  clearRect(x: number, y: number, w: number, h: number): void {
    const [ax, ay] = this.tx(x, y);
    const [bx, by] = this.tx(x + w, y + h);
    for (
      let py = Math.max(0, Math.round(Math.min(ay, by)));
      py < Math.min(this.height, Math.round(Math.max(ay, by)));
      py++
    )
      for (
        let q = Math.max(0, Math.round(Math.min(ax, bx)));
        q < Math.min(this.width, Math.round(Math.max(ax, bx)));
        q++
      )
        this.px.fill(0, (py * this.width + q) * 4, (py * this.width + q) * 4 + 4);
  }
  fillRect(x: number, y: number, w: number, h: number): void {
    const keep = this.path;
    const cur = this.cur;
    this.beginPath();
    this.rect(x, y, w, h);
    this.fill();
    this.path = keep;
    this.cur = cur;
  }
  strokeRect(x: number, y: number, w: number, h: number): void {
    const keep = this.path;
    const cur = this.cur;
    this.beginPath();
    this.rect(x, y, w, h);
    this.stroke();
    this.path = keep;
    this.cur = cur;
  }
  setLineDash(segments: number[]): void {
    const ok = segments.filter((v) => isFinite(v) && v >= 0);
    this.s.dash = ok.length % 2 ? [...ok, ...ok] : ok;
  }

  /* ----- gradients ----- */
  private gradient(kind: Paint['kind'], args: number[]): GradientLike {
    const g: Paint & GradientLike = {
      kind,
      args,
      stops: [],
      addColorStop(at: number, color: string) {
        g.stops.push({ at: Math.max(0, Math.min(1, at)), rgba: colourOf(color) });
        g.stops.sort((a, b) => a.at - b.at);
      },
    };
    return g;
  }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): GradientLike {
    return this.gradient('linear', [x0, y0, x1, y1]);
  }
  createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): GradientLike {
    return this.gradient('radial', [x0, y0, r0, x1, y1, r1]);
  }
  createConicGradient(start: number, x: number, y: number): GradientLike {
    return this.gradient('conic', [start, x, y]);
  }

  /* ----- pictures ----- */
  drawImage(image: unknown, ...a: number[]): void {
    const img = image as Raster | null;
    if (!img || !img.data || !(img.width > 0 && img.height > 0)) return;
    let [sx, sy, sw, sh] = [0, 0, img.width, img.height];
    let dx: number, dy: number, dw: number, dh: number;
    if (a.length >= 8)
      [sx, sy, sw, sh, dx, dy, dw, dh] = a as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
    else if (a.length >= 4) [dx, dy, dw, dh] = a as [number, number, number, number];
    else {
      [dx, dy] = [a[0] ?? 0, a[1] ?? 0];
      [dw, dh] = [img.width, img.height];
    }
    if (!(dw && dh && sw > 0 && sh > 0)) return;
    const m = this.s.m;
    const det = m[0] * m[3] - m[1] * m[2] || 1;
    const corners = [
      this.tx(dx, dy),
      this.tx(dx + dw, dy),
      this.tx(dx, dy + dh),
      this.tx(dx + dw, dy + dh),
    ];
    const x0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0]))));
    const x1 = Math.min(this.width - 1, Math.ceil(Math.max(...corners.map((c) => c[0]))));
    const y0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))));
    const y1 = Math.min(this.height - 1, Math.ceil(Math.max(...corners.map((c) => c[1]))));
    const ga = this.s.globalAlpha;
    const clip = this.s.clip;
    const d = img.data;
    const offs = [0.25, 0.75];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let al = 0;
        let hits = 0;
        for (const oy of offs)
          for (const ox of offs) {
            const px = x + ox - m[4];
            const py = y + oy - m[5];
            const ux = (m[3] * px - m[2] * py) / det;
            const uy = (-m[1] * px + m[0] * py) / det;
            const fx = (ux - dx) / dw;
            const fy = (uy - dy) / dh;
            if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) continue;
            const ix = Math.min(img.width - 1, Math.max(0, Math.floor(sx + fx * sw)));
            const iy = Math.min(img.height - 1, Math.max(0, Math.floor(sy + fy * sh)));
            const o = (iy * img.width + ix) * 4;
            const pa = d[o + 3]! / 255;
            r += (d[o]! / 255) * pa;
            g += (d[o + 1]! / 255) * pa;
            b += (d[o + 2]! / 255) * pa;
            al += pa;
            hits++;
          }
        if (!hits) continue;
        let k = ga / 4;
        if (clip) k *= clip[y * this.width + x]!;
        if (!(k > 0)) continue;
        const o = (y * this.width + x) * 4;
        const a2 = al * k;
        this.px[o] = r * k + this.px[o]! * (1 - a2);
        this.px[o + 1] = g * k + this.px[o + 1]! * (1 - a2);
        this.px[o + 2] = b * k + this.px[o + 2]! * (1 - a2);
        this.px[o + 3] = a2 + this.px[o + 3]! * (1 - a2);
      }
  }

  /* ----- text ----- */
  private fontNow(): { face: TrueTypeFont | null; size: number } {
    const m = /(?:(\d{3})\s+)?(?:bold\s+)?([\d.]+)px\s+(.*)$/.exec(this.s.font);
    const weight = m && m[1] ? Number(m[1]) : /bold/.test(this.s.font) ? 700 : 400;
    const size = m ? Number(m[2]) : 10;
    return { face: this.fonts(m ? m[3]! : this.s.font, weight), size };
  }
  private spacing(): number {
    return parseFloat(this.s.letterSpacing) || 0;
  }
  private advanceOf(face: TrueTypeFont | null, size: number, text: string): number {
    const chars = [...text];
    const sp = this.spacing() * chars.length;
    if (!face) return chars.length * size * 0.55 + sp;
    const k = size / face.unitsPerEm;
    let w = 0;
    for (const ch of chars) w += face.advance(face.glyphIndex(ch.codePointAt(0)!)) * k;
    return w + sp;
  }
  measureText(text: string): TextMetricsLike {
    const f = this.fontNow();
    return { width: this.advanceOf(f.face, f.size, text) };
  }
  fillText(text: string, x: number, y: number, maxWidth?: number): void {
    const { face, size } = this.fontNow();
    if (!face || !text) return;
    const k = size / face.unitsPerEm;
    let width = this.advanceOf(face, size, text);
    let squeeze = 1;
    if (maxWidth !== undefined && maxWidth > 0 && width > maxWidth) {
      squeeze = maxWidth / width;
      width = maxWidth;
    }
    const al = this.s.textAlign;
    let pen = al === 'center' ? x - width / 2 : al === 'right' || al === 'end' ? x - width : x;
    const asc = face.ascender * k;
    const desc = face.descender * k;
    const bl = this.s.textBaseline;
    const base =
      bl === 'top'
        ? y + asc
        : bl === 'hanging'
          ? y + asc * 0.8
          : bl === 'middle'
            ? y + (asc + desc) / 2
            : bl === 'bottom' || bl === 'ideographic'
              ? y + desc
              : y;
    const polys: number[][] = [];
    const sp = this.spacing();
    for (const ch of text) {
      const gi = face.glyphIndex(ch.codePointAt(0)!);
      const g = face.outline(gi);
      for (const contour of g.contours) {
        const flat = flattenContour(
          contour,
          Math.max(2, Math.min(8, Math.ceil((size * this.unit()) / 12))),
        );
        const p: number[] = [];
        for (const [fx, fy] of flat) {
          const [dx, dy] = this.tx(pen + fx * k * squeeze, base - fy * k);
          p.push(dx, dy);
        }
        polys.push(p);
      }
      pen += (face.advance(gi) * k + sp) * squeeze;
    }
    this.composite(this.raster(polys, null), this.s.fillStyle);
  }

  /** The picture as straight-alpha RGBA8 over `background` (an opaque [r, g, b]). */
  toRgba(background: [number, number, number] = [0, 0, 0]): Uint8Array {
    const out = new Uint8Array(this.width * this.height * 4);
    for (let i = 0; i < this.width * this.height; i++) {
      const a = this.px[i * 4 + 3]!;
      for (let c = 0; c < 3; c++)
        out[i * 4 + c] = Math.round(
          Math.min(1, this.px[i * 4 + c]! + (background[c]! / 255) * (1 - a)) * 255,
        );
      out[i * 4 + 3] = 255;
    }
    return out;
  }
}

function gradientAt(g: Paint, x: number, y: number, out: [number, number, number, number]): void {
  let t: number;
  const a = g.args;
  if (g.kind === 'linear') {
    const dx = a[2]! - a[0]!;
    const dy = a[3]! - a[1]!;
    const l2 = dx * dx + dy * dy;
    t = l2 ? ((x - a[0]!) * dx + (y - a[1]!) * dy) / l2 : 0;
  } else if (g.kind === 'radial') {
    const span = a[5]! - a[2]!;
    t = span ? (Math.hypot(x - a[3]!, y - a[4]!) - a[2]!) / span : 1;
  } else {
    let ang = Math.atan2(y - a[2]!, x - a[1]!) - a[0]!;
    ang %= TAU;
    if (ang < 0) ang += TAU;
    t = ang / TAU;
  }
  const st = g.stops;
  if (!st.length) {
    out[0] = out[1] = out[2] = out[3] = 0;
    return;
  }
  t = Math.max(0, Math.min(1, t));
  let i = 0;
  while (i < st.length - 1 && st[i + 1]!.at < t) i++;
  const s0 = st[i]!;
  const s1 = st[Math.min(st.length - 1, i + 1)]!;
  const f = t <= s0.at || s1.at <= s0.at ? (t <= s0.at ? 0 : 1) : (t - s0.at) / (s1.at - s0.at);
  for (let c = 0; c < 4; c++)
    out[c] = s0.rgba[c]! + (s1.rgba[c]! - s0.rgba[c]!) * Math.max(0, Math.min(1, f));
}
