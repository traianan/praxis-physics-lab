/* ============================================================
   util.js — formatare numerică (ro-RO), descărcări, helper-e
   ============================================================ */
(function (w) {
  "use strict";

  var SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

  function sup(n) {
    return String(n).split("").map(function (c) { return SUP[c] || c; }).join("");
  }

  /** Număr cu zecimale românești: 1234.5 → "1 234,5", -0.76 → "−0,76" */
  function num(v, dec) {
    if (!isFinite(v)) return "—";
    dec = dec == null ? 2 : dec;
    var s = (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-4 && v !== 0))
      ? Math.abs(v).toExponential(dec)
      : Math.abs(v).toFixed(dec);
    s = s.replace(".", ",");                 // separator zecimal românesc
    var parts = s.split(",");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");
    return (v < 0 ? "−" : "") + parts.join(",");
  }

  /** Notație științifică: 3.000000e8 → "3·10⁸" */
  function sci(v, dec) {
    if (!isFinite(v) || v === 0) return "0";
    dec = dec == null ? 2 : dec;
    var exp = Math.floor(Math.log10(Math.abs(v)));
    var man = v / Math.pow(10, exp);
    if (Math.abs(man) >= 10) { man /= 10; exp += 1; }
    if (Math.abs(man) < 1) { man *= 10; exp -= 1; }
    var ms = Math.abs(man).toFixed(dec).replace(/\.?0+$/, "").replace(".", ",");
    return (man < 0 ? "−" : "") + ms + "·10" + sup(exp);
  }

  /** Alege automat cea mai lizibilă formă cu unitate SI */
  function eng(v, unit, sig) {
    if (!isFinite(v)) return "—";
    if (v === 0) return "0 " + unit;
    var abs = Math.abs(v), prefixes = [
      { f: 1e12, p: "T" }, { f: 1e9, p: "G" }, { f: 1e6, p: "M" }, { f: 1e3, p: "k" },
      { f: 1, p: "" }, { f: 1e-2, p: "c" }, { f: 1e-3, p: "m" },
      { f: 1e-6, p: "µ" }, { f: 1e-9, p: "n" }, { f: 1e-12, p: "p" }, { f: 1e-15, p: "f" }
    ];
    for (var i = 0; i < prefixes.length; i++) {
      if (abs >= prefixes[i].f) {
        var val = v / prefixes[i].f;
        var dec = Math.abs(val) >= 100 ? 0 : Math.abs(val) >= 10 ? 1 : (sig == null ? 2 : sig);
        return num(val, dec) + " " + prefixes[i].p + unit;
      }
    }
    return sci(v) + " " + unit;
  }

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 120);
    };
  }

  function rowsToCSV(rows) {
    return rows.map(function (r) {
      return r.map(function (c) {
        var s = c == null ? "" : String(c);
        return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\r\n");
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 400);
  }

  function stamp() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  /** Culori aproximative pentru spectrul vizibil (380–700 nm) */
  function wavelengthToRGB(nm) {
    var r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else if (nm <= 700) { r = 1; }
    else { r = 1; }
    var f = nm > 700 ? 0.6 : nm < 420 ? 0.5 : 1;
    var c = function (x) { return Math.round(255 * Math.pow(clamp(x, 0, 1) * f, 0.8)); };
    return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")";
  }

  function visibleName(nm) {
    if (nm < 450) return "violet";
    if (nm < 495) return "albastru";
    if (nm < 570) return "verde";
    if (nm < 590) return "galben";
    if (nm < 620) return "portocaliu";
    return "roșu";
  }

  w.PraxUtil = {
    num: num, sci: sci, eng: eng, sup: sup, clamp: clamp, debounce: debounce,
    csv: rowsToCSV, download: download, stamp: stamp,
    wavelengthToRGB: wavelengthToRGB, visibleName: visibleName
  };
})(window);
