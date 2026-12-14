// node_modules/pts/dist/index.mjs
/*! Copyright © 2017-present William Ngan and contributors.
Licensed under Apache 2.0 License.
See https://github.com/williamngan/pts for details. */
var Vec = class Vec2 {
  static add(a, b) {
    if (typeof b == "number") for (let i = 0, len = a.length; i < len; i++) a[i] += b;
    else for (let i = 0, len = a.length; i < len; i++) a[i] += b[i] || 0;
    return a;
  }
  static subtract(a, b) {
    if (typeof b == "number") for (let i = 0, len = a.length; i < len; i++) a[i] -= b;
    else for (let i = 0, len = a.length; i < len; i++) a[i] -= b[i] || 0;
    return a;
  }
  static multiply(a, b) {
    if (typeof b == "number") for (let i = 0, len = a.length; i < len; i++) a[i] *= b;
    else {
      if (a.length != b.length) throw new Error(`Cannot do element-wise multiply since the array lengths don't match: ${a.toString()} multiply-with ${b.toString()}`);
      for (let i = 0, len = a.length; i < len; i++) a[i] *= b[i];
    }
    return a;
  }
  static divide(a, b) {
    if (typeof b == "number") {
      if (b === 0) throw new Error("Cannot divide by zero");
      for (let i = 0, len = a.length; i < len; i++) a[i] /= b;
    } else {
      if (a.length != b.length) throw new Error(`Cannot do element-wise divide since the array lengths don't match. ${a.toString()} divide-by ${b.toString()}`);
      for (let i = 0, len = a.length; i < len; i++) a[i] /= b[i];
    }
    return a;
  }
  static dot(a, b) {
    if (a.length != b.length) throw new Error("Array lengths don't match");
    let d = 0;
    for (let i = 0, len = a.length; i < len; i++) d += a[i] * b[i];
    return d;
  }
  static cross2D(a, b) {
    return a[0] * b[1] - a[1] * b[0];
  }
  static cross(a, b) {
    return new Pt(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]);
  }
  static magnitude(a) {
    return Math.sqrt(Vec2.dot(a, a));
  }
  static unit(a, magnitude = void 0) {
    const m = magnitude === void 0 ? Vec2.magnitude(a) : magnitude;
    if (m === 0) return a;
    return Vec2.divide(a, m);
  }
  static abs(a) {
    return Vec2.map(a, Math.abs);
  }
  static floor(a) {
    return Vec2.map(a, Math.floor);
  }
  static ceil(a) {
    return Vec2.map(a, Math.ceil);
  }
  static round(a) {
    return Vec2.map(a, Math.round);
  }
  static max(a) {
    let m = -Infinity;
    let index = 0;
    for (let i = 0, len = a.length; i < len; i++) if (a[i] >= m) {
      m = a[i];
      index = i;
    }
    return {
      value: m,
      index
    };
  }
  static min(a) {
    let m = Infinity;
    let index = 0;
    for (let i = 0, len = a.length; i < len; i++) if (a[i] <= m) {
      m = a[i];
      index = i;
    }
    return {
      value: m,
      index
    };
  }
  static sum(a) {
    let s = 0;
    for (let i = 0, len = a.length; i < len; i++) s += a[i];
    return s;
  }
  static map(a, fn) {
    for (let i = 0, len = a.length; i < len; i++) a[i] = fn(a[i], i, a);
    return a;
  }
};
var Mat = class Mat2 {
  constructor() {
    this.reset();
  }
  get value() {
    return this._33;
  }
  get domMatrix() {
    return new DOMMatrix(Mat2.toDOMMatrix(this._33));
  }
  reset() {
    this._33 = Mat2.scale2DMatrix(1, 1);
  }
  scale2D(val, at = [0, 0]) {
    var _val$, _val$2;
    const m = Mat2.scaleAt2DMatrix((_val$ = val[0]) !== null && _val$ !== void 0 ? _val$ : 1, (_val$2 = val[1]) !== null && _val$2 !== void 0 ? _val$2 : 1, at);
    this._33 = Mat2.multiply(this._33, m);
    return this;
  }
  rotate2D(ang, at = [0, 0]) {
    const m = Mat2.rotateAt2DMatrix(Math.cos(ang), Math.sin(ang), at);
    this._33 = Mat2.multiply(this._33, m);
    return this;
  }
  translate2D(val) {
    const m = Mat2.translate2DMatrix(val[0] || 0, val[1] || 0);
    this._33 = Mat2.multiply(this._33, m);
    return this;
  }
  shear2D(val, at = [0, 0]) {
    var _val$3, _val$4;
    const m = Mat2.shearAt2DMatrix(Math.tan((_val$3 = val[0]) !== null && _val$3 !== void 0 ? _val$3 : 0), Math.tan((_val$4 = val[1]) !== null && _val$4 !== void 0 ? _val$4 : 0), at);
    this._33 = Mat2.multiply(this._33, m);
    return this;
  }
  static add(a, b) {
    if (typeof b != "number") {
      if (a[0].length != b[0].length) throw new Error("Cannot add matrix if rows' and columns' size don't match.");
      if (a.length != b.length) throw new Error("Cannot add matrix if rows' and columns' size don't match.");
    }
    const g = new Group();
    const isNum2 = typeof b == "number";
    for (let i = 0, len = a.length; i < len; i++) g.push(a[i].$add(isNum2 ? b : b[i]));
    return g;
  }
  static multiply(a, b, transposed = false, elementwise = false) {
    const g = new Group();
    if (typeof b != "number") {
      if (elementwise) {
        if (a.length != b.length) throw new Error("Cannot multiply matrix element-wise because the matrices' sizes don't match.");
        for (let ai = 0, alen = a.length; ai < alen; ai++) g.push(a[ai].$multiply(b[ai]));
      } else {
        if (!transposed && a[0].length != b.length) throw new Error("Cannot multiply matrix if rows in matrix-a don't match columns in matrix-b.");
        if (transposed && a[0].length != b[0].length) throw new Error("Cannot multiply matrix if transposed and the columns in both matrices don't match.");
        if (!transposed) b = Mat2.transpose(b);
        for (let ai = 0, alen = a.length; ai < alen; ai++) {
          const p = Pt.make(b.length, 0);
          for (let bi = 0, blen = b.length; bi < blen; bi++) p[bi] = Vec.dot(a[ai], b[bi]);
          g.push(p);
        }
      }
    } else for (let ai = 0, alen = a.length; ai < alen; ai++) g.push(a[ai].$multiply(b));
    return g;
  }
  static zipSlice(g, index, defaultValue = false) {
    const z = [];
    for (let i = 0, len = g.length; i < len; i++) if (g[i].length - 1 < index) {
      if (defaultValue === false) throw new Error(`Index ${index} is out of bounds`);
      z.push(defaultValue);
    } else z.push(g[i][index]);
    return new Pt(z);
  }
  static zip(g, defaultValue = false, useLongest = false) {
    const ps = new Group();
    const len = useLongest ? g.reduce((a, b) => Math.max(a, b.length), 0) : g[0].length;
    for (let i = 0; i < len; i++) ps.push(Mat2.zipSlice(g, i, defaultValue));
    return ps;
  }
  static transpose(g, defaultValue = false, useLongest = false) {
    return Mat2.zip(g, defaultValue, useLongest);
  }
  static toDOMMatrix(m) {
    return [
      m[0][0],
      m[0][1],
      m[1][0],
      m[1][1],
      m[2][0],
      m[2][1]
    ];
  }
  static transform2D(pt, m) {
    const x = pt[0] * m[0][0] + pt[1] * m[1][0] + m[2][0];
    const y = pt[0] * m[0][1] + pt[1] * m[1][1] + m[2][1];
    return new Pt(x, y);
  }
  static scale2DMatrix(x, y) {
    return new Group(new Pt(x, 0, 0), new Pt(0, y, 0), new Pt(0, 0, 1));
  }
  static rotate2DMatrix(cosA, sinA) {
    return new Group(new Pt(cosA, sinA, 0), new Pt(-sinA, cosA, 0), new Pt(0, 0, 1));
  }
  static shear2DMatrix(tanX, tanY) {
    return new Group(new Pt(1, tanX, 0), new Pt(tanY, 1, 0), new Pt(0, 0, 1));
  }
  static translate2DMatrix(x, y) {
    return new Group(new Pt(1, 0, 0), new Pt(0, 1, 0), new Pt(x, y, 1));
  }
  static scaleAt2DMatrix(sx, sy, at) {
    const m = Mat2.scale2DMatrix(sx, sy);
    m[2][0] = -at[0] * sx + at[0];
    m[2][1] = -at[1] * sy + at[1];
    return m;
  }
  static rotateAt2DMatrix(cosA, sinA, at) {
    const m = Mat2.rotate2DMatrix(cosA, sinA);
    m[2][0] = at[0] * (1 - cosA) + at[1] * sinA;
    m[2][1] = at[1] * (1 - cosA) - at[0] * sinA;
    return m;
  }
  static shearAt2DMatrix(tanX, tanY, at) {
    const m = Mat2.shear2DMatrix(tanX, tanY);
    m[2][0] = -at[1] * tanY;
    m[2][1] = -at[0] * tanX;
    return m;
  }
  static reflectAt2DMatrix(p1, p2) {
    if (p2[0] - p1[0] === 0) return [
      new Pt([
        -1,
        0,
        0
      ]),
      new Pt([
        0,
        1,
        0
      ]),
      new Pt([
        p1[0] + p2[0],
        0,
        1
      ])
    ];
    else {
      const slope = (p2[1] - p1[1]) / (p2[0] - p1[0]);
      const yi = p1[1] - slope * p1[0];
      const ang2 = Math.atan(slope) * 2;
      const cosA = Math.cos(ang2);
      const sinA = Math.sin(ang2);
      return [
        new Pt([
          cosA,
          sinA,
          0
        ]),
        new Pt([
          sinA,
          -cosA,
          0
        ]),
        new Pt([
          -yi * sinA,
          yi + yi * cosA,
          1
        ])
      ];
    }
  }
};
function Mash() {
  let n = 4022871197;
  return function(data) {
    if (data) {
      data = data.toString();
      for (let i = 0; i < data.length; i++) {
        n += data.charCodeAt(i);
        let h = 0.02519603282416938 * n;
        n = h >>> 0;
        h -= n;
        h *= n;
        n = h >>> 0;
        h -= n;
        n += h * 4294967296;
      }
      return (n >>> 0) * 23283064365386963e-26;
    }
    n = 4022871197;
    return 0;
  };
}
function uheprng(seed) {
  const o = 48;
  let c = 1;
  let p = o;
  const s = new Array(o);
  const mash = Mash();
  function initState() {
    mash();
    for (let i = 0; i < o; i++) s[i] = mash(" ");
    c = 1;
    p = o;
  }
  function cleanString(inStr) {
    inStr = inStr.replace(/(^\s*)|(\s*$)/gi, "");
    inStr = inStr.replace(/[\x00-\x1F]/gi, "");
    return inStr;
  }
  function hashString(inStr) {
    inStr = cleanString(inStr);
    mash(inStr);
    for (let i = 0; i < inStr.length; i++) {
      const k = inStr.charCodeAt(i).toString();
      for (let j = 0; j < o; j++) {
        s[j] -= mash(k);
        if (s[j] < 0) s[j] += 1;
      }
    }
  }
  initState();
  hashString(seed);
  return { random() {
    if (++p >= o) p = 0;
    const t = 1768863 * s[p] + c * 23283064365386963e-26;
    return s[p] = t - (c = t | 0);
  } };
}
var Num = class Num2 {
  static equals(a, b, threshold = 1e-5) {
    return a === b || Math.abs(a - b) <= threshold;
  }
  static lerp(a, b, t) {
    return (1 - t) * a + t * b;
  }
  static clamp(val, min2, max2) {
    return Math.max(min2, Math.min(max2, val));
  }
  static boundValue(val, min2, max2) {
    if (min2 > max2) {
      const t = min2;
      min2 = max2;
      max2 = t;
    }
    const len = max2 - min2;
    if (len === 0) return min2;
    let a = (val - min2) % len;
    if (a < 0) a += len;
    const result = a + min2;
    return result >= max2 ? min2 : result;
  }
  static within(p, a, b) {
    return p >= Math.min(a, b) && p <= Math.max(a, b);
  }
  static randomRange(a, b = 0) {
    const r = a > b ? a - b : b - a;
    return Math.min(a, b) + Num2.random() * r;
  }
  static randomPt(a, b) {
    const p = new Pt(a.length);
    const range = b ? Vec.subtract(b.slice(), a) : a;
    const start = b ? a : new Pt(a.length).fill(0);
    for (let i = 0, len = p.length; i < len; i++) p[i] = Num2.random() * range[i] + start[i];
    return p;
  }
  static normalizeValue(n, a, b) {
    const min2 = Math.min(a, b);
    const max2 = Math.max(a, b);
    return (n - min2) / (max2 - min2);
  }
  static sum(pts) {
    const _pts = Util.iterToArray(pts);
    const c = new Pt(_pts[0]);
    for (let i = 1, len = _pts.length; i < len; i++) Vec.add(c, _pts[i]);
    return c;
  }
  static average(pts) {
    const _pts = Util.iterToArray(pts);
    return Num2.sum(_pts).divide(_pts.length);
  }
  static cycle(t, method = Shaping.sineInOut) {
    return method(t > 0.5 ? 2 - t * 2 : t * 2);
  }
  static mapToRange(n, currA, currB, targetA, targetB) {
    if (currA == currB) throw new Error("[currMin, currMax] must define a range that is not zero");
    return targetA + (n - currA) / (currB - currA) * (targetB - targetA);
  }
  static seed(seed) {
    this.generator = uheprng(seed);
  }
  static random() {
    return this.generator ? this.generator.random() : Math.random();
  }
};
var Geom = class Geom2 {
  static boundAngle(angle) {
    return Num.boundValue(angle, 0, 360);
  }
  static boundRadian(radian) {
    return Num.boundValue(radian, 0, Const.two_pi);
  }
  static toRadian(angle) {
    return angle * Const.deg_to_rad;
  }
  static toDegree(radian) {
    return radian * Const.rad_to_deg;
  }
  static boundingBox(pts) {
    let minPt, maxPt;
    for (const p of pts) if (minPt == void 0) {
      minPt = p.clone();
      maxPt = p.clone();
    } else for (let i = 0, len = Math.min(minPt.length, p.length); i < len; i++) {
      minPt[i] = Math.min(minPt[i], p[i]);
      maxPt[i] = Math.max(maxPt[i], p[i]);
    }
    return minPt ? new Group(minPt, maxPt) : new Group();
  }
  static centroid(pts) {
    return Num.average(pts);
  }
  static anchor(pts, ptOrIndex = 0, direction = "to") {
    const method = direction == "to" ? "subtract" : "add";
    let i = 0;
    for (const p of pts) {
      if (typeof ptOrIndex == "number") {
        if (ptOrIndex !== i) p[method](pts[ptOrIndex]);
      } else p[method](ptOrIndex);
      i++;
    }
  }
  static interpolate(a, b, t = 0.5) {
    const len = Math.min(a.length, b.length);
    const d = Pt.make(len);
    for (let i = 0; i < len; i++) d[i] = a[i] * (1 - t) + b[i] * t;
    return d;
  }
  static perpendicular(pt, axis = Const.xy) {
    const y = axis[1];
    const x = axis[0];
    const p = new Pt(pt);
    const pa = new Pt(p);
    pa[x] = -p[y];
    pa[y] = p[x];
    const pb = new Pt(p);
    pb[x] = p[y];
    pb[y] = -p[x];
    return new Group(pa, pb);
  }
  static isPerpendicular(p1, p2) {
    let dot = 0;
    let ma = 0;
    let mb = 0;
    for (let i = 0, len = Math.min(p1.length, p2.length); i < len; i++) {
      dot += p1[i] * p2[i];
      ma += p1[i] * p1[i];
      mb += p2[i] * p2[i];
    }
    return Math.abs(dot) <= Const.epsilon * Math.sqrt(ma * mb);
  }
  static withinBound(pt, boundPt1, boundPt2) {
    for (let i = 0, len = Math.min(pt.length, boundPt1.length, boundPt2.length); i < len; i++) if (!Num.within(pt[i], boundPt1[i], boundPt2[i])) return false;
    return true;
  }
  static sortEdges(pts) {
    const _pts = Util.iterToArray(pts);
    if (_pts.length < 2) return _pts;
    const bounds = Geom2.boundingBox(_pts);
    const center = bounds[1].add(bounds[0]).divide(2);
    const cx = center[0];
    const cy = center[1];
    const fn = (a, b) => {
      if (a.length < 2 || b.length < 2) throw new Error("Pt dimension cannot be less than 2");
      const dax = a[0] - cx;
      const day = a[1] - cy;
      const dbx = b[0] - cx;
      const dby = b[1] - cy;
      if (dax >= 0 && dbx < 0) return 1;
      if (dax < 0 && dbx >= 0) return -1;
      if (dax == 0 && dbx == 0) {
        if (day >= 0 || dby >= 0) return day > dby ? 1 : -1;
        return dby > day ? 1 : -1;
      }
      const det = dax * dby - day * dbx;
      if (det < 0) return 1;
      if (det > 0) return -1;
      return dax * dax + day * day > dbx * dbx + dby * dby ? 1 : -1;
    };
    return _pts.sort(fn);
  }
  static scale(ps, scale, anchor) {
    const pts = Util.iterToArray(ps[0] !== void 0 && typeof ps[0] == "number" ? [ps] : ps);
    const scs = typeof scale == "number" ? Pt.make(pts[0].length, scale) : scale;
    if (!anchor) anchor = Pt.make(pts[0].length, 0);
    for (let i = 0, len = pts.length; i < len; i++) {
      const p = pts[i];
      for (let k = 0, lenP = p.length; k < lenP; k++) p[k] = anchor && anchor[k] ? anchor[k] + (p[k] - anchor[k]) * scs[k] : p[k] * scs[k];
    }
    return Geom2;
  }
  static rotate2D(ps, angle, anchor, axis) {
    const pts = Util.iterToArray(ps[0] !== void 0 && typeof ps[0] == "number" ? [ps] : ps);
    const fn = anchor ? Mat.rotateAt2DMatrix : Mat.rotate2DMatrix;
    if (!anchor) anchor = Pt.make(pts[0].length, 0);
    const mat = fn(Math.cos(angle), Math.sin(angle), anchor);
    for (let i = 0, len = pts.length; i < len; i++) {
      const p = axis ? pts[i].$take(axis) : pts[i];
      p.to(Mat.transform2D(p, mat));
      if (axis) for (let k = 0; k < axis.length; k++) pts[i][axis[k]] = p[k];
    }
    return Geom2;
  }
  static shear2D(ps, scale, anchor, axis) {
    const pts = Util.iterToArray(ps[0] !== void 0 && typeof ps[0] == "number" ? [ps] : ps);
    const s = typeof scale == "number" ? [scale, scale] : scale;
    if (!anchor) anchor = Pt.make(pts[0].length, 0);
    const mat = (anchor ? Mat.shearAt2DMatrix : Mat.shear2DMatrix)(Math.tan(s[0]), Math.tan(s[1]), anchor);
    for (let i = 0, len = pts.length; i < len; i++) {
      const p = axis ? pts[i].$take(axis) : pts[i];
      p.to(Mat.transform2D(p, mat));
      if (axis) for (let k = 0; k < axis.length; k++) pts[i][axis[k]] = p[k];
    }
    return Geom2;
  }
  static reflect2D(ps, line, axis) {
    const pts = Util.iterToArray(ps[0] !== void 0 && typeof ps[0] == "number" ? [ps] : ps);
    const _line = Util.iterToArray(line);
    const mat = Mat.reflectAt2DMatrix(_line[0], _line[1]);
    for (let i = 0, len = pts.length; i < len; i++) {
      const p = axis ? pts[i].$take(axis) : pts[i];
      p.to(Mat.transform2D(p, mat));
      if (axis) for (let k = 0; k < axis.length; k++) pts[i][axis[k]] = p[k];
    }
    return Geom2;
  }
  static cosTable() {
    const cos2 = /* @__PURE__ */ new Float64Array(360);
    for (let i = 0; i < 360; i++) cos2[i] = Math.cos(i * Math.PI / 180);
    const find = (rad) => cos2[Math.floor(Geom2.boundAngle(Geom2.toDegree(rad)))];
    return {
      table: cos2,
      cos: find
    };
  }
  static sinTable() {
    const sin2 = /* @__PURE__ */ new Float64Array(360);
    for (let i = 0; i < 360; i++) sin2[i] = Math.sin(i * Math.PI / 180);
    const find = (rad) => sin2[Math.floor(Geom2.boundAngle(Geom2.toDegree(rad)))];
    return {
      table: sin2,
      sin: find
    };
  }
};
var Shaping = class Shaping2 {
  static linear(t, c = 1) {
    return c * t;
  }
  static quadraticIn(t, c = 1) {
    return c * t * t;
  }
  static quadraticOut(t, c = 1) {
    return -c * t * (t - 2);
  }
  static quadraticInOut(t, c = 1) {
    const dt = t * 2;
    return t < 0.5 ? c / 2 * t * t * 4 : -c / 2 * ((dt - 1) * (dt - 3) - 1);
  }
  static cubicIn(t, c = 1) {
    return c * t * t * t;
  }
  static cubicOut(t, c = 1) {
    const dt = t - 1;
    return c * (dt * dt * dt + 1);
  }
  static cubicInOut(t, c = 1) {
    const dt = t * 2;
    return t < 0.5 ? c / 2 * dt * dt * dt : c / 2 * ((dt - 2) * (dt - 2) * (dt - 2) + 2);
  }
  static exponentialIn(t, c = 1, p = 0.25) {
    return c * Math.pow(t, 1 / p);
  }
  static exponentialOut(t, c = 1, p = 0.25) {
    return c * Math.pow(t, p);
  }
  static sineIn(t, c = 1) {
    return -c * Math.cos(t * Const.half_pi) + c;
  }
  static sineOut(t, c = 1) {
    return c * Math.sin(t * Const.half_pi);
  }
  static sineInOut(t, c = 1) {
    return -c / 2 * (Math.cos(Math.PI * t) - 1);
  }
  static cosineApprox(t, c = 1) {
    const t2 = t * t;
    const t4 = t2 * t2;
    return c * (4 * (t4 * t2) / 9 - 17 * t4 / 9 + 22 * t2 / 9);
  }
  static circularIn(t, c = 1) {
    return -c * (Math.sqrt(1 - t * t) - 1);
  }
  static circularOut(t, c = 1) {
    const dt = t - 1;
    return c * Math.sqrt(1 - dt * dt);
  }
  static circularInOut(t, c = 1) {
    const dt = t * 2;
    return t < 0.5 ? -c / 2 * (Math.sqrt(1 - dt * dt) - 1) : c / 2 * (Math.sqrt(1 - (dt - 2) * (dt - 2)) + 1);
  }
  static elasticIn(t, c = 1, p = 0.7) {
    const dt = t - 1;
    const s = p / Const.two_pi * 1.5707963267948966;
    return c * (-Math.pow(2, 10 * dt) * Math.sin((dt - s) * Const.two_pi / p));
  }
  static elasticOut(t, c = 1, p = 0.7) {
    const s = p / Const.two_pi * 1.5707963267948966;
    return c * (Math.pow(2, -10 * t) * Math.sin((t - s) * Const.two_pi / p)) + c;
  }
  static elasticInOut(t, c = 1, p = 0.6) {
    let dt = t * 2;
    const s = p / Const.two_pi * 1.5707963267948966;
    if (t < 0.5) {
      dt -= 1;
      return c * (-0.5 * (Math.pow(2, 10 * dt) * Math.sin((dt - s) * Const.two_pi / p)));
    } else {
      dt -= 1;
      return c * (0.5 * (Math.pow(2, -10 * dt) * Math.sin((dt - s) * Const.two_pi / p))) + c;
    }
  }
  static bounceIn(t, c = 1) {
    return c - Shaping2.bounceOut(1 - t, c);
  }
  static bounceOut(t, c = 1) {
    if (t < 1 / 2.75) return c * (7.5625 * t * t);
    else if (t < 2 / 2.75) {
      t -= 1.5 / 2.75;
      return c * (7.5625 * t * t + 0.75);
    } else if (t < 2.5 / 2.75) {
      t -= 2.25 / 2.75;
      return c * (7.5625 * t * t + 0.9375);
    } else {
      t -= 2.625 / 2.75;
      return c * (7.5625 * t * t + 0.984375);
    }
  }
  static bounceInOut(t, c = 1) {
    return t < 0.5 ? Shaping2.bounceIn(t * 2, c) / 2 : Shaping2.bounceOut(t * 2 - 1, c) / 2 + c / 2;
  }
  static sigmoid(t, c = 1, p = 10) {
    const d = p * (t - 0.5);
    return c / (1 + Math.exp(-d));
  }
  static logSigmoid(t, c = 1, p = 0.7) {
    p = Math.max(Const.epsilon, Math.min(1 - Const.epsilon, p));
    p = 1 / (1 - p);
    const A = 1 / (1 + Math.exp((t - 0.5) * p * -2));
    const B = 1 / (1 + Math.exp(p));
    const C = 1 / (1 + Math.exp(-p));
    return c * (A - B) / (C - B);
  }
  static seat(t, c = 1, p = 0.5) {
    if (t < 0.5) return c * Math.pow(2 * t, 1 - p) / 2;
    else return c * (1 - Math.pow(2 * (1 - t), 1 - p) / 2);
  }
  static quadraticBezier(t, c = 1, p = [0.05, 0.95]) {
    const a = typeof p != "number" ? p[0] : p;
    const b = typeof p != "number" ? p[1] : 0.5;
    let om2a = 1 - 2 * a;
    if (om2a === 0) om2a = Const.epsilon;
    const d = (Math.sqrt(a * a + om2a * t) - a) / om2a;
    return c * ((1 - 2 * b) * (d * d) + 2 * b * d);
  }
  static cubicBezier(t, c = 1, p1 = [0.1, 0.7], p2 = [0.9, 0.2]) {
    const t3 = Math.fround(t * t * t);
    const t2 = Math.fround(t * t);
    const t1 = Math.fround(t);
    const y = (-t3 + 3 * t2 - 3 * t1 + 1) * 0 + (3 * t3 - 6 * t2 + 3 * t1) * new Pt(p1)[1] + (-3 * t3 + 3 * t2) * new Pt(p2)[1] + t3 * 1;
    return c * Math.fround(y);
  }
  static quadraticTarget(t, c = 1, p1 = [0.2, 0.35]) {
    const a = Math.min(1 - Const.epsilon, Math.max(Const.epsilon, p1[0]));
    const b = Math.min(1, Math.max(0, p1[1]));
    const A = (1 - b) / (1 - a) - b / a;
    const B = (A * (a * a) - b) / a;
    const y = A * (t * t) - B * t;
    return c * Math.min(1, Math.max(0, y));
  }
  static cliff(t, c = 1, p = 0.5) {
    return t > p ? c : 0;
  }
  static step(fn, steps, t, c, ...args) {
    const s = 1 / steps;
    return fn(Math.floor(t / s) * s, c, ...args);
  }
};
var Const = {
  xy: "xy",
  yz: "yz",
  xz: "xz",
  xyz: "xyz",
  horizontal: 0,
  vertical: 1,
  identical: 0,
  right: 4,
  bottom_right: 5,
  bottom: 6,
  bottom_left: 7,
  left: 8,
  top_left: 1,
  top: 2,
  top_right: 3,
  epsilon: 1e-4,
  max: Number.MAX_VALUE,
  min: Number.MIN_VALUE,
  pi: Math.PI,
  two_pi: 6.283185307179586,
  half_pi: 1.5707963267948966,
  quarter_pi: 0.7853981633974483,
  one_degree: 0.017453292519943295,
  rad_to_deg: 57.29577951308232,
  deg_to_rad: 0.017453292519943295,
  gravity: 9.81,
  newton: 0.10197,
  gaussian: 0.3989422804014327
};
var _utilWarnLevel = "mute";
var Util = class Util2 {
  static get _warnLevel() {
    return _utilWarnLevel;
  }
  static set _warnLevel(lv) {
    if (this === Util2) _utilWarnLevel = lv;
    else Object.defineProperty(this, "_warnLevel", {
      value: lv,
      writable: true,
      enumerable: true,
      configurable: true
    });
  }
  static warnLevel(lv) {
    if (lv) Util2._warnLevel = lv;
    return Util2._warnLevel;
  }
  static getArgs(args) {
    if (args.length < 1) return [];
    let pos = [];
    let isArray = Array.isArray(args[0]) || ArrayBuffer.isView(args[0]);
    if (typeof args[0] === "number") pos = Array.prototype.slice.call(args);
    else if (typeof args[0] === "object" && !isArray) {
      let a = [
        "x",
        "y",
        "z",
        "w"
      ];
      let p = args[0];
      for (let i = 0; i < a.length; i++) {
        if (p.length && i >= p.length || !(a[i] in p)) break;
        pos.push(p[a[i]]);
      }
    } else if (isArray) pos = Util2.toNumericArray(args[0]);
    return pos;
  }
  static toNumericArray(a) {
    if (Array.isArray(a)) return a.slice();
    const out = [];
    for (let i = 0, len = a.length; i < len; i++) out.push(a[i]);
    return out;
  }
  static getPtLike(args) {
    const a0 = args[0];
    if (typeof a0 === "number") return args;
    if (args.length === 1 && (Array.isArray(a0) || ArrayBuffer.isView(a0))) return a0;
    return Util2.getArgs(args);
  }
  static warn(message = "error", defaultReturn = void 0) {
    if (Util2.warnLevel() == "error") throw new Error(message);
    else if (Util2.warnLevel() == "warn") console.warn(message);
    return defaultReturn;
  }
  static randomInt(range, start = 0) {
    Util2.warn("Util.randomInt is deprecated. Please use `Num.randomRange`");
    return Math.floor(Num.random() * range) + start;
  }
  static split(pts, size, stride, loopBack = false, matchSize = true) {
    let chunks = [];
    let part = [];
    let st = stride || size;
    let index = 0;
    if (pts.length <= 0 || st <= 0) return [];
    while (index < pts.length) {
      part = [];
      for (let k = 0; k < size; k++) if (loopBack) part.push(pts[(index + k) % pts.length]);
      else {
        if (index + k >= pts.length) break;
        part.push(pts[index + k]);
      }
      index += st;
      if (!matchSize || matchSize && part.length === size) chunks.push(part);
    }
    return chunks;
  }
  static flatten(pts, flattenAsGroup = true) {
    const arr = flattenAsGroup ? new Group() : [];
    for (let i = 0, len = pts.length; i < len; i++) {
      const p = pts[i];
      if (Array.isArray(p)) for (let k = 0, lenP = p.length; k < lenP; k++) arr.push(p[k]);
      else arr.push(p);
    }
    return arr;
  }
  static combine(a, b, op) {
    let result = [];
    for (let i = 0, len = a.length; i < len; i++) for (let k = 0, lenB = b.length; k < lenB; k++) result.push(op(a[i], b[k]));
    return result;
  }
  static zip(arrays) {
    let z = [];
    for (let i = 0, len = arrays[0].length; i < len; i++) {
      let p = [];
      for (let k = 0; k < arrays.length; k++) p.push(arrays[k][i]);
      z.push(p);
    }
    return z;
  }
  static stepper(max2, min2 = 0, stride = 1, callback) {
    let c = min2;
    return function() {
      c += stride;
      if (c >= max2) c = min2 + (c - min2) % (max2 - min2);
      if (callback) callback(c);
      return c;
    };
  }
  static forRange(fn, range, start = 0, step = 1) {
    let temp = [];
    for (let i = start, len = range; i < len; i += step) temp[i] = fn(i);
    return temp;
  }
  static load(url, callback) {
    let request = new XMLHttpRequest();
    request.open("GET", url, true);
    request.onload = function() {
      if (request.status >= 200 && request.status < 400) callback(request.responseText, true);
      else callback(`Server error (${request.status}) when loading "${url}"`, false);
    };
    request.onerror = function() {
      callback(`Unknown network error`, false);
    };
    request.send();
  }
  static download(space2, filename = "pts_canvas_image", filetype = "png", quality = 1) {
    const ftype = filetype === "jpg" ? "jpeg" : filetype;
    space2.element.toBlob(function(blob) {
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = `${filename}.${filetype}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, `image/${ftype}`, quality);
  }
  static performance(avgFrames = 10) {
    let last = Date.now();
    let avg = [];
    return function() {
      const now2 = Date.now();
      avg.push(now2 - last);
      if (avg.length > avgFrames) avg.shift();
      last = now2;
      return Math.floor(avg.reduce((a, b) => a + b, 0) / avg.length);
    };
  }
  static arrayCheck(pts, minRequired = 2) {
    if (Array.isArray(pts) && pts.length < minRequired) {
      Util2.warn(`Requires ${minRequired} or more Pts in this Group.`);
      return false;
    }
    return true;
  }
  static iterToArray(it) {
    return !Array.isArray(it) ? [...it] : it;
  }
  static isMobile() {
    return /iPhone|iPad|Android/i.test(navigator.userAgent);
  }
  static uniqueId(useCrypto = false) {
    var _crypto;
    return useCrypto && typeof crypto !== "undefined" && ((_crypto = crypto) === null || _crypto === void 0 ? void 0 : _crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
  }
};
function _isBuffer(a) {
  return a instanceof ArrayBuffer || typeof SharedArrayBuffer !== "undefined" && a instanceof SharedArrayBuffer;
}
var Pt = class Pt2 extends Float32Array {
  constructor(...args) {
    let params;
    let offset;
    let length;
    const a0 = args[0];
    if (args.length === 1 && typeof a0 == "number") params = a0;
    else if (args.length === 0) params = 2;
    else if (args.length === 1 && (Array.isArray(a0) || ArrayBuffer.isView(a0))) params = a0;
    else if (typeof a0 === "number") params = args;
    else if (_isBuffer(a0)) {
      params = a0;
      offset = args[1];
      length = args[2];
    } else params = Util.getArgs(args);
    super(params, offset, length);
  }
  static make(dimensions, defaultValue = 0, randomize = false) {
    const p = new Pt2(dimensions);
    if (defaultValue) p.fill(defaultValue);
    if (randomize) for (let i = 0, len = p.length; i < len; i++) p[i] = p[i] * Num.random();
    return p;
  }
  get id() {
    return this._id;
  }
  set id(s) {
    this._id = s;
  }
  get x() {
    return this[0];
  }
  set x(n) {
    this[0] = n;
  }
  get y() {
    return this[1];
  }
  set y(n) {
    this[1] = n;
  }
  get z() {
    return this[2];
  }
  set z(n) {
    this[2] = n;
  }
  get w() {
    return this[3];
  }
  set w(n) {
    this[3] = n;
  }
  clone() {
    return new Pt2(this);
  }
  equals(p, threshold = 1e-6) {
    for (let i = 0, len = this.length; i < len; i++) if (!(Math.abs(this[i] - p[i]) <= threshold)) return false;
    return true;
  }
  to(...args) {
    const p = Util.getPtLike(args);
    for (let i = 0, len = Math.min(this.length, p.length); i < len; i++) this[i] = p[i];
    return this;
  }
  $to(...args) {
    return this.clone().to(...args);
  }
  toAngle(radian, magnitude, anchorFromPt = false) {
    const m = magnitude != void 0 ? magnitude : this.magnitude();
    const change = [Math.cos(radian) * m, Math.sin(radian) * m];
    return anchorFromPt ? this.add(change) : this.to(change);
  }
  op(fn) {
    const self = this;
    return (...params) => {
      return fn(self, ...params);
    };
  }
  ops(fns) {
    const _ops = [];
    for (let i = 0, len = fns.length; i < len; i++) _ops.push(this.op(fns[i]));
    return _ops;
  }
  $take(axis) {
    const p = [];
    for (let i = 0, len = axis.length; i < len; i++) p.push(this[axis[i]] || 0);
    return new Pt2(p);
  }
  $concat(...args) {
    return new Pt2(this.toArray().concat(Util.getArgs(args)));
  }
  add(...args) {
    args.length === 1 && typeof args[0] == "number" ? Vec.add(this, args[0]) : Vec.add(this, Util.getPtLike(args));
    return this;
  }
  $add(...args) {
    return this.clone().add(...args);
  }
  subtract(...args) {
    args.length === 1 && typeof args[0] == "number" ? Vec.subtract(this, args[0]) : Vec.subtract(this, Util.getPtLike(args));
    return this;
  }
  $subtract(...args) {
    return this.clone().subtract(...args);
  }
  multiply(...args) {
    args.length === 1 && typeof args[0] == "number" ? Vec.multiply(this, args[0]) : Vec.multiply(this, Util.getPtLike(args));
    return this;
  }
  $multiply(...args) {
    return this.clone().multiply(...args);
  }
  divide(...args) {
    args.length === 1 && typeof args[0] == "number" ? Vec.divide(this, args[0]) : Vec.divide(this, Util.getPtLike(args));
    return this;
  }
  $divide(...args) {
    return this.clone().divide(...args);
  }
  magnitudeSq() {
    return Vec.dot(this, this);
  }
  magnitude() {
    return Vec.magnitude(this);
  }
  unit(magnitude = void 0) {
    Vec.unit(this, magnitude);
    return this;
  }
  $unit(magnitude = void 0) {
    return this.clone().unit(magnitude);
  }
  dot(...args) {
    return Vec.dot(this, Util.getPtLike(args));
  }
  $cross2D(...args) {
    return Vec.cross2D(this, Util.getPtLike(args));
  }
  $cross(...args) {
    return Vec.cross(this, Util.getPtLike(args));
  }
  $project(...args) {
    return this.$multiply(this.dot(...args) / this.magnitudeSq());
  }
  projectScalar(...args) {
    return this.dot(...args) / this.magnitude();
  }
  abs() {
    Vec.abs(this);
    return this;
  }
  $abs() {
    return this.clone().abs();
  }
  floor() {
    Vec.floor(this);
    return this;
  }
  $floor() {
    return this.clone().floor();
  }
  ceil() {
    Vec.ceil(this);
    return this;
  }
  $ceil() {
    return this.clone().ceil();
  }
  round() {
    Vec.round(this);
    return this;
  }
  $round() {
    return this.clone().round();
  }
  minValue() {
    return Vec.min(this);
  }
  maxValue() {
    return Vec.max(this);
  }
  $min(...args) {
    const p = Util.getPtLike(args);
    const m = this.clone();
    for (let i = 0, len = Math.min(this.length, p.length); i < len; i++) m[i] = Math.min(this[i], p[i]);
    return m;
  }
  $max(...args) {
    const p = Util.getPtLike(args);
    const m = this.clone();
    for (let i = 0, len = Math.min(this.length, p.length); i < len; i++) m[i] = Math.max(this[i], p[i]);
    return m;
  }
  angle(axis = Const.xy) {
    return Math.atan2(this[axis[1]], this[axis[0]]);
  }
  angleBetween(p, axis = Const.xy) {
    return Geom.boundRadian(this.angle(axis) - p.angle(axis) + Math.PI) - Math.PI;
  }
  scale(scale, anchor) {
    Geom.scale(this, scale, anchor || Pt2.make(this.length, 0));
    return this;
  }
  rotate2D(angle, anchor, axis) {
    Geom.rotate2D(this, angle, anchor || Pt2.make(this.length, 0), axis);
    return this;
  }
  shear2D(scale, anchor, axis) {
    Geom.shear2D(this, scale, anchor || Pt2.make(this.length, 0), axis);
    return this;
  }
  reflect2D(line, axis) {
    Geom.reflect2D(this, line, axis);
    return this;
  }
  toString() {
    return `Pt(${this.join(", ")})`;
  }
  toArray() {
    const a = [];
    for (let i = 0, len = this.length; i < len; i++) a.push(this[i]);
    return a;
  }
  toGroup() {
    return new Group(Pt2.make(this.length), this.clone());
  }
  toBound() {
    return new Bound(Pt2.make(this.length), this.clone());
  }
};
var Group = class Group2 extends Array {
  constructor(...args) {
    super(...args);
  }
  get id() {
    return this._id;
  }
  set id(s) {
    this._id = s;
  }
  get p1() {
    return this[0];
  }
  get p2() {
    return this[1];
  }
  get p3() {
    return this[2];
  }
  get p4() {
    return this[3];
  }
  get q1() {
    return this[this.length - 1];
  }
  get q2() {
    return this[this.length - 2];
  }
  get q3() {
    return this[this.length - 3];
  }
  get q4() {
    return this[this.length - 4];
  }
  clone() {
    const group2 = new Group2();
    for (let i = 0, len = this.length; i < len; i++) group2.push(this[i].clone());
    return group2;
  }
  static fromArray(list) {
    const g = new Group2();
    for (const li of list) {
      const p = li instanceof Pt ? li : new Pt(li);
      g.push(p);
    }
    return g;
  }
  static fromPtArray(list) {
    return Group2.from(list);
  }
  split(chunkSize, stride, loopBack = false) {
    const st = stride || chunkSize;
    const chunks = [];
    if (this.length <= 0 || st <= 0) return chunks;
    let index = 0;
    while (index < this.length) {
      const g = new Group2();
      let size = 0;
      for (let k = 0; k < chunkSize; k++) if (loopBack) g[size++] = this[(index + k) % this.length];
      else {
        if (index + k >= this.length) break;
        g[size++] = this[index + k];
      }
      index += st;
      if (size === chunkSize) chunks.push(g);
    }
    return chunks;
  }
  insert(pts, index = 0) {
    let _pts = Util.iterToArray(pts);
    if (_pts === this) _pts = _pts.slice();
    const len = this.length;
    const n = _pts.length;
    if (n === 0) return this;
    let start = Math.trunc(index) || 0;
    start = start < 0 ? Math.max(len + start, 0) : Math.min(start, len);
    this.length = len + n;
    for (let i = len - 1; i >= start; i--) this[i + n] = this[i];
    for (let i = 0; i < n; i++) this[start + i] = _pts[i];
    return this;
  }
  remove(index = 0, count = 1) {
    const param = index < 0 ? [index * -1 - 1, count] : [index, count];
    return Group2.prototype.splice.apply(this, param);
  }
  segments(pts_per_segment = 2, stride = 1, loopBack = false) {
    return this.split(pts_per_segment, stride, loopBack);
  }
  lines() {
    return this.segments(2, 1);
  }
  centroid() {
    return Geom.centroid(this);
  }
  boundingBox() {
    return Geom.boundingBox(this);
  }
  anchorTo(ptOrIndex = 0) {
    Geom.anchor(this, ptOrIndex, "to");
  }
  anchorFrom(ptOrIndex = 0) {
    Geom.anchor(this, ptOrIndex, "from");
  }
  op(fn) {
    const self = this;
    return (...params) => {
      return fn(self, ...params);
    };
  }
  ops(fns) {
    const _ops = [];
    for (let i = 0, len = fns.length; i < len; i++) _ops.push(this.op(fns[i]));
    return _ops;
  }
  interpolate(t) {
    t = Num.clamp(t, 0, 1);
    const chunk = this.length - 1;
    const tc = 1 / (this.length - 1);
    const idx = Math.floor(t / tc);
    return Geom.interpolate(this[idx], this[Math.min(this.length - 1, idx + 1)], (t - idx * tc) * chunk);
  }
  moveBy(...args) {
    return this.add(...args);
  }
  moveTo(...args) {
    const d = new Pt(...args).subtract(this[0]);
    this.moveBy(d);
    return this;
  }
  scale(scale, anchor) {
    for (let i = 0, len = this.length; i < len; i++) Geom.scale(this[i], scale, anchor || this[0]);
    return this;
  }
  rotate2D(angle, anchor, axis) {
    for (let i = 0, len = this.length; i < len; i++) Geom.rotate2D(this[i], angle, anchor || this[0], axis);
    return this;
  }
  shear2D(scale, anchor, axis) {
    for (let i = 0, len = this.length; i < len; i++) Geom.shear2D(this[i], scale, anchor || this[0], axis);
    return this;
  }
  reflect2D(line, axis) {
    for (let i = 0, len = this.length; i < len; i++) Geom.reflect2D(this[i], line, axis);
    return this;
  }
  sortByDimension(dim, desc = false) {
    return this.sort((a, b) => desc ? b[dim] - a[dim] : a[dim] - b[dim]);
  }
  forEachPt(ptFn, ...args) {
    if (this.length === 0) return this;
    if (!this[0][ptFn]) {
      Util.warn(`${ptFn} is not a function of Pt`);
      return this;
    }
    for (let i = 0, len = this.length; i < len; i++) this[i] = this[i][ptFn](...args);
    return this;
  }
  _vecOp(fn, args) {
    const b = args.length === 1 && typeof args[0] == "number" ? args[0] : Util.getPtLike(args);
    for (let i = 0, len = this.length; i < len; i++) fn(this[i], b);
    return this;
  }
  add(...args) {
    return this._vecOp(Vec.add, args);
  }
  subtract(...args) {
    return this._vecOp(Vec.subtract, args);
  }
  multiply(...args) {
    return this._vecOp(Vec.multiply, args);
  }
  divide(...args) {
    return this._vecOp(Vec.divide, args);
  }
  $matrixAdd(g) {
    return Mat.add(this, g);
  }
  $matrixMultiply(g, transposed = false, elementwise = false) {
    return Mat.multiply(this, g, transposed, elementwise);
  }
  zipSlice(index, defaultValue = false) {
    return Mat.zipSlice(this, index, defaultValue);
  }
  $zip(defaultValue = void 0, useLongest = false) {
    return Mat.zip(this, defaultValue, useLongest);
  }
  toBound() {
    return Bound.fromGroup(this);
  }
  toString() {
    return "Group[ " + this.reduce((p, c) => p + c.toString() + " ", "") + " ]";
  }
};
var Bound = class Bound2 extends Group {
  constructor(...args) {
    super(...args);
    this._center = new Pt();
    this._size = new Pt();
    this._inited = false;
    this.init();
  }
  static fromBoundingRect(rect) {
    const b = new Bound2(new Pt(rect.left || 0, rect.top || 0), new Pt(rect.right || 0, rect.bottom || 0));
    if (rect.width && rect.height) b.size = new Pt(rect.width, rect.height);
    return b;
  }
  static fromGroup(g) {
    const _g = Util.iterToArray(g);
    if (_g.length < 2) throw new Error("Cannot create a Bound from a group that has less than 2 Pt");
    const first = _g[0];
    const last = _g[_g.length - 1];
    return new Bound2(first instanceof Pt ? first : new Pt(first), last instanceof Pt ? last : new Pt(last));
  }
  init() {
    if (this.p1) {
      this._size = this.p1.clone();
      this._inited = true;
    }
    if (this.p1 && this.p2) {
      this._updateSize();
      this._inited = true;
    }
  }
  clone() {
    return new Bound2(this.topLeft, this.bottomRight);
  }
  _updateSize() {
    const a = this[0];
    const b = this[1];
    const n = b ? b.length : 0;
    if (this._size.length !== n) this._size = new Pt(n);
    for (let i = 0; i < n; i++) {
      let lo = a ? a[i] || 0 : 0;
      if (a && b[i] < lo) {
        a[i] = b[i];
        b[i] = lo;
        lo = a[i];
      }
      this._size[i] = Math.abs(b[i] - lo);
    }
    this._updateCenter();
  }
  _updateCenter() {
    const a = this[0];
    const n = this._size.length;
    if (this._center.length !== n) this._center = new Pt(n);
    for (let i = 0; i < n; i++) this._center[i] = this._size[i] * 0.5 + (a ? a[i] || 0 : 0);
  }
  _updatePosFromTop() {
    this.bottomRight = this.topLeft.$add(this._size);
    this._updateCenter();
  }
  _updatePosFromBottom() {
    this.topLeft = this.bottomRight.$subtract(this._size);
    this._updateCenter();
  }
  _updatePosFromCenter() {
    const half = this._size.$multiply(0.5);
    const center = this._center;
    this[0] = center.$subtract(half);
    this[1] = center.$add(half);
  }
  get size() {
    return new Pt(this._size);
  }
  set size(p) {
    this._size = new Pt(p);
    this._updatePosFromTop();
  }
  get center() {
    return new Pt(this._center);
  }
  set center(p) {
    this._center = new Pt(p);
    this._updatePosFromCenter();
  }
  get topLeft() {
    return new Pt(this[0]);
  }
  set topLeft(p) {
    this[0] = new Pt(p);
    this._updateSize();
  }
  get bottomRight() {
    return new Pt(this[1]);
  }
  set bottomRight(p) {
    this[1] = new Pt(p);
    this._updateSize();
  }
  get width() {
    return this._size.length > 0 ? this._size.x : 0;
  }
  set width(w) {
    this._size.x = w;
    this._updatePosFromTop();
  }
  get height() {
    return this._size.length > 1 ? this._size.y : 0;
  }
  set height(h) {
    this._size.y = h;
    this._updatePosFromTop();
  }
  get depth() {
    return this._size.length > 2 ? this._size.z : 0;
  }
  set depth(d) {
    this._size.z = d;
    this._updatePosFromTop();
  }
  get x() {
    return this[0] ? this[0][0] : void 0;
  }
  get y() {
    return this[0] ? this[0][1] : void 0;
  }
  get z() {
    return this[0] ? this[0][2] : void 0;
  }
  get inited() {
    return this._inited;
  }
  update() {
    this._updateSize();
    return this;
  }
};
var EPS = 11102230246251565e-32;
var errorBound = (a, b) => (a + b * EPS) * EPS;
var ORIENT_BOUND = /* @__PURE__ */ errorBound(3, 16);
var _input = /* @__PURE__ */ new Float64Array(8);
var LIMB = 262144;
var INV_LIMB = 1 / LIMB;
var _buffer = /* @__PURE__ */ new ArrayBuffer(8);
var _bits = /* @__PURE__ */ new Float64Array(_buffer);
var _words = /* @__PURE__ */ new Uint32Array(_buffer);
var HI = /* @__PURE__ */ wordIndex(true);
var LO = /* @__PURE__ */ wordIndex(false);
function wordIndex(high) {
  const probe = new Float64Array([1]);
  return high === (new Uint32Array(probe.buffer)[1] === 1072693248) ? 1 : 0;
}
var _mant = /* @__PURE__ */ new Float64Array(8);
var _expo = /* @__PURE__ */ new Int32Array(8);
function _scaled(values, count) {
  let minExpo = 2147483647;
  for (let i = 0; i < count; i++) {
    _bits[0] = values[i];
    const hi = _words[HI];
    const biased = hi >>> 20 & 2047;
    let m = (hi & 1048575) * 4294967296 + _words[LO];
    let e = -1074;
    if (biased !== 0) {
      m += 4503599627370496;
      e = biased - 1075;
    }
    _mant[i] = hi >>> 31 ? -m : m;
    _expo[i] = e;
    if (m !== 0 && e < minExpo) minExpo = e;
  }
  const out = [];
  for (let i = 0; i < count; i++) out.push(_mant[i] === 0 ? BigInt(0) : BigInt(_mant[i]) << BigInt(_expo[i] - minExpo));
  return out;
}
function orient2dFiltered(ax, ay, bx, by, cx, cy) {
  const left = (ax - cx) * (by - cy);
  const right = (ay - cy) * (bx - cx);
  const det = left - right;
  const bound = ORIENT_BOUND * (Math.abs(left) + Math.abs(right));
  if (det > bound) return 1;
  if (-det > bound) return -1;
  return orient2dExact(ax, ay, bx, by, cx, cy);
}
function orient2dExact(ax, ay, bx, by, cx, cy) {
  _input[0] = ax;
  _input[1] = ay;
  _input[2] = bx;
  _input[3] = by;
  _input[4] = cx;
  _input[5] = cy;
  const s = _scaled(_input, 6);
  const det = (s[0] - s[4]) * (s[3] - s[5]) - (s[1] - s[5]) * (s[2] - s[4]);
  const zero = BigInt(0);
  return det > zero ? 1 : det < zero ? -1 : 0;
}
var PAIR_BUFFER = 1 << 18;
var _errorLength = (obj, param = "expected") => Util.warn("Group's length is less than " + param, obj);
var _errorOutofBound = (obj, param = "") => Util.warn(`Index ${param} is out of bound in Group`, obj);
var Line = class Line2 {
  static fromAngle(anchor, angle, magnitude) {
    let g = new Group(new Pt(anchor), new Pt(anchor));
    g[1].toAngle(angle, magnitude, true);
    return g;
  }
  static slope(p1, p2) {
    return p2[0] - p1[0] === 0 ? void 0 : (p2[1] - p1[1]) / (p2[0] - p1[0]);
  }
  static intercept(p1, p2) {
    if (p2[0] - p1[0] === 0) return;
    else {
      let m = (p2[1] - p1[1]) / (p2[0] - p1[0]);
      let c = p1[1] - m * p1[0];
      return {
        slope: m,
        yi: c,
        xi: m === 0 ? void 0 : -c / m
      };
    }
  }
  static sideOfPt2D(line, pt) {
    let _line = Util.iterToArray(line);
    return (_line[1][0] - _line[0][0]) * (pt[1] - _line[0][1]) - (pt[0] - _line[0][0]) * (_line[1][1] - _line[0][1]);
  }
  static collinear(p1, p2, p3, threshold = 0.01) {
    const a = new Pt(0, 0, 0).to(p1).$subtract(p2);
    const b = new Pt(0, 0, 0).to(p1).$subtract(p3);
    const magSq = a.magnitudeSq() * b.magnitudeSq();
    if (magSq === 0) return true;
    return a.$cross(b).magnitudeSq() / magSq <= threshold * threshold;
  }
  static magnitude(line) {
    let _line = Util.iterToArray(line);
    return _line.length >= 2 ? _line[1].$subtract(_line[0]).magnitude() : 0;
  }
  static magnitudeSq(line) {
    let _line = Util.iterToArray(line);
    return _line.length >= 2 ? _line[1].$subtract(_line[0]).magnitudeSq() : 0;
  }
  static perpendicularFromPt(line, pt, asProjection = false) {
    let _line = Util.iterToArray(line);
    if (_line[0].equals(_line[1])) return void 0;
    let a = _line[0].$subtract(_line[1]);
    let b = _line[1].$subtract(pt);
    let proj = b.$subtract(a.$project(b));
    return asProjection ? proj : proj.$add(pt);
  }
  static distanceFromPt(line, pt) {
    let _line = Util.iterToArray(line);
    let projectionVector = Line2.perpendicularFromPt(_line, pt, true);
    if (projectionVector) return projectionVector.magnitude();
    else return _line[0].$subtract(pt).magnitude();
  }
  static intersectRay2D(la, lb) {
    const _la = Util.iterToArray(la);
    const _lb = Util.iterToArray(lb);
    const pa = _la[0];
    const pb = _lb[0];
    const rx = _la[1][0] - pa[0];
    const ry = _la[1][1] - pa[1];
    const sx = _lb[1][0] - pb[0];
    const sy = _lb[1][1] - pb[1];
    if (rx === 0 && ry === 0 || sx === 0 && sy === 0) return void 0;
    const det = rx * sy - ry * sx;
    if (det === 0) {
      const qpx = pb[0] - pa[0];
      const qpy = pb[1] - pa[1];
      return qpx * ry - qpy * rx === 0 ? new Pt(pa[0], pa[1]) : void 0;
    }
    const t = ((pb[0] - pa[0]) * sy - (pb[1] - pa[1]) * sx) / det;
    return new Pt(pa[0] + t * rx, pa[1] + t * ry);
  }
  static intersectLine2D(la, lb) {
    let _la = Util.iterToArray(la);
    let _lb = Util.iterToArray(lb);
    const rx = _la[1][0] - _la[0][0];
    const ry = _la[1][1] - _la[0][1];
    const sx = _lb[1][0] - _lb[0][0];
    const sy = _lb[1][1] - _lb[0][1];
    const m = rx * sy;
    const cross = m - ry * sx;
    if (Math.abs(cross) <= 1e-12 * Math.abs(m) && orient2dFiltered(_la[0][0], _la[0][1], _la[1][0], _la[1][1], _lb[0][0], _lb[0][1]) === 0 && orient2dFiltered(_la[0][0], _la[0][1], _la[1][0], _la[1][1], _lb[1][0], _lb[1][1]) === 0 && orient2dFiltered(_lb[0][0], _lb[0][1], _lb[1][0], _lb[1][1], _la[0][0], _la[0][1]) === 0) {
      const shared = [..._la, ..._lb].filter((p) => Geom.withinBound(p, _la[0], _la[1]) && Geom.withinBound(p, _lb[0], _lb[1]));
      shared.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      return shared.length ? new Pt(shared[0]) : void 0;
    }
    const pa = _la[0];
    const pb = _lb[0];
    if (rx === 0 && ry === 0 || sx === 0 && sy === 0) return void 0;
    let pt;
    if (cross === 0) {
      const qpx = pb[0] - pa[0];
      const qpy = pb[1] - pa[1];
      if (qpx * ry - qpy * rx === 0) pt = new Pt(pa[0], pa[1]);
    } else {
      const t = ((pb[0] - pa[0]) * sy - (pb[1] - pa[1]) * sx) / cross;
      pt = new Pt(pa[0] + t * rx, pa[1] + t * ry);
    }
    return pt && Geom.withinBound(pt, _la[0], _la[1]) && Geom.withinBound(pt, _lb[0], _lb[1]) ? pt : void 0;
  }
  static intersectLineWithRay2D(line, ray) {
    let _line = Util.iterToArray(line);
    let _ray = Util.iterToArray(ray);
    let pt = Line2.intersectRay2D(_line, _ray);
    return pt && Geom.withinBound(pt, _line[0], _line[1]) ? pt : void 0;
  }
  static intersectPolygon2D(lineOrRay, poly, sourceIsRay = false) {
    let _lineOrRay = Util.iterToArray(lineOrRay);
    let _poly = Util.iterToArray(poly);
    let fn = sourceIsRay ? Line2.intersectLineWithRay2D : Line2.intersectLine2D;
    let pts = new Group();
    for (let i = 0, len = _poly.length; i < len; i++) {
      let next = i === len - 1 ? 0 : i + 1;
      let d = fn([_poly[i], _poly[next]], _lineOrRay);
      if (d) pts.push(d);
    }
    return pts.length > 0 ? pts : void 0;
  }
  static intersectLines2D(lines1, lines2, isRay = false) {
    let group2 = new Group();
    let fn = isRay ? Line2.intersectLineWithRay2D : Line2.intersectLine2D;
    for (let l1 of lines1) for (let l2 of lines2) {
      let _ip = fn(l1, l2);
      if (_ip) group2.push(_ip);
    }
    return group2;
  }
  static intersectGridWithRay2D(ray, gridPt) {
    let _ray = Util.iterToArray(ray);
    let t = Line2.intercept(new Pt(_ray[0]).subtract(gridPt), new Pt(_ray[1]).subtract(gridPt));
    let g = new Group();
    if (t && t.xi !== void 0) g.push(new Pt(gridPt[0] + t.xi, gridPt[1]));
    if (t && t.yi !== void 0) g.push(new Pt(gridPt[0], gridPt[1] + t.yi));
    return g;
  }
  static intersectGridWithLine2D(line, gridPt) {
    let _line = Util.iterToArray(line);
    let g = Line2.intersectGridWithRay2D(_line, gridPt);
    let gg = new Group();
    for (let i = 0, len = g.length; i < len; i++) if (Geom.withinBound(g[i], _line[0], _line[1])) gg.push(g[i]);
    return gg;
  }
  static intersectRect2D(line, rect) {
    let _line = Util.iterToArray(line);
    let _rect = Util.iterToArray(rect);
    let box = Geom.boundingBox(Group.fromPtArray(_line));
    if (!Rectangle.hasIntersectRect2D(box, _rect)) return new Group();
    return Line2.intersectLines2D([_line], Rectangle.sides(_rect));
  }
  static subpoints(line, num) {
    let _line = Util.iterToArray(line);
    let pts = new Group();
    for (let i = 1; i <= num; i++) pts.push(Geom.interpolate(_line[0], _line[1], i / (num + 1)));
    return pts;
  }
  static crop(line, size, index = 0, cropAsCircle = true) {
    let _line = Util.iterToArray(line);
    let ls = _line[index === 0 ? 1 : 0].$subtract(_line[index]);
    if (ls.magnitudeSq() === 0) return _line[index];
    if (cropAsCircle) {
      let d = ls.unit().multiply(size[1]);
      return _line[index].$add(d);
    } else {
      if (size[0] === 0) return _line[index];
      let rect = Rectangle.fromCenter(_line[index], size);
      let sides = Rectangle.sides(rect);
      let sideIdx = 0;
      if (Math.abs(ls[1] / ls[0]) > Math.abs(size[1] / size[0])) sideIdx = ls[1] < 0 ? 0 : 2;
      else sideIdx = ls[0] < 0 ? 3 : 1;
      return Line2.intersectRay2D(sides[sideIdx], _line);
    }
  }
  static marker(line, size, graphic = "arrow", atTail = true) {
    let _line = Util.iterToArray(line);
    let h = atTail ? 0 : 1;
    let t = atTail ? 1 : 0;
    let unit = _line[h].$subtract(_line[t]);
    if (unit.magnitudeSq() === 0) return new Group();
    unit.unit();
    let ps = Geom.perpendicular(unit).multiply(size[0]).add(_line[t]);
    if (graphic == "arrow") {
      ps.add(unit.$multiply(size[1]));
      return new Group(_line[t], ps[0], ps[1]);
    } else return new Group(ps[0], ps[1]);
  }
  static toRect(line) {
    let _line = Util.iterToArray(line);
    return new Group(_line[0].$min(_line[1]), _line[0].$max(_line[1]));
  }
};
var Rectangle = class Rectangle2 {
  static from(topLeft, widthOrSize, height) {
    return Rectangle2.fromTopLeft(topLeft, widthOrSize, height);
  }
  static fromTopLeft(topLeft, widthOrSize, height) {
    let size = typeof widthOrSize == "number" ? [widthOrSize, height !== null && height !== void 0 ? height : widthOrSize] : widthOrSize;
    return new Group(new Pt(topLeft), new Pt(topLeft).add(size));
  }
  static fromCenter(center, widthOrSize, height) {
    let half = typeof widthOrSize == "number" ? [widthOrSize / 2, (height !== null && height !== void 0 ? height : widthOrSize) / 2] : new Pt(widthOrSize).divide(2);
    return new Group(new Pt(center).subtract(half), new Pt(center).add(half));
  }
  static toCircle(pts, enclose = true) {
    return Circle.fromRect(pts, enclose);
  }
  static toSquare(pts, enclose = false) {
    let _pts = Util.iterToArray(pts);
    let s = Rectangle2.size(_pts);
    let m = enclose ? s.maxValue().value : s.minValue().value;
    return Rectangle2.fromCenter(Rectangle2.center(_pts), m, m);
  }
  static size(pts) {
    let p = Util.iterToArray(pts);
    return p[0].$max(p[1]).subtract(p[0].$min(p[1]));
  }
  static center(pts) {
    let p = Util.iterToArray(pts);
    let min2 = p[0].$min(p[1]);
    let max2 = p[0].$max(p[1]);
    return min2.add(max2.$subtract(min2).divide(2));
  }
  static corners(rect) {
    let _rect = Util.iterToArray(rect);
    let p0 = _rect[0].$min(_rect[1]);
    let p2 = _rect[0].$max(_rect[1]);
    return new Group(p0, new Pt(p2.x, p0.y), p2, new Pt(p0.x, p2.y));
  }
  static sides(rect) {
    let [p0, p1, p2, p3] = Rectangle2.corners(rect);
    return [
      new Group(p0, p1),
      new Group(p1, p2),
      new Group(p2, p3),
      new Group(p3, p0)
    ];
  }
  static boundingBox(rects) {
    let _rects = Util.iterToArray(rects);
    let merged = Util.flatten(_rects, false);
    if (merged.length === 0) return new Group();
    let min2 = Pt.make(2, Infinity);
    let max2 = Pt.make(2, -Infinity);
    for (let i = 0, len = merged.length; i < len; i++) {
      let p = merged[i];
      let dim = Math.min(2, p.length);
      for (let k = 0; k < dim; k++) {
        min2[k] = Math.min(min2[k], p[k]);
        max2[k] = Math.max(max2[k], p[k]);
      }
    }
    return new Group(min2, max2);
  }
  static polygon(rect) {
    return Rectangle2.corners(rect);
  }
  static quadrants(rect, center) {
    let _rect = Util.iterToArray(rect);
    let corners = Rectangle2.corners(_rect);
    let _center = center != void 0 ? new Pt(center) : Rectangle2.center(_rect);
    return corners.map((c) => new Group(c, _center).boundingBox());
  }
  static halves(rect, ratio = 0.5, asRows = false) {
    let _rect = Util.iterToArray(rect);
    let min2 = _rect[0].$min(_rect[1]);
    let max2 = _rect[0].$max(_rect[1]);
    let mid = asRows ? Num.lerp(min2[1], max2[1], ratio) : Num.lerp(min2[0], max2[0], ratio);
    return asRows ? [new Group(min2, new Pt(max2[0], mid)), new Group(new Pt(min2[0], mid), max2)] : [new Group(min2, new Pt(mid, max2[1])), new Group(new Pt(mid, min2[1]), max2)];
  }
  static withinBound(rect, pt) {
    let _rect = Util.iterToArray(rect);
    return Geom.withinBound(pt, _rect[0], _rect[1]);
  }
  static hasIntersectRect2D(rect1, rect2, resetBoundingBox = false) {
    let _rect1 = Util.iterToArray(rect1);
    let _rect2 = Util.iterToArray(rect2);
    if (resetBoundingBox) {
      _rect1 = Geom.boundingBox(_rect1);
      _rect2 = Geom.boundingBox(_rect2);
    }
    if (_rect1[0][0] > _rect2[1][0] || _rect2[0][0] > _rect1[1][0]) return false;
    if (_rect1[0][1] > _rect2[1][1] || _rect2[0][1] > _rect1[1][1]) return false;
    return true;
  }
  static intersectRect2D(rect1, rect2) {
    let _rect1 = Util.iterToArray(rect1);
    let _rect2 = Util.iterToArray(rect2);
    if (!Rectangle2.hasIntersectRect2D(_rect1, _rect2)) return new Group();
    return Line.intersectLines2D(Rectangle2.sides(_rect1), Rectangle2.sides(_rect2));
  }
};
var Circle = class Circle2 {
  static fromRect(pts, enclose = false) {
    let _pts = Util.iterToArray(pts);
    let r = 0;
    let min2 = r = Rectangle.size(_pts).minValue().value / 2;
    if (enclose) {
      let max2 = Rectangle.size(_pts).maxValue().value / 2;
      r = Math.sqrt(min2 * min2 + max2 * max2);
    } else r = min2;
    return new Group(Rectangle.center(_pts), new Pt(r, r));
  }
  static fromTriangle(pts, enclose = false) {
    if (enclose) return Triangle.circumcircle(pts);
    else return Triangle.incircle(pts);
  }
  static fromCenter(pt, radius) {
    return new Group(new Pt(pt), new Pt(radius, radius));
  }
  static withinBound(pts, pt, threshold = 0) {
    let _pts = Util.iterToArray(pts);
    let d = _pts[0].$subtract(pt);
    return d.dot(d) + threshold < _pts[1].x * _pts[1].x;
  }
  static intersectRay2D(circle, ray) {
    let _pts = Util.iterToArray(circle);
    let _ray = Util.iterToArray(ray);
    let d = _ray[0].$subtract(_ray[1]);
    let f = _pts[0].$subtract(_ray[0]);
    let a = d.dot(d);
    if (a === 0) return new Group();
    let b = f.dot(d);
    let c = f.dot(f) - _pts[1].x * _pts[1].x;
    let p = b / a;
    let q = c / a;
    let disc = p * p - q;
    if (disc < 0) return new Group();
    else {
      let discSqrt = Math.sqrt(disc);
      let t1 = -p + discSqrt;
      let p1 = _ray[0].$subtract(d.$multiply(t1));
      if (disc === 0) return new Group(p1);
      let t2 = -p - discSqrt;
      let p2 = _ray[0].$subtract(d.$multiply(t2));
      return new Group(p1, p2);
    }
  }
  static intersectLine2D(circle, line) {
    let _pts = Util.iterToArray(circle);
    let _line = Util.iterToArray(line);
    let ps = Circle2.intersectRay2D(_pts, _line);
    let g = new Group();
    if (ps.length > 0) {
      for (let i = 0, len = ps.length; i < len; i++) if (Rectangle.withinBound(_line, ps[i])) g.push(ps[i]);
    }
    return g;
  }
  static intersectCircle2D(circle1, circle2) {
    let _pts = Util.iterToArray(circle1);
    let _circle = Util.iterToArray(circle2);
    let dv = _circle[0].$subtract(_pts[0]);
    let dr2 = dv.magnitudeSq();
    let dr = Math.sqrt(dr2);
    let ar = _pts[1].x;
    let br = _circle[1].x;
    let ar2 = ar * ar;
    let br2 = br * br;
    if (dr > ar + br) return new Group();
    else if (dr < Math.abs(ar - br)) return new Group();
    else if (dr === 0) return new Group();
    else {
      let a = (ar2 - br2 + dr2) / (2 * dr);
      let h = Math.sqrt(ar2 - a * a);
      let p = dv.$multiply(a / dr).add(_pts[0]);
      return new Group(new Pt(p.x + h * dv.y / dr, p.y - h * dv.x / dr), new Pt(p.x - h * dv.y / dr, p.y + h * dv.x / dr));
    }
  }
  static intersectRect2D(circle, rect) {
    let _pts = Util.iterToArray(circle);
    let _rect = Util.iterToArray(rect);
    let sides = Rectangle.sides(_rect);
    let g = [];
    for (let i = 0, len = sides.length; i < len; i++) {
      let ps = Circle2.intersectLine2D(_pts, sides[i]);
      if (ps.length > 0) g.push(ps);
    }
    return Util.flatten(g);
  }
  static toRect(circle, within = false) {
    let _pts = Util.iterToArray(circle);
    let r = _pts[1][0];
    if (within) {
      let half = r / Math.SQRT2;
      return new Group(_pts[0].$subtract(half), _pts[0].$add(half));
    } else return new Group(_pts[0].$subtract(r), _pts[0].$add(r));
  }
  static toTriangle(circle, within = true) {
    let _pts = Util.iterToArray(circle);
    if (within) {
      let ang = -Math.PI / 2;
      let inc = Math.PI * 2 / 3;
      let g = new Group();
      for (let i = 0; i < 3; i++) {
        g.push(_pts[0].clone().toAngle(ang, _pts[1][0], true));
        ang += inc;
      }
      return g;
    } else return Triangle.fromCenter(_pts[0], _pts[1][0]);
  }
};
var Triangle = class Triangle2 {
  static fromRect(rect) {
    let _rect = Util.iterToArray(rect);
    let top = _rect[0].$add(_rect[1]).divide(2);
    top.y = _rect[0][1];
    let left = _rect[1].clone();
    left.x = _rect[0][0];
    return new Group(top, _rect[1].clone(), left);
  }
  static fromCircle(circle) {
    return Circle.toTriangle(circle, true);
  }
  static fromCenter(pt, size) {
    return Triangle2.fromCircle(Circle.fromCenter(pt, size));
  }
  static medial(tri) {
    let _pts = Util.iterToArray(tri);
    if (_pts.length < 3) return _errorLength(new Group(), 3);
    return Polygon.midpoints(_pts, true);
  }
  static oppositeSide(tri, index) {
    let _pts = Util.iterToArray(tri);
    if (_pts.length < 3) return _errorLength(new Group(), 3);
    if (index === 0) return Group.fromPtArray([_pts[1], _pts[2]]);
    else if (index === 1) return Group.fromPtArray([_pts[0], _pts[2]]);
    else return Group.fromPtArray([_pts[0], _pts[1]]);
  }
  static altitude(tri, index) {
    let _pts = Util.iterToArray(tri);
    let opp = Triangle2.oppositeSide(_pts, index);
    if (opp.length > 1) return new Group(_pts[index], Line.perpendicularFromPt(opp, _pts[index]));
    else return new Group();
  }
  static orthocenter(tri) {
    let _pts = Util.iterToArray(tri);
    if (_pts.length < 3) return _errorLength(void 0, 3);
    let a = Triangle2.altitude(_pts, 0);
    let b = Triangle2.altitude(_pts, 1);
    return Line.intersectRay2D(a, b);
  }
  static incenter(tri) {
    let _pts = Util.iterToArray(tri);
    if (_pts.length < 3) return _errorLength(void 0, 3);
    let a = Polygon.bisector(_pts, 0).add(_pts[0]);
    let b = Polygon.bisector(_pts, 1).add(_pts[1]);
    return Line.intersectRay2D(new Group(_pts[0], a), new Group(_pts[1], b));
  }
  static incircle(tri, center) {
    let _pts = Util.iterToArray(tri);
    let c = center ? center : Triangle2.incenter(_pts);
    if (!c) return void 0;
    let area = Polygon.area(_pts);
    let perim = Polygon.perimeter(_pts, true);
    let r = 2 * area / perim.total;
    if (!(r > 0)) return void 0;
    return Circle.fromCenter(c, r);
  }
  static circumcenter(tri) {
    let _pts = Util.iterToArray(tri);
    let md = Triangle2.medial(_pts);
    let a = [md[0], Geom.perpendicular(_pts[0].$subtract(md[0])).p1.$add(md[0])];
    let b = [md[1], Geom.perpendicular(_pts[1].$subtract(md[1])).p1.$add(md[1])];
    return Line.intersectRay2D(a, b);
  }
  static circumcircle(tri, center) {
    let _pts = Util.iterToArray(tri);
    let c = center ? center : Triangle2.circumcenter(_pts);
    if (!c) return void 0;
    let r = _pts[0].$subtract(c).magnitude();
    return Circle.fromCenter(c, r);
  }
};
var Polygon = class Polygon2 {
  static centroid(pts) {
    return Geom.centroid(pts);
  }
  static rectangle(center, widthOrSize, height) {
    return Rectangle.corners(Rectangle.fromCenter(center, widthOrSize, height));
  }
  static fromCenter(center, radius, sides) {
    let g = new Group();
    for (let i = 0; i < sides; i++) {
      let ang = Math.PI * 2 * i / sides;
      g.push(new Pt(Math.cos(ang) * radius, Math.sin(ang) * radius).add(center));
    }
    return g;
  }
  static lineAt(pts, index) {
    let _pts = Util.iterToArray(pts);
    if (index < 0 || index >= _pts.length) throw new Error("index out of the Polygon's range");
    return new Group(_pts[index], index === _pts.length - 1 ? _pts[0] : _pts[index + 1]);
  }
  static lines(poly, closePath = true) {
    let _pts = Util.iterToArray(poly);
    if (_pts.length < 2) return _errorLength(new Group(), 2);
    const count = closePath ? _pts.length : _pts.length - 1;
    const sp = new Array(count);
    for (let i = 0; i < count; i++) {
      const seg = new Group();
      seg[0] = _pts[i];
      seg[1] = _pts[i === _pts.length - 1 ? 0 : i + 1];
      sp[i] = seg;
    }
    return sp;
  }
  static midpoints(poly, closePath = false, t = 0.5) {
    const sides = Polygon2.lines(poly, closePath);
    const mids = new Group();
    for (let i = 0, len = sides.length; i < len; i++) mids[i] = Geom.interpolate(sides[i][0], sides[i][1], t);
    return mids;
  }
  static adjacentSides(poly, index, closePath = false) {
    let _pts = Util.iterToArray(poly);
    if (_pts.length < 2) return _errorLength(new Group(), 2);
    if (index < 0 || index >= _pts.length) return _errorOutofBound(new Group(), index);
    let gs = [];
    let left = index - 1;
    if (closePath && left < 0) left = _pts.length - 1;
    if (left >= 0) gs.push(new Group(_pts[index], _pts[left]));
    let right = index + 1;
    if (closePath && right > _pts.length - 1) right = 0;
    if (right <= _pts.length - 1) gs.push(new Group(_pts[index], _pts[right]));
    return gs;
  }
  static bisector(poly, index) {
    let sides = Polygon2.adjacentSides(poly, index, true);
    if (sides.length >= 2) {
      let a = sides[0][1].$subtract(sides[0][0]).unit();
      let b = sides[1][1].$subtract(sides[1][0]).unit();
      return a.add(b).divide(2);
    } else return;
  }
  static perimeter(poly, closePath = false) {
    const _pts = Util.iterToArray(poly);
    if (_pts.length < 2) {
      _errorLength(new Group(), 2);
      return {
        total: 0,
        segments: Pt.make(0, 0)
      };
    }
    const count = closePath ? _pts.length : _pts.length - 1;
    const p = Pt.make(count, 0);
    let mag = 0;
    for (let i = 0; i < count; i++) {
      const a = _pts[i];
      const b = _pts[i === _pts.length - 1 ? 0 : i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const m = Math.sqrt(dx * dx + dy * dy);
      mag += m;
      p[i] = m;
    }
    return {
      total: mag,
      segments: p
    };
  }
  static area(pts) {
    let _pts = Util.iterToArray(pts);
    if (_pts.length < 3) return _errorLength(0, 3);
    let det = (a, b) => a[0] * b[1] - a[1] * b[0];
    let area = 0;
    for (let i = 0, len = _pts.length; i < len; i++) if (i < _pts.length - 1) area += det(_pts[i], _pts[i + 1]);
    else area += det(_pts[i], _pts[0]);
    return Math.abs(area / 2);
  }
  static convexHull(pts, sorted = false) {
    let _pts = Util.iterToArray(pts);
    if (_pts.length < 3) return _errorLength(new Group(), 3);
    const compare = (a, b) => a[0] - b[0] || a[1] - b[1];
    let unsorted = !sorted;
    let duplicates = unsorted;
    if (sorted) {
      let px = _pts[0][0];
      let py = _pts[0][1];
      for (let i = 1, len = _pts.length; i < len; i++) {
        const x = _pts[i][0];
        const y = _pts[i][1];
        if (x < px || x === px && y <= py) {
          duplicates = true;
          if (x < px || y < py) {
            unsorted = true;
            break;
          }
        }
        px = x;
        py = y;
      }
    }
    if (unsorted) _pts = _pts.slice().sort(compare);
    else if (duplicates) _pts = _pts.slice();
    if (duplicates) {
      let n = 1;
      const len = _pts.length;
      while (n < len && compare(_pts[n - 1], _pts[n]) !== 0) n++;
      for (let i = n + 1; i < len; i++) if (compare(_pts[n - 1], _pts[i]) !== 0) _pts[n++] = _pts[i];
      if (n < len) _pts.length = n;
    }
    let left = (a, b, c) => {
      const l = (b[0] - a[0]) * (c[1] - a[1]);
      const r = (c[0] - a[0]) * (b[1] - a[1]);
      const bound = 33306690738754716e-32 * (Math.abs(l) + Math.abs(r));
      return l - r > bound ? true : r - l > bound ? false : orient2dFiltered(a[0], a[1], b[0], b[1], c[0], c[1]) > 0;
    };
    let seed = 2;
    while (seed < _pts.length && orient2dFiltered(_pts[0][0], _pts[0][1], _pts[1][0], _pts[1][1], _pts[seed][0], _pts[seed][1]) === 0) seed++;
    if (seed >= _pts.length) {
      const hull2 = new Group();
      hull2.push(_pts[0]);
      if (_pts.length > 1) hull2.push(_pts[_pts.length - 1]);
      return hull2;
    }
    let dq = [];
    let bot = _pts.length - 2;
    let top = bot + 3;
    dq[bot] = _pts[seed];
    dq[top] = _pts[seed];
    const p0 = _pts[0];
    const p1 = _pts[seed - 1];
    const p2 = _pts[seed];
    if (orient2dFiltered(p0[0], p0[1], p1[0], p1[1], p2[0], p2[1]) > 0) {
      dq[bot + 1] = p0;
      dq[bot + 2] = p1;
    } else {
      dq[bot + 1] = p1;
      dq[bot + 2] = p0;
    }
    for (let i = seed + 1, len = _pts.length; i < len; i++) {
      let pt = _pts[i];
      if (left(dq[bot], dq[bot + 1], pt) && left(dq[top - 1], dq[top], pt)) continue;
      while (bot + 1 < top && !left(dq[bot], dq[bot + 1], pt)) bot += 1;
      bot -= 1;
      dq[bot] = pt;
      while (top - 1 > bot && !left(dq[top - 1], dq[top], pt)) top -= 1;
      top += 1;
      dq[top] = pt;
    }
    let hull = new Group();
    for (let h = 0; h < top - bot; h++) hull.push(dq[bot + h]);
    return hull;
  }
  static network(poly, originIndex = 0) {
    let _pts = Util.iterToArray(poly);
    let g = [];
    for (let i = 0, len = _pts.length; i < len; i++) if (i != originIndex) g.push(new Group(_pts[originIndex], _pts[i]));
    return g;
  }
  static nearestPt(poly, pt) {
    const _poly = Util.iterToArray(poly);
    const px = pt[0];
    const py = pt[1];
    let _near = Number.MAX_VALUE;
    let _item = -1;
    for (let i = 0, len = _poly.length; i < len; i++) {
      const dx = _poly[i][0] - px;
      const dy = _poly[i][1] - py;
      const d = dx * dx + dy * dy;
      if (d < _near) {
        _near = d;
        _item = i;
      }
    }
    return _item;
  }
  static projectAxis(poly, unitAxis) {
    let _poly = Util.iterToArray(poly);
    let min2 = unitAxis.dot(_poly[0]);
    let max2 = min2;
    for (let n = 1, len = _poly.length; n < len; n++) {
      const dot = unitAxis.dot(_poly[n]);
      if (dot < min2) min2 = dot;
      else if (dot > max2) max2 = dot;
    }
    return new Pt(min2, max2);
  }
  static _axisOverlap2D(poly1, poly2, ax, ay) {
    let min1 = ax * poly1[0][0] + ay * poly1[0][1];
    let max1 = min1;
    for (let n = 1, len = poly1.length; n < len; n++) {
      const d = ax * poly1[n][0] + ay * poly1[n][1];
      if (d < min1) min1 = d;
      else if (d > max1) max1 = d;
    }
    let min2 = ax * poly2[0][0] + ay * poly2[0][1];
    let max2 = min2;
    for (let n = 1, len = poly2.length; n < len; n++) {
      const d = ax * poly2[n][0] + ay * poly2[n][1];
      if (d < min2) min2 = d;
      else if (d > max2) max2 = d;
    }
    return min1 < min2 ? min2 - max1 : min1 - max2;
  }
  static _axisOverlap(poly1, poly2, unitAxis) {
    let pa = Polygon2.projectAxis(poly1, unitAxis);
    let pb = Polygon2.projectAxis(poly2, unitAxis);
    return pa[0] < pb[0] ? pb[0] - pa[1] : pa[0] - pb[1];
  }
  static hasIntersectPoint(poly, pt) {
    const _poly = Util.iterToArray(poly);
    const px = pt[0];
    const py = pt[1];
    let c = false;
    for (let i = 0, len = _poly.length; i < len; i++) {
      const a = _poly[i];
      const b = _poly[i === len - 1 ? 0 : i + 1];
      if (a[1] > py != b[1] > py && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  static hasIntersectCircle(poly, circle) {
    let _poly = Util.iterToArray(poly);
    let _circle = Util.iterToArray(circle);
    const c = _circle[0];
    const r = _circle[1][0];
    let bx0 = Infinity;
    let by0 = Infinity;
    let bx1 = -Infinity;
    let by1 = -Infinity;
    for (let i = 0, len = _poly.length; i < len; i++) {
      const p = _poly[i];
      if (p[0] < bx0) bx0 = p[0];
      if (p[0] > bx1) bx1 = p[0];
      if (p[1] < by0) by0 = p[1];
      if (p[1] > by1) by1 = p[1];
    }
    if (c[0] + r < bx0 || c[0] - r > bx1 || c[1] + r < by0 || c[1] - r > by1) return null;
    let minDist = Number.MAX_SAFE_INTEGER;
    let minEdge = null;
    let minAx = 0;
    let minAy = 0;
    let which = -1;
    const contained = _poly.some((p) => Math.pow(p[0] - c[0], 2) + Math.pow(p[1] - c[1], 2) <= r * r) || Polygon2.hasIntersectPoint(_poly, c);
    for (let i = 0, len = _poly.length; i < len; i++) {
      const ea = _poly[i];
      const eb = _poly[i === len - 1 ? 0 : i + 1];
      let ax = ea[1] - eb[1];
      let ay = eb[0] - ea[0];
      const alen = Math.sqrt(ax * ax + ay * ay);
      if (alen === 0) continue;
      ax /= alen;
      ay /= alen;
      let minP = ax * _poly[0][0] + ay * _poly[0][1];
      let maxP = minP;
      for (let n = 1; n < len; n++) {
        const d = ax * _poly[n][0] + ay * _poly[n][1];
        if (d < minP) minP = d;
        else if (d > maxP) maxP = d;
      }
      const dotC = ax * c[0] + ay * c[1];
      const dist = minP < dotC - r ? dotC - r - maxP : minP - (dotC + r);
      if (dist > 0) return null;
      else if (Math.abs(dist) < minDist) {
        const edge = Polygon2.lineAt(_poly, i);
        if (contained || Rectangle.withinBound(edge, Line.perpendicularFromPt(edge, c)) || Circle.intersectLine2D(_circle, edge).length > 0) {
          minEdge = edge;
          minAx = ax;
          minAy = ay;
          minDist = Math.abs(dist);
          which = i;
        }
      }
    }
    if (!minEdge) return null;
    let vx = 0;
    let vy = 0;
    let vd = Infinity;
    for (let i = 0, len = _poly.length; i < len; i++) {
      const dx = c[0] - _poly[i][0];
      const dy = c[1] - _poly[i][1];
      const d = dx * dx + dy * dy;
      if (d < vd) {
        vd = d;
        vx = dx;
        vy = dy;
      }
    }
    if (vd > 0) {
      const vlen = Math.sqrt(vd);
      vx /= vlen;
      vy /= vlen;
      let minP = Infinity;
      let maxP = -Infinity;
      for (let i = 0, len = _poly.length; i < len; i++) {
        const d = vx * _poly[i][0] + vy * _poly[i][1];
        if (d < minP) minP = d;
        if (d > maxP) maxP = d;
      }
      const dotC = vx * c[0] + vy * c[1];
      if (dotC - r > maxP || dotC + r < minP) return null;
    }
    const centroid = Polygon2.centroid(_poly);
    if (minAx * (c[0] - centroid[0]) + minAy * (c[1] - centroid[1]) < 0) {
      minAx = -minAx;
      minAy = -minAy;
    }
    return {
      which,
      dist: minDist,
      normal: new Pt(minAx, minAy),
      edge: minEdge,
      vertex: c
    };
  }
  static hasIntersectPolygon(poly1, poly2) {
    let _poly1 = Util.iterToArray(poly1);
    let _poly2 = Util.iterToArray(poly2);
    const len1 = _poly1.length;
    const len2 = _poly2.length;
    let ax0 = Infinity;
    let ay0 = Infinity;
    let ax1 = -Infinity;
    let ay1 = -Infinity;
    for (let i = 0; i < len1; i++) {
      const p = _poly1[i];
      if (p[0] < ax0) ax0 = p[0];
      if (p[0] > ax1) ax1 = p[0];
      if (p[1] < ay0) ay0 = p[1];
      if (p[1] > ay1) ay1 = p[1];
    }
    let bx0 = Infinity;
    let by0 = Infinity;
    let bx1 = -Infinity;
    let by1 = -Infinity;
    for (let i = 0; i < len2; i++) {
      const p = _poly2[i];
      if (p[0] < bx0) bx0 = p[0];
      if (p[0] > bx1) bx1 = p[0];
      if (p[1] < by0) by0 = p[1];
      if (p[1] > by1) by1 = p[1];
    }
    if (ax0 > bx1 || bx0 > ax1 || ay0 > by1 || by0 > ay1) return null;
    let minDist = Number.MAX_SAFE_INTEGER;
    let minIndex = -1;
    let minAx = 0;
    let minAy = 0;
    for (let i = 0, plen = len1 + len2; i < plen; i++) {
      const src = i < len1 ? _poly1 : _poly2;
      const ei = i < len1 ? i : i - len1;
      const ea = src[ei];
      const eb = src[ei === src.length - 1 ? 0 : ei + 1];
      let ax = ea[1] - eb[1];
      let ay = eb[0] - ea[0];
      const alen = Math.sqrt(ax * ax + ay * ay);
      if (alen === 0) continue;
      ax /= alen;
      ay /= alen;
      const dist = Polygon2._axisOverlap2D(_poly1, _poly2, ax, ay);
      if (dist > 0) return null;
      else if (Math.abs(dist) < minDist) {
        minDist = Math.abs(dist);
        minIndex = i;
        minAx = ax;
        minAy = ay;
      }
    }
    if (minIndex < 0) return null;
    const which = minIndex < len1 ? 0 : 1;
    const edge = which === 0 ? Polygon2.lineAt(_poly1, minIndex) : Polygon2.lineAt(_poly2, minIndex - len1);
    const b1 = which === 0 ? _poly2 : _poly1;
    const b2 = which === 0 ? _poly1 : _poly2;
    const c1 = Polygon2.centroid(b1);
    const c2 = Polygon2.centroid(b2);
    if (minAx * (c1[0] - c2[0]) + minAy * (c1[1] - c2[1]) < 0) {
      minAx = -minAx;
      minAy = -minAy;
    }
    let smallest = Number.MAX_SAFE_INTEGER;
    let vertex = null;
    for (let i = 0, len = b1.length; i < len; i++) {
      const d = minAx * (b1[i][0] - c2[0]) + minAy * (b1[i][1] - c2[1]);
      if (d < smallest) {
        smallest = d;
        vertex = b1[i];
      }
    }
    return {
      which,
      dist: minDist,
      normal: new Pt(minAx, minAy),
      edge,
      vertex
    };
  }
  static intersectPolygon2D(poly1, poly2) {
    let _poly1 = Util.iterToArray(poly1);
    let _poly2 = Util.iterToArray(poly2);
    let lp = Polygon2.lines(_poly1);
    let g = [];
    for (let i = 0, len = lp.length; i < len; i++) {
      let ins = Line.intersectPolygon2D(lp[i], _poly2, false);
      if (ins) g.push(ins);
    }
    return Util.flatten(g, true);
  }
  static toRects(polys) {
    let boxes = [];
    for (let g of polys) boxes.push(Geom.boundingBox(g));
    let merged = Util.flatten(boxes, false);
    boxes.unshift(Geom.boundingBox(merged));
    return boxes;
  }
};
function _typeof(o) {
  "@babel/helpers - typeof";
  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof(o);
}
function toPrimitive(t, r) {
  if ("object" != _typeof(t) || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != _typeof(i)) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
function toPropertyKey(t) {
  var i = toPrimitive(t, "string");
  return "symbol" == _typeof(i) ? i : i + "";
}
function _defineProperty(e, r, t) {
  return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
    value: t,
    enumerable: true,
    configurable: true,
    writable: true
  }) : e[r] = t, e;
}
function ownKeys(e, r) {
  var t = Object.keys(e);
  if (Object.getOwnPropertySymbols) {
    var o = Object.getOwnPropertySymbols(e);
    r && (o = o.filter(function(r2) {
      return Object.getOwnPropertyDescriptor(e, r2).enumerable;
    })), t.push.apply(t, o);
  }
  return t;
}
function _objectSpread2(e) {
  for (var r = 1; r < arguments.length; r++) {
    var t = null != arguments[r] ? arguments[r] : {};
    r % 2 ? ownKeys(Object(t), true).forEach(function(r2) {
      _defineProperty(e, r2, t[r2]);
    }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r2) {
      Object.defineProperty(e, r2, Object.getOwnPropertyDescriptor(t, r2));
    });
  }
  return e;
}
function _withinSegment(a, b, pt, threshold) {
  if (threshold < 0) return false;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / lengthSq));
  const px = pt[0] - a[0] - t * dx;
  const py = pt[1] - a[1] - t * dy;
  return px * px + py * py <= threshold * threshold;
}
var _shapeTests = {
  rectangle: (group2, pt) => Rectangle.withinBound(group2, pt),
  circle: (group2, pt) => Circle.withinBound(group2, pt),
  polygon: (group2, pt) => Polygon.hasIntersectPoint(group2, pt),
  line: (group2, pt, states) => {
    var _states$lineThreshold;
    const threshold = (_states$lineThreshold = states.lineThreshold) !== null && _states$lineThreshold !== void 0 ? _states$lineThreshold : 5;
    return group2.length >= 2 && _withinSegment(group2[0], group2[1], pt, threshold);
  },
  polyline: (group2, pt, states) => {
    var _states$lineThreshold2;
    const threshold = (_states$lineThreshold2 = states.lineThreshold) !== null && _states$lineThreshold2 !== void 0 ? _states$lineThreshold2 : 5;
    for (let i = 0, len = group2.length - 1; i < len; i++) if (_withinSegment(group2[i], group2[i + 1], pt, threshold)) return true;
    return false;
  }
};
var UIShape = {
  rectangle: "rectangle",
  circle: "circle",
  polygon: "polygon",
  polyline: "polyline",
  line: "line"
};
var UIPointerActions = {
  up: "up",
  down: "down",
  move: "move",
  drag: "drag",
  uidrag: "uidrag",
  drop: "drop",
  uidrop: "uidrop",
  over: "over",
  out: "out",
  enter: "enter",
  leave: "leave",
  click: "click",
  keydown: "keydown",
  keyup: "keyup",
  pointerdown: "pointerdown",
  pointerup: "pointerup",
  contextmenu: "contextmenu",
  all: "all"
};
var _uiCounter = 0;
var UI = class UI2 {
  static get _counter() {
    return _uiCounter;
  }
  static set _counter(n) {
    if (this === UI2) _uiCounter = n;
    else Object.defineProperty(this, "_counter", {
      value: n,
      writable: true,
      enumerable: true,
      configurable: true
    });
  }
  constructor(group2, shape, states = {}, id) {
    this._abortCleanup = {};
    this._holds = /* @__PURE__ */ new Map();
    this._group = Group.fromArray(group2);
    this._shape = shape;
    this._id = id === void 0 ? `ui_${UI2._counter++}` : id;
    this._states = states;
    this._actions = {};
    this._sysActions = {};
  }
  static registerShape(shape, fn) {
    _shapeTests[shape] = fn;
  }
  static fromRectangle(group2, states, id) {
    return new this(group2, UIShape.rectangle, states, id);
  }
  static fromCircle(group2, states, id) {
    return new this(group2, UIShape.circle, states, id);
  }
  static fromPolygon(group2, states, id) {
    return new this(group2, UIShape.polygon, states, id);
  }
  static fromUI(ui, states, id) {
    return new this(ui.group, ui.shape, states || _objectSpread2({}, ui._states), id);
  }
  get id() {
    return this._id;
  }
  set id(d) {
    this._id = d;
  }
  get group() {
    return this._group;
  }
  set group(d) {
    this._group = d;
  }
  get shape() {
    return this._shape;
  }
  set shape(d) {
    this._shape = d;
  }
  state(key, value2) {
    if (!key) return null;
    if (value2 !== void 0) {
      this._states[key] = value2;
      return this;
    }
    return this._states[key];
  }
  getState(key) {
    return this._states[key];
  }
  setState(key, value2) {
    this._states[key] = value2;
    return this;
  }
  on(type, fn, options) {
    var _options$signal;
    if (!fn) return -1;
    if (options === null || options === void 0 || (_options$signal = options.signal) === null || _options$signal === void 0 ? void 0 : _options$signal.aborted) return -1;
    if (!this._actions[type]) this._actions[type] = [];
    let handler = fn;
    let id = -1;
    if (options === null || options === void 0 ? void 0 : options.once) handler = (t, p, ty, e) => {
      this.off(type, id);
      fn(t, p, ty, e);
    };
    id = UI2._addHandler(this._actions[type], handler);
    if (options === null || options === void 0 ? void 0 : options.signal) {
      const signal = options.signal;
      const abort = () => this.off(type, id);
      signal.addEventListener("abort", abort, { once: true });
      if (!this._abortCleanup[type]) this._abortCleanup[type] = /* @__PURE__ */ new Map();
      this._abortCleanup[type].set(id, () => signal.removeEventListener("abort", abort));
    }
    return id;
  }
  off(type, which) {
    if (!this._actions[type]) return false;
    if (which === void 0) {
      var _this$_abortCleanup$t;
      (_this$_abortCleanup$t = this._abortCleanup[type]) === null || _this$_abortCleanup$t === void 0 || _this$_abortCleanup$t.forEach((cleanup) => cleanup());
      delete this._abortCleanup[type];
      delete this._actions[type];
      return true;
    } else {
      var _this$_abortCleanup$t2, _this$_abortCleanup$t3, _this$_abortCleanup$t4;
      (_this$_abortCleanup$t2 = this._abortCleanup[type]) === null || _this$_abortCleanup$t2 === void 0 || (_this$_abortCleanup$t3 = _this$_abortCleanup$t2.get(which)) === null || _this$_abortCleanup$t3 === void 0 || _this$_abortCleanup$t3.call(_this$_abortCleanup$t2);
      (_this$_abortCleanup$t4 = this._abortCleanup[type]) === null || _this$_abortCleanup$t4 === void 0 || _this$_abortCleanup$t4.delete(which);
      return UI2._removeHandler(this._actions[type], which);
    }
  }
  listen(type, p, evt) {
    let fired = false;
    const userActions = this._actions[type];
    const sysActions = this._sysActions[type];
    if (userActions || sysActions) {
      if (this._within(p) || this._holdsType(type)) {
        if (sysActions) {
          UI2._trigger(sysActions, this, p, type, evt);
          fired = true;
        }
        if (userActions) {
          UI2._trigger(userActions, this, p, type, evt);
          fired = true;
        }
      }
    }
    if (this._actions["all"]) {
      UI2._trigger(this._actions["all"], this, p, type, evt);
      fired = true;
    }
    return fired;
  }
  _holdsType(type) {
    for (const held of this._holds.values()) if (held === type) return true;
    return false;
  }
  _sysOn(type, fn) {
    if (!this._sysActions[type]) this._sysActions[type] = [];
    return UI2._addHandler(this._sysActions[type], fn);
  }
  _sysOff(type, which) {
    if (!this._sysActions[type]) return false;
    return UI2._removeHandler(this._sysActions[type], which);
  }
  hold(type) {
    let newKey = Math.max(0, ...Array.from(this._holds.keys())) + 1;
    this._holds.set(newKey, type);
    return newKey;
  }
  unhold(key) {
    if (key !== void 0) this._holds.delete(key);
    else this._holds.clear();
  }
  static track(uis, type, p, evt) {
    for (let i = 0, len = uis.length; i < len; i++) uis[i].listen(type, p, evt);
  }
  render(fn) {
    fn(this._group, this._states);
  }
  toString() {
    return `UI ${this.group.toString()}`;
  }
  _within(p) {
    const fn = _shapeTests[this._shape];
    if (!fn) return false;
    return fn(this._group, p, this._states);
  }
  static _trigger(fns, target, pt, type, evt) {
    if (fns) {
      for (let i = 0, len = fns.length; i < len; i++) if (fns[i]) fns[i](target, pt, type, evt);
    }
  }
  static _addHandler(fns, fn) {
    if (!fn) return -1;
    for (let i = 0, len = fns.length; i < len; i++) if (fns[i] === null) {
      fns[i] = fn;
      return i;
    }
    fns.push(fn);
    return fns.length - 1;
  }
  static _removeHandler(fns, index) {
    if (index >= 0 && index < fns.length && fns[index]) {
      fns[index] = null;
      return true;
    }
    return false;
  }
};
var Space = class {
  constructor() {
    this.id = "space";
    this.bound = new Bound();
    this._time = {
      prev: 0,
      diff: 0,
      end: -1,
      min: 0
    };
    this._stopAfter = -1;
    this.players = {};
    this.playerCount = 0;
    this._animID = -1;
    this._fromFrame = false;
    this._pause = false;
    this._refresh = void 0;
    this._pointer = new Pt();
    this._isReady = false;
    this._playing = false;
    this._firstFrame = true;
  }
  refresh(b) {
    this._refresh = b;
    return this;
  }
  minFrameTime(ms = 0) {
    this._time.min = ms;
    return this;
  }
  add(p) {
    const player = typeof p == "function" ? { animate: p } : p;
    const k = this.playerCount++;
    const pid = player.animateID || this.id + k;
    this.players[pid] = player;
    player.animateID = pid;
    if (player.resize && this.bound.inited) player.resize(this.bound);
    if (this._refresh === void 0) this._refresh = true;
    return this;
  }
  remove(player) {
    delete this.players[player.animateID];
    return this;
  }
  removeAll() {
    this.players = {};
    return this;
  }
  play(time = 0) {
    const fromFrame = this._fromFrame;
    this._fromFrame = false;
    if (time === 0 && this._animID !== -1 && !fromFrame) return this;
    if (this._animID !== -1) cancelAnimationFrame(this._animID);
    this._animID = requestAnimationFrame((frameTime) => {
      this._fromFrame = true;
      try {
        this.play(frameTime);
      } finally {
        this._fromFrame = false;
      }
    });
    if (this._pause) {
      this._time.prev = time;
      return this;
    }
    if (this._firstFrame) {
      this._firstFrame = time === 0 && !fromFrame;
      this._time.diff = 0;
      this._time.prev = time;
    } else {
      const diff = time - this._time.prev;
      if (diff < this._time.min) return this;
      this._time.diff = diff;
      this._time.prev = time;
    }
    try {
      this.playItems(time);
    } catch (err) {
      cancelAnimationFrame(this._animID);
      this._animID = -1;
      this._playing = false;
      this._firstFrame = true;
      throw err;
    }
    return this;
  }
  replay() {
    this._time.end = -1;
    this.play();
  }
  playItems(time) {
    this._playing = true;
    this._animatePlayers(time, this._time.diff);
    if (this._stopAfter >= 0) {
      this._time.end = time + this._stopAfter;
      this._stopAfter = -1;
    }
    if (this._time.end >= 0 && time > this._time.end) {
      cancelAnimationFrame(this._animID);
      this._animID = -1;
      this._playing = false;
      this._firstFrame = true;
    }
  }
  _animatePlayers(time, ftime) {
    if (this._refresh) this.clear();
    if (this._isReady) {
      for (const k in this.players) if (this.players[k].animate) this.players[k].animate(time, ftime, this);
    }
  }
  pause(toggle = false) {
    this._pause = toggle ? !this._pause : true;
    return this;
  }
  resume() {
    this._pause = false;
    return this;
  }
  stop(t = 0) {
    this._stopAfter = t > 0 ? t : -1;
    this._time.end = t > 0 ? -1 : t;
    return this;
  }
  _cancelAnimation() {
    if (this._animID !== -1) cancelAnimationFrame(this._animID);
    this._animID = -1;
    this._playing = false;
    this._firstFrame = true;
    return this;
  }
  playOnce(duration = 0) {
    this.play();
    this.stop(duration);
    return this;
  }
  render(context) {
    if (this._renderFunc) this._renderFunc(context, this);
    return this;
  }
  set customRendering(f) {
    this._renderFunc = f;
  }
  get customRendering() {
    return this._renderFunc;
  }
  get isPlaying() {
    return this._playing;
  }
  get outerBound() {
    return this.bound.clone();
  }
  get innerBound() {
    return new Bound(Pt.make(this.size.length, 0), this.size.clone());
  }
  get size() {
    return this.bound.size.clone();
  }
  get center() {
    return this.size.divide(2);
  }
  get width() {
    return this.bound.width;
  }
  get height() {
    return this.bound.height;
  }
};
var MultiTouchSpace = class extends Space {
  constructor(..._args) {
    super(..._args);
    this._pressed = false;
    this._dragged = false;
    this._pressId = null;
    this._pressIsTouch = false;
    this._pressType = "";
    this._pressCapture = null;
    this._pressSeen = false;
    this._unsentEnd = 0;
    this._hasMouse = false;
    this._hasTouch = false;
    this._hasKeyboard = false;
    this._touchPassive = false;
    this._mouseDownBind = this._mouseDown.bind(this);
    this._mouseUpBind = this._mouseUp.bind(this);
    this._mouseOverBind = this._mouseOver.bind(this);
    this._mouseOutBind = this._mouseOut.bind(this);
    this._mouseMoveBind = this._mouseMove.bind(this);
    this._mouseClickBind = this._mouseClick.bind(this);
    this._contextMenuBind = this._contextMenu.bind(this);
    this._touchStartBind = this._touchStart.bind(this);
    this._touchMoveBind = this._touchMove.bind(this);
    this._keyDownBind = this._keyDown.bind(this);
    this._keyUpBind = this._keyUp.bind(this);
    this._trackedUIs = [];
    this._uiPlayer = null;
  }
  get pointer() {
    const p = this._pointer.clone();
    p.id = this._pointer.id;
    return p;
  }
  bindCanvas(evt, callback, options = {}, customTarget) {
    (customTarget ? customTarget : this._canvas).addEventListener(evt, callback, options);
  }
  unbindCanvas(evt, callback, options = {}, customTarget) {
    (customTarget ? customTarget : this._canvas).removeEventListener(evt, callback, options);
  }
  bindDoc(evt, callback, options = {}) {
    if (typeof document !== "undefined") document.addEventListener(evt, callback, options);
  }
  unbindDoc(evt, callback, options = {}) {
    if (typeof document !== "undefined") document.removeEventListener(evt, callback, options);
  }
  bindMouse(bind = true, customTarget) {
    if (bind) {
      if (this._hasMouse) {
        if (this._mouseTarget === customTarget) return this;
        this.bindMouse(false);
      }
      this._mouseTarget = customTarget;
      this.bindCanvas("pointerdown", this._mouseDownBind, {}, customTarget);
      this.bindCanvas("pointerup", this._mouseUpBind, {}, customTarget);
      this.bindCanvas("pointerover", this._mouseOverBind, {}, customTarget);
      this.bindCanvas("pointerout", this._mouseOutBind, {}, customTarget);
      this.bindCanvas("pointercancel", this._mouseOutBind, {}, customTarget);
      this.bindCanvas("pointermove", this._mouseMoveBind, {}, customTarget);
      this.bindCanvas("click", this._mouseClickBind, {}, customTarget);
      this.bindCanvas("contextmenu", this._contextMenuBind, {}, customTarget);
      this._hasMouse = true;
    } else if (this._hasMouse) {
      if (this._pressed && !this._pressIsTouch) this._abandonPress();
      const target = this._mouseTarget;
      this.unbindCanvas("pointerdown", this._mouseDownBind, {}, target);
      this.unbindCanvas("pointerup", this._mouseUpBind, {}, target);
      this.unbindCanvas("pointerover", this._mouseOverBind, {}, target);
      this.unbindCanvas("pointerout", this._mouseOutBind, {}, target);
      this.unbindCanvas("pointercancel", this._mouseOutBind, {}, target);
      this.unbindCanvas("pointermove", this._mouseMoveBind, {}, target);
      this.unbindCanvas("click", this._mouseClickBind, {}, target);
      this.unbindCanvas("contextmenu", this._contextMenuBind, {}, target);
      this._hasMouse = false;
      this._mouseTarget = void 0;
    }
    return this;
  }
  bindTouch(bind = true, passive = false, customTarget) {
    if (bind) {
      if (this._hasTouch) {
        if (this._touchTarget === customTarget && this._touchPassive === passive) return this;
        this.bindTouch(false);
      }
      this._touchTarget = customTarget;
      this._touchPassive = passive;
      this.bindCanvas("touchstart", this._touchStartBind, { passive }, customTarget);
      this.bindCanvas("touchend", this._mouseUpBind, {}, customTarget);
      this.bindCanvas("touchmove", this._touchMoveBind, { passive }, customTarget);
      this.bindCanvas("touchcancel", this._mouseOutBind, {}, customTarget);
      this._hasTouch = true;
    } else if (this._hasTouch) {
      if (this._pressed && this._pressIsTouch) this._abandonPress();
      const target = this._touchTarget;
      const options = { passive: this._touchPassive };
      this.unbindCanvas("touchstart", this._touchStartBind, options, target);
      this.unbindCanvas("touchend", this._mouseUpBind, {}, target);
      this.unbindCanvas("touchmove", this._touchMoveBind, options, target);
      this.unbindCanvas("touchcancel", this._mouseOutBind, {}, target);
      this._hasTouch = false;
      this._touchTarget = void 0;
    }
    return this;
  }
  bindKeyboard(bind = true, customTarget) {
    if (bind) {
      const target = customTarget || (typeof document !== "undefined" ? document : this._canvas);
      if (this._hasKeyboard) {
        if (this._keyboardTarget === target) return this;
        this.bindKeyboard(false);
      }
      target.addEventListener("keydown", this._keyDownBind, {});
      target.addEventListener("keyup", this._keyUpBind, {});
      this._keyboardTarget = target;
      this._hasKeyboard = true;
    } else if (this._hasKeyboard) {
      this._keyboardTarget.removeEventListener("keydown", this._keyDownBind, {});
      this._keyboardTarget.removeEventListener("keyup", this._keyUpBind, {});
      this._keyboardTarget = void 0;
      this._hasKeyboard = false;
    }
    return this;
  }
  _unbindAll() {
    this.bindMouse(false);
    this.bindTouch(false);
    this.bindKeyboard(false);
    return this;
  }
  removeAll() {
    this.untrack();
    this._uiPlayer = null;
    return super.removeAll();
  }
  track(uis) {
    const list = Array.isArray(uis) ? uis : [uis];
    for (let i = 0, len = list.length; i < len; i++) if (this._trackedUIs.indexOf(list[i]) < 0) this._trackedUIs.push(list[i]);
    if (!this._uiPlayer) {
      this._uiPlayer = {
        animate: () => {
        },
        action: (type, px, py, evt) => {
          UI.track(this._trackedUIs, type, new Pt(px, py), evt);
        }
      };
      this.add(this._uiPlayer);
    }
    return this;
  }
  untrack(uis) {
    const list = uis === void 0 ? this._trackedUIs.slice() : Array.isArray(uis) ? uis : [uis];
    for (let i = 0, len = list.length; i < len; i++) {
      const at = this._trackedUIs.indexOf(list[i]);
      if (at < 0) continue;
      this._trackedUIs.splice(at, 1);
      if (list[i].state("dragging")) list[i].listen(UIPointerActions.drop, this._pointer, new Event("pointercancel"));
    }
    return this;
  }
  _inputTransform() {
    if (typeof Element !== "undefined" && this._canvas instanceof Element) {
      const rect = this._canvas.getBoundingClientRect();
      return [
        rect.left,
        rect.top,
        rect.width ? this.width / rect.width : 1,
        rect.height ? this.height / rect.height : 1
      ];
    }
    return [
      this.bound.topLeft.x - (typeof window === "undefined" ? 0 : window.scrollX),
      this.bound.topLeft.y - (typeof window === "undefined" ? 0 : window.scrollY),
      1,
      1
    ];
  }
  touchesToPoints(evt, which = "touches") {
    if (!evt || !evt[which]) return [];
    const ts = [];
    const [left, top, scaleX, scaleY] = this._inputTransform();
    for (let i = 0; i < evt[which].length; i++) {
      const t = evt[which].item(i);
      ts.push(new Pt((t.clientX - left) * scaleX, (t.clientY - top) * scaleY));
    }
    return ts;
  }
  _mouseAction(type, evt, touchId) {
    if (!this.isPlaying) return;
    const [left, top, scaleX, scaleY] = this._inputTransform();
    let px = 0, py = 0;
    if (typeof MouseEvent !== "undefined" && evt instanceof MouseEvent || "clientX" in evt) {
      px = (evt.clientX - left) * scaleX;
      py = (evt.clientY - top) * scaleY;
    } else {
      const touch = touchId != null ? Array.from(evt.changedTouches).find((t) => t.identifier === touchId) : evt.changedTouches && evt.changedTouches.length > 0 ? evt.changedTouches.item(0) : null;
      if (touch) {
        px = (touch.clientX - left) * scaleX;
        py = (touch.clientY - top) * scaleY;
      }
    }
    this._sendAction(type, px, py, evt);
  }
  _sendAction(type, px, py, evt) {
    if (type) {
      this._pointer.to(px, py);
      this._pointer.id = type;
    }
    for (const k in this.players) if (this.players.hasOwnProperty(k)) {
      const v = this.players[k];
      if (v.action) v.action(type, px, py, evt);
    }
  }
  _isTouchHandled(evt) {
    return "pointerType" in evt && evt.pointerType === "touch" && this._hasTouch && evt.composedPath().includes(this._touchTarget || this._canvas);
  }
  _ownsPress(evt) {
    if (!this._pressed) return false;
    return "changedTouches" in evt ? this._pressIsTouch && Array.from(evt.changedTouches).some((t) => t.identifier === this._pressId) : !this._pressIsTouch && evt.pointerId === this._pressId;
  }
  _releasePress() {
    if (this._pressSeen && !this.isPlaying) this._unsentEnd = this._dragged ? 2 : 1;
    this._pressed = this._dragged = this._pressSeen = false;
    this._pressId = null;
    this._pressCapture = null;
  }
  _beginPress(evt, id, touch, type) {
    if (this._pressed) {
      const first = "changedTouches" in evt ? evt.touches.length === evt.changedTouches.length : evt.isPrimary !== false;
      const capture = this._pressCapture;
      if (this._pressType === type ? id === this._pressId || first : first && !!capture && !capture.hasPointerCapture(this._pressId)) this._abandonPress();
    }
    if (!this._pressed) {
      this._pressId = id;
      this._pressIsTouch = touch;
      this._pressType = type;
      this._pressed = true;
      this._pressSeen = this.isPlaying;
    }
  }
  _abandonPress() {
    const dragged = this._dragged;
    const playing = this.isPlaying;
    this._releasePress();
    if (playing) this._sendEnd(dragged);
  }
  _sendEnd(dragged) {
    const evt = new Event("pointercancel");
    this._sendAction(UIPointerActions.out, this._pointer.x, this._pointer.y, evt);
    if (dragged) this._sendAction(UIPointerActions.drop, this._pointer.x, this._pointer.y, evt);
  }
  playItems(time) {
    if (this._unsentEnd) {
      const dragged = this._unsentEnd === 2;
      this._unsentEnd = 0;
      this._playing = true;
      this._sendEnd(dragged);
    }
    super.playItems(time);
  }
  _mouseDown(evt) {
    if (this._isTouchHandled(evt)) return false;
    this._beginPress(evt, evt.pointerId, false, evt.pointerType || "mouse");
    this._mouseAction(UIPointerActions.down, evt);
    this._mouseAction(UIPointerActions.pointerdown, evt);
    if (typeof Element !== "undefined" && evt.target instanceof Element) try {
      evt.target.setPointerCapture(evt.pointerId);
      if (!this._pressIsTouch && this._pressId === evt.pointerId) this._pressCapture = evt.target;
    } catch (_unused) {
    }
    return false;
  }
  _mouseUp(evt) {
    if (this._isTouchHandled(evt)) return false;
    const owns = this._ownsPress(evt);
    const touchId = owns && this._pressIsTouch ? this._pressId : void 0;
    this._mouseAction(UIPointerActions.pointerup, evt, touchId);
    if (owns && this._dragged) this._mouseAction(UIPointerActions.drop, evt, touchId);
    else this._mouseAction(UIPointerActions.up, evt, touchId);
    if (owns || "touches" in evt && evt.touches.length === 0 && this._pressIsTouch) this._releasePress();
    if (typeof PointerEvent !== "undefined" && evt instanceof PointerEvent && typeof Element !== "undefined" && evt.target instanceof Element && evt.target.hasPointerCapture(evt.pointerId)) evt.target.releasePointerCapture(evt.pointerId);
    return false;
  }
  _mouseMove(evt) {
    if (this._isTouchHandled(evt)) return false;
    if (this._ownsPress(evt)) {
      this._dragged = true;
      this._mouseAction(UIPointerActions.drag, evt);
    } else this._mouseAction(UIPointerActions.move, evt);
    return false;
  }
  _mouseOver(evt) {
    if (this._isTouchHandled(evt)) return false;
    this._mouseAction(UIPointerActions.over, evt);
    return false;
  }
  _mouseOut(evt) {
    if (this._isTouchHandled(evt)) return false;
    this._mouseAction(UIPointerActions.out, evt, this._ownsPress(evt) && this._pressIsTouch ? this._pressId : void 0);
    if (this._ownsPress(evt)) {
      if (this._dragged) this._mouseAction(UIPointerActions.drop, evt, this._pressIsTouch ? this._pressId : void 0);
      this._releasePress();
    } else if ("touches" in evt && evt.touches.length === 0 && this._pressIsTouch) this._releasePress();
    return false;
  }
  _mouseClick(evt) {
    this._mouseAction(UIPointerActions.click, evt);
    return false;
  }
  _contextMenu(evt) {
    this._mouseAction(UIPointerActions.contextmenu, evt);
    return false;
  }
  _touchMove(evt) {
    const owns = this._ownsPress(evt);
    this._mouseAction(UIPointerActions.move, evt, owns ? this._pressId : void 0);
    if (owns) {
      this._dragged = true;
      this._mouseAction(UIPointerActions.drag, evt, this._pressId);
    }
    if (!this._touchPassive) evt.preventDefault();
    return false;
  }
  _touchStart(evt) {
    if (evt.changedTouches.length) this._beginPress(evt, evt.changedTouches.item(0).identifier, true, "touchevent");
    this._mouseAction(UIPointerActions.down, evt);
    this._mouseAction(UIPointerActions.pointerdown, evt);
    if (!this._touchPassive) evt.preventDefault();
    return false;
  }
  _keyDown(evt) {
    this._keyboardAction(UIPointerActions.keydown, evt);
    return false;
  }
  _keyUp(evt) {
    this._keyboardAction(UIPointerActions.keyup, evt);
    return false;
  }
  _keyboardAction(type, evt) {
    if (!this.isPlaying) return;
    for (const k in this.players) if (this.players.hasOwnProperty(k)) {
      const v = this.players[k];
      if (v.action) v.action(type, evt.shiftKey ? 1 : 0, evt.altKey ? 1 : 0, evt);
    }
  }
};
var Form = class {
  constructor() {
    this._ready = false;
  }
  get ready() {
    return this._ready;
  }
};
var VisualForm = class extends Form {
  constructor(..._args) {
    super(..._args);
    this._filled = true;
    this._stroked = true;
    this._font = new Font(14, "sans-serif");
  }
  get filled() {
    return this._filled;
  }
  set filled(b) {
    this._filled = b;
  }
  get stroked() {
    return this._stroked;
  }
  set stroked(b) {
    this._stroked = b;
  }
  get currentFont() {
    return this._font;
  }
  _multiple(groups, shape, ...rest) {
    if (!groups) return this;
    for (let i = 0, len = groups.length; i < len; i++) this[shape](groups[i], ...rest);
    return this;
  }
  alpha(a) {
    return this;
  }
  fill(c) {
    return this;
  }
  fillOnly(c) {
    this.stroke(false);
    return this.fill(c);
  }
  stroke(c, width, linejoin, linecap) {
    return this;
  }
  strokeOnly(c, width, linejoin, linecap) {
    this.fill(false);
    return this.stroke(c, width, linejoin, linecap);
  }
  points(pts, radius, shape) {
    if (!pts) return this;
    for (let i = 0, len = pts.length; i < len; i++) this.point(pts[i], radius, shape);
    return this;
  }
  circles(groups) {
    return this._multiple(groups, "circle");
  }
  squares(groups) {
    return this._multiple(groups, "square");
  }
  lines(groups) {
    return this._multiple(groups, "line");
  }
  polygons(groups) {
    return this._multiple(groups, "polygon");
  }
  rects(groups) {
    return this._multiple(groups, "rect");
  }
};
var Font = class {
  constructor(size = 12, face = "sans-serif", weight = "", style = "", lineHeight = 1.5) {
    this.size = size;
    this.face = face;
    this.style = style;
    this.weight = weight;
    this.lineHeight = lineHeight;
  }
  get value() {
    const prefix = [this.style, this.weight].filter(Boolean).join(" ");
    const base = `${this.size}px/${this.lineHeight} ${this.face}`;
    return prefix ? `${prefix} ${base}` : base;
  }
  toString() {
    return this.value;
  }
};
var Typography = class {
  static textWidthEstimator(fn, samples = [
    "M",
    "n",
    "."
  ], distribution = [
    0.06,
    0.8,
    0.14
  ]) {
    if (samples.length !== distribution.length) throw new Error(`textWidthEstimator: samples (${samples.length}) and distribution (${distribution.length}) must have the same length`);
    const m = samples.map(fn);
    const avg = new Pt(distribution).dot(m);
    return (text) => text.length * avg;
  }
  static charWidthCache(fn) {
    const latin = (/* @__PURE__ */ new Float64Array(256)).fill(NaN);
    const cache = /* @__PURE__ */ new Map();
    return (text) => {
      let sum = 0;
      for (let i = 0, len = text.length; i < len; i++) {
        const code = text.charCodeAt(i);
        if (code < 256) {
          let w = latin[code];
          if (w !== w) {
            w = fn(text[i]);
            latin[code] = w;
          }
          sum += w;
        } else {
          let ch = text[i];
          if (code >= 55296 && code <= 56319 && i + 1 < len) {
            ch += text[i + 1];
            i++;
          }
          let w = cache.get(ch);
          if (w === void 0) {
            w = fn(ch);
            cache.set(ch, w);
          }
          sum += w;
        }
      }
      return sum;
    };
  }
  static truncate(fn, str, width, tail = "", hint) {
    const len = str.length;
    let budget;
    let max2;
    let seed;
    if (hint !== void 0 && !tail) {
      budget = width;
      max2 = len;
      seed = Math.min(max2, Math.max(0, Math.floor(hint)));
    } else {
      const full = fn(str);
      if (full <= width) return [str, len];
      budget = width - (tail ? fn(tail) : 0);
      max2 = len - 1;
      seed = hint !== void 0 ? Math.min(max2, Math.max(0, Math.floor(hint))) : Math.min(max2, Math.max(0, Math.floor(len * budget / full)));
    }
    const fits = (k) => fn(str.slice(0, k)) <= budget;
    let best = -1;
    let lo = 0;
    let hi = max2;
    if (budget >= 0) {
      const k = seed;
      if (fits(k)) {
        best = k;
        lo = k + 1;
        for (let inc = 1; lo <= hi; inc *= 2) {
          const p = Math.min(hi, k + inc);
          if (!fits(p)) {
            hi = p - 1;
            break;
          }
          best = p;
          lo = p + 1;
        }
      } else {
        hi = k - 1;
        for (let inc = 1; lo <= hi; inc *= 2) {
          const p = Math.max(lo, k - inc);
          if (fits(p)) {
            best = p;
            lo = p + 1;
            break;
          }
          hi = p - 1;
        }
      }
      while (lo <= hi) {
        const p = lo + hi >> 1;
        if (fits(p)) {
          best = p;
          lo = p + 1;
        } else hi = p - 1;
      }
    }
    if (best < 0) return ["", 0];
    if (best === len) return [str, len];
    let cut = best;
    if (cut > 0) {
      const code = str.charCodeAt(cut - 1);
      if (code >= 55296 && code <= 56319) cut--;
    }
    return [str.slice(0, cut) + tail, cut];
  }
  static fontSizeToBox(ratio = 1, byHeight = true, legacyByHeight) {
    if (typeof ratio !== "number") {
      Util.warn("Typography.fontSizeToBox(box, ratio, byHeight) is deprecated: the initial box never affected the result. Use fontSizeToBox(ratio, byHeight) instead.");
      ratio = typeof byHeight === "number" ? byHeight : 1;
      byHeight = legacyByHeight === void 0 ? true : legacyByHeight;
    }
    const r = ratio;
    const by = byHeight;
    return (box) => {
      const bound = Bound.fromGroup(box);
      return r * (by ? bound.height : bound.width);
    };
  }
  static fontSizeToThreshold(threshold, direction = 0) {
    if (threshold === 0) throw new Error("fontSizeToThreshold: threshold cannot be 0");
    return function(defaultSize, val) {
      const d = defaultSize * val / threshold;
      if (direction < 0) return Math.min(d, defaultSize);
      if (direction > 0) return Math.max(d, defaultSize);
      return d;
    };
  }
};
function asyncGeneratorStep(n, t, e, r, o, a, c) {
  try {
    var i = n[a](c), u = i.value;
  } catch (n2) {
    e(n2);
    return;
  }
  i.done ? t(u) : Promise.resolve(u).then(r, o);
}
function _asyncToGenerator(n) {
  return function() {
    var t = this, e = arguments;
    return new Promise(function(r, o) {
      var a = n.apply(t, e);
      function _next(n2) {
        asyncGeneratorStep(a, r, o, _next, _throw, "next", n2);
      }
      function _throw(n2) {
        asyncGeneratorStep(a, r, o, _next, _throw, "throw", n2);
      }
      _next(void 0);
    });
  };
}
var Img = class Img2 {
  constructor(editable = false, space2, crossOrigin) {
    var _opts$pixelScale;
    this._scale = 1;
    this._loaded = false;
    this._pendingLoadReject = null;
    this._disposed = false;
    this._dataDirty = false;
    const opts = typeof editable === "object" ? editable : {
      editable,
      space: space2,
      crossOrigin
    };
    this._editable = !!opts.editable;
    this._space = opts.space;
    this._scale = (_opts$pixelScale = opts.pixelScale) !== null && _opts$pixelScale !== void 0 ? _opts$pixelScale : this._space ? this._space.pixelScale : 1;
    this._img = new Image();
    if (opts.crossOrigin) this._img.crossOrigin = "Anonymous";
  }
  static load(src, editable = false, space2, ready) {
    return new Img2(editable, space2).load(src).then((res) => {
      if (ready) ready(res);
      return res;
    });
  }
  static loadAsync(src, editable = false, space2) {
    return _asyncToGenerator(function* () {
      return Img2.load(src, editable, space2);
    })();
  }
  static loadPattern(src, space2, repeat = "repeat", editable = false) {
    return _asyncToGenerator(function* () {
      return (yield Img2.loadAsync(src, editable, space2)).pattern(repeat);
    })();
  }
  static blank(size, space2, scale) {
    let img = new Img2(true, space2);
    const s = scale ? scale : space2 ? space2.pixelScale : 1;
    img.initCanvas(size[0], size[1], s);
    return img;
  }
  load(src) {
    if (this._editable && typeof document === "undefined") return Promise.reject(/* @__PURE__ */ new Error("Cannot create html canvas element. document not found."));
    return this._loadImageSrc(src).then(() => {
      if (this._disposed) throw new Error("Img has been disposed");
      if (this._editable) {
        if (!this._cv) this._cv = document.createElement("canvas");
        this._drawToScale(this._scale, this._img);
        this._dataDirty = true;
      }
      this._loaded = true;
      return this;
    });
  }
  _loadImageSrc(src) {
    if (this._disposed) return Promise.reject(/* @__PURE__ */ new Error("Img has been disposed"));
    return new Promise((resolve, reject) => {
      if (this._pendingLoadReject) this._pendingLoadReject(/* @__PURE__ */ new Error("Img loading superseded by a newer load"));
      this._pendingLoadReject = reject;
      this._img.onload = () => {
        this._pendingLoadReject = null;
        resolve();
      };
      this._img.onerror = () => {
        this._pendingLoadReject = null;
        reject(/* @__PURE__ */ new Error(`Img cannot load ${src}`));
      };
      this._img.src = src;
    });
  }
  _refreshData() {
    this._data = this._ctx.getImageData(0, 0, this._cv.width, this._cv.height);
    this._dataDirty = false;
  }
  _ensureData() {
    if ((this._dataDirty || !this._data) && this._ctx && this._cv) this._refreshData();
  }
  _drawToScale(canvasScale, img) {
    const nw = img.width;
    const nh = img.height;
    this._initCanvas(nw, nh, canvasScale);
    if (img) this._ctx.drawImage(img, 0, 0, nw, nh, 0, 0, this._cv.width, this._cv.height);
  }
  initCanvas(width, height, canvasScale = 1) {
    this._initCanvas(width, height, canvasScale);
  }
  _initCanvas(width, height, canvasScale = 1) {
    if (!this._editable) {
      Util.warn("Cannot initiate canvas because this Img is not set to be editable");
      return;
    }
    if (!this._cv) this._cv = document.createElement("canvas");
    const cms = typeof canvasScale === "number" ? [canvasScale, canvasScale] : canvasScale;
    this._cv.width = width * cms[0];
    this._cv.height = height * cms[1];
    this._ctx = this._cv.getContext("2d", { willReadFrequently: true });
    CanvasForm.resetStyleCache(this._ctx);
    if (typeof canvasScale === "number") this._scale = canvasScale;
    this._dataDirty = true;
    this._loaded = true;
  }
  bitmap(size) {
    const w = size ? size[0] : this._cv.width;
    const h = size ? size[1] : this._cv.height;
    return createImageBitmap(this._cv, 0, 0, w, h);
  }
  pattern(reptition = "repeat", dynamic = false) {
    let ctx = this._space ? this._space.ctx : void 0;
    if (!ctx) {
      if (!this._patternCtx) this._patternCtx = document.createElement("canvas").getContext("2d");
      ctx = this._patternCtx;
    }
    return ctx.createPattern(dynamic ? this._cv : this._img, reptition);
  }
  sync() {
    var _this = this;
    return _asyncToGenerator(function* () {
      if (_this._disposed) throw new Error("Img has been disposed");
      let source = _this._cv;
      if (_this._scale !== 1) {
        source = document.createElement("canvas");
        source.width = _this._cv.width / _this._scale;
        source.height = _this._cv.height / _this._scale;
        source.getContext("2d").drawImage(_this._cv, 0, 0, _this._cv.width, _this._cv.height, 0, 0, source.width, source.height);
      }
      const blob = yield new Promise((resolve, reject) => {
        source.toBlob((b) => b ? resolve(b) : reject(/* @__PURE__ */ new Error("Img cannot export canvas to blob")));
      });
      const url = URL.createObjectURL(blob);
      _this._objectUrl = url;
      try {
        yield _this._loadImageSrc(url);
        if (_this._disposed) throw new Error("Img has been disposed");
        _this._loaded = true;
      } finally {
        URL.revokeObjectURL(url);
        _this._objectUrl = null;
      }
      return _this;
    })();
  }
  pixel(p, rescale = true) {
    this._ensureData();
    if (!this._data) {
      Util.warn("Img has no pixel data \u2014 create it as editable and wait for load");
      return new Pt(0, 0, 0, 0);
    }
    const s = typeof rescale == "number" ? rescale : rescale ? this._scale : 1;
    return Img2.getPixel(this._data, [p[0] * s, p[1] * s]);
  }
  setPixel(p, rgba, rescale = true) {
    this._ensureData();
    if (!this._data) {
      Util.warn("Img has no pixel data \u2014 create it as editable");
      return this;
    }
    const s = typeof rescale == "number" ? rescale : rescale ? this._scale : 1;
    const x = Math.floor(p[0] * s);
    const y = Math.floor(p[1] * s);
    if (x < 0 || y < 0 || x >= this._data.width || y >= this._data.height) return this;
    const i = y * this._data.width * 4 + x * 4;
    this._data.data[i] = rgba[0];
    this._data.data[i + 1] = rgba[1];
    this._data.data[i + 2] = rgba[2];
    this._data.data[i + 3] = rgba[3] !== void 0 ? rgba[3] : 255;
    return this;
  }
  loadPixels() {
    if (!this._ctx) {
      Util.warn("Img has no canvas \u2014 create it as editable");
      return this;
    }
    this._refreshData();
    return this;
  }
  updatePixels() {
    if (!this._ctx || !this._data) {
      Util.warn("Img has no canvas \u2014 create it as editable");
      return this;
    }
    this._ctx.putImageData(this._data, 0, 0);
    this._dataDirty = false;
    return this;
  }
  static getPixel(imgData, p) {
    const out = new Pt(4);
    if (p[0] < 0 || p[1] < 0 || p[0] >= imgData.width || p[1] >= imgData.height) return out;
    const i = Math.floor(p[1]) * (imgData.width * 4) + Math.floor(p[0]) * 4;
    const d = imgData.data;
    if (i > d.length - 4) return out;
    out[0] = d[i];
    out[1] = d[i + 1];
    out[2] = d[i + 2];
    out[3] = d[i + 3];
    return out;
  }
  resize(sizeOrScale, asScale = false) {
    const hasImage = this._img.naturalWidth > 0;
    const refW = hasImage ? this._img.naturalWidth : this._cv.width;
    const refH = hasImage ? this._img.naturalHeight : this._cv.height;
    if (!refW || !refH) {
      Util.warn("Img cannot resize before an image or canvas exists");
      return this;
    }
    const s = asScale ? sizeOrScale : [sizeOrScale[0] / refW, sizeOrScale[1] / refH];
    let source = this._img;
    if (!hasImage) {
      const snap = document.createElement("canvas");
      snap.width = this._cv.width;
      snap.height = this._cv.height;
      snap.getContext("2d").drawImage(this._cv, 0, 0);
      source = snap;
    }
    this._drawToScale(s, source);
    this._dataDirty = true;
    return this;
  }
  crop(box) {
    const s = this._scale;
    return this._ctx.getImageData(box[0][0] * s, box[0][1] * s, box.width * s, box.height * s);
  }
  filter(css) {
    const op = this._ctx.globalCompositeOperation;
    this._ctx.globalCompositeOperation = "copy";
    this._ctx.filter = css;
    this._ctx.drawImage(this._cv, 0, 0);
    this._ctx.filter = "none";
    this._ctx.globalCompositeOperation = op;
    this._dataDirty = true;
    return this;
  }
  dispose() {
    var _this$_pendingLoadRej;
    this._disposed = true;
    (_this$_pendingLoadRej = this._pendingLoadReject) === null || _this$_pendingLoadRej === void 0 || _this$_pendingLoadRej.call(this, /* @__PURE__ */ new Error("Img has been disposed"));
    this._pendingLoadReject = null;
    if (this._img) {
      this._img.onload = null;
      this._img.onerror = null;
      this._img.removeAttribute("src");
    }
    if (this._objectUrl) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }
    if (this._cv) this._cv.remove();
    if (this._img) this._img.remove();
    this._cv = null;
    this._ctx = null;
    this._patternCtx = null;
    this._img = null;
    this._data = null;
    this._loaded = false;
    return this;
  }
  cleanup() {
    this.dispose();
  }
  static fromBlob(blob, editable = false, space2) {
    const url = URL.createObjectURL(blob);
    const img = new Img2(editable, space2);
    img._objectUrl = url;
    const done = () => {
      URL.revokeObjectURL(url);
      img._objectUrl = null;
    };
    return img.load(url).then((res) => {
      done();
      return res;
    }, (err) => {
      done();
      throw err;
    });
  }
  static imageDataToBlob(data) {
    return new Promise(function(resolve, reject) {
      if (typeof document === "undefined") {
        reject(/* @__PURE__ */ new Error("Cannot create html canvas element. document not found."));
        return;
      }
      let cv = document.createElement("canvas");
      cv.width = data.width;
      cv.height = data.height;
      cv.getContext("2d").putImageData(data, 0, 0);
      cv.toBlob((blob) => {
        resolve(blob);
        cv.remove();
      });
    });
  }
  toBase64() {
    return this._cv.toDataURL();
  }
  toBlob() {
    return new Promise((resolve) => {
      this._cv.toBlob((blob) => resolve(blob));
    });
  }
  getForm() {
    if (!this._editable) Util.warn("Cannot get a CanvasForm because this Img is not editable");
    return this._ctx ? new CanvasForm(this._ctx) : void 0;
  }
  get current() {
    return this._editable ? this._cv : this._img;
  }
  get image() {
    return this._img;
  }
  get canvas() {
    return this._cv;
  }
  get data() {
    this._ensureData();
    return this._data;
  }
  get ctx() {
    return this._ctx;
  }
  get loaded() {
    return this._loaded;
  }
  get pixelScale() {
    return this._scale;
  }
  get imageSize() {
    if (!this._img || !this._img.width || !this._img.height) return this._cv ? this.canvasSize.$divide(this._scale) : new Pt(0, 0);
    else return new Pt(this._img.width, this._img.height);
  }
  get canvasSize() {
    return new Pt(this._cv.width, this._cv.height);
  }
  get scaledMatrix() {
    const s = 1 / this._scale;
    return new Mat().scale2D([s, s]);
  }
};
var CanvasSpace = class extends MultiTouchSpace {
  constructor(elem = "pt", callback) {
    super();
    this._pixelScale = 1;
    this._bgcolor = "#e1e9f0";
    this._offscreen = false;
    this._autoResize = true;
    this._initialResize = false;
    this._hasPlayed = false;
    this._frameTime = 0;
    this._disposed = false;
    this._ownsCanvas = false;
    this._ownsContainer = false;
    let _selector = null;
    let _existed = false;
    this.id = Util.uniqueId();
    if (elem instanceof Element) {
      _selector = elem;
      this.id = _selector.id || this.id;
    } else {
      const target = elem || "pt";
      const id = target[0] === "#" || target[0] === "." ? target : "#" + target;
      _selector = document.querySelector(id);
      this.id = id.substr(1);
    }
    if (!_selector) {
      this._ownsContainer = true;
      this._container = this._createElement("div", this.id + "_container");
      this._canvas = this._createElement("canvas", this.id);
      document.body.appendChild(this._container);
    } else if (_selector.nodeName.toLowerCase() != "canvas") {
      this._container = _selector;
      this._canvas = this._createElement("canvas", this.id + "_canvas");
      this._initialResize = true;
    } else {
      this._canvas = _selector;
      this._container = _selector.parentElement;
      this._autoResize = false;
      _existed = true;
    }
    this._ctx = this._canvas.getContext("2d");
    if (!_existed) {
      this._ownsCanvas = true;
      this._readyObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === "childList" && mutation.addedNodes.length) {
            for (let node of mutation.addedNodes) if (node === this._canvas) {
              var _this$_readyObserver;
              this._ready(callback);
              (_this$_readyObserver = this._readyObserver) === null || _this$_readyObserver === void 0 || _this$_readyObserver.disconnect();
              this._readyObserver = void 0;
              return;
            }
          }
        });
      });
      this._readyObserver.observe(this._container, { childList: true });
      this._container.appendChild(this._canvas);
    } else this._readyTimer = window.setTimeout(() => this._ready(callback), 100);
  }
  _createElement(elem = "div", id) {
    const d = document.createElement(elem);
    d.setAttribute("id", id);
    return d;
  }
  _ready(callback) {
    if (this._disposed) return;
    this._readyTimer = void 0;
    if (!this._container) throw new Error(`Cannot initiate #${this.id} element`);
    this._isReady = true;
    this._resizeHandler(null);
    this.clear(this._bgcolor);
    this._canvas.dispatchEvent(new Event("ready"));
    for (const k in this.players) if (this.players.hasOwnProperty(k)) {
      if (this.players[k].start) this.players[k].start(this.bound.clone(), this);
    }
    this._pointer = this.center;
    this._initialResize = false;
    if (callback) callback(this.bound, this._canvas);
  }
  setup(opt) {
    this._bgcolor = opt.bgcolor ? opt.bgcolor : "transparent";
    this.autoResize = opt.resize != void 0 ? opt.resize : false;
    if (opt.retina !== false) {
      const r1 = window ? window.devicePixelRatio || 1 : 1;
      this._pixelScale = Math.max(1, r1);
    }
    if (opt.offscreen) {
      this._offscreen = true;
      this._offCanvas = this._createElement("canvas", this.id + "_offscreen");
      this._offCtx = this._offCanvas.getContext("2d");
    } else this._offscreen = false;
    if (opt.pixelDensity) this._pixelScale = opt.pixelDensity;
    return this;
  }
  set autoResize(auto) {
    if (this._autoResize === auto && (!auto || this._resizeObserver)) return;
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = void 0;
    }
    this._autoResize = auto;
    if (auto) {
      this._resizeObserver = new ResizeObserver((entries) => {
        this._resizeHandler(null);
      });
      this._resizeObserver.observe(this._container);
    }
  }
  get autoResize() {
    return this._autoResize;
  }
  resize(b, evt) {
    this.bound = b;
    this._canvas.width = Math.ceil(this.bound.size.x) * this._pixelScale;
    this._canvas.height = Math.ceil(this.bound.size.y) * this._pixelScale;
    this._canvas.style.width = this.bound.size.x + "px";
    this._canvas.style.height = this.bound.size.y + "px";
    if (this._offscreen) {
      this._offCanvas.width = Math.ceil(this.bound.size.x) * this._pixelScale;
      this._offCanvas.height = Math.ceil(this.bound.size.y) * this._pixelScale;
    }
    if (this._pixelScale != 1) {
      this._ctx.scale(this._pixelScale, this._pixelScale);
      if (this._offscreen) this._offCtx.scale(this._pixelScale, this._pixelScale);
    }
    CanvasForm.resetStyleCache(this._ctx);
    if (this._offscreen) CanvasForm.resetStyleCache(this._offCtx);
    for (const k in this.players) if (this.players.hasOwnProperty(k)) {
      const p = this.players[k];
      if (p.resize) p.resize(this.bound, evt);
    }
    this.render(this._ctx);
    if (this._isReady && (!this.isPlaying || this._pause) && (evt || this._hasPlayed)) this._repaint();
    return this;
  }
  _resizeHandler(evt) {
    const b = this._autoResize || this._initialResize ? this._container.getBoundingClientRect() : this._canvas.getBoundingClientRect();
    if (b) {
      var _window, _window2;
      const box = Bound.fromBoundingRect(b);
      box.center = box.center.add(((_window = window) === null || _window === void 0 ? void 0 : _window.scrollX) || 0, ((_window2 = window) === null || _window2 === void 0 ? void 0 : _window2.scrollY) || 0);
      this.resize(box, evt);
    }
  }
  set background(bg) {
    this._bgcolor = bg;
  }
  get background() {
    return this._bgcolor;
  }
  get pixelScale() {
    return this._pixelScale;
  }
  get hasOffscreen() {
    return this._offscreen;
  }
  get offscreenCtx() {
    return this._offCtx;
  }
  get offscreenCanvas() {
    return this._offCanvas;
  }
  getForm() {
    return new CanvasForm(this);
  }
  get element() {
    return this._canvas;
  }
  get parent() {
    return this._container;
  }
  get ready() {
    return this._isReady;
  }
  get ctx() {
    return this._ctx;
  }
  clear(bg) {
    if (bg) this._bgcolor = bg;
    const lastColor = this._ctx.fillStyle;
    const px = Math.ceil(this.pixelScale);
    if (!this._bgcolor || this._bgcolor === "transparent") this._ctx.clearRect(-px, -px, this._canvas.width + px, this._canvas.height + px);
    else {
      if (this._bgcolor.indexOf("rgba") === 0 || this._bgcolor.length === 9 && this._bgcolor.indexOf("#") === 0) this._ctx.clearRect(-px, -px, this._canvas.width + px, this._canvas.height + px);
      this._ctx.fillStyle = this._bgcolor;
      this._ctx.fillRect(-px, -px, this._canvas.width + px, this._canvas.height + px);
    }
    this._ctx.fillStyle = lastColor;
    return this;
  }
  clearOffscreen(bg) {
    if (this._offscreen) {
      const px = Math.ceil(this.pixelScale);
      if (bg) {
        this._offCtx.fillStyle = bg;
        this._offCtx.fillRect(-px, -px, this._canvas.width + px, this._canvas.height + px);
      } else this._offCtx.clearRect(-px, -px, this._offCanvas.width + px, this._offCanvas.height + px);
    }
    return this;
  }
  playItems(time) {
    if (this._isReady) {
      this._hasPlayed = true;
      this._frameTime = time;
      this._beginDraw();
      super.playItems(time);
      this._endDraw();
    }
  }
  _repaint() {
    this._beginDraw();
    this._animatePlayers(this._frameTime, 0);
    this._endDraw();
  }
  _beginDraw() {
    this._ctx.save();
    if (this._offscreen) this._offCtx.save();
  }
  _endDraw() {
    this._ctx.restore();
    if (this._offscreen) this._offCtx.restore();
    this.render(this._ctx);
  }
  dispose() {
    if (this._disposed) return this;
    this._disposed = true;
    if (this._readyTimer !== void 0) {
      window.clearTimeout(this._readyTimer);
      this._readyTimer = void 0;
    }
    if (this._readyObserver) {
      this._readyObserver.disconnect();
      this._readyObserver = void 0;
    }
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = void 0;
    }
    this._unbindAll();
    this._cancelAnimation();
    this.removeAll();
    this._isReady = false;
    if (this._ownsCanvas) this._canvas.remove();
    if (this._ownsContainer && this._container.childNodes.length === 0) this._container.remove();
    return this;
  }
  recorder(downloadOrCallback, filetype = "webm", bitrate = 15e6) {
    const stream = this._canvas.captureStream();
    const recorder = new MediaRecorder(stream, {
      mimeType: `video/${filetype}`,
      bitsPerSecond: bitrate
    });
    recorder.ondataavailable = function(d) {
      const url = URL.createObjectURL(new Blob([d.data], { type: `video/${filetype}` }));
      if (typeof downloadOrCallback === "function") downloadOrCallback(url);
      else if (downloadOrCallback) {
        const a = document.createElement("a");
        a.href = url;
        a.download = `canvas_video.${filetype}`;
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 100);
      }
    };
    return recorder;
  }
};
var _STATE = /* @__PURE__ */ Symbol("pts.styleState");
var _uncached = /* @__PURE__ */ Object.freeze({});
var _observers = /* @__PURE__ */ new WeakMap();
var _observedStyles = [
  "fillStyle",
  "strokeStyle",
  "lineWidth",
  "lineJoin",
  "lineCap",
  "globalAlpha",
  "globalCompositeOperation",
  "font"
];
var _cssColor = /currentcolor|light-dark|accent|background|border|button|canvas|caption|field|highlight|mark|menu|scrollbar|selecteditem|text|threed|window|workspace/i;
var _cssFont = /bolder|lighter|larger|smaller|\d(?!px)[a-z%]/i;
var _plain = [
  void 0,
  void 0,
  void 0
];
var _plainColors = /* @__PURE__ */ new Set();
var _plainFonts = /* @__PURE__ */ new Set();
function _cssHit(v, slot) {
  return v !== _plain[slot] && _cssTest(v, slot);
}
function _cssTest(v, slot) {
  if (typeof v !== "string") return false;
  const font = slot === 2;
  if (font || v.charCodeAt(0) !== 35) {
    const known = font ? _plainFonts : _plainColors;
    if (!known.has(v)) {
      if ((font ? _cssFont : _cssColor).test(v) || v.includes("\\")) return true;
      if (known.size === 256) known.clear();
      known.add(v);
    }
  }
  _plain[slot] = v;
  return false;
}
function _forgetStyles(cache) {
  for (const k in cache) cache[k] = void 0;
}
function _findDescriptor(obj, key) {
  for (let o = obj; o; o = Object.getPrototypeOf(o)) {
    const d = Object.getOwnPropertyDescriptor(o, key);
    if (d) return d;
  }
}
function _method(value2) {
  return {
    value: value2,
    configurable: true,
    writable: true,
    enumerable: false
  };
}
function _makeObservers(proto) {
  const natives = {};
  for (const key of _observedStyles.concat("lineDashOffset")) {
    const d = _findDescriptor(proto, key);
    if (!d || !d.get || !d.set) return null;
    natives[key] = d;
  }
  const fill = natives.fillStyle.set;
  const stroke = natives.strokeStyle.set;
  const width = natives.lineWidth.set;
  const join = natives.lineJoin.set;
  const cap = natives.lineCap.set;
  const alpha = natives.globalAlpha.set;
  const composite = natives.globalCompositeOperation.set;
  const font = natives.font.set;
  const offset = natives.lineDashOffset.set;
  const setters = {
    fillStyle(v) {
      fill.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.fillStyle = v;
    },
    strokeStyle(v) {
      stroke.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.strokeStyle = v;
    },
    lineWidth(v) {
      width.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.lineWidth = v;
    },
    lineJoin(v) {
      join.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.lineJoin = v;
    },
    lineCap(v) {
      cap.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.lineCap = v;
    },
    globalAlpha(v) {
      alpha.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.globalAlpha = v;
    },
    globalCompositeOperation(v) {
      composite.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.globalCompositeOperation = v;
    },
    font(v) {
      font.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.font = v;
    },
    lineDashOffset(v) {
      offset.call(this, v);
      const state2 = this[_STATE];
      if (state2) state2.styles.dash = void 0;
    }
  };
  const observers = {};
  for (const key in setters) observers[key] = {
    get: natives[key].get,
    set: setters[key],
    configurable: true,
    enumerable: natives[key].enumerable
  };
  const { setLineDash, save, restore, reset } = proto;
  if (typeof setLineDash !== "function" || typeof save !== "function" || typeof restore !== "function") return null;
  observers.setLineDash = _method(function(segments) {
    setLineDash.call(this, segments);
    const state2 = this[_STATE];
    if (state2) state2.styles.dash = void 0;
  });
  observers.save = _method(function() {
    save.call(this);
    const state2 = this[_STATE];
    if (state2) state2.saved.push(Object.assign({}, state2.styles));
  });
  observers.restore = _method(function() {
    restore.call(this);
    const state2 = this[_STATE];
    if (!state2) return;
    const saved = state2.saved.pop();
    if (saved) for (const k in state2.styles) state2.styles[k] = saved[k];
    else _forgetStyles(state2.styles);
  });
  if (typeof reset === "function") observers.reset = _method(function() {
    reset.call(this);
    const state2 = this[_STATE];
    if (!state2) return;
    state2.saved.length = 0;
    _forgetStyles(state2.styles);
  });
  return observers;
}
function _styleState(ctx) {
  if (Object.prototype.hasOwnProperty.call(ctx, _STATE)) return ctx[_STATE];
  const proto = Object.getPrototypeOf(ctx);
  if (!proto || !Object.isExtensible(ctx)) return null;
  let observers = _observers.get(proto);
  if (observers === void 0) {
    try {
      observers = _makeObservers(proto);
    } catch (_unused) {
      observers = null;
    }
    _observers.set(proto, observers);
  }
  if (!observers || Object.keys(observers).some((k) => Object.prototype.hasOwnProperty.call(ctx, k))) return null;
  const state2 = {
    styles: {},
    saved: []
  };
  try {
    Object.defineProperties(ctx, observers);
    Object.defineProperty(ctx, _STATE, { value: state2 });
  } catch (_unused2) {
    return null;
  }
  return state2;
}
var CanvasForm = class CanvasForm2 extends VisualForm {
  _cacheForCtx() {
    if (this._styleCacheCtx !== this._ctx) {
      const state2 = _styleState(this._ctx);
      this._styleCache = state2 ? state2.styles : _uncached;
      this._styleCacheCtx = this._ctx;
    }
    return this._styleCache;
  }
  static resetStyleCache(ctx) {
    const state2 = Object.prototype.hasOwnProperty.call(ctx, _STATE) ? ctx[_STATE] : null;
    if (state2) {
      _forgetStyles(state2.styles);
      state2.saved.length = 0;
    }
  }
  _set(key, value2) {
    const cache = this._cacheForCtx();
    const ctx = this._ctx;
    switch (key) {
      case "fillStyle":
        if (cache.fillStyle !== value2 || _cssHit(value2, 0)) ctx.fillStyle = value2;
        return;
      case "strokeStyle":
        if (cache.strokeStyle !== value2 || _cssHit(value2, 1)) ctx.strokeStyle = value2;
        return;
      case "lineWidth":
        if (cache.lineWidth !== value2) ctx.lineWidth = value2;
        return;
      case "lineJoin":
        if (cache.lineJoin !== value2) ctx.lineJoin = value2;
        return;
      case "lineCap":
        if (cache.lineCap !== value2) ctx.lineCap = value2;
        return;
      case "globalAlpha":
        if (cache.globalAlpha !== value2) ctx.globalAlpha = value2;
        return;
      case "globalCompositeOperation":
        if (cache.globalCompositeOperation !== value2) ctx.globalCompositeOperation = value2;
        return;
      case "font":
        if (cache.font !== value2 || _cssHit(value2, 2)) ctx.font = value2;
        return;
      default:
        if (cache[key] !== value2) ctx[key] = value2;
    }
  }
  constructor(space2) {
    super();
    this._styleCache = null;
    this._styleCacheCtx = null;
    this._style = {
      fillStyle: "#f03",
      strokeStyle: "#fff",
      lineWidth: 1,
      lineJoin: "bevel",
      lineCap: "butt",
      globalAlpha: 1
    };
    if (!space2) return this;
    const _setup = (ctx) => {
      this._ctx = ctx;
      this._set("fillStyle", this._style.fillStyle);
      this._set("strokeStyle", this._style.strokeStyle);
      this._set("lineJoin", "bevel");
      this._set("font", this._font.value);
      this._ready = true;
    };
    if (space2 instanceof CanvasSpace) {
      this._space = space2;
      if (this._space.ready && this._space.ctx) _setup(this._space.ctx);
      else this._space.add({ start: () => {
        _setup(this._space.ctx);
      } });
    } else _setup(space2);
  }
  get space() {
    return this._space;
  }
  get ctx() {
    return this._ctx;
  }
  useOffscreen(off = true, clear = false) {
    if (clear) this._space.clearOffscreen(typeof clear == "string" ? clear : null);
    this._ctx = this._space.hasOffscreen && off ? this._space.offscreenCtx : this._space.ctx;
    return this;
  }
  renderOffscreen(offset = [0, 0]) {
    if (this._space.hasOffscreen) this._space.ctx.drawImage(this._space.offscreenCanvas, offset[0], offset[1], this._space.width, this._space.height);
  }
  alpha(a) {
    this._set("globalAlpha", a);
    this._style.globalAlpha = a;
    return this;
  }
  fill(c) {
    if (typeof c == "boolean") this.filled = c;
    else {
      this.filled = true;
      this._style.fillStyle = c;
      this._set("fillStyle", c);
    }
    return this;
  }
  fillOnly(c) {
    this.stroke(false);
    return this.fill(c);
  }
  stroke(c, width, linejoin, linecap) {
    if (typeof c == "boolean") this.stroked = c;
    else {
      this.stroked = true;
      this._style.strokeStyle = c;
      this._set("strokeStyle", c);
      if (width) {
        this._set("lineWidth", width);
        this._style.lineWidth = width;
      }
      if (linejoin) {
        this._set("lineJoin", linejoin);
        this._style.lineJoin = linejoin;
      }
      if (linecap) {
        this._set("lineCap", linecap);
        this._style.lineCap = linecap;
      }
    }
    return this;
  }
  strokeOnly(c, width, linejoin, linecap) {
    this.fill(false);
    return this.stroke(c, width, linejoin, linecap);
  }
  applyFillStroke(filled = true, stroked = true, strokeWidth = 1) {
    if (filled) {
      if (typeof filled === "string") this.fill(filled);
      this._ctx.fill();
    }
    if (stroked) {
      if (typeof stroked === "string") this.stroke(stroked, strokeWidth);
      this._ctx.stroke();
    }
    return this;
  }
  gradient(stops) {
    const vals = [];
    if (stops.length < 2) stops = [
      ...stops,
      [0.99, "#000"],
      [1, "#000"]
    ];
    for (let i = 0, len = stops.length; i < len; i++) {
      const t = typeof stops[i] === "string" ? i * (1 / (stops.length - 1)) : stops[i][0];
      const v = typeof stops[i] === "string" ? stops[i] : stops[i][1];
      vals.push([t, v]);
    }
    return (area1, area2) => {
      const grad = area2 ? this._ctx.createRadialGradient(area1[0][0], area1[0][1], Math.abs(area1[1][0]), area2[0][0], area2[0][1], Math.abs(area2[1][0])) : this._ctx.createLinearGradient(area1[0][0], area1[0][1], area1[1][0], area1[1][1]);
      for (let i = 0, len = vals.length; i < len; i++) grad.addColorStop(vals[i][0], vals[i][1]);
      return grad;
    };
  }
  composite(mode = "source-over") {
    this._set("globalCompositeOperation", mode);
    return this;
  }
  clip() {
    this._ctx.clip();
    return this;
  }
  dash(segments = true, offset = 0) {
    const cache = this._cacheForCtx();
    if (segments === false || segments !== true && segments.length === 0) {
      if (cache.dash !== "/0") {
        this._ctx.setLineDash([]);
        this._ctx.lineDashOffset = 0;
        if (cache !== _uncached) cache.dash = "/0";
      }
    } else {
      const seg = segments === true ? [5, 5] : segments;
      const key = `${Array.prototype.join.call(seg, ",")}/${offset}`;
      if (cache.dash !== key) {
        this._ctx.setLineDash(seg);
        this._ctx.lineDashOffset = offset;
        if (cache !== _uncached) cache.dash = key;
      }
    }
    return this;
  }
  font(sizeOrFont, weight, style, lineHeight, family) {
    if (typeof sizeOrFont == "number") {
      this._font.size = sizeOrFont;
      if (family) this._font.face = family;
      if (weight) this._font.weight = weight;
      if (style) this._font.style = style;
      if (lineHeight) this._font.lineHeight = lineHeight;
    } else this._font = sizeOrFont;
    this._set("font", this._font.value);
    if (this._estimateMode) this.fontWidthEstimate(this._estimateMode);
    return this;
  }
  fontWidthEstimate(estimate = true) {
    if (!estimate) {
      this._estimateMode = void 0;
      this._estimateTextWidth = void 0;
    } else {
      const measure = (c) => this._ctx.measureText(c).width;
      this._estimateMode = estimate === true ? "sample" : estimate;
      this._estimateTextWidth = this._estimateMode === "char" ? Typography.charWidthCache(measure) : Typography.textWidthEstimator(measure);
    }
    return this;
  }
  getTextWidth(c) {
    return !this._estimateTextWidth ? this._ctx.measureText(c).width : this._estimateTextWidth(c);
  }
  _textTruncate(str, width, tail = "", hint) {
    return Typography.truncate(this.getTextWidth.bind(this), str, width, tail, hint);
  }
  _textAlign(box, vertical, offset, center) {
    const _box = Util.iterToArray(box);
    if (!Util.arrayCheck(_box)) return;
    if (!center) center = Rectangle.center(_box);
    let px = _box[0][0];
    if (this._ctx.textAlign == "end" || this._ctx.textAlign == "right") px = _box[1][0];
    else if (this._ctx.textAlign == "center" || this._ctx.textAlign == "middle") px = center[0];
    let py = center[1];
    if (vertical == "top" || vertical == "start") py = _box[0][1];
    else if (vertical == "end" || vertical == "bottom") py = _box[1][1];
    return offset ? new Pt(px + offset[0], py + offset[1]) : new Pt(px, py);
  }
  reset() {
    this._cacheForCtx();
    for (const k in this._style) if (this._style.hasOwnProperty(k)) this._ctx[k] = this._style[k];
    this._font = new Font(14, "sans-serif");
    this._ctx.font = this._font.value;
    return this;
  }
  _paint() {
    if (this._filled) this._ctx.fill();
    if (this._stroked) this._ctx.stroke();
  }
  static point(ctx, p, radius = 5, shape = "square") {
    if (!p) return;
    if (!CanvasForm2[shape]) throw new Error(`${shape} is not a static function of CanvasForm`);
    CanvasForm2[shape](ctx, p, radius);
  }
  point(p, radius = 5, shape = "square") {
    CanvasForm2.point(this._ctx, p, radius, shape);
    this._paint();
    return this;
  }
  static circle(ctx, pt, radius = 10) {
    if (!pt) return;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], radius, 0, Const.two_pi, false);
    ctx.closePath();
  }
  circle(pts) {
    const p = Util.iterToArray(pts);
    CanvasForm2.circle(this._ctx, p[0], p[1][0]);
    this._paint();
    return this;
  }
  static ellipse(ctx, pt, radius, rotation = 0, startAngle = 0, endAngle = Const.two_pi, cc = false) {
    if (!pt || !radius) return;
    ctx.beginPath();
    ctx.ellipse(pt[0], pt[1], radius[0], radius[1], rotation, startAngle, endAngle, cc);
  }
  ellipse(pt, radius, rotation = 0, startAngle = 0, endAngle = Const.two_pi, cc = false) {
    CanvasForm2.ellipse(this._ctx, pt, radius, rotation, startAngle, endAngle, cc);
    this._paint();
    return this;
  }
  static arc(ctx, pt, radius, startAngle, endAngle, cc) {
    if (!pt) return;
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], radius, startAngle, endAngle, cc);
  }
  arc(pt, radius, startAngle, endAngle, cc) {
    CanvasForm2.arc(this._ctx, pt, radius, startAngle, endAngle, cc);
    this._paint();
    return this;
  }
  static square(ctx, pt, halfsize) {
    if (!pt) return;
    const x1 = pt[0] - halfsize;
    const y1 = pt[1] - halfsize;
    const x2 = pt[0] + halfsize;
    const y2 = pt[1] + halfsize;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, y2);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2, y1);
    ctx.closePath();
  }
  square(pt, halfsize) {
    CanvasForm2.square(this._ctx, pt, halfsize);
    this._paint();
    return this;
  }
  static line(ctx, pts) {
    if (!Util.arrayCheck(pts)) return;
    ctx.beginPath();
    let i = 0;
    if (Array.isArray(pts)) for (let k = 0, len = pts.length; k < len; k++) {
      const it = pts[k];
      if (it) {
        if (i++ > 0) ctx.lineTo(it[0], it[1]);
        else ctx.moveTo(it[0], it[1]);
      }
    }
    else for (const it of pts) if (it) {
      if (i++ > 0) ctx.lineTo(it[0], it[1]);
      else ctx.moveTo(it[0], it[1]);
    }
  }
  line(pts) {
    const p = Util.iterToArray(pts);
    if (Util.arrayCheck(p)) {
      CanvasForm2.line(this._ctx, p);
      this._paint();
    }
    return this;
  }
  static bezier(ctx, pts) {
    const p = Util.iterToArray(pts);
    if (p.length < 4) return;
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 3; i < p.length; i += 3) {
      const c1 = p[i - 2];
      const c2 = p[i - 1];
      ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p[i][0], p[i][1]);
    }
  }
  bezier(pts) {
    const p = Util.iterToArray(pts);
    if (Util.arrayCheck(p, 4)) {
      CanvasForm2.bezier(this._ctx, p);
      this._paint();
    }
    return this;
  }
  static polygon(ctx, pts) {
    if (!Util.arrayCheck(pts)) return;
    CanvasForm2.line(ctx, pts);
    ctx.closePath();
  }
  polygon(pts) {
    const p = Util.iterToArray(pts);
    if (Util.arrayCheck(p)) {
      CanvasForm2.polygon(this._ctx, p);
      this._paint();
    }
    return this;
  }
  static compound(ctx, rings) {
    let started = false;
    for (const ring of rings) {
      const p = Util.iterToArray(ring);
      if (p.length < 2) continue;
      if (typeof p[0][0] !== "number") {
        Util.warn("compound expects rings of points; draw each polygon of a divide or crop result separately");
        return;
      }
      if (!started) {
        ctx.beginPath();
        started = true;
      }
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1, len = p.length; i < len; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
    }
  }
  compound(rings) {
    const list = [];
    let drawable = false;
    for (const ring of rings) {
      const p = Util.iterToArray(ring);
      if (p.length > 0 && typeof p[0][0] !== "number") return Util.warn("compound expects rings of points; draw each polygon of a divide or crop result separately", this);
      if (p.length >= 2) drawable = true;
      list.push(p);
    }
    if (drawable) {
      CanvasForm2.compound(this._ctx, list);
      this._paint();
    }
    return this;
  }
  static rect(ctx, pts) {
    const p = Util.iterToArray(pts);
    if (!Util.arrayCheck(p)) return;
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    ctx.lineTo(p[0][0], p[1][1]);
    ctx.lineTo(p[1][0], p[1][1]);
    ctx.lineTo(p[1][0], p[0][1]);
    ctx.closePath();
  }
  rect(pts) {
    CanvasForm2.rect(this._ctx, pts);
    this._paint();
    return this;
  }
  static image(ctx, ptOrRect, img, orig) {
    const t = Util.iterToArray(ptOrRect);
    let pos;
    if (typeof t[0] === "number") pos = t;
    else if (orig) {
      const o = Util.iterToArray(orig);
      pos = [
        o[0][0],
        o[0][1],
        o[1][0] - o[0][0],
        o[1][1] - o[0][1],
        t[0][0],
        t[0][1],
        t[1][0] - t[0][0],
        t[1][1] - t[0][1]
      ];
    } else pos = [
      t[0][0],
      t[0][1],
      t[1][0] - t[0][0],
      t[1][1] - t[0][1]
    ];
    if (img instanceof Img) {
      if (img.loaded) ctx.drawImage(img.image, ...pos);
    } else ctx.drawImage(img, ...pos);
  }
  image(ptOrRect, img, orig) {
    if (img instanceof Img) {
      if (img.loaded) CanvasForm2.image(this._ctx, ptOrRect, img.image, orig);
    } else CanvasForm2.image(this._ctx, ptOrRect, img, orig);
    return this;
  }
  static imageData(ctx, ptOrRect, img) {
    const t = Util.iterToArray(ptOrRect);
    if (typeof t[0] === "number") ctx.putImageData(img, t[0], t[1]);
    else ctx.putImageData(img, t[0][0], t[0][1], 0, 0, t[1][0] - t[0][0], t[1][1] - t[0][1]);
  }
  imageData(ptOrRect, img) {
    CanvasForm2.imageData(this._ctx, ptOrRect, img);
    return this;
  }
  static text(ctx, pt, txt, maxWidth) {
    if (!pt) return;
    ctx.fillText(txt, pt[0], pt[1], maxWidth);
  }
  text(pt, txt, maxWidth) {
    CanvasForm2.text(this._ctx, pt, txt, maxWidth);
    return this;
  }
  textBox(box, txt, verticalAlign = "middle", tail = "", overrideBaseline = true) {
    if (overrideBaseline) this._ctx.textBaseline = verticalAlign === "center" ? "middle" : verticalAlign === "start" ? "top" : verticalAlign === "end" ? "bottom" : verticalAlign;
    const size = Rectangle.size(box);
    const t = this._textTruncate(txt, size[0], tail);
    this.text(this._textAlign(box, verticalAlign), t[0]);
    return this;
  }
  paragraphBox(box, txt, lineHeight = 1.2, verticalAlign = "top", crop = true) {
    const b = Group.fromArray(box);
    const size = Rectangle.size(b);
    this._ctx.textBaseline = "top";
    const lstep = this._font.size * lineHeight;
    let hint = Math.ceil(size[0] / Math.max(1, this.getTextWidth("n")));
    const lines = [];
    let sub = txt;
    while (sub) {
      var _dt;
      if (crop && (lines.length + 1) * lstep > size[1]) break;
      const t = this._textTruncate(sub, size[0], "", hint);
      if (t[1] > 0) hint = t[1];
      const newln = t[0].indexOf("\n");
      if (newln >= 0) {
        lines.push(t[0].slice(0, newln));
        sub = sub.slice(newln + 1);
        continue;
      }
      const consumedAll = t[1] === sub.length;
      let dt;
      if (consumedAll) dt = void 0;
      else if (sub[t[1]] === " ") dt = t[1] + 1;
      else {
        dt = t[0].lastIndexOf(" ") + 1;
        if (dt <= 0) dt = void 0;
      }
      lines.push(dt === void 0 ? t[0] : t[0].slice(0, dt));
      if (t[1] <= 0 || consumedAll) break;
      sub = sub.slice((_dt = dt) !== null && _dt !== void 0 ? _dt : t[1]);
    }
    const lsize = lines.length * lstep;
    let lbox = b;
    if (verticalAlign == "middle" || verticalAlign == "center") {
      let lpad = (size[1] - lsize) / 2;
      if (crop) lpad = Math.max(0, lpad);
      lbox = new Group(b[0].$add(0, lpad), b[1].$subtract(0, lpad));
    } else if (verticalAlign == "bottom") lbox = new Group(b[0].$add(0, size[1] - lsize), b[1]);
    else lbox = new Group(b[0], b[0].$add(size[0], lsize));
    const center = Rectangle.center(lbox);
    for (let i = 0, len = lines.length; i < len; i++) this.text(this._textAlign(lbox, "top", [0, i * lstep], center), lines[i]);
    return this;
  }
  alignText(alignment = "left", baseline = "alphabetic") {
    if (baseline == "center") baseline = "middle";
    if (baseline == "baseline") baseline = "alphabetic";
    this._ctx.textAlign = alignment;
    this._ctx.textBaseline = baseline;
    return this;
  }
  log(txt) {
    const w = this._ctx.measureText(txt).width + 20;
    this.stroke(false).fill("rgba(0,0,0,.4)").rect([[0, 0], [w, 20]]);
    this.fill("#fff").text([10, 14], txt);
    return this;
  }
};
var D50 = /* @__PURE__ */ new Pt(34.57 / 0.3585, 100, 100 * 0.2958 / 0.3585, 1);
var FRAME = 1 / 60;
var FRAME_MS = 1e3 / 60;

// node_modules/animejs/dist/modules/core/consts.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var isBrowser = typeof window !== "undefined";
var win = isBrowser ? (
  /** @type {AnimeJSWindow} */
  /** @type {unknown} */
  window
) : null;
var doc = isBrowser ? document : null;
var tweenTypes = {
  OBJECT: 0,
  ATTRIBUTE: 1,
  CSS: 2,
  TRANSFORM: 3,
  CSS_VAR: 4
};
var valueTypes = {
  NUMBER: 0,
  UNIT: 1,
  COLOR: 2,
  COMPLEX: 3
};
var tickModes = {
  NONE: 0,
  AUTO: 1,
  FORCE: 2
};
var overrideTypes = {
  NONE: 0,
  // A timeline child that waits for its property or has given it to a later child
  TIMELINE: 1,
  // Replaced for good by a later animation, or muted
  PERMANENT: 2
};
var compositionTypes = {
  replace: 0,
  none: 1,
  blend: 2,
  // Mark a muted tween, it joins no sibling list and render skips it through _isOverridden.
  // Keep the mute check out of render, which runs on every frame.
  muted: 3
};
var compositionNames = {
  replace: compositionTypes.replace,
  none: compositionTypes.none,
  blend: compositionTypes.blend
};
var isDomSymbol = /* @__PURE__ */ Symbol();
var isSvgSymbol = /* @__PURE__ */ Symbol();
var transformsSymbol = /* @__PURE__ */ Symbol();
var proxyTargetSymbol = /* @__PURE__ */ Symbol();
var replaceLookupsSymbol = /* @__PURE__ */ Symbol();
var lookupsOwnerSymbol = /* @__PURE__ */ Symbol();
var noOriginalValueSymbol = /* @__PURE__ */ Symbol();
var minValue = 1e-7;
var timeTolerance = 5e-8;
var maxValue = 1e12;
var K = 1e3;
var maxFps = 240;
var emptyString = "";
var cssVarPrefix = "var(";
var emptyArray = [];
var shortTransforms = /* @__PURE__ */ new Map([["x", "translateX"], ["y", "translateY"], ["z", "translateZ"]]);
var validTransforms = [
  "perspective",
  "translateX",
  "translateY",
  "translateZ",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "scale",
  "scaleX",
  "scaleY",
  "scaleZ",
  "skew",
  "skewX",
  "skewY"
];
var noop = () => {
};
var noopModifier = (v) => v;
var validRgbHslRgx = /\)\s*[-.\d]/;
var hexTestRgx = /(^#([\da-f]{3}){1,2}$)|(^#([\da-f]{4}){1,2}$)/i;
var colorFunctionExecRgx = /\(\s*([^\s,/]+)[\s,]+([^\s,/]+)[\s,]+([^\s,/)]+)(?:[\s,/]+([^\s,/)]+))?(?:[\s,/]+([^\s,/)]+))?/;
var digitWithExponentRgx = /[-+]?\d*\.?\d+(?:e[-+]?\d)?/gi;
var unitsExecRgx = /^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)([a-z]+|%)$/i;
var lowerCaseRgx = /([a-z])([A-Z])/g;
var relativeValuesExecRgx = /(\*=|\+=|-=)/;
var cssVariableMatchRgx = /var\(\s*(--[\w-]+)(?:\s*,\s*([^)]+))?\s*\)/;
var keywordTestRgx = /^[a-z]+$/i;

// node_modules/animejs/dist/modules/core/globals.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var defaults = {
  id: null,
  keyframes: null,
  playbackEase: null,
  playbackRate: 1,
  frameRate: maxFps,
  loop: 0,
  reversed: false,
  alternate: false,
  autoplay: true,
  muted: false,
  persist: false,
  duration: K,
  delay: 0,
  loopDelay: 0,
  ease: "out(2)",
  composition: compositionTypes.replace,
  modifier: noopModifier,
  onBegin: noop,
  onBeforeUpdate: noop,
  onUpdate: noop,
  onLoop: noop,
  onPause: noop,
  onComplete: noop,
  onRender: noop
};
var scope = {
  /** @type {Scope} */
  current: null,
  /** @type {Document|DOMTarget} */
  root: doc
};
var globals = {
  /** @type {DefaultsParams} */
  defaults,
  /** @type {Number} */
  precision: 4,
  /** @type {Number} equals 1 in ms mode, 1000 in s mode */
  timeScale: 1,
  /** @type {Number} */
  tickThreshold: 200,
  /** @type {EditorGlobals|null} */
  editor: null
};
var makeTweakable = (type, name, fn) => function() {
  const result = fn.apply(null, arguments);
  const editor = globals.editor;
  return editor ? editor.createTweak(result, type, name, Array.prototype.slice.call(arguments)) : result;
};
var version = "5.0.1";
var globalVersions = { version, engine: null };
if (isBrowser) {
  if (!win.AnimeJS) win.AnimeJS = [];
  win.AnimeJS.push(globalVersions);
}

// node_modules/animejs/dist/modules/core/helpers.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var toLowerCase = (str) => str.replace(lowerCaseRgx, "$1-$2").toLowerCase();
var stringStartsWith = (str, sub) => str.indexOf(sub) === 0;
var now = performance.now.bind(performance);
var isArr = Array.isArray;
var isObj = (a) => a && a.constructor === Object;
var isNum = (a) => typeof a === "number" && !isNaN(a);
var isStr = (a) => typeof a === "string";
var isFnc = (a) => typeof a === "function";
var isUnd = (a) => typeof a === "undefined";
var isNil = (a) => a == null;
var isSvg = (a) => isBrowser && a instanceof SVGElement;
var isHex = (a) => hexTestRgx.test(a);
var isRgb = (a) => stringStartsWith(a, "rgb");
var isHsl = (a) => stringStartsWith(a, "hsl");
var isOklab = (a) => stringStartsWith(a, "oklab(");
var isOklch = (a) => stringStartsWith(a, "oklch(");
var isColorFn = (a) => stringStartsWith(a, "color(");
var isCol = (a) => isHex(a) || (isRgb(a) || isHsl(a) || isOklab(a) || isOklch(a) || isColorFn(a)) && (a[a.length - 1] === ")" || !validRgbHslRgx.test(a));
var isKey = (a) => !globals.defaults.hasOwnProperty(a);
var svgCssReservedProperties = ["opacity", "rotate", "overflow", "color"];
var isValidSVGAttribute = (el, propertyName) => {
  if (svgCssReservedProperties.includes(propertyName)) return false;
  if (el.getAttribute(propertyName) || propertyName in el) {
    if (propertyName === "scale") {
      const elParentNode = (
        /** @type {SVGGeometryElement} */
        /** @type {DOMTarget} */
        el.parentNode
      );
      return elParentNode && elParentNode.tagName === "filter";
    }
    return true;
  }
};
var pow = Math.pow;
var sqrt = Math.sqrt;
var sin = Math.sin;
var cos = Math.cos;
var abs = Math.abs;
var floor = Math.floor;
var asin = Math.asin;
var max = Math.max;
var min = Math.min;
var PI = Math.PI;
var _round = Math.round;
var clamp = (v, min2, max2) => v < min2 ? min2 : v > max2 ? max2 : v;
var powersOfTen = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12];
var round = (v, decimalLength) => {
  if (decimalLength < 0) return v;
  if (!decimalLength) return _round(v);
  const p = powersOfTen[decimalLength] || 10 ** decimalLength;
  return _round(v * p) / p;
};
var lerp = (start, end, factor) => factor === 1 ? end : factor === 0 ? start : start + (end - start) * factor;
var clampInfinity = (v) => v === Infinity ? maxValue : v === -Infinity ? -maxValue : v;
var roundTime = (v) => abs(v) < minValue ? v : round(v, 7);
var normalizeTime = (v) => v <= 0 ? minValue : clampInfinity(roundTime(v));
var getTotalDuration = (iterationDuration, loopDelay, iterationCount) => clampInfinity(iterationCount > 1 ? round((iterationDuration + loopDelay) * iterationCount - loopDelay, 7) : iterationDuration) || minValue;
var timeSettings = globals;
var toMs = (time) => _round(time * timeSettings.timeScale * 1e7) / 1e7;
var fromMs = (time) => time / timeSettings.timeScale;
var cloneArray = (a) => isArr(a) ? [...a] : a;
var mergeObjects = (o1, o2) => {
  const merged = (
    /** @type {T & U} */
    { ...o1 }
  );
  for (let p in o2) {
    const o1p = (
      /** @type {T & U} */
      o1[p]
    );
    merged[p] = isUnd(o1p) ? (
      /** @type {T & U} */
      o2[p]
    ) : o1p;
  }
  return merged;
};
var resolvingCompletion = null;
function completionThen(callback = noopModifier) {
  const instance = this;
  return new Promise((resolve, reject) => {
    if (
      /** @type {Timer} */
      instance.muted
    ) return;
    const onResolve = () => {
      const previous = resolvingCompletion;
      resolvingCompletion = instance;
      try {
        resolve(callback(instance));
      } catch (error) {
        reject(error);
      }
      resolvingCompletion = previous;
    };
    if (instance.completed) {
      onResolve();
    } else {
      if (instance._resolve === noop) {
        const callbacks = [];
        instance._resolve = (listener) => {
          if (isFnc(listener)) {
            callbacks.push(listener);
          } else {
            listener._resolve = noop;
            for (let i = 0, l = callbacks.length; i < l; i++) callbacks[i]();
          }
        };
      }
      instance._resolve(onResolve);
    }
  });
}
var getCompletionThen = (instance) => resolvingCompletion === instance ? null : completionThen;
var forEachChildren = (parent, callback, reverse) => {
  let next = reverse ? parent._tail : parent._head;
  while (next) {
    const currentNext = reverse ? next._prev : next._next;
    callback(next);
    next = currentNext;
  }
};
var removeChild = (parent, child) => {
  const prev = child._prev;
  const next = child._next;
  prev ? prev._next = next : parent._head = next;
  next ? next._prev = prev : parent._tail = prev;
  child._prev = null;
  child._next = null;
};
var addChild = (parent, child, sortMethod) => {
  let prev = parent._tail;
  while (prev && sortMethod && sortMethod(prev, child)) prev = prev._prev;
  const next = prev ? prev._next : parent._head;
  prev ? prev._next = child : parent._head = child;
  next ? next._prev = child : parent._tail = child;
  child._prev = prev;
  child._next = next;
};

// node_modules/animejs/dist/modules/core/transforms.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var parseInlineTransforms = (target, propName, inlineValueStore2) => {
  const inlineTransforms = target.style.transform;
  if (inlineTransforms) {
    const cachedTransforms = target[transformsSymbol];
    let pos = 0;
    const len = inlineTransforms.length;
    while (pos < len) {
      while (pos < len && inlineTransforms.charCodeAt(pos) === 32) pos++;
      if (pos >= len) break;
      const nameStart = pos;
      while (pos < len && inlineTransforms.charCodeAt(pos) !== 40) pos++;
      if (pos >= len) break;
      const name = inlineTransforms.substring(nameStart, pos);
      let depth = 1;
      const valueStart = pos + 1;
      let c1 = -1, c2 = -1;
      pos++;
      while (pos < len && depth > 0) {
        const c = inlineTransforms.charCodeAt(pos);
        if (c === 40) depth++;
        else if (c === 41) depth--;
        else if (c === 44 && depth === 1) {
          if (c1 === -1) c1 = pos;
          else if (c2 === -1) c2 = pos;
        }
        pos++;
      }
      const valueEnd = pos - 1;
      const axes = name === "translate" || name === "translate3d" ? "translate" : name === "scale" || name === "scale3d" ? "scale" : null;
      if (!axes) {
        cachedTransforms[name] = inlineTransforms.substring(valueStart, valueEnd);
      } else if (c1 === -1) {
        cachedTransforms[axes === "scale" ? axes : "translateX"] = inlineTransforms.substring(valueStart, valueEnd).trim();
      } else {
        cachedTransforms[axes + "X"] = inlineTransforms.substring(valueStart, c1).trim();
        cachedTransforms[axes + "Y"] = inlineTransforms.substring(c1 + 1, c2 === -1 ? valueEnd : c2).trim();
        if (c2 !== -1) cachedTransforms[axes + "Z"] = inlineTransforms.substring(c2 + 1, valueEnd).trim();
      }
    }
    const cached = cachedTransforms[propName];
    if (!isUnd(cached)) {
      if (inlineValueStore2) inlineValueStore2.value = cached;
      return cached;
    }
  }
  return stringStartsWith(propName, "scale") ? "1" : stringStartsWith(propName, "rotate") || stringStartsWith(propName, "skew") ? "0deg" : "0px";
};
var buildTransformString = (props) => {
  let str = emptyString;
  if (props.perspective !== void 0) str += `perspective(${props.perspective}) `;
  const x = props.translateX;
  const y = props.translateY;
  const z = props.translateZ;
  if (x !== void 0 && y !== void 0) {
    str += z !== void 0 ? `translate3d(${x},${y},${z}) ` : `translate(${x},${y}) `;
  } else {
    if (x !== void 0) str += `translateX(${x}) `;
    if (y !== void 0) str += `translateY(${y}) `;
    if (z !== void 0) str += `translateZ(${z}) `;
  }
  if (props.rotate !== void 0) str += `rotate(${props.rotate}) `;
  if (props.rotateX !== void 0) str += `rotateX(${props.rotateX}) `;
  if (props.rotateY !== void 0) str += `rotateY(${props.rotateY}) `;
  if (props.rotateZ !== void 0) str += `rotateZ(${props.rotateZ}) `;
  if (props.rotate3d !== void 0) str += `rotate3d(${props.rotate3d}) `;
  const scale = props.scale;
  const sx = props.scaleX;
  const sy = props.scaleY;
  const sz = props.scaleZ;
  if (scale !== void 0) str += `scale(${scale}) `;
  if (scale === void 0 && sx !== void 0 && sy !== void 0) {
    str += sz !== void 0 ? `scale3d(${sx},${sy},${sz}) ` : `scale(${sx},${sy}) `;
  } else {
    if (sx !== void 0) str += `scaleX(${sx}) `;
    if (sy !== void 0) str += `scaleY(${sy}) `;
    if (sz !== void 0) str += `scaleZ(${sz}) `;
  }
  if (props.skew !== void 0) str += `skew(${props.skew}) `;
  if (props.skewX !== void 0) str += `skewX(${props.skewX}) `;
  if (props.skewY !== void 0) str += `skewY(${props.skewY}) `;
  if (props.matrix !== void 0) str += `matrix(${props.matrix}) `;
  if (props.matrix3d !== void 0) str += `matrix3d(${props.matrix3d}) `;
  return str;
};

// node_modules/animejs/dist/modules/adapters/registry.js
/**
 * Anime.js - adapters - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var adapters = [];
function resolveAdapterEntry(target, name) {
  if (!target) return null;
  const adapterCount = adapters.length;
  outer: for (let i = 0; i < adapterCount; i++) {
    const adapter = adapters[i];
    if (adapter.detect && !adapter.detect(target)) continue;
    const targetAdapters = adapter.targetAdapters;
    for (let j = 0, m = targetAdapters.length; j < m; j++) {
      const targetAdapter = targetAdapters[j];
      if (targetAdapter.detect(target)) {
        const entry = targetAdapter.props[name];
        if (entry && (!entry.gate || entry.gate(target))) return entry;
        break outer;
      }
    }
  }
  for (let i = 0; i < adapterCount; i++) {
    const adapter = adapters[i];
    if (adapter.detect && !adapter.detect(target)) continue;
    const resolvers = adapter.propertyResolvers;
    for (let j = 0, m = resolvers.length; j < m; j++) {
      const entry = resolvers[j](target, name);
      if (entry) return entry;
    }
  }
  return null;
}

// node_modules/animejs/dist/modules/core/colors.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var hexToRgba = (hexValue) => {
  const hexLength = hexValue.length;
  const isShort = hexLength === 4 || hexLength === 5;
  return [
    +("0x" + hexValue[1] + hexValue[isShort ? 1 : 2]),
    +("0x" + hexValue[isShort ? 2 : 3] + hexValue[isShort ? 2 : 4]),
    +("0x" + hexValue[isShort ? 3 : 5] + hexValue[isShort ? 3 : 6]),
    hexLength === 5 || hexLength === 9 ? +(+("0x" + hexValue[isShort ? 4 : 7] + hexValue[isShort ? 4 : 8]) / 255).toFixed(3) : 1
  ];
};
var hue2rgb = (p, q, t) => {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
};
var hslChannelsToRgba = (h, s, l, alpha) => {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    round(hue2rgb(p, q, h + 1 / 3) * 255, 0),
    round(hue2rgb(p, q, h) * 255, 0),
    round(hue2rgb(p, q, h - 1 / 3) * 255, 0),
    alpha
  ];
};
var srgbChannel = (c) => round(clamp(c, 0, 1) * 255, 0);
var linearToSrgbChannel = (linear) => {
  const c = clamp(linear, 0, 1);
  return srgbChannel(c <= 31308e-7 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
};
var srgbToLinear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
var oklabChannelsToRgba = (L, a, b, alpha) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    linearToSrgbChannel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgbChannel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgbChannel(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha
  ];
};
var parseChannel = (token, percentReference) => (token[token.length - 1] === "%" ? parseFloat(token) / 100 * percentReference : parseFloat(token)) || 0;
var clampedChannel = (token, reference) => clamp(parseChannel(token, reference), 0, reference);
var parseHue = (token) => parseChannel(token, 360) / (token.endsWith("turn") ? 1 : token.endsWith("grad") ? 400 : token.endsWith("rad") ? 2 * PI : 360);
var convertColorStringValuesToRgbaArray = (colorString) => {
  const tokens = colorFunctionExecRgx.exec(colorString);
  if (!tokens) return isHex(colorString) ? hexToRgba(colorString) : [0, 0, 0, 1];
  const first = isColorFn(colorString) ? 2 : 1;
  const t0 = tokens[first], t1 = tokens[first + 1], t2 = tokens[first + 2], t3 = tokens[first + 3];
  const alpha = isUnd(t3) ? 1 : clampedChannel(t3, 1);
  if (isRgb(colorString)) return [clampedChannel(t0, 255), clampedChannel(t1, 255), clampedChannel(t2, 255), alpha];
  if (isHsl(colorString)) return hslChannelsToRgba(parseHue(t0), clampedChannel(t1, 100) / 100, clampedChannel(t2, 100) / 100, alpha);
  if (isOklab(colorString)) return oklabChannelsToRgba(parseChannel(t0, 1), parseChannel(t1, 0.4), parseChannel(t2, 0.4), alpha);
  if (isOklch(colorString)) {
    const chroma = parseChannel(t1, 0.4);
    const hue = parseHue(t2) * 2 * PI;
    return oklabChannelsToRgba(parseChannel(t0, 1), chroma * cos(hue), chroma * sin(hue), alpha);
  }
  if (first === 2) {
    const space2 = tokens[1];
    const c0 = parseChannel(t0, 1), c1 = parseChannel(t1, 1), c2 = parseChannel(t2, 1);
    if (space2 === "srgb") return [srgbChannel(c0), srgbChannel(c1), srgbChannel(c2), alpha];
    if (space2 === "srgb-linear") return [linearToSrgbChannel(c0), linearToSrgbChannel(c1), linearToSrgbChannel(c2), alpha];
    if (space2 === "display-p3") {
      const r = srgbToLinear(c0), g = srgbToLinear(c1), b = srgbToLinear(c2);
      return [
        linearToSrgbChannel(1.2249401762805 * r - 0.2249401762805 * g),
        linearToSrgbChannel(-0.042056954709 * r + 1.042056954709 * g),
        linearToSrgbChannel(-0.01963755459 * r - 0.07863604555 * g + 1.09827360014 * b),
        alpha
      ];
    }
  }
  return [0, 0, 0, 1];
};

// node_modules/animejs/dist/modules/core/units.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var angleUnitsMap = { "deg": 1, "rad": 180 / PI, "turn": 360 };
var convertedValuesCache = {};
var convertValueUnit = (el, currentNumber, currentUnit, unit, type, force = false) => {
  if (type === valueTypes.UNIT && currentUnit === unit) {
    return currentNumber;
  }
  const cachedKey = currentNumber + currentUnit + unit;
  const cached = convertedValuesCache[cachedKey];
  if (!isUnd(cached) && !force) {
    return cached;
  } else {
    let convertedValue;
    if (currentUnit in angleUnitsMap) {
      convertedValue = currentNumber * angleUnitsMap[currentUnit] / angleUnitsMap[unit];
    } else {
      const baseline = 100;
      const tempEl = (
        /** @type {DOMTarget} */
        el.cloneNode()
      );
      const parentNode = el.parentNode;
      const parentEl = parentNode && parentNode !== doc ? parentNode : doc.body;
      parentEl.appendChild(tempEl);
      const elStyle = tempEl.style;
      elStyle.cssText += "display:block;padding:0;border:0;min-width:0;max-width:none;flex:none;";
      elStyle.width = baseline + currentUnit;
      const currentUnitWidth = (
        /** @type {HTMLElement} */
        tempEl.offsetWidth || baseline
      );
      elStyle.width = baseline + unit;
      const newUnitWidth = (
        /** @type {HTMLElement} */
        tempEl.offsetWidth || baseline
      );
      const factor = currentUnitWidth / newUnitWidth;
      parentEl.removeChild(tempEl);
      convertedValue = factor * currentNumber;
    }
    convertedValuesCache[cachedKey] = convertedValue;
    return convertedValue;
  }
};

// node_modules/animejs/dist/modules/core/values.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var decomposedOriginalValue = {
  t: valueTypes.NUMBER,
  n: 0,
  u: null,
  o: null,
  d: null,
  s: null
};
var setValue = (targetValue, defaultValue) => {
  return isUnd(targetValue) ? defaultValue : targetValue;
};
var resolveCssVar = (value2, target) => {
  const match = value2.match(cssVariableMatchRgx);
  const element = target[isDomSymbol] ? target : document.documentElement;
  let computed = getComputedStyle(
    /** @type {HTMLElement} */
    element
  )?.getPropertyValue(match[1]);
  if ((!computed || computed.trim() === emptyString) && match[2]) computed = match[2].trim();
  return computed || 0;
};
var getFunctionValue = (value2, target, index, targets, prevTween) => {
  if (isFnc(value2)) {
    const computed = (
      /** @type {Function} */
      value2(target, index, targets, prevTween)
    );
    return !isNaN(+computed) ? +computed : computed || 0;
  }
  if (isStr(value2) && stringStartsWith(value2, cssVarPrefix)) {
    return resolveCssVar(
      /** @type {String} */
      value2,
      target
    );
  }
  return value2;
};
var getValueResolver = (value2, target, index, targets, prevTween) => {
  return isFnc(value2) || isStr(value2) && stringStartsWith(value2, cssVarPrefix) ? () => getFunctionValue(value2, target, index, targets, prevTween) : null;
};
var getTweenType = (target, prop) => {
  return !target[isDomSymbol] ? tweenTypes.OBJECT : (
    // Handle SVG attributes
    target[isSvgSymbol] && isValidSVGAttribute(target, prop) ? tweenTypes.ATTRIBUTE : (
      // Handle CSS Transform properties differently than CSS to allow individual animations
      validTransforms.includes(prop) || shortTransforms.get(prop) ? tweenTypes.TRANSFORM : (
        // CSS variables
        stringStartsWith(prop, "--") ? tweenTypes.CSS_VAR : (
          // All other CSS properties
          prop in /** @type {DOMTarget} */
          target.style ? tweenTypes.CSS : (
            // Handle other DOM Attributes
            prop in target ? tweenTypes.OBJECT : tweenTypes.ATTRIBUTE
          )
        )
      )
    )
  );
};
var getCSSValue = (target, propName, inlineValueStore2) => {
  const inlineStyles = target.style[propName];
  if (inlineStyles && inlineValueStore2) {
    inlineValueStore2.value = inlineStyles;
  }
  const value2 = inlineStyles && (inlineStyles === "auto" || !keywordTestRgx.test(inlineStyles)) ? inlineStyles : getComputedStyle(target[proxyTargetSymbol] || target).getPropertyValue(propName);
  return value2 === "auto" ? "0" : value2;
};
var getOriginalAnimatableValue = (target, propName, tweenType, inlineValueStore2) => {
  if (inlineValueStore2) inlineValueStore2.value = noOriginalValueSymbol;
  const type = !isUnd(tweenType) ? tweenType : getTweenType(target, propName);
  const adapterProp = resolveAdapterEntry(target, propName);
  if (adapterProp) {
    const value2 = adapterProp.get(target);
    if (inlineValueStore2) inlineValueStore2.value = value2;
    return value2 == null ? 0 : value2;
  }
  if (type === tweenTypes.OBJECT) {
    const value2 = target[propName];
    if (inlineValueStore2) inlineValueStore2.value = value2;
    return value2 || 0;
  }
  if (type === tweenTypes.ATTRIBUTE) {
    const value2 = (
      /** @type {DOMTarget} */
      target.getAttribute(propName)
    );
    if (value2 && inlineValueStore2) inlineValueStore2.value = value2;
    return value2;
  }
  return type === tweenTypes.TRANSFORM ? parseInlineTransforms(
    /** @type {DOMTarget} */
    target,
    propName,
    inlineValueStore2
  ) : type === tweenTypes.CSS_VAR ? getCSSValue(
    /** @type {DOMTarget} */
    target,
    propName,
    inlineValueStore2
  ).trimStart() : getCSSValue(
    /** @type {DOMTarget} */
    target,
    propName,
    inlineValueStore2
  );
};
var getRelativeValue = (x, y, operator) => {
  return operator === "-" ? x - y : operator === "+" ? x + y : x * y;
};
var decomposeRawValue = (rawValue) => {
  let type = valueTypes.NUMBER;
  let number = 0;
  let unit = null;
  let operator = null;
  let numbers = null;
  let strings = null;
  if (rawValue) {
    const num = +rawValue;
    if (!isNaN(num)) {
      number = num;
    } else {
      let str = (
        /** @type {String} */
        rawValue
      );
      if (str[1] === "=") {
        operator = str[0];
        str = str.slice(2);
      }
      const unitMatch = str.includes(" ") ? false : unitsExecRgx.exec(str);
      if (unitMatch) {
        type = valueTypes.UNIT;
        number = +unitMatch[1];
        unit = unitMatch[2];
      } else if (operator) {
        number = +str;
      } else if (isCol(str)) {
        type = valueTypes.COLOR;
        numbers = convertColorStringValuesToRgbaArray(str);
      } else {
        const matchedNumbers = str.match(digitWithExponentRgx);
        type = valueTypes.COMPLEX;
        numbers = matchedNumbers ? matchedNumbers.map(Number) : [];
        strings = str.split(digitWithExponentRgx);
      }
    }
  }
  decomposedOriginalValue.t = type;
  decomposedOriginalValue.n = number;
  decomposedOriginalValue.u = unit;
  decomposedOriginalValue.o = operator;
  decomposedOriginalValue.d = numbers;
  decomposedOriginalValue.s = strings;
  return decomposedOriginalValue;
};
var setFromValue = (tween, value2) => {
  const { t, n, u, o, d } = decomposeRawValue(value2);
  if (d) tween._fromNumbers = tween._toNumbers.map((_, i) => isUnd(d[i]) ? 0 : d[i]);
  const number = o ? getRelativeValue(decomposeRawValue(getOriginalAnimatableValue(tween.target, tween.property, tween._tweenType)).n, n, o) : n;
  tween._fromNumber = u !== tween._unit && tween.target[isDomSymbol] ? convertValueUnit(
    /** @type {DOMTarget} */
    tween.target,
    number,
    u,
    tween._unit,
    t,
    true
  ) : number;
};
var decomposeTweenValue = (tween) => {
  decomposedOriginalValue.t = tween._valueType;
  decomposedOriginalValue.n = tween._toNumber;
  decomposedOriginalValue.u = tween._unit;
  decomposedOriginalValue.o = null;
  decomposedOriginalValue.d = cloneArray(tween._toNumbers);
  decomposedOriginalValue.s = cloneArray(tween._strings);
  return decomposedOriginalValue;
};
var composeComplexValue = (tween, progress, precision, stringify = true) => {
  const mod = tween._modifier;
  const fn = tween._fromNumbers;
  const tn = tween._toNumbers;
  const ns = tween._numbers;
  const l = tn.length;
  for (let j = 0; j < l; j++) {
    ns[j] = /** @type {Number} */
    mod(round(lerp(fn[j], tn[j], progress), precision));
  }
  if (!stringify) return;
  const ts = tween._strings;
  let v = ts[0];
  for (let j = 0; j < l; j++) {
    const n = ns[j];
    const s = ts[j + 1];
    v += `${s ? n + s : n}`;
  }
  return v;
};

// node_modules/animejs/dist/modules/core/render.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var renderSimpleTweens = (tween, iterationTime, forcedRender, internalRender, hasSharedProgress, muteCallbacks) => {
  let hasRendered = 0;
  let sharedProgress = NaN;
  while (tween) {
    const tweenCurrentTime = tween._currentTime;
    const tweenChangeDuration = tween._changeDuration;
    const tweenStartTime = tween._startTime;
    if (forcedRender || (tweenCurrentTime !== tweenChangeDuration || iterationTime <= tweenStartTime + tweenChangeDuration) && (tweenCurrentTime !== 0 || iterationTime >= tweenStartTime)) {
      const tweenNewTime = clamp(iterationTime - tweenStartTime, 0, tweenChangeDuration);
      const tweenProgress = !hasSharedProgress ? tween._ease(tweenNewTime / tween._updateDuration) : sharedProgress === sharedProgress ? sharedProgress : sharedProgress = tween._ease(tweenNewTime / tween._updateDuration);
      const value2 = (
        /** @type {Number} */
        tween._modifier(lerp(tween._fromNumber, tween._toNumber, tweenProgress))
      );
      if (tween._composition !== compositionTypes.none) tween._number = value2;
      if (internalRender) {
        tween._value = value2;
      } else {
        tween._currentTime = tweenNewTime;
        if (tween._setter) tween._setter(tween.target, value2, tween, muteCallbacks);
        else tween.target[tween.property] = value2;
        hasRendered = 1;
      }
    }
    tween = tween._next;
  }
  return hasRendered;
};
var render = (tickable, time, muteCallbacks, internalRender, tickMode) => {
  const parent = tickable.parent;
  const duration = tickable._duration;
  const completed = tickable.completed;
  const iterationDuration = tickable._iterationDuration;
  const iterationCount = tickable.iterationCount;
  const _currentIteration = tickable._currentIteration;
  const _loopDelay = tickable._loopDelay;
  const _reversed = tickable._reversed;
  const _alternate = tickable._alternate;
  const _hasChildren = tickable._hasChildren;
  const tickableDelay = tickable._delay;
  const tickablePrevAbsoluteTime = tickable._currentTime;
  const tickableAbsoluteTime = +time;
  const tickableStartTime = tickableDelay > 0 ? -tickableDelay : 0;
  const tickablePrevTime = clamp(tickablePrevAbsoluteTime, tickableStartTime, duration);
  const tickableCurrentTime = clamp(tickableAbsoluteTime, tickableStartTime, duration);
  const deltaTime = tickableAbsoluteTime - tickablePrevAbsoluteTime;
  const isCurrentTimeAboveZero = tickableCurrentTime > 0;
  const isCurrentTimeEqualOrAboveDuration = tickableCurrentTime >= duration;
  const isSetter = duration <= minValue;
  const forcedTick = tickMode === tickModes.FORCE;
  let isOdd = 0;
  let iterationElapsedTime = tickableAbsoluteTime;
  let hasRendered = 0;
  if (iterationCount > 1) {
    const period = iterationDuration + _loopDelay;
    const iterationProgress = (tickableCurrentTime + _reversed * _loopDelay) / period;
    const currentIteration = min(~~(iterationProgress + abs(iterationProgress) * 1e-15), iterationCount - 1);
    tickable._currentIteration = isCurrentTimeEqualOrAboveDuration ? iterationCount - 1 : max(currentIteration, 0);
    isOdd = tickable._currentIteration % 2;
    iterationElapsedTime = tickableCurrentTime - currentIteration * period || 0;
  }
  const isReversed = _reversed ^ (_alternate && isOdd);
  const _ease = (
    /** @type {Renderable} */
    tickable._ease
  );
  let iterationTime = isCurrentTimeEqualOrAboveDuration ? isReversed ? 0 : duration : isReversed ? iterationDuration - iterationElapsedTime : iterationElapsedTime;
  if (_ease && iterationTime > 0 && iterationTime < iterationDuration) iterationTime = iterationDuration * _ease(iterationTime / iterationDuration) || 0;
  const isRunningBackwards = (parent ? parent.backwards : tickableAbsoluteTime < tickablePrevAbsoluteTime) ? !isReversed : !!isReversed;
  tickable._currentTime = tickableAbsoluteTime;
  tickable._iterationTime = iterationTime;
  tickable.backwards = isRunningBackwards;
  if (isCurrentTimeAboveZero && !tickable.began && !(parent && !parent.began)) {
    tickable.began = true;
    if (!muteCallbacks && !(parent && isRunningBackwards)) {
      tickable.onBegin(tickable);
    }
  } else if (tickableAbsoluteTime <= 0 && !_hasChildren) {
    tickable.began = false;
  }
  if (!muteCallbacks && !_hasChildren && isCurrentTimeAboveZero && tickable._currentIteration !== _currentIteration) {
    tickable.onLoop(tickable);
  }
  const renderStartTime = parent ? tickableStartTime : 0;
  const tickableLaterTime = tickableAbsoluteTime > tickablePrevAbsoluteTime ? tickableAbsoluteTime : tickablePrevAbsoluteTime;
  const tickableEarlierTime = tickableAbsoluteTime < tickablePrevAbsoluteTime ? tickableAbsoluteTime : tickablePrevAbsoluteTime;
  if (forcedTick || // Skip a move that stays before the start or past the end, it changes no value.
  // Render the end also on a frame that the frame rate skips.
  // Render a move back to the start on that frame too, the next update stays before the start and writes no value.
  (tickMode === tickModes.AUTO || isCurrentTimeEqualOrAboveDuration || !isCurrentTimeAboveZero && tickablePrevTime > 0) && tickableLaterTime >= renderStartTime && tickableEarlierTime <= duration) {
    const tickableSkippedTime = tickable._skippedTime;
    tickable._skippedTime = 0;
    const isPrevOrCurrentTimeAboveZero = isCurrentTimeAboveZero || tickablePrevTime > 0;
    if (isPrevOrCurrentTimeAboveZero) {
      tickable._deltaTime = tickableCurrentTime - tickablePrevTime + tickableSkippedTime;
      if (!muteCallbacks && tickable.onBeforeUpdate !== noop) {
        tickable.onBeforeUpdate(tickable);
        if (parent) parent.updateTakeovers(tickable._offset + (time + tickableDelay) / tickable._speed);
      }
    }
    if (!_hasChildren) {
      const forcedRender = forcedTick || (isRunningBackwards ? deltaTime * -1 : deltaTime) >= globals.tickThreshold;
      let tween = (
        /** @type {Tween} */
        /** @type {JSAnimation} */
        tickable._head
      );
      let tweenTarget;
      let tweenStyle;
      let tweenTargetTransforms;
      let tweenTargetTransformsProperties;
      let tweenTargetTransformsStyle;
      let tweenTransformsNeedUpdate = 0;
      const hasSharedProgress = (
        /** @type {JSAnimation} */
        tickable._hasSharedProgress
      );
      if (
        /** @type {JSAnimation} */
        tickable._hasSimpleTweens
      ) {
        hasRendered = /*#__NOINLINE__*/
        renderSimpleTweens(tween, iterationTime, forcedRender, internalRender, hasSharedProgress, muteCallbacks);
      } else {
        let sharedProgress = NaN;
        for (; tween; tween = tween._next) {
          if (!internalRender && (tween._isOverridden || iterationTime < tween._keyStart || iterationTime >= tween._keyEnd)) {
            tween._currentTime = NaN;
            continue;
          }
          const tweenComposition = tween._composition;
          const tweenHasComposition = tweenComposition !== compositionTypes.none;
          const tweenTimeFromStart = iterationTime - tween._startTime;
          const tweenNewTime = clamp(tweenTimeFromStart, 0, tween._changeDuration);
          if (internalRender || forcedRender || tweenNewTime !== tween._currentTime || tweenTimeFromStart === 0) {
            if (!internalRender) tween._currentTime = tweenNewTime;
            const tweenProgress = !hasSharedProgress ? tween._ease(tweenNewTime / tween._updateDuration) : sharedProgress === sharedProgress ? sharedProgress : sharedProgress = tween._ease(tweenNewTime / tween._updateDuration);
            const tweenModifier = tween._modifier;
            const tweenValueType = tween._valueType;
            const tweenType = tween._tweenType;
            const tweenIsObject = tweenType === tweenTypes.OBJECT;
            const tweenIsNumber = tweenValueType === valueTypes.NUMBER;
            const tweenPrecision = tweenIsNumber && tweenIsObject || tweenProgress === 0 || tweenProgress === 1 ? -1 : globals.precision;
            let value2;
            let number;
            if (tweenIsNumber) {
              value2 = number = /** @type {Number} */
              tweenModifier(round(lerp(tween._fromNumber, tween._toNumber, tweenProgress), tweenPrecision));
            } else if (tweenValueType === valueTypes.UNIT) {
              number = /** @type {Number} */
              tweenModifier(round(lerp(tween._fromNumber, tween._toNumber, tweenProgress), tweenPrecision));
              value2 = `${number}${tween._unit}`;
            } else if (tweenValueType === valueTypes.COLOR) {
              const tweenNumbers = tween._numbers;
              const tweenFromNumbers = tween._fromNumbers;
              const tweenToNumbers = tween._toNumbers;
              const tweenRemaining = 1 - tweenProgress;
              const fromRed = tweenFromNumbers[0], fromGreen = tweenFromNumbers[1], fromBlue = tweenFromNumbers[2];
              const toRed = tweenToNumbers[0], toGreen = tweenToNumbers[1], toBlue = tweenToNumbers[2];
              tweenNumbers[0] = /** @type {Number} */
              tweenModifier(Math.sqrt(fromRed * fromRed * tweenRemaining + toRed * toRed * tweenProgress));
              tweenNumbers[1] = /** @type {Number} */
              tweenModifier(Math.sqrt(fromGreen * fromGreen * tweenRemaining + toGreen * toGreen * tweenProgress));
              tweenNumbers[2] = /** @type {Number} */
              tweenModifier(Math.sqrt(fromBlue * fromBlue * tweenRemaining + toBlue * toBlue * tweenProgress));
              tweenNumbers[3] = /** @type {Number} */
              tweenModifier(lerp(tweenFromNumbers[3], tweenToNumbers[3], tweenProgress));
              if (!tween._setter || internalRender) {
                value2 = `rgba(${round(tweenNumbers[0], 0)},${round(tweenNumbers[1], 0)},${round(tweenNumbers[2], 0)},${tweenNumbers[3]})`;
              }
            } else if (tweenValueType === valueTypes.COMPLEX) {
              value2 = composeComplexValue(tween, tweenProgress, tweenPrecision, !tween._setter || !!internalRender || tweenComposition === compositionTypes.blend);
            }
            if (tweenHasComposition) {
              tween._number = number;
            }
            if (!internalRender && tweenComposition !== compositionTypes.blend) {
              const tweenProperty = tween.property;
              tweenTarget = tween.target;
              if (tween._setter) {
                tween._setter(tweenTarget, number, tween, muteCallbacks);
              } else if (tweenIsObject) {
                tweenTarget[tweenProperty] = value2;
              } else if (tweenType === tweenTypes.ATTRIBUTE) {
                tweenTarget.setAttribute(
                  tweenProperty,
                  /** @type {String} */
                  value2
                );
              } else {
                tweenStyle = /** @type {DOMTarget} */
                tweenTarget.style;
                if (tweenType === tweenTypes.TRANSFORM) {
                  if (tweenTarget !== tweenTargetTransforms) {
                    if (tweenTransformsNeedUpdate) {
                      tweenTargetTransformsStyle.transform = buildTransformString(tweenTargetTransformsProperties);
                      tweenTransformsNeedUpdate = 0;
                    }
                    tweenTargetTransforms = tweenTarget;
                    tweenTargetTransformsStyle = tweenStyle;
                    tweenTargetTransformsProperties = tweenTarget[transformsSymbol];
                  }
                  tweenTargetTransformsProperties[tweenProperty] = value2;
                  tweenTransformsNeedUpdate = 1;
                } else if (tweenType === tweenTypes.CSS) {
                  tweenStyle[tweenProperty] = value2;
                } else if (tweenType === tweenTypes.CSS_VAR) {
                  tweenStyle.setProperty(
                    tweenProperty,
                    /** @type {String} */
                    value2
                  );
                }
              }
              hasRendered = 1;
            } else {
              tween._value = value2;
            }
          }
        }
        if (tweenTransformsNeedUpdate) tweenTargetTransformsStyle.transform = buildTransformString(tweenTargetTransformsProperties);
      }
      if (!isPrevOrCurrentTimeAboveZero) hasRendered = 0;
      if (!muteCallbacks && hasRendered && /** @type {JSAnimation} */
      tickable.onRender !== noop) {
        tickable.onRender(
          /** @type {JSAnimation} */
          tickable
        );
      }
    }
    if (!muteCallbacks && isPrevOrCurrentTimeAboveZero && tickable.onUpdate !== noop) {
      tickable.onUpdate(tickable);
    }
  } else if (tickMode === tickModes.NONE) {
    tickable._skippedTime = isCurrentTimeAboveZero ? tickable._skippedTime + tickableCurrentTime - tickablePrevTime : 0;
  }
  if (parent && isSetter) {
    if (
      // (tickableAbsoluteTime > 0 instead) of (tickableAbsoluteTime >= duration) to prevent floating point precision issues
      // see: https://github.com/juliangarnier/anime/issues/1088
      parent.began && completed === isRunningBackwards && (isRunningBackwards ? tickableAbsoluteTime <= minValue : tickableAbsoluteTime > 0)
    ) {
      if (!muteCallbacks) tickable.onComplete(tickable);
      tickable.completed = !isRunningBackwards;
    }
  } else if (isCurrentTimeAboveZero && isCurrentTimeEqualOrAboveDuration) {
    if (iterationCount === Infinity) {
      tickable._startTime += tickable._duration;
    } else if (tickable._currentIteration >= iterationCount - 1) {
      tickable.paused = true;
      if (!completed && !_hasChildren) {
        tickable.completed = true;
        if (!muteCallbacks && !(parent && (isRunningBackwards || !parent.began))) {
          tickable.onComplete(tickable);
          tickable._resolve(tickable);
        }
      }
    }
  } else {
    tickable.completed = false;
  }
  return hasRendered;
};
var tick = (tickable, time, muteCallbacks, internalRender, tickMode) => {
  const previousIteration = tickable._currentIteration;
  render(tickable, time, muteCallbacks, internalRender, tickMode);
  if (tickable._hasChildren) tickable.renderChildren(time, muteCallbacks, internalRender, tickMode, previousIteration);
};
var composeTweenValue = (tween, progress) => {
  const modifier = tween._modifier;
  const valueType = tween._valueType;
  const isNumber = valueType === valueTypes.NUMBER;
  const precision = isNumber && tween._tweenType === tweenTypes.OBJECT || progress === 0 || progress === 1 ? -1 : globals.precision;
  if (valueType === valueTypes.COMPLEX) return tween._value = composeComplexValue(tween, progress, precision);
  if (valueType === valueTypes.COLOR) {
    const fromNumbers = tween._fromNumbers;
    const toNumbers = tween._toNumbers;
    const channel = (i) => round(
      /** @type {Number} */
      modifier(Math.sqrt(fromNumbers[i] * fromNumbers[i] * (1 - progress) + toNumbers[i] * toNumbers[i] * progress)),
      0
    );
    return tween._value = `rgba(${channel(0)},${channel(1)},${channel(2)},${modifier(lerp(fromNumbers[3], toNumbers[3], progress))})`;
  }
  const number = modifier(round(lerp(tween._fromNumber, tween._toNumber, progress), precision));
  return tween._value = isNumber ? number : `${number}${tween._unit}`;
};

// node_modules/animejs/dist/modules/core/targets.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var proxyLookups = /* @__PURE__ */ new WeakMap();
var getReplaceLookups = (target) => {
  const lookups = target[replaceLookupsSymbol];
  if (lookups !== true && lookups[lookupsOwnerSymbol] === target) return lookups;
  let own = proxyLookups.get(target);
  if (!own) proxyLookups.set(target, own = /* @__PURE__ */ Object.create(null));
  return own;
};
var dedupeSetThreshold = 128;
function getNodeList(v) {
  const n = isStr(v) ? scope.root.querySelectorAll(v) : v;
  if (n instanceof NodeList || n instanceof HTMLCollection) return n;
}
function parseTargets(targets) {
  if (isNil(targets)) return (
    /** @type {TargetsArray} */
    []
  );
  if (!isBrowser) return (
    /** @type {JSTargetsArray} */
    isArr(targets) && targets.flat(Infinity) || [targets]
  );
  if (isArr(targets)) {
    const flattened = (
      /** @type {TargetSelector[]} */
      targets.flat(Infinity)
    );
    const parsed = [];
    let seen = null;
    for (let i = 0, l = flattened.length; i < l; i++) {
      const item = flattened[i];
      const nodeList2 = getNodeList(item);
      for (let j = 0, jl = nodeList2 ? nodeList2.length : 1; j < jl; j++) {
        const target = (
          /** @type {Target} */
          nodeList2 ? nodeList2[j] : item
        );
        if (isNil(target) || (seen ? seen.has(target) : parsed.includes(target))) continue;
        parsed.push(target);
        if (seen) seen.add(target);
        else if (parsed.length > dedupeSetThreshold) seen = new Set(parsed);
      }
    }
    return parsed;
  }
  const nodeList = getNodeList(targets);
  if (nodeList) return (
    /** @type {DOMTargetsArray} */
    Array.from(nodeList)
  );
  return (
    /** @type {TargetsArray} */
    [targets]
  );
}
function registerTargets(targets) {
  const parsedTargetsArray = parseTargets(targets);
  for (let i = 0, l = parsedTargetsArray.length; i < l; i++) {
    const target = parsedTargetsArray[i];
    if (!target[replaceLookupsSymbol]) {
      const lookups = /* @__PURE__ */ Object.create(null);
      lookups[lookupsOwnerSymbol] = target;
      target[replaceLookupsSymbol] = lookups;
      if (target[replaceLookupsSymbol] !== lookups) {
        target[replaceLookupsSymbol] = true;
        proxyLookups.set(target, lookups);
      }
      const isSvgType = isSvg(target);
      const isDom = (
        /** @type {DOMTarget} */
        target.nodeType || isSvgType
      );
      if (isDom) {
        target[isDomSymbol] = true;
        target[isSvgSymbol] = isSvgType;
        target[transformsSymbol] = {};
      }
    }
  }
  return parsedTargetsArray;
}

// node_modules/animejs/dist/modules/core/styles.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var propertyNamesCache = {};
var sanitizePropertyName = (propertyName, target, tweenType) => {
  if (tweenType === tweenTypes.TRANSFORM) {
    const t = shortTransforms.get(propertyName);
    return t ? t : propertyName;
  } else if (tweenType === tweenTypes.CSS || // Handle special cases where properties like "strokeDashoffset" needs to be set as "stroke-dashoffset"
  // but properties like "baseFrequency" should stay in lowerCamelCase
  tweenType === tweenTypes.ATTRIBUTE && (isSvg(target) && propertyName in /** @type {DOMTarget} */
  target.style)) {
    return propertyNamesCache[propertyName] || (propertyNamesCache[propertyName] = toLowerCase(propertyName));
  } else {
    return propertyName;
  }
};
var revertValues = (renderable, inlineStylesOnly = false) => {
  if (renderable._hasChildren) {
    forEachChildren(renderable, (child) => revertValues(child, inlineStylesOnly), true);
  } else {
    const animation = (
      /** @type {JSAnimation} */
      renderable
    );
    animation.pause();
    let previousTween = null;
    forEachChildren(animation, (tween) => {
      if (tween._composition === compositionTypes.muted) return;
      const tweenProperty = tween.property;
      const tweenTarget = tween.target;
      const restoresProperty = !previousTween || tweenTarget !== previousTween.target || tweenProperty !== previousTween.property;
      previousTween = tween;
      if (restoresProperty) {
        const tweenType = tween._tweenType;
        const originalInlinedValue = tween._inlineValue;
        const tweenHadNoInlineValue = originalInlinedValue === noOriginalValueSymbol || isNil(originalInlinedValue) || originalInlinedValue === emptyString;
        if (tween._setter) {
          if (!inlineStylesOnly && !tweenHadNoInlineValue) {
            const { d, n } = decomposeRawValue(originalInlinedValue);
            if (d) {
              const numbers = tween._numbers;
              for (let i = 0, l = d.length; i < l; i++) numbers[i] = d[i];
            } else {
              tween._number = n;
            }
            tween._setter(tweenTarget, tween._number, tween, 1);
          }
        } else if (tweenType === tweenTypes.OBJECT) {
          if (!inlineStylesOnly && originalInlinedValue !== noOriginalValueSymbol) {
            tweenTarget[tweenProperty] = originalInlinedValue;
          }
        } else if (tweenTarget[isDomSymbol]) {
          if (tweenType === tweenTypes.ATTRIBUTE) {
            if (!inlineStylesOnly) {
              if (tweenHadNoInlineValue) {
                tweenTarget.removeAttribute(tweenProperty);
              } else {
                tweenTarget.setAttribute(
                  tweenProperty,
                  /** @type {String} */
                  originalInlinedValue
                );
              }
            }
          } else {
            const targetStyle = (
              /** @type {DOMTarget} */
              tweenTarget.style
            );
            if (tweenType === tweenTypes.TRANSFORM) {
              const cachedTransforms = tweenTarget[transformsSymbol];
              if (tweenHadNoInlineValue) {
                delete cachedTransforms[tweenProperty];
              } else {
                cachedTransforms[tweenProperty] = originalInlinedValue;
              }
              if (!Object.keys(cachedTransforms).length) {
                targetStyle.removeProperty("transform");
              } else {
                targetStyle.transform = buildTransformString(cachedTransforms);
              }
            } else {
              if (tweenHadNoInlineValue) {
                targetStyle.removeProperty(toLowerCase(tweenProperty));
              } else {
                targetStyle[tweenProperty] = originalInlinedValue;
              }
            }
          }
        }
      }
      if (tweenTarget[isDomSymbol] && animation._tail === tween) {
        animation.targets.forEach((t) => {
          if (t.getAttribute && t.getAttribute("style") === emptyString) {
            t.removeAttribute("style");
          }
        });
      }
    });
  }
  return renderable;
};

// node_modules/animejs/dist/modules/core/clock.js
/**
 * Anime.js - core - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var Clock = class {
  /** @param {Number} [initTime] */
  constructor(initTime = 0) {
    this._deltaTime = -0;
    this._deltaTime = 0;
    this._currentTime = initTime;
    this._lastTickTime = initTime;
    this._startTime = initTime;
    this._skippedTime = -0;
    this._skippedTime = 0;
    this._fps = maxFps;
    this._speed = 1;
    this._hasChildren = false;
    this._head = null;
    this._tail = null;
  }
  get deltaTime() {
    return fromMs(this._deltaTime);
  }
  get fps() {
    return this._fps;
  }
  set fps(frameRate) {
    const fr = +frameRate;
    const fps = fr < minValue ? minValue : fr;
    if (fps > defaults.frameRate) defaults.frameRate = fps;
    this._fps = fps;
  }
  get speed() {
    return this._speed;
  }
  set speed(playbackRate) {
    const pbr = +playbackRate;
    this._speed = pbr < minValue ? minValue : pbr;
  }
  /**
   * @param  {Number} time
   * @param  {Number} [period] The time since the previous frame of the display
   * @return {tickModes}
   */
  requestTick(time, period = K / this._fps) {
    const frameDuration = K / this._fps;
    const elapsed = time - this._lastTickTime;
    const tolerance = (period < frameDuration ? period : frameDuration) * 0.5;
    if (elapsed + tolerance < frameDuration) return tickModes.NONE;
    const lead = clamp(frameDuration - elapsed, 0, frameDuration * 0.01);
    const isNearSlot = elapsed < frameDuration + tolerance * 1.5;
    this._lastTickTime = isNearSlot ? this._lastTickTime + frameDuration - lead : time;
    return tickModes.AUTO;
  }
};

// node_modules/animejs/dist/modules/animation/additive.js
/**
 * Anime.js - animation - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var additiveLookups = /* @__PURE__ */ new Map();
var additive = {
  animation: null,
  update: noop
};
var updateAdditive = () => {
  const animation = additive.animation;
  for (let lookupTween = animation._head; lookupTween; lookupTween = lookupTween._next) {
    const valueType = lookupTween._valueType;
    const additiveValues = valueType === valueTypes.COMPLEX || valueType === valueTypes.COLOR ? lookupTween._toNumbers : null;
    if (additiveValues) {
      const fromNumbers = lookupTween._fromNumbers;
      for (let i = 0, l = additiveValues.length; i < l; i++) additiveValues[i] = fromNumbers[i];
    }
    let additiveValue = lookupTween._fromNumber;
    for (let tween = lookupTween._prevSibling; tween; tween = tween._prevSibling) {
      if (additiveValues) {
        for (let i = 0, l = tween._numbers.length; i < l; i++) additiveValues[i] += tween._numbers[i];
      } else {
        additiveValue += tween._number;
      }
    }
    lookupTween._toNumber = additiveValue;
  }
  render(animation, 1, 1, 0, tickModes.FORCE);
};
var addAdditiveTween = (tween) => {
  let properties = additiveLookups.get(tween.target);
  if (!properties) {
    properties = {};
    additiveLookups.set(tween.target, properties);
  }
  if (!additive.animation) additive.animation = {
    _duration: minValue,
    _offset: 0,
    _delay: 0,
    _head: null,
    _tail: null,
    // Blend tweens need the general loop and a progress per tween, so both render shortcuts stay off.
    _hasSharedProgress: false,
    _hasSimpleTweens: false
  };
  const animation = additive.animation;
  let lookupTween = properties[tween.property];
  if (!lookupTween) {
    lookupTween = { ...tween };
    lookupTween._composition = compositionTypes.replace;
    lookupTween._updateDuration = minValue;
    lookupTween._startTime = 0;
    lookupTween._numbers = cloneArray(tween._fromNumbers);
    lookupTween._number = 0;
    lookupTween._next = null;
    lookupTween._prev = null;
    properties[tween.property] = lookupTween;
    addChild(animation, lookupTween);
  }
  const toNumber = tween._toNumber;
  tween._fromNumber = lookupTween._fromNumber - toNumber;
  tween._toNumber = 0;
  tween._numbers = cloneArray(tween._fromNumbers);
  tween._number = 0;
  lookupTween._fromNumber = toNumber;
  if (tween._toNumbers.length) {
    const toNumbers = cloneArray(tween._toNumbers);
    toNumbers.forEach((value2, i) => {
      tween._fromNumbers[i] = lookupTween._fromNumbers[i] - value2;
      tween._toNumbers[i] = 0;
    });
    lookupTween._fromNumbers = toNumbers;
    lookupTween._toNumbers = cloneArray(toNumbers);
  }
  tween._prevSibling = lookupTween._prevSibling;
  lookupTween._prevSibling = tween;
  additive.update = updateAdditive;
};
var removeAdditiveTween = (tween) => {
  const properties = additiveLookups.get(tween.target);
  const lookupTween = properties && properties[tween.property];
  let linkingTween = lookupTween;
  while (linkingTween && linkingTween._prevSibling !== tween) linkingTween = linkingTween._prevSibling;
  if (!linkingTween) return;
  linkingTween._prevSibling = tween._prevSibling;
  tween._prevSibling = null;
  if (!lookupTween._prevSibling) {
    removeChild(additive.animation, lookupTween);
    delete properties[tween.property];
    if (!Object.keys(properties).length) additiveLookups.delete(tween.target);
    if (!additive.animation._head) additive.update = noop;
  }
};

// node_modules/animejs/dist/modules/engine/engine.js
/**
 * Anime.js - engine - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var engineTickMethod = /* @__PURE__ */ (() => isBrowser ? requestAnimationFrame : setTimeout)();
var engineCancelMethod = /* @__PURE__ */ (() => isBrowser ? cancelAnimationFrame : clearTimeout)();
var Engine = class extends Clock {
  /** @param {Number} [initTime] */
  constructor(initTime) {
    super(initTime);
    this.useDefaultMainLoop = true;
    this.pauseOnDocumentHidden = true;
    this.defaults = defaults;
    this.paused = false;
    this.reqId = 0;
    this._lastTime = initTime;
    this._lastStartTime = initTime;
    this._ticking = false;
  }
  /** @param {Number} [time] A timestamp of the performance.now() clock, like the one of requestAnimationFrame */
  update(time = now()) {
    const period = time - this._currentTime;
    this._currentTime = time;
    if (this.requestTick(time, period)) {
      if (time < this._lastStartTime) holdLateTimers(time);
      const engineDeltaTime = this._deltaTime = time - this._lastTime;
      this._lastTime = time;
      const engineFps = this._fps;
      this._ticking = true;
      let activeTickable = (
        /** @type {Tickable} */
        this._head
      );
      while (activeTickable) {
        const nextTickable = activeTickable._next;
        if (!activeTickable.paused) {
          tick(
            activeTickable,
            (time - activeTickable._startTime) * activeTickable._speed * this._speed,
            0,
            // !muteCallbacks
            0,
            // !internalRender
            activeTickable._fps < engineFps ? activeTickable.requestTick(time, engineDeltaTime) : tickModes.AUTO
          );
        } else {
          removeChild(this, activeTickable);
          this._hasChildren = !!this._tail;
          activeTickable._running = false;
          if (activeTickable.completed && !activeTickable._cancelled) {
            activeTickable.cancel();
          }
        }
        activeTickable = nextTickable;
      }
      additive.update();
      this._ticking = false;
    }
  }
  wake() {
    if (this.useDefaultMainLoop && !this.reqId && !this.paused) {
      this.requestTick(this._currentTime = now());
      this.reqId = engineTickMethod(wakeEngine);
    }
    return this;
  }
  pause() {
    this.paused = true;
    engineCancelMethod(
      /** @type {NodeJS.Timeout & Number} */
      this.reqId
    );
    this.reqId = 0;
    return this;
  }
  resume() {
    this.paused = false;
    forEachChildren(this, (child) => child.resetTime());
    return this.wake();
  }
  // Getter and setter for speed
  get speed() {
    return this._speed;
  }
  set speed(playbackRate) {
    const speed = +playbackRate || minValue;
    const previousSpeed = this._speed;
    if (previousSpeed === speed) return;
    this._speed = speed;
    forEachChildren(this, (child) => child._startTime += child._currentTime * (1 / previousSpeed - 1 / speed) / child._speed);
  }
  // Getter and setter for timeUnit
  get timeUnit() {
    return globals.timeScale === 1 ? "ms" : "s";
  }
  set timeUnit(unit) {
    const timeScale = unit === "s" ? K : 1;
    if (globals.timeScale !== timeScale) {
      this.defaults.duration *= globals.timeScale / timeScale;
      globals.timeScale = timeScale;
    }
  }
  // Getter and setter for precision
  get precision() {
    return globals.precision;
  }
  set precision(precision) {
    globals.precision = precision;
  }
};
var engine = /* @__PURE__ */ (() => {
  const engine2 = new Engine(now());
  if (isBrowser) {
    globalVersions.engine = engine2;
    doc.addEventListener("visibilitychange", () => {
      if (!engine2.pauseOnDocumentHidden) return;
      doc.hidden ? engine2.pause() : engine2.resume();
    });
  }
  return engine2;
})();
var holdLateTimers = (time) => {
  for (let child = (
    /** @type {Tickable} */
    engine._head
  ); child; child = /** @type {Tickable} */
  child._next) {
    const timeToLastRender = child._currentTime / (child._speed * engine._speed);
    if (time < child._startTime + timeToLastRender) child._startTime = time - timeToLastRender;
  }
};
var tickEngine = (timestamp) => {
  if (engine._head) {
    engine.reqId = engineTickMethod(tickEngine, K / engine._fps);
    engine.update(timestamp);
  } else {
    engine.reqId = 0;
  }
};
var wakeEngine = (time = now()) => {
  if (time < engine._currentTime) time = engine._currentTime;
  engine._lastTickTime = -Infinity;
  engine._lastTime = time - engine._deltaTime;
  tickEngine(time);
};

// node_modules/animejs/dist/modules/animation/composition.js
/**
 * Anime.js - animation - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var getFirstKeyframe = (tween) => {
  let firstKeyframe = tween;
  for (let keyframe = tween._prev; keyframe && keyframe.target === tween.target && keyframe.property === tween.property; keyframe = keyframe._prev) {
    if (keyframe._composition !== compositionTypes.muted) firstKeyframe = keyframe;
  }
  return firstKeyframe;
};
var overrideTween = (tween) => {
  tween = getFirstKeyframe(tween);
  for (let keyframe = tween; keyframe && keyframe.target === tween.target && keyframe.property === tween.property; keyframe = keyframe._next) {
    keyframe._isOverridden = overrideTypes.PERMANENT;
    keyframe._changeDuration = keyframe._currentTime = minValue;
  }
  tween.parent._hasSimpleTweens = false;
  const timeline2 = (
    /** @type {Timeline} */
    tween.parent.parent
  );
  if (timeline2) timeline2.removeTakeover(tween);
};
var getPreviousSibling = (target, property, animation, tweenStartTime) => {
  const lookups = getReplaceLookups(target);
  const sibling = lookups[property];
  const timeline2 = animation.parent;
  if (!sibling || !timeline2 || sibling.parent.parent !== timeline2) return sibling;
  return lookups[property] = /** @type {Timeline} */
  timeline2.getSiblingAtCut(sibling, animation, tweenStartTime);
};
var hasRenderingTweens = (renderable) => {
  let child = renderable._tail;
  while (child) {
    if (renderable._hasChildren) {
      if (hasRenderingTweens(
        /** @type {Renderable} */
        child
      )) return true;
    } else if (
      /** @type {Tween} */
      child._isOverridden !== overrideTypes.PERMANENT
    ) {
      return true;
    }
    child = child._prev;
  }
  return false;
};
var composeTween = (tween, tweenStartTime = tween._startTime) => {
  const tweenCompositionType = tween._composition;
  if (tweenCompositionType === compositionTypes.replace) {
    const lookups = getReplaceLookups(tween.target);
    const prevSibling = lookups[tween.property];
    const animation = tween.parent;
    lookups[tween.property] = tween;
    if (prevSibling) {
      const prevAnimation = prevSibling.parent;
      const timeline2 = (
        /** @type {Timeline} */
        animation.parent
      );
      if (prevAnimation === animation) {
        tween._isOverridden = prevSibling._isOverridden;
      } else if (timeline2 && timeline2 === prevAnimation.parent) {
        timeline2.addTakeover(tween, prevSibling, tweenStartTime);
      } else {
        const previous = prevAnimation.parent || prevAnimation;
        const previousEndTime = previous._offset + (previous._delay + previous._duration) / previous._speed;
        if (round(previousEndTime - (timeline2 || animation)._offset, 7) > 0) {
          overrideTween(prevSibling);
          if (!hasRenderingTweens(previous)) previous.cancel();
        }
      }
    }
  } else if (tweenCompositionType === compositionTypes.blend) {
    addAdditiveTween(tween);
  }
};
var removeTweenSiblings = (tween) => {
  const tweenComposition = tween._composition;
  if (tweenComposition === compositionTypes.replace) {
    const tweenProperty = tween.property;
    const replaceTargetProps = getReplaceLookups(tween.target);
    if (replaceTargetProps[tweenProperty] === tween) replaceTargetProps[tweenProperty] = null;
  } else if (tweenComposition === compositionTypes.blend) {
    removeAdditiveTween(tween);
  }
};
var removeTargetsFromJSAnimation = (targetsSet, animation, propertyName) => {
  let tweensMatchesTargets = false;
  forEachChildren(animation, (tween) => {
    const tweenTarget = tween.target;
    if (targetsSet.has(tweenTarget)) {
      const tweenName = tween.property;
      const tweenType = tween._tweenType;
      if (!propertyName || sanitizePropertyName(propertyName, tweenTarget, tweenType) === tweenName) {
        removeChild(animation, tween);
        removeTweenSiblings(tween);
        tweensMatchesTargets = true;
      }
    }
  }, true);
  return tweensMatchesTargets;
};
var removeTargetsFromRenderable = (targets, renderable, propertyName) => {
  const targetsSet = targets instanceof Set ? targets : new Set(targets);
  const parent = (
    /** @type {Renderable|typeof engine} **/
    renderable ? renderable : engine
  );
  let removeMatches;
  if (parent._hasChildren) {
    let duration = 0, hasRemoved = false;
    forEachChildren(parent, (child) => {
      if (!child._hasChildren) {
        removeMatches = removeTargetsFromJSAnimation(
          targetsSet,
          /** @type {JSAnimation} */
          child,
          propertyName
        );
        if (removeMatches) hasRemoved = true;
        if (removeMatches && !child._head) {
          child.cancel();
          removeChild(parent, child);
          return;
        }
      } else if (child._head) {
        removeTargetsFromRenderable(targetsSet, child, propertyName);
      } else {
        child._hasChildren = false;
      }
      const end = child._offset + child._delay + child._duration;
      if (end > duration) duration = end;
    }, true);
    if (!isUnd(
      /** @type {Renderable} */
      parent._iterationDuration
    )) {
      const timeline2 = (
        /** @type {Timeline} */
        parent
      );
      hasRemoved ? timeline2.updateDurationAndTakeovers(duration) : timeline2.updateDuration(duration);
    }
  } else {
    removeMatches = removeTargetsFromJSAnimation(
      targetsSet,
      /** @type {JSAnimation} */
      parent,
      propertyName
    );
    if (removeMatches && /** @type {Renderable} */
    parent.parent) parent.parent.updateDurationAndTakeovers();
  }
  if (removeMatches && !parent._head) {
    parent._hasChildren = false;
    if (
      /** @type {Renderable} */
      parent.cancel
    ) parent.cancel();
  }
};

// node_modules/animejs/dist/modules/timer/timer.js
/**
 * Anime.js - timer - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var resetTimerProperties = (timer, softReset, isPastEnd = false) => {
  if (softReset) timer._currentTime = min(timer._currentTime, timer._duration);
  if (isPastEnd) timer._currentTime = timer._duration;
  timer.paused = true;
  timer.began = timer.completed = isPastEnd;
  timer._deltaTime = 0;
};
var reviveTimer = (timer) => {
  if (!timer._cancelled) return;
  if (timer._hasChildren) {
    forEachChildren(timer, reviveTimer);
    timer.rebuildTakeovers();
  } else {
    forEachChildren(timer, (tween) => {
      if (tween._composition !== compositionTypes.blend || tween._currentTime > 0 && tween._currentTime < tween._changeDuration) tween._currentTime = NaN;
      if (tween._composition === compositionTypes.blend) {
        composeTween(tween);
      } else if (tween._composition === compositionTypes.replace && !timer.parent) {
        tween._isOverridden = overrideTypes.NONE;
        tween._changeDuration = tween._updateDuration;
        composeTween(tween);
      }
    });
  }
  timer._cancelled = 0;
};
var seekTimer = (timer, time, muteCallbacks, internalRender) => {
  reviveTimer(timer);
  if (time < timer._duration) timer.completed = false;
  const isPaused = timer.paused;
  timer.paused = true;
  if (timer.parent && !internalRender) timer.parent.updateTakeovers(timer._offset + (time + timer._delay) / timer._speed);
  tick(timer, time, ~~muteCallbacks, ~~internalRender, tickModes.AUTO);
  return isPaused ? timer : timer.resume();
};
var stretchTimer = (timer, duration) => {
  const currentDuration = timer._duration;
  const normalizedDuration = normalizeTime(duration);
  if (currentDuration === normalizedDuration) return;
  const timeScale = duration / currentDuration;
  const count = timer.iterationCount;
  timer._duration = normalizedDuration;
  timer._startTime -= timer._currentTime * (timeScale - 1) / (timer._speed * engine._speed);
  timer._currentTime = timer._currentTime / currentDuration * normalizedDuration;
  timer._delay = roundTime(timer._delay * timeScale);
  timer._loopDelay = roundTime(timer._loopDelay * timeScale);
  timer._iterationDuration = count === 1 ? normalizedDuration : normalizeTime(count > 1 && count < Infinity ? (normalizedDuration + timer._loopDelay) / count - timer._loopDelay : timer._iterationDuration * timeScale);
  return timeScale;
};
var timerId = 0;
var sortByPriority = (prev, child) => prev._priority > child._priority;
var Timer = class extends Clock {
  /**
   * @param {TimerParams} [parameters]
   * @param {Timeline} [parent]
   * @param {Number} [parentPosition]
   */
  constructor(parameters = {}, parent = null, parentPosition = 0) {
    super(-0);
    this._currentTime = 0;
    ++timerId;
    const {
      id,
      delay,
      duration,
      reversed,
      alternate,
      loop,
      loopDelay,
      autoplay,
      muted,
      frameRate,
      playbackRate,
      priority,
      onComplete,
      onLoop,
      onPause,
      onBegin,
      onBeforeUpdate,
      onUpdate
    } = parameters;
    if (scope.current) scope.current.register(this);
    const timerInitTime = parent ? 0 : engine._lastTickTime;
    const timerDefaults = parent ? parent.defaults : globals.defaults;
    const timerDelay = toMs(
      /** @type {Number} */
      isFnc(delay) || isUnd(delay) ? timerDefaults.delay : +delay
    );
    const timerDuration = isFnc(duration) || isUnd(duration) ? Infinity : toMs(+duration);
    const timerLoop = setValue(loop, timerDefaults.loop);
    const timerLoopDelay = toMs(setValue(loopDelay, timerDefaults.loopDelay));
    let timerIterationCount = timerLoop === true || timerLoop === Infinity || /** @type {Number} */
    timerLoop < 0 ? Infinity : (
      /** @type {Number} */
      timerLoop + 1
    );
    if (!parent && engine.useDefaultMainLoop && !engine.reqId) engine.requestTick(now());
    this.id = !isUnd(id) ? id : timerId;
    this.parent = parent;
    this._duration = getTotalDuration(timerDuration, timerLoopDelay, timerIterationCount);
    this.backwards = false;
    this.paused = true;
    this.muted = !!(parent && parent.muted) || !!setValue(muted, timerDefaults.muted);
    this.began = false;
    this.completed = false;
    this.onBegin = onBegin || timerDefaults.onBegin;
    this.onBeforeUpdate = onBeforeUpdate || timerDefaults.onBeforeUpdate;
    this.onUpdate = onUpdate || timerDefaults.onUpdate;
    this.onLoop = onLoop || timerDefaults.onLoop;
    this.onPause = onPause || timerDefaults.onPause;
    this.onComplete = onComplete || timerDefaults.onComplete;
    if (this.muted) this.onBegin = this.onBeforeUpdate = this.onUpdate = this.onLoop = this.onPause = this.onComplete = noop;
    this._iterationDuration = timerDuration;
    this.iterationCount = timerIterationCount;
    this._autoplay = parent ? false : setValue(autoplay, timerDefaults.autoplay);
    this._offset = parent ? parentPosition : engine._lastTickTime - engine._startTime;
    this._delay = timerDelay;
    this._loopDelay = timerLoopDelay;
    this._iterationTime = -0;
    this._iterationTime = 0;
    this._currentIteration = 0;
    this._resolve = noop;
    this._running = false;
    this._reversed = +setValue(reversed, timerDefaults.reversed);
    this._reverse = this._reversed;
    this._cancelled = 0;
    this._alternate = setValue(alternate, timerDefaults.alternate);
    this._prev = null;
    this._next = null;
    this._lastTickTime = timerInitTime;
    this._startTime = timerInitTime;
    this._fps = setValue(frameRate, timerDefaults.frameRate);
    this._speed = setValue(playbackRate, timerDefaults.playbackRate);
    this._priority = +setValue(priority, 1);
  }
  get cancelled() {
    return !!this._cancelled;
  }
  set cancelled(cancelled) {
    cancelled ? this.cancel() : this.reset(true).play();
  }
  get duration() {
    return fromMs(this._duration);
  }
  get iterationDuration() {
    return fromMs(this._iterationDuration);
  }
  get currentTime() {
    return fromMs(clamp(round(this._currentTime, 0), min(-this._delay, 0), this._duration));
  }
  set currentTime(time) {
    this.seek(+time);
  }
  get iterationCurrentTime() {
    return fromMs(clamp(round(this._iterationTime, 0), 0, this._iterationDuration));
  }
  set iterationCurrentTime(time) {
    this.currentTime = fromMs((this._iterationDuration + this._loopDelay) * this._currentIteration) + time;
  }
  get progress() {
    return clamp(round(this._currentTime / this._duration, 10), 0, 1);
  }
  set progress(progress) {
    this.currentTime = this.duration * progress;
  }
  get iterationProgress() {
    return clamp(round(this._iterationTime / this._iterationDuration, 10), 0, 1);
  }
  set iterationProgress(progress) {
    this.iterationCurrentTime = this.iterationDuration * progress;
  }
  get currentIteration() {
    return this._currentIteration;
  }
  set currentIteration(iterationCount) {
    this.currentTime = fromMs((this._iterationDuration + this._loopDelay) * clamp(+iterationCount, 0, this.iterationCount - 1));
  }
  get reversed() {
    return !!this._reversed;
  }
  set reversed(reverse) {
    reverse ? this.reverse() : this.play();
  }
  get speed() {
    return super.speed;
  }
  set speed(playbackRate) {
    const previousSpeed = this._speed;
    super.speed = playbackRate;
    if (this._running) this._startTime += this._currentTime * (1 / previousSpeed - 1 / this._speed) / engine._speed;
  }
  /**
   * @param  {Boolean} [softReset]
   * @return {this}
   */
  reset(softReset = false) {
    reviveTimer(this);
    if (this._reversed && !this._reverse) this.reversed = false;
    tick(this, 0 - this._delay, 1, ~~softReset, tickModes.FORCE);
    resetTimerProperties(this, softReset);
    return this;
  }
  /**
   * @param  {Boolean} internalRender
   * @return {this}
   */
  init(internalRender = false) {
    this.fps = this._fps;
    this.speed = this._speed;
    if (!internalRender && this._hasChildren) {
      tick(this, this._duration - this._delay, 1, ~~internalRender, tickModes.FORCE);
    }
    this.reset(internalRender);
    const autoplay = this._autoplay;
    if (autoplay === true) {
      this.resume();
    } else if (autoplay && !isUnd(
      /** @type {ScrollObserver} */
      autoplay.linked
    )) {
      autoplay.link(this);
    }
    return this;
  }
  /** @return {this} */
  resetTime() {
    const timeScale = 1 / (this._speed * engine._speed);
    this._startTime = now() - this._currentTime * timeScale;
    return this;
  }
  /** @return {this} */
  pause() {
    if (this.paused) return this;
    this.paused = true;
    this.onPause(this);
    return this;
  }
  /** @return {this} */
  resume() {
    if (!this.paused) return this;
    reviveTimer(this);
    this.paused = false;
    if (this._duration <= minValue && this._delay <= 0 && !this._hasChildren) {
      tick(this, minValue - this._delay, 0, 0, tickModes.FORCE);
    } else {
      if (!this._running) {
        addChild(engine, this, sortByPriority);
        engine._hasChildren = true;
        this._running = true;
      }
      this.resetTime();
      this._startTime -= 12;
      engine._lastStartTime = this._startTime + this._currentTime / (this._speed * engine._speed);
      engine.wake();
    }
    return this;
  }
  /** @return {this} */
  restart() {
    return this.reset().resume();
  }
  /**
   * @param  {Number} time
   * @param  {Boolean|Number} [muteCallbacks]
   * @param  {Boolean|Number} [internalRender]
   * @return {this}
   */
  seek(time, muteCallbacks = 0, internalRender = 0) {
    return seekTimer(this, toMs(time), muteCallbacks, internalRender);
  }
  /** @return {this} */
  alternate() {
    const reversed = this._reversed;
    const count = this.iterationCount;
    const duration = this._iterationDuration;
    const timeScale = 1 / (this._speed * engine._speed);
    const lastRenderTime = this._startTime + this._currentTime * timeScale;
    const iterations = count === Infinity ? floor(maxValue / duration) : count;
    this._reversed = +(this._alternate && !(iterations % 2) ? reversed : !reversed);
    if (count === Infinity) {
      this.iterationProgress = this._reversed ? 1 - this.iterationProgress : this.iterationProgress;
    } else {
      this._currentIteration = count - 1 - this._currentIteration;
      seekTimer(this, this._duration - min(this._currentTime, this._duration), 0, 0);
    }
    this._startTime = lastRenderTime - this._currentTime * timeScale;
    return this;
  }
  /** @return {this} */
  play() {
    if (this._reversed) this.alternate();
    return this.resume();
  }
  /** @return {this} */
  reverse() {
    if (!this._reversed) this.alternate();
    return this.resume();
  }
  // TODO: Move all the animation / tweens / children related code to Animation / Timeline
  /** @return {this} */
  cancel() {
    if (this._cancelled) return this.pause();
    if (this._hasChildren) {
      forEachChildren(this, (child) => child.cancel(), true);
    } else {
      forEachChildren(this, removeTweenSiblings);
    }
    this._cancelled = 1;
    return this.pause();
  }
  /**
   * @param  {Number} newDuration
   * @return {this}
   */
  stretch(newDuration) {
    if (!isUnd(stretchTimer(this, normalizeTime(toMs(newDuration)))) && this.parent) this.parent.updateDurationAndTakeovers();
    return this;
  }
  /**
    * Cancels the timer by seeking it back to 0 and reverting the attached scroller if necessary
    * @param {Boolean} [render] Pass false to skip the seek to 0 and leave the clock where it is
    * @return {this}
    */
  revert(render2 = true) {
    if (render2) tick(this, 0 - this._delay, 1, 0, tickModes.AUTO);
    const ap = (
      /** @type {ScrollObserver} */
      this._autoplay
    );
    if (ap && ap.linked === this) ap.revert();
    return this.cancel();
  }
  /**
    * Immediately completes the timer, cancels it and triggers the onComplete callback
    * @param  {Boolean|Number} [muteCallbacks]
    * @return {this}
    */
  complete(muteCallbacks = 0) {
    return seekTimer(this, this._duration, muteCallbacks, 0).cancel();
  }
  // Define then as a getter so getCompletionThen can hide it during resolution without a field on each Timer.
  /** @return {<T = Omit<this, 'then'>>(callback?: (this: void, self: Omit<this, 'then'>) => T) => Promise<Awaited<T>>} */
  get then() {
    return (
      /** @type {any} */
      getCompletionThen(this)
    );
  }
};

// node_modules/animejs/dist/modules/easings/none.js
/**
 * Anime.js - easings - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var none = (t) => t;

// node_modules/animejs/dist/modules/easings/eases/parser.js
/**
 * Anime.js - easings - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var easeInPower = (p) => (t) => pow(t, p);
var easeInExpo = (t) => (pow(2, 10 * t) - 1) / 1023;
var easeTypes = {
  in: (easeIn) => easeIn,
  out: (easeIn) => (t) => 1 - easeIn(1 - t),
  inOut: (easeIn) => (t) => t < 0.5 ? easeIn(t * 2) / 2 : 1 - easeIn(t * -2 + 2) / 2,
  outIn: (easeIn) => (t) => t < 0.5 ? (1 - easeIn(1 - t * 2)) / 2 : (easeIn(t * 2 - 1) + 1) / 2
};
var powerEaseTypes = {
  in: (easeIn) => easeIn,
  out: (easeIn) => (t) => 1 - easeIn(1 - t),
  inOut: (easeIn) => (t) => {
    const eased = easeIn(t < 0.5 ? t * 2 : t * -2 + 2);
    return t < 0.5 ? eased / 2 : 1 - eased / 2;
  },
  outIn: (easeIn) => (t) => {
    const eased = easeIn(t < 0.5 ? 1 - t * 2 : t * 2 - 1);
    return t < 0.5 ? (1 - eased) / 2 : (eased + 1) / 2;
  }
};
var powers = {
  Quad: 2,
  Cubic: 3,
  Quart: 4,
  Quint: 5
};
var halfPI = PI / 2;
var doublePI = PI * 2;
var easeInFunctions = {
  /** @type {EasingFunction} */
  Sine: (t) => 1 - cos(t * halfPI),
  /** @type {EasingFunction} */
  Circ: (t) => 1 - sqrt(1 - t * t),
  Expo: easeInExpo,
  /** @type {EasingFunction} */
  Bounce: (t) => {
    let pow2, b = 4;
    while (t < ((pow2 = pow(2, --b)) - 1) / 11 && b) ;
    return 1 / pow(4, 3 - b) - 7.5625 * pow((pow2 * 3 - 2) / 22 - t, 2);
  },
  /** @type {BackEasing} */
  Back: (overshoot = 1.7) => (t) => (+overshoot + 1) * t * t * t - +overshoot * t * t,
  /** @type {ElasticEasing} */
  Elastic: (amplitude = 1, period = 0.3) => {
    const a = clamp(+amplitude, 1, 10);
    const p = clamp(+period, minValue, 2);
    const s = p / doublePI * asin(1 / a);
    const e = doublePI / p;
    return (t) => -a * easeInExpo(t) * sin((1 - t - s) * e);
  }
};
var eases = /* @__PURE__ */ (() => {
  const list = { linear: none, none };
  for (let type in easeTypes) {
    const powerEaseType = powerEaseTypes[type];
    list[type] = makeTweakable("Ease", type, (p = 1.68) => powerEaseType(easeInPower(+p)));
    for (let name in powers) {
      list[type + name] = powerEaseType(easeInPower(powers[name]));
    }
    for (let name in easeInFunctions) {
      const easeIn = easeInFunctions[name];
      const easeType = easeTypes[type];
      list[type + name] = /** @type {EasingFunctionWithParams|EasingFunction} */
      name === "Back" || name === "Elastic" ? makeTweakable("Ease", type + name, (a, b) => easeType(
        /** @type {EasingFunctionWithParams} */
        easeIn(a, b)
      )) : easeType(
        /** @type {EasingFunction} */
        easeIn
      );
    }
  }
  return (
    /** @type {EasesFunctions} */
    list
  );
})();
var easesLookups = /* @__PURE__ */ Object.create(null);
var parseEaseString = (string) => {
  if (easesLookups[string]) return easesLookups[string];
  const split = string.slice(0, -1).split("(");
  const hasParams = split.length > 1;
  const name = hasParams ? split[0] : string;
  const ease = Object.hasOwn(eases, name) && eases[name];
  const isFactory = easeTypes[name] || name.includes("Back") || name.includes("Elastic");
  if (!ease || hasParams && !isFactory) return none;
  return easesLookups[string] = isFactory ? ease(...hasParams ? split[1].split(",") : []) : ease;
};
var parseEase = (ease) => isFnc(ease) ? ease : isStr(ease) ? parseEaseString(
  /** @type {String} */
  ease
) : none;

// node_modules/animejs/dist/modules/animation/animation.js
/**
 * Anime.js - animation - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var inlineValueStore = /* @__PURE__ */ Object.create(null);
inlineValueStore.value = noOriginalValueSymbol;
var JSAnimationId = 0;
var getKeyframeDuration = (duration, index, length) => {
  const part = duration / length;
  return index < length - 1 ? part : duration - (length - 1) * fromMs(toMs(part));
};
var generateKeyframes = (keyframes, parameters) => {
  const properties = {};
  if (isArr(keyframes)) {
    const frames = (
      /** @type {DurationKeyframes} */
      keyframes
    );
    for (let i = 0, l = frames.length; i < l; i++) {
      const frame = frames[i];
      for (let name in frame) {
        if (isKey(name)) properties[name] = null;
      }
    }
    for (let propName in properties) {
      const propArray = frames.map((key) => {
        const newKey = {};
        for (let p in key) {
          const keyValue = (
            /** @type {TweenPropValue} */
            key[p]
          );
          if (isKey(p)) {
            if (p === propName) {
              newKey.to = keyValue;
            }
          } else {
            newKey[p] = keyValue;
          }
        }
        return newKey;
      });
      properties[propName] = /** @type {ArraySyntaxValue} */
      propArray;
    }
  } else {
    const totalDuration = (
      /** @type {Number} */
      setValue(parameters.duration, globals.defaults.duration)
    );
    const keys = Object.keys(keyframes).map((key) => {
      return { o: parseFloat(key) / 100, p: keyframes[key] };
    }).sort((a, b) => a.o - b.o);
    keys.forEach((key) => {
      const offset = key.o;
      const prop = key.p;
      for (let name in prop) {
        if (isKey(name)) {
          let propArray = (
            /** @type {Array} */
            properties[name]
          );
          if (!propArray) propArray = properties[name] = [];
          const duration = fromMs(toMs(offset * totalDuration));
          const length = propArray.length;
          const keyObj = { to: prop[name] };
          let durProgress = 0;
          for (let i = 0; i < length; i++) {
            durProgress += propArray[i].duration;
          }
          if (length === 1) {
            keyObj.from = propArray[0].to;
          }
          if (prop.ease) {
            keyObj.ease = prop.ease;
          }
          keyObj.duration = duration - durProgress;
          propArray.push(keyObj);
        }
      }
    });
    for (let name in properties) {
      const propArray = (
        /** @type {Array} */
        properties[name]
      );
      let prevEase;
      for (let i = 0, l = propArray.length; i < l; i++) {
        const prop = propArray[i];
        const currentEase = prop.ease;
        prop.ease = prevEase ? prevEase : void 0;
        prevEase = currentEase;
      }
      if (!propArray[0].duration) {
        propArray.shift();
      }
    }
  }
  return properties;
};
var initTweens = (animation, iterationDuration) => {
  const head = animation._head;
  let shared = !!(head && head._next && head._ease !== none);
  let simple = !!head;
  let previous = null;
  let tween = head;
  while (tween) {
    const duration = iterationDuration - tween._startTime;
    if (tween._changeDuration === tween._updateDuration && abs(duration - tween._updateDuration) <= minValue) tween._changeDuration = tween._updateDuration = duration;
    if (shared && (tween._ease !== head._ease || tween._startTime !== head._startTime || tween._updateDuration !== head._updateDuration)) shared = false;
    if (simple && (tween._valueType !== valueTypes.NUMBER || tween._tweenType !== tweenTypes.OBJECT || tween._composition === compositionTypes.blend || tween._isOverridden || previous && previous.target === tween.target && previous.property === tween.property)) simple = false;
    previous = tween;
    tween = tween._next;
  }
  animation._hasSharedProgress = shared;
  animation._hasSimpleTweens = simple;
};
var stretchAnimation = (animation, duration) => {
  const timeScale = stretchTimer(animation, duration);
  if (!isUnd(timeScale)) forEachChildren(animation, (tween) => {
    const startTime = roundTime(tween._startTime * timeScale);
    tween._updateDuration = roundTime((tween._startTime + tween._updateDuration) * timeScale) - startTime || minValue;
    tween._changeDuration = roundTime((tween._startTime + tween._changeDuration) * timeScale) - startTime || minValue;
    tween._currentTime *= timeScale;
    tween._startTime = startTime;
    tween._keyStart = roundTime(tween._keyStart * timeScale);
    tween._keyEnd = roundTime(tween._keyEnd * timeScale);
  });
  return timeScale;
};
var refreshTweens = (animation) => {
  forEachChildren(animation, (tween) => {
    const toFunc = tween._toFunc;
    const fromFunc = tween._fromFunc;
    const hasFromFunc = fromFunc && fromFunc !== noop && fromFunc !== toFunc;
    if (toFunc || hasFromFunc) {
      tween._currentTime = NaN;
      setFromValue(tween, hasFromFunc ? fromFunc() : getOriginalAnimatableValue(tween.target, tween.property, tween._tweenType));
      if (toFunc) {
        const computedToValue = toFunc();
        const toValue = isObj(computedToValue) && !isUnd(computedToValue.to) ? computedToValue.to : computedToValue;
        if (isArr(toValue)) {
          const { t, n: n2, u, o: o2, d: d2 } = decomposeRawValue(toValue[0]);
          let number = n2;
          if (u !== tween._unit && tween.target[isDomSymbol]) {
            number = convertValueUnit(
              /** @type {DOMTarget} */
              tween.target,
              n2,
              u,
              tween._unit,
              t,
              true
            );
          }
          tween._fromNumbers = cloneArray(d2);
          tween._fromNumber = o2 ? getRelativeValue(tween._fromNumber, number, o2) : number;
          decomposeRawValue(toValue[1]);
        } else {
          decomposeRawValue(toValue);
        }
        const { d, s, o, n } = decomposedOriginalValue;
        tween._toNumbers = cloneArray(d);
        tween._strings = cloneArray(s);
        tween._toNumber = o ? getRelativeValue(tween._fromNumber, n, o) : n;
        if (fromFunc === toFunc) {
          tween._fromNumber = tween._toNumber;
          tween._fromNumbers = cloneArray(tween._toNumbers);
        }
      }
    }
  });
  if (animation._duration === minValue && !(animation.parent && animation._currentTime < 0)) animation.reset(true).resume();
};
var JSAnimation = class extends Timer {
  /**
   * @param {TargetsParam} targets
   * @param {AnimationParams} parameters
   * @param {Timeline} [parent]
   * @param {Number} [parentPosition]
   * @param {Boolean} [fastSet=false]
   * @param {Number} [index=0]
   * @param {TargetsArray} [allTargets]
   */
  constructor(targets, parameters, parent, parentPosition, fastSet = false, index = 0, allTargets) {
    super(
      /** @type {TimerParams & AnimationParams} */
      parameters,
      parent,
      parentPosition
    );
    this._head;
    this._tail;
    this._hasSharedProgress = false;
    this._hasSimpleTweens = false;
    ++JSAnimationId;
    const parsedTargets = registerTargets(targets);
    const targetsLength = parsedTargets.length;
    const kfParams = (
      /** @type {AnimationParams} */
      parameters.keyframes
    );
    const params = (
      /** @type {AnimationParams} */
      kfParams ? mergeObjects(generateKeyframes(
        /** @type {DurationKeyframes} */
        kfParams,
        parameters
      ), parameters) : parameters
    );
    const {
      id,
      delay,
      duration,
      ease,
      playbackEase,
      modifier,
      composition,
      onRender
    } = params;
    const animDefaults = parent ? parent.defaults : globals.defaults;
    const animEase = setValue(ease, animDefaults.ease);
    const animPlaybackEase = setValue(playbackEase, animDefaults.playbackEase);
    const parsedAnimPlaybackEase = animPlaybackEase ? parseEase(animPlaybackEase) : null;
    this._ease = parsedAnimPlaybackEase;
    const hasSpring = !isUnd(
      /** @type {Spring} */
      animEase.ease
    );
    const tEasing = hasSpring ? (
      /** @type {Spring} */
      animEase.ease
    ) : setValue(ease, parsedAnimPlaybackEase ? "linear" : animDefaults.ease);
    const tDuration = hasSpring ? (
      /** @type {Spring} */
      animEase.settlingDuration
    ) : setValue(duration, animDefaults.duration);
    const tDelay = setValue(delay, animDefaults.delay);
    const tModifier = modifier || animDefaults.modifier;
    const tComposition = isUnd(composition) && targetsLength >= K ? compositionTypes.none : !isUnd(composition) ? composition : animDefaults.composition;
    if (hasSpring) animEase.parent = this;
    const animationMuted = this.muted;
    let iterationDuration = NaN;
    let iterationDelay = NaN;
    let shouldTriggerRender = 0;
    const tl = allTargets || parsedTargets;
    for (let targetIndex = 0; targetIndex < targetsLength; targetIndex++) {
      const target = parsedTargets[targetIndex];
      const ti = index || targetIndex;
      for (let p in params) {
        if (isKey(p)) {
          const tweenType = getTweenType(target, p);
          const adapterProp = resolveAdapterEntry(target, p);
          const propName = sanitizePropertyName(p, target, tweenType);
          const propValue = (
            /** @type {TweenPropValue} */
            params[p]
          );
          const isPropValueArray = isArr(propValue);
          let keyframes = null;
          let firstFromValue;
          let firstToValue;
          let hasFirstFrameValues = false;
          const isSetValue = fastSet && !isPropValueArray && !isObj(propValue);
          if (isSetValue) {
            firstFromValue = firstToValue = propValue;
            hasFirstFrameValues = true;
          }
          if (isPropValueArray) {
            const arrayLength = (
              /** @type {Array} */
              propValue.length
            );
            const isNotObjectValue = !isObj(propValue[0]);
            if (arrayLength > 2 && isNotObjectValue) {
              keyframes = [];
              propValue.forEach((v, i) => {
                if (!i) {
                  firstFromValue = v;
                } else if (i === 1) {
                  firstToValue = v;
                  hasFirstFrameValues = true;
                  keyframes.push(v);
                } else {
                  keyframes.push(v);
                }
              });
            } else if (arrayLength !== 2 || !isNotObjectValue) {
              keyframes = /** @type {Array.<TweenPropValue>} */
              propValue;
            }
          }
          let prevTween = null;
          let prevKeyTween = null;
          let lastTweenChangeEndTime = 0;
          let tweenIndex = 0;
          let firstTween = null;
          for (let l = keyframes ? keyframes.length : 1; tweenIndex < l; tweenIndex++) {
            const keyframe = keyframes ? keyframes[tweenIndex] : propValue;
            const isFirstFrameValues = !tweenIndex && hasFirstFrameValues;
            let key = !isFirstFrameValues && isObj(keyframe) ? (
              /** @type {TweenParamsOptions & TweenValues} */
              keyframe
            ) : null;
            const computedComposition = getFunctionValue(setValue(key?.composition, tComposition), target, ti, tl, null);
            let tweenComposition = isNum(computedComposition) ? computedComposition : compositionNames[computedComposition];
            const tweenMuted = animationMuted || !!key?.muted;
            if (tweenMuted) tweenComposition = compositionTypes.none;
            const tailTween = tweenComposition !== compositionTypes.none ? getReplaceLookups(target)[propName] : null;
            const prevSiblingTween = parent && tailTween && tailTween.parent.parent === parent ? tailTween : prevTween;
            const isSampled = prevSiblingTween && prevSiblingTween.parent !== this;
            let sampledTime = isSampled ? parent.sampleAtCut(prevSiblingTween, this, lastTweenChangeEndTime) : NaN;
            let tweenDelay = toMs(getFunctionValue(setValue(key?.delay, !tweenIndex ? tDelay : 0), target, ti, tl, prevSiblingTween));
            if (isSampled) sampledTime = parent.sampleAtCut(prevSiblingTween, this, lastTweenChangeEndTime + tweenDelay, sampledTime);
            const rawToValue = isFirstFrameValues ? firstToValue : key ? key.to : keyframe;
            let toFunc = isFirstFrameValues ? null : getValueResolver(rawToValue, target, ti, tl, prevSiblingTween);
            let computedToValue = toFunc ? toFunc() : rawToValue;
            let tweenToValue;
            if (!isFirstFrameValues && isObj(computedToValue) && !isUnd(computedToValue.to)) {
              tweenDelay = isUnd(computedToValue.delay) && isUnd(key?.delay) ? tweenDelay : toMs(getFunctionValue(setValue(computedToValue.delay, !tweenIndex ? tDelay : 0), target, ti, tl, prevSiblingTween));
              if (isSampled && parent.sampleAtCut(prevSiblingTween, this, lastTweenChangeEndTime + tweenDelay, sampledTime) !== sampledTime && toFunc) computedToValue = toFunc();
              key = computedToValue;
              tweenToValue = computedToValue.to;
            } else {
              tweenToValue = computedToValue;
            }
            const rawFromValue = key?.from;
            let fromFunc = getValueResolver(rawFromValue, target, ti, tl, prevSiblingTween);
            const tweenFromValue = fromFunc ? fromFunc() : rawFromValue;
            const easeToParse = key?.ease || tEasing;
            const easeFunctionResult = getFunctionValue(easeToParse, target, ti, tl, prevSiblingTween);
            const keyEasing = isFnc(easeFunctionResult) || isStr(easeFunctionResult) ? easeFunctionResult : easeToParse;
            const hasSpring2 = !isUnd(keyEasing) && !isUnd(
              /** @type {Spring} */
              keyEasing.ease
            );
            const tweenEasing = hasSpring2 ? (
              /** @type {Spring} */
              keyEasing.ease
            ) : keyEasing;
            const tweenDuration = hasSpring2 ? (
              /** @type {Spring} */
              keyEasing._settlingDuration
            ) : toMs(getFunctionValue(setValue(key?.duration, l > 1 ? getKeyframeDuration(getFunctionValue(tDuration, target, ti, tl, prevSiblingTween), tweenIndex, l) : tDuration), target, ti, tl, prevSiblingTween));
            const tweenModifier = key?.modifier || tModifier;
            const hasFromValue = !isUnd(tweenFromValue);
            const hasToValue = isFirstFrameValues || !isUnd(tweenToValue);
            const isFromToArray = isArr(tweenToValue);
            const isFromToValue = isFirstFrameValues || isFromToArray || hasFromValue && hasToValue;
            const tweenStartTime = tweenIndex ? lastTweenChangeEndTime + tweenDelay : tweenDelay;
            if (!shouldTriggerRender && !tweenMuted && (hasFromValue || isFromToArray || isFirstFrameValues)) shouldTriggerRender = 1;
            let prevSibling = prevTween;
            if (!prevTween && tweenComposition !== compositionTypes.none) prevSibling = getPreviousSibling(target, propName, this, tweenStartTime);
            let fromType, toType;
            let fromNumber, toNumber;
            let fromUnit, toUnit, fromOperator, toOperator;
            let fromNumbers, toNumbers;
            let fromStrings, toStrings;
            let inlineValue = noOriginalValueSymbol;
            if (isFromToValue) {
              const fromValue = isFirstFrameValues ? firstFromValue : isFromToArray ? tweenToValue[0] : tweenFromValue;
              const fromValueFunc = isFirstFrameValues || isFromToArray ? getValueResolver(fromValue, target, ti, tl, prevSiblingTween) : null;
              if (fromValueFunc) fromFunc = fromValueFunc;
              const resolvedFromValue = fromValueFunc ? fromValueFunc() : fromValue;
              ({ t: fromType, n: fromNumber, u: fromUnit, o: fromOperator, d: fromNumbers, s: fromStrings } = decomposeRawValue(resolvedFromValue));
              const toValue = isFirstFrameValues ? firstToValue : isFromToArray ? tweenToValue[1] : tweenToValue;
              const toValueFunc = isSetValue ? fromValueFunc : isFirstFrameValues || isFromToArray ? getValueResolver(toValue, target, ti, tl, prevSiblingTween) : null;
              if (toValueFunc) toFunc = toValueFunc;
              ({ t: toType, n: toNumber, u: toUnit, o: toOperator, d: toNumbers, s: toStrings } = decomposeRawValue(isSetValue ? resolvedFromValue : toValueFunc ? toValueFunc() : toValue));
              const originalValue = prevTween ? void 0 : getOriginalAnimatableValue(target, propName, tweenType, inlineValueStore);
              if (!prevTween) {
                inlineValue = inlineValueStore.value;
              }
              if (fromType === valueTypes.NUMBER) {
                if (!prevSibling) decomposeRawValue(originalValue);
                if ((prevSibling ? prevSibling._valueType : decomposedOriginalValue.t) === valueTypes.UNIT) {
                  fromType = valueTypes.UNIT;
                  fromUnit = prevSibling ? prevSibling._unit : decomposedOriginalValue.u;
                }
              }
            } else {
              if (hasToValue) {
                decomposeRawValue(tweenToValue);
              } else if (prevTween) {
                decomposeTweenValue(prevTween);
              } else {
                const useSibling = parent && prevSibling && prevSibling.parent.parent === parent;
                const originalValue = useSibling ? prevSibling._value : getOriginalAnimatableValue(target, propName, tweenType, inlineValueStore);
                if (!useSibling) {
                  inlineValue = inlineValueStore.value;
                }
                decomposeRawValue(originalValue);
              }
              ({ t: toType, n: toNumber, u: toUnit, o: toOperator, d: toNumbers, s: toStrings } = decomposedOriginalValue);
              if (hasFromValue) {
                decomposeRawValue(tweenFromValue);
              } else if (prevTween) {
                decomposeTweenValue(prevTween);
              } else {
                const useSibling = parent && prevSibling && prevSibling.parent.parent === parent;
                const originalValue = useSibling ? prevSibling._value : getOriginalAnimatableValue(target, propName, tweenType, inlineValueStore);
                if (!useSibling) {
                  inlineValue = inlineValueStore.value;
                }
                decomposeRawValue(originalValue);
              }
              ({ t: fromType, n: fromNumber, u: fromUnit, o: fromOperator, d: fromNumbers, s: fromStrings } = decomposedOriginalValue);
            }
            if (fromOperator) {
              let originalNumber;
              if (!prevSibling) {
                const originalValue = getOriginalAnimatableValue(target, propName, tweenType, inlineValueStore);
                inlineValue = inlineValueStore.value;
                originalNumber = decomposeRawValue(originalValue).n;
              } else {
                originalNumber = prevSibling._toNumber;
              }
              fromNumber = getRelativeValue(originalNumber, fromNumber, fromOperator);
            }
            if (toOperator) {
              toNumber = isSetValue ? fromNumber : getRelativeValue(fromNumber, toNumber, toOperator);
            }
            if (fromType !== toType) {
              if (fromType === valueTypes.COMPLEX || toType === valueTypes.COMPLEX) {
                if (fromType === valueTypes.COMPLEX) {
                  toStrings = cloneArray(fromStrings);
                  toNumbers = fromNumbers.map(() => toNumber);
                } else {
                  fromStrings = cloneArray(toStrings);
                  fromNumbers = toNumbers.map(() => fromNumber);
                }
                fromType = toType = valueTypes.COMPLEX;
              } else if (fromType === valueTypes.UNIT || toType === valueTypes.UNIT) {
                if (fromType === valueTypes.UNIT) toUnit = fromUnit;
                else fromUnit = toUnit;
                fromType = toType = valueTypes.UNIT;
              } else {
                if (fromType === valueTypes.COLOR) toNumbers = [0, 0, 0, 1];
                else fromNumbers = [0, 0, 0, 1];
                fromType = toType = valueTypes.COLOR;
              }
            }
            if (fromUnit !== toUnit) {
              if (toUnit) {
                fromNumber = convertValueUnit(
                  /** @type {DOMTarget} */
                  target,
                  fromNumber,
                  fromUnit,
                  toUnit,
                  fromType
                );
                fromUnit = toUnit;
              } else {
                toNumber = convertValueUnit(
                  /** @type {DOMTarget} */
                  target,
                  toNumber,
                  toUnit,
                  fromUnit,
                  toType
                );
                toUnit = fromUnit;
              }
            }
            if (toNumbers && fromNumbers && toNumbers.length !== fromNumbers.length) {
              if (fromNumbers.length > toNumbers.length) {
                toNumbers = fromNumbers.map((_, i) => isUnd(toNumbers[i]) ? 0 : toNumbers[i]);
                toStrings = cloneArray(fromStrings);
              } else {
                fromNumbers = toNumbers.map((_, i) => isUnd(fromNumbers[i]) ? 0 : fromNumbers[i]);
                fromStrings = cloneArray(toStrings);
              }
            }
            const tweenUpdateDuration = tweenDuration || minValue;
            const tweenSetter = adapterProp ? adapterProp.set : null;
            lastTweenChangeEndTime = round(tweenStartTime + tweenUpdateDuration, 7);
            const tween = {
              parent: this,
              property: propName,
              target,
              _value: null,
              _toFunc: toFunc,
              // Store noop in _fromFunc for a literal start value so no tween needs a _hasFromValue field.
              _fromFunc: fromFunc || (hasFromValue || isFromToArray || isFirstFrameValues ? noop : null),
              _ease: parseEase(tweenEasing),
              _fromNumbers: fromNumbers ? cloneArray(fromNumbers) : emptyArray,
              _toNumbers: toNumbers ? cloneArray(toNumbers) : emptyArray,
              _strings: toStrings ? cloneArray(toStrings) : emptyArray,
              _fromNumber: fromNumber,
              _toNumber: toNumber,
              _numbers: fromNumbers ? cloneArray(fromNumbers) : emptyArray,
              // For additive tween and animatables
              _number: fromNumber,
              // For additive tween and animatables
              _unit: toUnit,
              _modifier: tweenModifier,
              _currentTime: 0,
              _startTime: tweenStartTime,
              _updateDuration: tweenUpdateDuration,
              _changeDuration: tweenUpdateDuration,
              // NOTE: Investigate bit packing to stores ENUM / BOOL
              _tweenType: tweenType,
              _setter: tweenSetter,
              _valueType: toType,
              // Encode muting in fields the render gate reads, so render needs no mute check.
              _composition: tweenMuted ? compositionTypes.muted : tweenComposition,
              _isOverridden: tweenMuted ? overrideTypes.PERMANENT : overrideTypes.NONE,
              _keyStart: prevKeyTween && tweenComposition !== compositionTypes.blend ? tweenStartTime : -Infinity,
              _keyEnd: Infinity,
              _prevSibling: null,
              // The previous owner of the property in a timeline, or the blend tween added before this one
              _inlineValue: inlineValue,
              _prev: null,
              _next: null
            };
            if (tweenComposition !== compositionTypes.none) {
              composeTween(tween);
            }
            if (!tweenMuted) {
              const vt = tween._valueType;
              if (vt === valueTypes.COMPLEX) {
                tween._value = composeComplexValue(tween, 1, -1);
              } else if (vt === valueTypes.UNIT) {
                tween._value = `${tweenModifier(tween._toNumber)}${tween._unit}`;
              } else if (vt === valueTypes.COLOR) {
                tween._value = `rgba(${round(tweenModifier(toNumbers[0]), 0)},${round(tweenModifier(toNumbers[1]), 0)},${round(tweenModifier(toNumbers[2]), 0)},${tweenModifier(toNumbers[3])})`;
              } else {
                tween._value = tweenModifier(tween._toNumber);
              }
            }
            if (!firstTween) firstTween = tween;
            if (!tweenMuted) {
              prevTween = tween;
              if (tweenComposition !== compositionTypes.blend) {
                if (prevKeyTween) prevKeyTween._keyEnd = tweenStartTime;
                prevKeyTween = tween;
              }
            }
            addChild(this, tween);
          }
          if (firstTween && (isNaN(iterationDelay) || firstTween._startTime < iterationDelay)) {
            iterationDelay = firstTween._startTime;
          }
          if (isNaN(iterationDuration) || lastTweenChangeEndTime > iterationDuration) {
            iterationDuration = lastTweenChangeEndTime;
          }
        }
      }
    }
    if (!targetsLength) {
      console.warn(`No target found. Make sure the element you're trying to animate is accessible before creating your animation.`);
    }
    if (iterationDelay) {
      forEachChildren(this, (tween) => {
        tween._startTime -= iterationDelay;
        tween._keyStart -= iterationDelay;
        tween._keyEnd -= iterationDelay;
      });
      iterationDuration = round(iterationDuration - iterationDelay, 7);
    }
    if (!iterationDuration) {
      iterationDuration = minValue;
      this.iterationCount = 0;
    }
    this.targets = parsedTargets;
    this.id = !isUnd(id) ? id : JSAnimationId;
    this._duration = iterationDuration === minValue ? minValue : getTotalDuration(iterationDuration, this._loopDelay, this.iterationCount);
    this.onRender = animationMuted ? noop : onRender || animDefaults.onRender;
    initTweens(this, iterationDuration);
    this._delay = iterationDelay || 0;
    this._iterationDuration = iterationDuration;
    if (!this._autoplay && shouldTriggerRender) this.onRender(this);
  }
  /**
   * @return {this}
   */
  refresh() {
    refreshTweens(this);
    if (this.parent) this.parent.refreshTakeovers();
    return this;
  }
  /**
   * @param  {Number} newDuration
   * @return {this}
   */
  stretch(newDuration) {
    if (!isUnd(stretchAnimation(this, normalizeTime(toMs(newDuration)))) && this.parent) this.parent.updateDurationAndTakeovers();
    return this;
  }
  /**
   * Cancel the animation and revert all the values affected by this animation to their original state
   * @param {Boolean} [render] Pass false to restore the values without rendering the animation at 0
   * @return {this}
   */
  revert(render2 = true) {
    super.revert(render2);
    return revertValues(this);
  }
};

// node_modules/animejs/dist/modules/timeline/position.js
/**
 * Anime.js - timeline - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var updateTimelineDuration = (timeline2, duration) => {
  if (isUnd(duration)) {
    duration = 0;
    for (let child = (
      /** @type {Renderable} */
      timeline2._head
    ); child; child = child._next) {
      const end = child._offset + child._delay + child._duration;
      if (end > duration) duration = end;
    }
  }
  timeline2._iterationDuration = duration = roundTime(duration);
  timeline2._duration = getTotalDuration(duration, timeline2._loopDelay, timeline2.iterationCount);
  if (timeline2.parent) updateTimelineDuration(timeline2.parent);
};
var getPrevChildOffset = (timeline2, timePosition) => {
  if (stringStartsWith(timePosition, "<")) {
    const prevAnimation = (
      /** @type {Tickable} */
      timeline2._tail
    );
    return prevAnimation ? round(prevAnimation._offset + prevAnimation._delay + (timePosition[1] === "<" ? 0 : prevAnimation._duration), 7) : 0;
  }
};
var parseTimelinePosition = (timeline2, timePosition) => {
  let tlDuration = timeline2._iterationDuration;
  if (tlDuration === minValue) tlDuration = 0;
  if (isUnd(timePosition)) return tlDuration;
  if (isNum(+timePosition)) return toMs(+timePosition);
  const timePosStr = (
    /** @type {String} */
    timePosition
  );
  const prevOffset = getPrevChildOffset(timeline2, timePosStr);
  const matchedRelativeOperator = relativeValuesExecRgx.exec(timePosStr);
  const split = matchedRelativeOperator ? timePosStr.split(matchedRelativeOperator[0]) : [timePosStr];
  const label = split[0] ? timeline2.labels[split[0]] : void 0;
  const offset = !isUnd(prevOffset) ? prevOffset : isUnd(label) ? tlDuration : toMs(label);
  if (!matchedRelativeOperator) return offset;
  const operator = matchedRelativeOperator[0][0];
  return round(getRelativeValue(offset, operator === "*" ? +split[1] : toMs(+split[1]), operator), 7);
};

// node_modules/animejs/dist/modules/timeline/composition.js
/**
 * Anime.js - timeline - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var setPropertyOwner = (tween, isOverridden) => {
  for (let keyframe = tween; keyframe && keyframe.target === tween.target && keyframe.property === tween.property; keyframe = keyframe._next) {
    keyframe._isOverridden = isOverridden;
    keyframe._currentTime = NaN;
  }
};
var updateTimelineTakeovers = (timeline2, time) => {
  const takeovers = timeline2._takeovers;
  let index = timeline2._takeoverIndex;
  while (index < takeovers.length && takeovers[index].time <= time) {
    const tween = takeovers[index++].tween;
    setPropertyOwner(tween._prevSibling, overrideTypes.TIMELINE);
    setPropertyOwner(tween, overrideTypes.NONE);
    timeline2._changedOwners.push(tween);
  }
  while (index && takeovers[index - 1].time > time) {
    const tween = takeovers[--index].tween;
    setPropertyOwner(tween, overrideTypes.TIMELINE);
    setPropertyOwner(tween._prevSibling, overrideTypes.NONE);
    timeline2._changedOwners.push(tween._prevSibling);
  }
  timeline2._takeoverIndex = index;
};
var getCutTime = (animation, tweenStartTime) => animation._offset + (animation._reverse || animation._ease ? Math.min(tweenStartTime, 0) : tweenStartTime) / animation._speed;
var sampleTween = (tween, time, isSampled) => {
  const animation = tween.parent;
  const duration = animation._duration;
  const iterationDuration = animation._iterationDuration;
  const period = iterationDuration + animation._loopDelay;
  const localTime = (time - animation._offset) * animation._speed - animation._delay;
  const animationTime = duration <= minValue && localTime > 0 ? duration : clamp(localTime, 0, duration);
  const isCompleted = animationTime === duration;
  const iterationProgress = (animationTime + animation._reversed * animation._loopDelay) / period;
  const iteration = Math.min(~~(iterationProgress + abs(iterationProgress) * 1e-15), animation.iterationCount - 1);
  const elapsedTime = isCompleted ? duration : animationTime - iteration * period;
  let iterationTime = animation._reversed ^ (animation._alternate && iteration % 2) ? iterationDuration - elapsedTime : elapsedTime;
  if (animation._ease && iterationTime > 0 && iterationTime < iterationDuration) iterationTime = iterationDuration * animation._ease(iterationTime / iterationDuration) || 0;
  let keyframe = getFirstKeyframe(tween);
  while (keyframe._keyEnd <= iterationTime && keyframe._next && keyframe._next.target === keyframe.target && keyframe._next.property === keyframe.property) keyframe = keyframe._next;
  if (!isSampled) tween._value = composeTweenValue(keyframe, keyframe._ease(clamp(iterationTime - keyframe._startTime, 0, keyframe._changeDuration) / keyframe._updateDuration));
  return keyframe;
};
var removeTimelineTakeover = (tween) => {
  const timeline2 = (
    /** @type {Timeline} */
    tween.parent.parent
  );
  const takeovers = timeline2._takeovers;
  for (let i = takeovers.length; i--; ) {
    const takeover = takeovers[i];
    if (takeover.tween === tween) {
      takeovers.splice(i, 1);
      if (i < timeline2._takeoverIndex) timeline2._takeoverIndex--;
    } else if (takeover.tween._prevSibling === tween) {
      takeover.tween._prevSibling = tween._prevSibling;
    }
  }
};
var getPreviousTimelineSibling = (sibling, cutTime) => {
  const tail = sibling;
  while (sibling) {
    const firstKeyframe = getFirstKeyframe(sibling);
    const siblingAnimation = firstKeyframe.parent;
    const siblingStartTime = siblingAnimation._offset + (siblingAnimation._delay + firstKeyframe._startTime) / siblingAnimation._speed;
    if (round(cutTime - siblingStartTime, 7) >= (firstKeyframe._fromFunc ? 0 : minValue)) break;
    sibling = firstKeyframe._prevSibling;
    overrideTween(firstKeyframe);
  }
  return sibling && sampleTween(sibling, cutTime, sibling === tail);
};
var addTimelineTakeover = (tween, prevSibling, tweenStartTime) => {
  const animation = tween.parent;
  const timeline2 = (
    /** @type {Timeline} */
    animation.parent
  );
  const takeovers = timeline2._takeovers;
  const takeoverTime = round(tween._fromFunc ? animation._offset + tweenStartTime / animation._speed : getCutTime(animation, tweenStartTime), 7);
  let index = takeovers.length;
  while (index && takeovers[index - 1].time > takeoverTime) index--;
  updateTimelineTakeovers(timeline2, -Infinity);
  takeovers.splice(index, 0, { time: takeoverTime, tween });
  tween._prevSibling = getFirstKeyframe(prevSibling);
  tween._isOverridden = overrideTypes.TIMELINE;
  animation._hasSimpleTweens = prevSibling.parent._hasSimpleTweens = false;
};
var renderChangedOwners = (timeline2, muteCallbacks) => {
  const changedOwners = timeline2._changedOwners;
  let hasRendered = 0;
  while (changedOwners.length) {
    const owner = changedOwners.pop();
    const ownerAnimation = owner.parent;
    if (isNaN(owner._currentTime) && !owner._isOverridden) {
      hasRendered += render(ownerAnimation, ownerAnimation._currentTime, muteCallbacks, 0, tickModes.FORCE);
    }
  }
  return hasRendered;
};
var recomposeTimelineTween = (tween) => {
  if (tween._composition === compositionTypes.replace && !tween._isOverridden) {
    const animation = tween.parent;
    const tweenStartTime = animation._delay + tween._startTime;
    const prevSibling = getFirstKeyframe(tween) === tween ? getPreviousSibling(tween.target, tween.property, animation, tweenStartTime) : null;
    composeTween(tween, tweenStartTime);
    if (prevSibling && tween._prevSibling && !tween._fromFunc) setFromValue(tween, sampleTween(prevSibling, getCutTime(animation, tweenStartTime))._value);
  }
};
var releaseTimelineTween = (tween) => {
  if (tween._composition === compositionTypes.replace) {
    const lookups = getReplaceLookups(tween.target);
    const sibling = lookups[tween.property];
    if (sibling && sibling.parent.parent === tween.parent.parent) lookups[tween.property] = null;
    tween._isOverridden = sibling && sibling.parent.parent !== tween.parent.parent && !tween.parent.parent._cancelled ? overrideTypes.PERMANENT : overrideTypes.NONE;
    tween._changeDuration = tween._updateDuration;
    tween._prevSibling = null;
    tween._currentTime = NaN;
  }
};
var rebuildTimelineTakeovers = (timeline2) => {
  timeline2._takeovers.length = timeline2._takeoverIndex = 0;
  forEachChildren(timeline2, (child) => forEachChildren(child, releaseTimelineTween));
  forEachChildren(timeline2, (child) => forEachChildren(child, recomposeTimelineTween));
};

// node_modules/animejs/dist/modules/timeline/timeline.js
/**
 * Anime.js - timeline - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */
var renderFromValue = (child) => {
  for (let tween = (
    /** @type {JSAnimation} */
    child._head
  ); tween; tween = tween._next) {
    if (tween._fromFunc && !tween._isOverridden && tween._keyStart === -Infinity) {
      render(child, 0, 1, 0, tickModes.FORCE);
      break;
    }
  }
};
var seekTimerTarget = (timer, time, _, muteCallbacks) => {
  timer.seek(time, muteCallbacks);
};
function addTlChild(childParams, tl, timePosition, targets, index, allTargets) {
  const isSetter = isNum(childParams.duration) && toMs(
    /** @type {Number} */
    childParams.duration
  ) <= minValue;
  const adjustedPosition = isSetter ? Math.max(timePosition, 0) - minValue : timePosition;
  const tlChild = targets ? new JSAnimation(
    targets,
    /** @type {AnimationParams} */
    childParams,
    tl,
    adjustedPosition,
    false,
    index,
    allTargets
  ) : new Timer(
    /** @type {TimerParams} */
    childParams,
    tl,
    adjustedPosition
  );
  if ("currentTime" in childParams || "keyframes" in childParams) forEachChildren(tlChild, (tween) => {
    if (tween.property === "currentTime" && tween.target instanceof Timer) tween._setter = seekTimerTarget;
  });
  if (tlChild._iterationDuration <= minValue) tlChild._iterationDuration = 0;
  if (tl.composition) tlChild.init(true);
  tlChild._currentTime = min(tlChild._currentTime, 0);
  renderFromValue(tlChild);
  resetTimerProperties(tlChild, false, !!tl._reversed);
  addChild(tl, tlChild);
  updateTimelineDuration(tl, Math.max(tl._iterationDuration, tlChild._offset + tlChild._delay + tlChild._duration));
  return tlChild;
}
function initAfterAdd(tl, firstAdded) {
  if (tl.composition && (tl.began || tl._head === firstAdded)) tl.init(true);
}
function addTlAnimation(tl, targets, childParams, position, added) {
  const staggeredPosition = isFnc(position) ? position : null;
  if (staggeredPosition) {
    const parsedTargetsArray = parseTargets(targets);
    const tlDuration = tl._duration;
    const tlIterationDuration = tl._iterationDuration;
    const id = childParams.id;
    let i = 0;
    let firstAdded = null;
    parsedTargetsArray.forEach((target) => {
      const staggeredChildParams = { ...childParams };
      tl._duration = tlDuration;
      tl._iterationDuration = tlIterationDuration;
      if (!isUnd(id)) staggeredChildParams.id = id + "-" + i;
      const staggeredTimePosition = parseTimelinePosition(tl, staggeredPosition(target, i, parsedTargetsArray, null, tl));
      const child = addTlChild(
        staggeredChildParams,
        tl,
        staggeredTimePosition,
        target,
        i,
        parsedTargetsArray
      );
      if (added) added.push(child);
      if (!i) firstAdded = child;
      i++;
    });
    updateTimelineDuration(tl);
    return firstAdded;
  } else {
    const resolvedPosition = position && /** @type {TweakRegister} */
    position.type ? (
      /** @type {TweakRegister} */
      position.defaultValue
    ) : position;
    const child = addTlChild(
      childParams,
      tl,
      parseTimelinePosition(tl, resolvedPosition),
      targets
    );
    if (added) added.push(child);
    return child;
  }
}
function syncChild(tl, child, position, muted, id, added) {
  if (isUnd(child) || child && isUnd(child.pause)) return;
  muted = tl.muted || setValue(muted, tl.defaults.muted);
  if (!muted) child.pause();
  const effect = (
    /** @type {globalThis.Animation} */
    child.effect
  );
  const time = effect ? +effect.getTiming().duration : (
    /** @type {Tickable} */
    child.duration
  );
  if (!muted && !isUnd(
    /** @type {WAAPIAnimation} */
    child.persist
  )) child.persist = true;
  tl._hasChildren = true;
  initAfterAdd(tl, addTlAnimation(tl, child, { id, muted, currentTime: [0, time], duration: effect ? fromMs(time) : time, delay: 0, ease: "linear", playbackEase: "linear" }, position, added));
}
function addTlTimer(tl, parameters, position) {
  tl._hasChildren = true;
  const child = addTlChild(parameters, tl, parseTimelinePosition(tl, position));
  initAfterAdd(tl, child);
  return child;
}
var clearBegan = (child) => {
  child.began = false;
};
var TLId = 0;
var Timeline = class extends Timer {
  /**
   * @param {TimelineParams} [parameters]
   */
  constructor(parameters = {}) {
    super(
      /** @type {TimerParams&TimelineParams} */
      parameters,
      null,
      0
    );
    this._head;
    this._tail;
    ++TLId;
    this.id = !isUnd(parameters.id) ? parameters.id : TLId;
    this._duration = 0;
    this.labels = /* @__PURE__ */ Object.create(null);
    const defaultsParams = parameters.defaults;
    const globalDefaults = globals.defaults;
    this.defaults = defaultsParams ? mergeObjects(defaultsParams, globalDefaults) : globalDefaults;
    this.composition = setValue(parameters.composition, true);
    this.onRender = this.muted ? noop : parameters.onRender || globalDefaults.onRender;
    const tlPlaybackEase = setValue(parameters.playbackEase, globalDefaults.playbackEase);
    this._ease = tlPlaybackEase ? parseEase(tlPlaybackEase) : null;
    this._takeovers = [];
    this._takeoverIndex = 0;
    this._changedOwners = [];
    this._iterationDuration = 0;
  }
  /**
   * @overload
   * @param {TargetsParam} a1
   * @param {AnimationParams} a2
   * @param {TimelinePosition|StaggerFunction<Number|String>|TweakRegister} [a3]
   * @return {this}
   *
   * @overload
   * @param {TimerParams} a1
   * @param {TimelinePosition} [a2]
   * @return {this}
   *
   * @param {TargetsParam|TimerParams} a1
   * @param {TimelinePosition|AnimationParams} a2
   * @param {TimelinePosition|StaggerFunction<Number|String>|TweakRegister} [a3]
   */
  add(a1, a2, a3) {
    const isAnim = isObj(a2);
    const isTimer = isObj(a1);
    if (isAnim || isTimer) {
      this._hasChildren = true;
      if (isAnim) {
        const childParams = (
          /** @type {AnimationParams} */
          a2
        );
        const editorHook = globals.editor && globals.editor.addTimelineChild;
        if (editorHook && editorHook(
          this,
          /** @type {TargetsParam} */
          a1,
          childParams,
          a3,
          (targets, params, position) => {
            const added = [];
            initAfterAdd(this, addTlAnimation(this, targets, params, position, added));
            return added;
          }
        )) return this;
        initAfterAdd(this, addTlAnimation(
          this,
          /** @type {TargetsParam} */
          a1,
          childParams,
          a3
        ));
      } else {
        const editorHook = globals.editor && globals.editor.addTimelineTimer;
        const timerPosition = (
          /** @type {TimelinePosition} */
          a2
        );
        if (editorHook) editorHook(a1, timerPosition, this, (params, position = timerPosition) => [addTlTimer(this, params, position)]);
        else addTlTimer(
          this,
          /** @type {TimerParams} */
          a1,
          timerPosition
        );
      }
      return this;
    }
  }
  /**
   * Schedules a timer or animation on this timeline. Pass a target, an array of targets,
   * or an object with `target`, optional `id`, and optional `muted` properties.
   * @param {TimelineSyncTarget|Array<TimelineSyncTarget>|TimelineSyncParams} [synced]
   * @param {TimelinePosition|StaggerFunction<Number|String>} [position]
   * @return {this}
   */
  sync(synced, position) {
    const parameters = (
      /** @type {TimelineSyncParams} */
      isObj(synced) && Object.hasOwn(synced, "target") && !isFnc(
        /** @type {TimelineSyncTarget} */
        synced.pause
      ) ? synced : { target: synced }
    );
    const target = parameters.target;
    const multiple = isArr(target);
    if (isUnd(target) || !multiple && target && isUnd(target.pause)) return this;
    const build = (resolved, options = parameters) => {
      const added = [];
      if (multiple) {
        const children = (
          /** @type {Array<Tickable|WAAPIAnimation|globalThis.Animation>} */
          target
        );
        for (let i = 0, l = children.length; i < l; i++) {
          const child = (
            /** @type {Tickable} */
            children[i]
          );
          const childPosition = (
            /** @type {TimelinePosition} */
            isFnc(resolved) ? resolved(child, i, children, null, this) : resolved
          );
          syncChild(this, child, childPosition, options.muted, void 0, added);
        }
      } else {
        syncChild(
          this,
          /** @type {Tickable|WAAPIAnimation|globalThis.Animation} */
          target,
          resolved,
          options.muted,
          options.id,
          added
        );
      }
      return added;
    };
    const editor = globals.editor;
    const syncHook = editor && editor.addTimelineSync;
    if (syncHook) syncHook(target, parameters, position, this, build);
    else build(position);
    return this;
  }
  /**
   * @param  {TargetsParam} targets
   * @param  {AnimationParams} parameters
   * @param  {TimelinePosition|StaggerFunction<Number|String>|TweakRegister} [position]
   * @return {this}
   */
  set(targets, parameters, position) {
    if (isUnd(parameters)) return this;
    parameters.duration = 0;
    parameters.composition = compositionTypes.replace;
    return this.add(targets, parameters, position);
  }
  /**
   * Schedules a callback at a timeline position. Pass a callback directly or an object
   * with `callback`, optional `id`, and optional `muted` properties.
   * @param {Callback<this, void>|TimelineCallParams<this>} callback
   * @param {TimelinePosition} [position]
   * @return {this}
   */
  call(callback, position) {
    const parameters = (
      /** @type {TimelineCallParams<this>} */
      isObj(callback) ? callback : {}
    );
    const onComplete = isFnc(callback) ? callback : parameters.callback;
    if (!isFnc(onComplete)) return this;
    const build = (resolved, options = parameters) => [addTlTimer(this, {
      id: options.id,
      muted: options.muted,
      duration: 0,
      delay: 0,
      onComplete: () => onComplete(this)
    }, resolved)];
    const editor = globals.editor;
    if (editor && editor.addTimelineCall) editor.addTimelineCall(onComplete, parameters, position, this, build);
    else build(position);
    return this;
  }
  /**
   * Names a timeline position for use in later additions. Reusing a name updates its position.
   * @param {String} labelName
   * @param {TimelinePosition} [position]
   * @return {this}
   */
  label(labelName, position) {
    if (isUnd(labelName) || labelName && !isStr(labelName)) return this;
    const editor = globals.editor;
    if (editor && editor.addTimelineLabel) position = editor.addTimelineLabel(labelName, position, this);
    this.labels[labelName] = fromMs(parseTimelinePosition(this, position));
    return this;
  }
  /**
   * @param  {TargetsParam} targets
   * @param  {String} [propertyName]
   * @return {this}
   */
  remove(targets, propertyName) {
    removeTargetsFromRenderable(parseTargets(targets), this, propertyName);
    return this;
  }
  /**
   * @param  {Number} newDuration
   * @return {this}
   */
  stretch(newDuration) {
    const timeScale = newDuration > 0 && stretchTimer(this, normalizeTime(toMs(newDuration)));
    if (!timeScale) return this;
    const labels = this.labels;
    forEachChildren(this, (child) => {
      const end = roundTime((child._offset + child._delay + child._duration) * timeScale);
      stretchAnimation(child, child._iterationDuration ? child._duration * timeScale : minValue);
      child._offset = end - child._delay - child._duration;
    });
    for (let labelName in labels) labels[labelName] = fromMs(roundTime(labels[labelName] * globals.timeScale * timeScale));
    for (let i = 0, takeovers = this._takeovers, l = takeovers.length; i < l; i++) takeovers[i].time = roundTime(takeovers[i].time * timeScale);
    return this;
  }
  // The core reaches the timeline code through these methods so an import of animate alone leaves it out.
  /**
   * @internal
   * @param {Number} time
   * @param {Number} muteCallbacks
   * @param {Number} internalRender
   * @param {tickModes} tickMode
   * @param {Number} previousIteration The iteration of the timeline before its own render
   */
  renderChildren(time, muteCallbacks, internalRender, tickMode, previousIteration) {
    const tlIsRunningBackwards = this.backwards;
    const tlChildrenTime = internalRender ? time : this._iterationTime;
    let tlChildrenHasRendered = 0;
    if (!internalRender && this._currentIteration !== previousIteration) {
      const tlIterationDuration = this._iterationDuration;
      const isTurn = !!(this._alternate && this._currentIteration - previousIteration & 1);
      const wasRunningBackwards = this.backwards = isTurn !== tlIsRunningBackwards;
      forEachChildren(this, (child2) => {
        const isSetter = child2._duration <= minValue;
        const childEndTime = child2._offset + child2._delay + child2._duration;
        if (child2.completed === wasRunningBackwards && (isSetter || !wasRunningBackwards)) {
          render(child2, wasRunningBackwards ? -maxValue : maxValue, muteCallbacks, 0, tickModes.FORCE);
        }
        const isOnTurnEdge = isTurn && isSetter && (wasRunningBackwards ? childEndTime <= 0 : childEndTime >= tlIterationDuration);
        child2.began = child2.completed = isOnTurnEdge ? !tlIsRunningBackwards : tlIsRunningBackwards;
      }, wasRunningBackwards);
      this.backwards = tlIsRunningBackwards;
      if (!muteCallbacks) this.onLoop(this);
    }
    if (!internalRender && this._takeovers.length) updateTimelineTakeovers(this, tlChildrenTime);
    const tlTakeoverIndex = this._takeoverIndex;
    let child = (
      /** @type {JSAnimation} */
      tlIsRunningBackwards ? this._tail : this._head
    );
    while (child) {
      const next = (
        /** @type {JSAnimation} */
        tlIsRunningBackwards ? child._prev : child._next
      );
      const childLocalTime = (tlChildrenTime - child._offset) * child._speed - child._delay;
      const childTime = childLocalTime > 0 && abs(childLocalTime - child._duration) < timeTolerance ? child._duration : abs(childLocalTime) < timeTolerance ? 0 : childLocalTime;
      const childTickMode = child._fps < this._fps && tickMode !== tickModes.FORCE && engine._ticking ? child.requestTick(engine._currentTime, engine._deltaTime) : tickMode;
      if (this._takeoverIndex !== tlTakeoverIndex) updateTimelineTakeovers(this, tlChildrenTime);
      tlChildrenHasRendered += render(child, childTime, muteCallbacks, internalRender, childTickMode);
      child = next;
    }
    tlChildrenHasRendered += renderChangedOwners(this, muteCallbacks);
    if (!muteCallbacks && tlChildrenHasRendered) this.onRender(this);
    if (time <= 0) {
      this.began = false;
      forEachChildren(this, clearBegan);
    }
    if (this._currentTime >= this._duration) {
      this.paused = true;
      if (!this.completed) {
        this.completed = true;
        if (!muteCallbacks) {
          this.onComplete(this);
          this._resolve(this);
        }
      }
    }
  }
  /**
   * @internal
   * @param {Number} time
   */
  updateTakeovers(time) {
    updateTimelineTakeovers(this, time);
  }
  /**
   * @internal
   * @param  {Tween} sibling
   * @param  {JSAnimation} animation
   * @param  {Number} tweenStartTime
   * @return {Tween}
   */
  getSiblingAtCut(sibling, animation, tweenStartTime) {
    return getPreviousTimelineSibling(sibling, getCutTime(animation, tweenStartTime));
  }
  /**
   * @internal
   * @param  {Tween} sibling
   * @param  {JSAnimation} animation
   * @param  {Number} tweenStartTime
   * @param  {Number} [sampledTime] The time of the last sample of the sibling
   * @return {Number} The time of the timeline at which the sibling is sampled
   */
  sampleAtCut(sibling, animation, tweenStartTime, sampledTime) {
    const cutTime = getCutTime(animation, tweenStartTime);
    if (cutTime !== sampledTime) sampleTween(sibling, cutTime);
    return cutTime;
  }
  /**
   * @internal
   * @param {Tween} tween
   * @param {Tween} prevSibling
   * @param {Number} tweenStartTime
   */
  addTakeover(tween, prevSibling, tweenStartTime) {
    addTimelineTakeover(tween, prevSibling, tweenStartTime);
  }
  /**
   * @internal
   * @param {Tween} tween
   */
  removeTakeover(tween) {
    removeTimelineTakeover(tween);
  }
  /**
   * Composes the children again after a revival, a removal or a stretch, each one can change the owner of a property.
   * @internal
   */
  rebuildTakeovers() {
    forEachChildren(this, (child) => {
      child._currentTime = min(child._currentTime, child._duration);
    });
    rebuildTimelineTakeovers(this);
    forEachChildren(this, (child) => {
      if (child._currentTime < 0) renderFromValue(child);
    });
  }
  /**
   * Composes the children again after a refresh, no property changes its owner, so a child that rests renders no new value.
   * @internal
   */
  refreshTakeovers() {
    if (this._takeovers.length) rebuildTimelineTakeovers(this);
  }
  /**
   * @internal
   * @param {Number} duration
   */
  updateDuration(duration) {
    updateTimelineDuration(this, duration);
  }
  /**
   * Updates the duration and the takeovers after a child stretches alone or loses tweens.
   * @internal
   * @param {Number} [duration]
   */
  updateDurationAndTakeovers(duration) {
    updateTimelineDuration(this, duration);
    if (this._takeovers.length) this.rebuildTakeovers();
  }
  /**
   * @return {this}
   */
  refresh() {
    forEachChildren(this, (child) => {
      if (
        /** @type {JSAnimation} */
        child.refresh
      ) refreshTweens(
        /** @type {JSAnimation} */
        child
      );
    });
    this.refreshTakeovers();
    return this;
  }
  /**
   * @param  {Boolean} [softReset]
   * @return {this}
   */
  reset(softReset = false) {
    super.reset(softReset);
    forEachChildren(this, (child) => resetTimerProperties(child, softReset, !!this._reversed));
    return this;
  }
  /**
   * @param {Boolean} [render] Pass false to restore the values without rendering the timeline at 0
   * @return {this}
   */
  revert(render2 = true) {
    super.revert(render2);
    return revertValues(this);
  }
};
var createTimeline = (parameters) => {
  if (globals.editor) {
    return (
      /** @type {Timeline} */
      /** @type {unknown} */
      globals.editor.addTimeline(parameters)
    );
  }
  return new Timeline(parameters).init();
};

// node_modules/animejs/dist/modules/index.js
/**
 * Anime.js - ESM
 * @version v5.0.1
 * @license MIT
 * @copyright 2026 - Julian Garnier
 */

// sources/fetele-numarului-pi/animation-primitives.js
var finite = (value2, name) => {
  if (!Number.isFinite(value2)) throw new TypeError(`${name} must be a finite number`);
  return value2;
};
var positive = (value2, name) => {
  finite(value2, name);
  if (value2 <= 0) throw new RangeError(`${name} must be greater than zero`);
  return value2;
};
var esc = (value2) => String(value2).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;"
})[char]);
var group = (label, body, extra = "") => `<g${label ? ` role="img" aria-label="${esc(label)}"` : ""}${extra}>${body}</g>`;
function renderVector({ x1, y1, x2, y2, label = "", color = "currentColor", strokeWidth = 2 }) {
  [x1, y1, x2, y2, strokeWidth].forEach((v, i) => finite(v, ["x1", "y1", "x2", "y2", "strokeWidth"][i]));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  const head = Math.min(12, length * 0.35);
  const ux = length ? dx / length : 0;
  const uy = length ? dy / length : 0;
  const bx = x2 - ux * head;
  const by = y2 - uy * head;
  const px = -uy * head * 0.45;
  const py = ux * head * 0.45;
  const arrow = length ? `<path d="M ${x2} ${y2} L ${bx + px} ${by + py} L ${bx - px} ${by - py} Z" fill="${esc(color)}"/>` : "";
  const text = label ? `<text x="${(x1 + x2) / 2 + 6}" y="${(y1 + y2) / 2 - 6}" fill="${esc(color)}">${esc(label)}</text>` : "";
  return group(label ? `vector ${label}` : "vector", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${esc(color)}" stroke-width="${positive(strokeWidth, "strokeWidth")}"/>${arrow}${text}`);
}
function renderAxes({ x, y, width, height, xRange = [0, 1], yRange = [0, 1], xLabel = "", yLabel = "", ticks = 4 }) {
  [x, y].forEach((v, i) => finite(v, ["x", "y"][i]));
  positive(width, "width");
  positive(height, "height");
  if (!Array.isArray(xRange) || xRange.length !== 2 || !Array.isArray(yRange) || yRange.length !== 2) throw new TypeError("ranges must be [min, max]");
  xRange.concat(yRange).forEach((v) => finite(v, "range value"));
  if (xRange[0] >= xRange[1] || yRange[0] >= yRange[1]) throw new RangeError("range minimum must be less than maximum");
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > 20) throw new RangeError("ticks must be an integer from 1 to 20");
  const xTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const tx = x + width * i / ticks;
    const value2 = xRange[0] + (xRange[1] - xRange[0]) * i / ticks;
    return `<line x1="${tx}" y1="${y + height}" x2="${tx}" y2="${y + height + 5}" stroke="currentColor"/><text x="${tx}" y="${y + height + 19}" text-anchor="middle">${Number(value2.toPrecision(3))}</text>`;
  }).join("");
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => {
    const ty = y + height - height * i / ticks;
    const value2 = yRange[0] + (yRange[1] - yRange[0]) * i / ticks;
    return `<line x1="${x - 5}" y1="${ty}" x2="${x}" y2="${ty}" stroke="currentColor"/><text x="${x - 9}" y="${ty + 4}" text-anchor="end">${Number(value2.toPrecision(3))}</text>`;
  }).join("");
  const labels = `${xLabel ? `<text x="${x + width / 2}" y="${y + height + 40}" text-anchor="middle">${esc(xLabel)}</text>` : ""}${yLabel ? `<text transform="translate(${x - 42} ${y + height / 2}) rotate(-90)" text-anchor="middle">${esc(yLabel)}</text>` : ""}`;
  return group("coordinate axes", `<path d="M ${x} ${y} V ${y + height} H ${x + width}" fill="none" stroke="currentColor"/>${xTicks}${yTicks}${labels}`);
}
function renderPolylineGraph({ points, xRange, yRange, plot, label = "graph", color = "currentColor", strokeWidth = 2 }) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError("points must contain at least two {x, y} values");
  if (!Array.isArray(xRange) || xRange.length !== 2 || !Array.isArray(yRange) || yRange.length !== 2 || xRange[0] >= xRange[1] || yRange[0] >= yRange[1]) throw new RangeError("valid xRange and yRange are required");
  const [xmin, xmax] = xRange.map((v) => finite(v, "range value"));
  const [ymin, ymax] = yRange.map((v) => finite(v, "range value"));
  const { x, y, width, height } = plot;
  [x, y].forEach((v, i) => finite(v, ["plot.x", "plot.y"][i]));
  positive(width, "plot.width");
  positive(height, "plot.height");
  positive(strokeWidth, "strokeWidth");
  const coords = points.map((point) => {
    const px = finite(point.x, "point.x");
    const py = finite(point.y, "point.y");
    if (px < xmin || px > xmax || py < ymin || py > ymax) throw new RangeError("point lies outside the declared plot range");
    return `${x + (px - xmin) / (xmax - xmin) * width},${y + height - (py - ymin) / (ymax - ymin) * height}`;
  }).join(" ");
  return group(label, `<polyline points="${coords}" fill="none" stroke="${esc(color)}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round"/>`);
}

// sources/fetele-numarului-pi/toolkit-demo.js
var visual = document.querySelector("#toolkit-visual");
var mount = document.querySelector("#toolkit-geometry");
var graph = document.querySelector("#toolkit-graph");
var slider = document.querySelector("#toolkit-n");
var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
var state = { n: 6 };
var active = false;
var space;
var timeline;
var lastGraphN = -1;
var lastVectorN = -1;
var vectorLayer;
var value = () => Math.max(3, Math.min(120, Math.round(state.n)));
var perimeters = (n) => ({ lower: n * Math.sin(Math.PI / n), upper: n * Math.tan(Math.PI / n) });
function renderGraph(n) {
  const en = document.documentElement.lang === "en";
  const width = 440, height = 300;
  const plot = { x: 62, y: 28, width: 350, height: 220 };
  const xRange = [3, 120], yRange = [2.4, 5.4];
  const samples = Array.from({ length: 60 }, (_, i) => 3 + i * (117 / 59));
  const lower = samples.map((x) => ({ x, y: perimeters(x).lower }));
  const upper = samples.map((x) => ({ x, y: perimeters(x).upper }));
  const markerX = plot.x + (n - 3) / 117 * plot.width;
  const piY = plot.y + plot.height - (Math.PI - yRange[0]) / (yRange[1] - yRange[0]) * plot.height;
  graph.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${en ? "Perimeters converge to pi" : "Convergen\u021Ba perimetrelor c\u0103tre pi"}">
    <g fill="none" stroke="currentColor" opacity=".55">${renderAxes({ ...plot, xRange, yRange, xLabel: en ? "number of sides n" : "num\u0103r de laturi n", yLabel: en ? "perimeter / diameter" : "perimetru / diametru", ticks: 5 })}</g>
    ${renderPolylineGraph({ points: lower, xRange, yRange, plot, label: en ? "lower bound" : "limita inferioar\u0103", color: "#0284c7", strokeWidth: 3 })}
    ${renderPolylineGraph({ points: upper, xRange, yRange, plot, label: en ? "upper bound" : "limita superioar\u0103", color: "#d97706", strokeWidth: 3 })}
    <line x1="${plot.x}" y1="${piY}" x2="${plot.x + plot.width}" y2="${piY}" stroke="#15803d" stroke-dasharray="6 5" stroke-width="2"/><text x="${plot.x + plot.width - 4}" y="${piY - 7}" text-anchor="end" fill="#15803d">\u03C0</text>
    <line x1="${markerX}" y1="${plot.y}" x2="${markerX}" y2="${plot.y + plot.height}" stroke="#7c3aed" stroke-dasharray="3 4"/>
    <g transform="translate(0 0)"><line x1="72" y1="276" x2="95" y2="276" stroke="#0284c7" stroke-width="3"/><text x="100" y="280">${en ? "inscribed" : "\xEEnscris"}</text><line x1="180" y1="276" x2="203" y2="276" stroke="#d97706" stroke-width="3"/><text x="208" y="280">${en ? "circumscribed" : "circumscris"}</text><line x1="310" y1="276" x2="333" y2="276" stroke="#15803d" stroke-dasharray="5 4"/><text x="338" y="280">\u03C0</text></g>
  </svg>`;
}
function draw() {
  const n = value();
  const ctx = space?.ctx;
  if (!ctx || !active) return;
  const w = space.size.x, h = space.size.y;
  const radius = Math.min(w, h) * 0.34;
  const cx = w * 0.5, cy = h * 0.53;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#15803d";
  ctx.lineWidth = 2;
  ctx.stroke();
  const polygon = (r) => Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const path = (points, color, fill) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  };
  path(polygon(radius), "#0284c7", "rgba(2,132,199,.12)");
  path(polygon(radius / Math.cos(Math.PI / n)), "#d97706", "rgba(217,119,6,.08)");
  const angle = -Math.PI / 2 + Math.PI / n;
}
function update(n) {
  state.n = Math.max(3, Math.min(120, Math.round(n)));
  slider.value = String(state.n);
  document.querySelector("#toolkit-n-value").textContent = state.n;
  const p = perimeters(state.n);
  const locale = document.documentElement.lang === "en" ? "en-US" : "ro-RO";
  document.querySelector("#toolkit-lower").textContent = p.lower.toLocaleString(locale, { maximumFractionDigits: 6 });
  document.querySelector("#toolkit-upper").textContent = p.upper.toLocaleString(locale, { maximumFractionDigits: 6 });
  if (lastGraphN !== state.n) {
    renderGraph(state.n);
    lastGraphN = state.n;
  }
  if (space && lastVectorN !== state.n) {
    if (!vectorLayer) {
      vectorLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      vectorLayer.classList.add("toolkit-vector");
      mount.append(vectorLayer);
    }
    const radius = Math.min(space.size.x, space.size.y) * 0.34, cx = space.size.x * 0.5, cy = space.size.y * 0.53, angle = -Math.PI / 2 + Math.PI / state.n;
    vectorLayer.setAttribute("viewBox", `0 0 ${space.size.x} ${space.size.y}`);
    vectorLayer.setAttribute("aria-label", document.documentElement.lang === "en" ? "Radius vector" : "Vectorul raz\u0103");
    vectorLayer.innerHTML = renderVector({ x1: cx, y1: cy, x2: cx + radius * Math.cos(angle), y2: cy + radius * Math.sin(angle), color: "#7c3aed", label: "r" });
    lastVectorN = state.n;
  }
  draw();
}
function ensureSpace() {
  if (space) return;
  space = new CanvasSpace(mount).setup({ bgcolor: "transparent", resize: true, retina: true });
  space.add({ animate: draw });
  space.play();
  new ResizeObserver(() => {
    lastVectorN = -1;
    if (active) update(state.n);
  }).observe(mount);
}
window.addEventListener("praxis:pi-scene", ({ detail }) => {
  active = detail.scene === "toolkit";
  visual.hidden = !active;
  document.querySelector("#lab-canvas").hidden = active;
  if (active) {
    ensureSpace();
    update(slider.value);
  } else timeline?.pause();
});
slider.addEventListener("input", () => {
  timeline?.pause();
  update(slider.value);
});
document.querySelector("#toolkit-play").addEventListener("click", () => {
  if (reducedMotion.matches) {
    update(120);
    return;
  }
  timeline?.pause();
  const progression = { n: value() };
  timeline = createTimeline({ autoplay: false, onUpdate: () => update(progression.n) });
  timeline.add(progression, { n: 120, duration: 7e3, ease: "linear" });
  timeline.play();
});
document.querySelector("#toolkit-pause").addEventListener("click", () => timeline?.pause());
document.querySelector("#toolkit-reset").addEventListener("click", () => {
  timeline?.pause();
  update(6);
});
update(6);
