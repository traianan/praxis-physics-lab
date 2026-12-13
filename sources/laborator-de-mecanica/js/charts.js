/* Graficele în timp real. Desenează din eșantioanele stocate în state.samples. */
(function (root) {
  'use strict';

  var I = root.MecanicaI18n;

  var SERIES = {
    v: { key: 'v', color: '#00a2be', unit: 'ms', digits: 2, label: 'v' },
    a: { key: 'a', color: '#a33d35', unit: 'ms2', digits: 2, label: 'a' },
    T: { key: 'T', color: '#922de0', unit: 'N', digits: 1, label: 'T' }
  };

  var ENERGY_SERIES = [
    { key: 'K', color: '#00a350', label: 'K' },
    { key: 'U', color: '#0066ff', label: 'U' },
    { key: 'Wf', color: '#ff8a00', label: 'Wf' },
    { key: 'Wimpact', color: '#c04b22', label: 'Wi' },
    { key: 'E', color: '#103f3b', label: 'E', dashed: true }
  ];
  var BODY_COLORS = ['#007f83', '#9d4f18', '#5b59a6', '#b13b70', '#487b36', '#526eaa', '#88602a', '#385e58'];

  function t(key, vars) { return I ? I.t(key, vars) : key; }
  function nf(v, d) { return I ? I.nf(v, d) : Number(v).toFixed(d == null ? 2 : d); }

  function pad(canvas) {
    var w = canvas.width, h = canvas.height;
    var rect = canvas.getBoundingClientRect();
    var textScale = Math.max(1, Math.min(3, w / Math.max(1, rect.width)));
    return { l: Math.max(46, w * 0.082), r: 14, t: 16, b: 30, w: w, h: h, textScale: textScale };
  }

  function niceStep(range, count) {
    if (!isFinite(range) || range <= 0) return 1;
    var raw = range / Math.max(1, count);
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return step * mag;
  }

  function bounds(values, includeZero) {
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < values.length; i++) {
      var v = values[i];
      if (!isFinite(v)) continue;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (!isFinite(min) || !isFinite(max)) { min = 0; max = 1; }
    if (includeZero) { min = Math.min(0, min); max = Math.max(0, max); }
    if (max - min < 1e-9) { max += 0.5; min -= 0.5; }
    var padY = (max - min) * 0.12;
    min -= padY; max += padY;
    if (includeZero && min > 0) min = 0;
    return { min: min, max: max };
  }

  function windowSamples(state, windowSec) {
    var samples = state && state.samples ? state.samples : [];
    if (!windowSec || windowSec <= 0) return samples;
    var tEnd = samples.length ? samples[samples.length - 1].t : 0;
    var tStart = Math.max(0, tEnd - windowSec);
    var out = [];
    for (var i = 0; i < samples.length; i++) {
      if (samples[i].t >= tStart) out.push(samples[i]);
    }
    return out;
  }

  function drawGrid(ctx, p, yMin, yMax, tMin, tMax) {
    var step = niceStep(yMax - yMin, 4);
    var start = Math.ceil(yMin / step) * step;
    ctx.save();
    ctx.font = Math.round(10 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (var v = start; v <= yMax + step * 0.01; v += step) {
      var y = p.t + (1 - (v - yMin) / (yMax - yMin)) * (p.h - p.t - p.b);
      ctx.strokeStyle = Math.abs(v) < step * 0.001 ? 'rgba(24,51,47,.26)' : 'rgba(24,51,47,.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.l, y);
      ctx.lineTo(p.w - p.r, y);
      ctx.stroke();
      ctx.fillStyle = '#586d63';
      ctx.fillText(nf(v, Math.abs(step) < 0.1 ? 2 : Math.abs(step) < 1 ? 1 : 0), p.l - 6, y);
    }
    var tSpan = Math.max(0.001, tMax - tMin);
    var tStep = niceStep(tSpan, 5);
    if (tStep <= 0) tStep = 1;
    var ts = Math.ceil(tMin / tStep) * tStep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (; ts <= tMax + tStep * 0.01; ts += tStep) {
      var x = p.l + ((ts - tMin) / tSpan) * (p.w - p.l - p.r);
      ctx.strokeStyle = 'rgba(24,51,47,.05)';
      ctx.beginPath();
      ctx.moveTo(x, p.t);
      ctx.lineTo(x, p.h - p.b);
      ctx.stroke();
      ctx.fillStyle = '#586d63';
      ctx.fillText(nf(ts, tStep < 1 ? 1 : 0) + ' s', x, p.h - p.b + 5);
    }
    ctx.restore();
  }

  function seriesPoints(samples, accessor, p, yMin, yMax, tMin, tMax) {
    var pts = [];
    var tSpan = Math.max(0.001, tMax - tMin);
    var ySpan = Math.max(1e-9, yMax - yMin);
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var v = accessor(s);
      if (!isFinite(v)) continue;
      pts.push({
        x: p.l + ((s.t - tMin) / tSpan) * (p.w - p.l - p.r),
        y: p.t + (1 - (v - yMin) / ySpan) * (p.h - p.t - p.b),
        v: v,
        t: s.t
      });
    }
    return pts;
  }

  function strokeSeries(ctx, pts, color, dashed, fill) {
    if (!pts.length) return;
    ctx.save();
    if (fill && pts.length > 1) {
      var grad = ctx.createLinearGradient(0, 20, 0, 280);
      grad.addColorStop(0, hexA(color, 0.2));
      grad.addColorStop(1, hexA(color, 0.01));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[pts.length - 1].x, 280);
      ctx.lineTo(pts[0].x, 280);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.restore();
  }

  function hexA(hex, alpha) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function drawEmpty(ctx, p, canvas) {
    ctx.save();
    ctx.fillStyle = '#8b9a90';
    ctx.font = '600 ' + Math.round(12 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('charts.empty'), p.l + (p.w - p.l - p.r) / 2, (p.t + p.h - p.b) / 2);
    ctx.restore();
  }

  function drawTooltip(ctx, p, pts, hoverX, color, unit) {
    if (!pts.length) return;
    var best = pts[0];
    for (var i = 1; i < pts.length; i++) {
      if (Math.abs(pts[i].x - hoverX) < Math.abs(best.x - hoverX)) best = pts[i];
    }
    if (Math.abs(best.x - hoverX) > 26) return;
    var yTop = p.t, yBot = p.h - p.b;
    ctx.save();
    ctx.strokeStyle = 'rgba(24,51,47,.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(best.x, yTop);
    ctx.lineTo(best.x, yBot);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(best.x, best.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fffefa';
    ctx.lineWidth = 2;
    ctx.stroke();

    var text = nf(best.t, 2) + ' s · ' + nf(best.v, 2) + ' ' + t('unit.' + unit);
    ctx.font = '600 ' + Math.round(11 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
    var tw = ctx.measureText(text).width + 14;
    var bx = Math.min(p.w - p.r - tw, Math.max(p.l, best.x - tw / 2));
    var by = Math.max(p.t + 2, best.y - 30 * p.textScale);
    ctx.fillStyle = 'rgba(255,254,250,.97)';
    ctx.strokeStyle = 'rgba(24,51,47,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    var r = 7;
    ctx.moveTo(bx + r, by);
    ctx.arcTo(bx + tw, by, bx + tw, by + 22 * p.textScale, r);
    ctx.arcTo(bx + tw, by + 22 * p.textScale, bx, by + 22 * p.textScale, r);
    ctx.arcTo(bx, by + 22, bx, by, r);
    ctx.arcTo(bx, by, bx + tw, by, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18332f';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 7, by + 11);
    ctx.restore();
  }

  function draw(canvas, state, opts) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var p = pad(canvas);
    var metric = opts && opts.metric || 'v';
    var windowSec = opts && opts.window || 0;
    var isMini = !!(opts && opts.mini);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#fbfcf8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    var samples = windowSamples(state, windowSec);
    if (!samples.length) {
      drawEmpty(ctx, p, canvas);
      return;
    }

    var tMin = samples[0].t;
    var tMax = samples[samples.length - 1].t;
    if (tMax - tMin < 0.4) tMax = tMin + 0.4;

    var defs = metric === 'E' ? ENERGY_SERIES : (state.bodies || []).map(function (body, index) {
      return { key: metric, bodyId: body.id, label: body.label || body.id, color: BODY_COLORS[index % BODY_COLORS.length], unit: (SERIES[metric] || SERIES.v).unit };
    });
    if (!defs.length) defs = [SERIES[metric] || SERIES.v];
    function value(sample, def) {
      if (def.bodyId) {
        var readings = sample.bodies && sample.bodies[def.bodyId];
        return readings ? readings[def.key] : NaN;
      }
      return sample[def.key];
    }
    var allValues = [];
    for (var d = 0; d < defs.length; d++) {
      for (var i = 0; i < samples.length; i++) allValues.push(value(samples[i], defs[d]));
    }
    var range = bounds(allValues, metric === 'E' || metric === 'v' || metric === 'a');

    drawGrid(ctx, p, range.min, range.max, tMin, tMax);

    for (var k = 0; k < defs.length; k++) {
      var def = defs[k];
      var pts = seriesPoints(samples, function (s) { return value(s, def); }, p, range.min, range.max, tMin, tMax);
      strokeSeries(ctx, pts, def.color, def.dashed, metric !== 'E' && k === 0);
    }

    /* Legenda identifică fiecare corp în graficele dinamice. */
    if (metric !== 'E' && defs.length > 1) {
      ctx.save();
      ctx.font = '600 ' + Math.round(10 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
      ctx.textBaseline = 'middle';
      var bodyX = p.l + 8, bodyY = p.t + 8;
      for (var bd = 0; bd < defs.length; bd++) {
        ctx.fillStyle = defs[bd].color;
        ctx.fillRect(bodyX, bodyY - 2, 8, 3);
        ctx.fillStyle = '#586d63';
        ctx.fillText(defs[bd].label, bodyX + 11, bodyY);
        bodyX += ctx.measureText(defs[bd].label).width + 22;
      }
      ctx.restore();
    }

    if (metric === 'E') {
      ctx.save();
      ctx.font = '600 ' + Math.round(10 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
      ctx.textBaseline = 'middle';
      var lx = p.l + 8, ly = p.t + 8;
      for (var q = 0; q < ENERGY_SERIES.length; q++) {
        var item = ENERGY_SERIES[q];
        ctx.fillStyle = item.color;
        ctx.fillRect(lx, ly - 2, 8, 3);
        ctx.fillStyle = '#586d63';
        ctx.fillText(item.label, lx + 11, ly);
        lx += ctx.measureText(item.label).width + 20;
      }
      ctx.restore();
    }

    if (!isMini && opts && typeof opts.hoverX === 'number' && defs.length === 1) {
      var hpts = seriesPoints(samples, function (s) { return value(s, defs[0]); }, p, range.min, range.max, tMin, tMax);
      drawTooltip(ctx, p, hpts, opts.hoverX, defs[0].color, defs[0].unit || (metric === 'E' ? 'J' : 'N'));
    }

    /* valoarea curentă */
    var last = samples[samples.length - 1];
    if (!isMini) {
      ctx.save();
      ctx.font = '700 ' + Math.round(10 * p.textScale) + 'px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#586d63';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('t = ' + nf(last.t, 2) + ' s', p.w - p.r, 2);
      ctx.restore();
    }
  }

  function bindHover(canvas, getState, opts) {
    if (!canvas || canvas._hoverBound) return;
    canvas._hoverBound = true;
    function move(ev) {
      var rect = canvas.getBoundingClientRect();
      var x = (ev.clientX - rect.left) * (canvas.width / rect.width);
      var p = pad(canvas);
      if (x < p.l || x > canvas.width - p.r) { canvas._hoverX = null; return; }
      canvas._hoverX = x;
      draw(canvas, getState(), {
        metric: opts.metric,
        window: opts.window,
        hoverX: x
      });
    }
    function leave() {
      canvas._hoverX = null;
      draw(canvas, getState(), { metric: opts.metric, window: opts.window });
    }
    canvas.addEventListener('mousemove', move);
    canvas.addEventListener('mouseleave', leave);
  }

  function summary(state) {
    var samples = state && state.samples ? state.samples : [];
    var res = {
      samples: samples.length,
      maxV: 0, maxA: 0, maxT: 0, distance: 0,
      duration: samples.length ? samples[samples.length - 1].t : 0,
      finalE: 0, loss: 0, finalK: 0, finalU: 0
    };
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      if (Math.abs(s.v) > res.maxV) res.maxV = Math.abs(s.v);
      if (Math.abs(s.a) > res.maxA) res.maxA = Math.abs(s.a);
      if (Math.abs(s.T) > res.maxT) res.maxT = Math.abs(s.T);
    }
    if (samples.length) {
      var last = samples[samples.length - 1];
      res.finalE = last.E;
      res.finalK = last.K;
      res.finalU = last.U;
      res.loss = Math.abs(last.Wf) + Math.abs(last.Wimpact || 0);
    }
    var bodies = state && state.bodies ? state.bodies : [];
    var dist = 0;
    for (var b = 0; b < bodies.length; b++) {
      var body = bodies[b];
      if (typeof body.s0 === 'number') dist += Math.abs(body.s - body.s0);
    }
    res.distance = dist;
    return res;
  }

  function exportCsv(state) {
    var samples = state && state.samples ? state.samples : [];
    var lang = I ? I.getLang() : 'ro';
    var sep = lang === 'ro' ? ';' : ',';
    var bodyIds = state && state.bodies ? state.bodies.map(function (body) { return String(body.id).replace(/[^a-zA-Z0-9_-]/g, '_'); }) : [];
    var header = ['t_s', 'v_max_ms', 'a_max_ms2', 'T_max_N', 'K_J', 'U_J', 'Wf_J', 'Wimpact_J', 'E_J'];
    bodyIds.forEach(function (id) { header.push('v_' + id + '_ms', 'a_' + id + '_ms2', 'T_' + id + '_N'); });
    var rows = [header.join(sep)];
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var row = [
        s.t.toFixed(3),
        s.v.toFixed(4),
        s.a.toFixed(4),
        s.T.toFixed(4),
        s.K.toFixed(4),
        s.U.toFixed(4),
        s.Wf.toFixed(4),
        (s.Wimpact || 0).toFixed(4),
        s.E.toFixed(4)
      ];
      bodyIds.forEach(function (id) {
        var readings = s.bodies && s.bodies[id] || {};
        row.push((readings.v || 0).toFixed(4), (readings.a || 0).toFixed(4), (readings.T || 0).toFixed(4));
      });
      rows.push(row.join(sep));
    }
    return rows.join('\r\n');
  }

  root.MecanicaCharts = {
    draw: draw,
    bindHover: bindHover,
    summary: summary,
    exportCsv: exportCsv,
    windowSamples: windowSamples
  };
})(typeof window !== 'undefined' ? window : globalThis);
