/* Desenarea scenei pe canvas: planuri, corpuri, scripeți, fire, vectori.
   Coordonatele sunt cele logice ale scenei (1000 × 560), indiferent de mărimea CSS. */
(function (root) {
  'use strict';
  var P = root.MecanicaPhysics;
  var S = P.SCENE;

  var COLORS = {
    gravity: '#0066ff',
    normal: '#00a350',
    friction: '#ff8a00',
    tension: '#922de0',
    velocity: '#00a2be',
    applied: '#ed2929',
    string: '#465b52',
    petrol: '#103f3b',
    mint: '#c5e8a5',
    gold: '#e8b85c'
  };

  var SERIES = ['#007f8f', '#7a35b8', '#b26a00', '#1c7a4c', '#a33d35', '#2f5f9e', '#8a5a2b', '#0f6b63'];

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function shade(hex, amount) {
    var h = String(hex || '#999999').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return hex;
    var r = Math.max(0, Math.min(255, (n >> 16) + amount));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
    var b = Math.max(0, Math.min(255, (n & 255) + amount));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function luminance(hex) {
    var h = String(hex || '#999').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return 0.5;
    var r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < String(str).length; i++) {
      h ^= String(str).charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function norm(x, y) {
    var m = Math.hypot(x, y) || 1;
    return { x: x / m, y: y / m };
  }

  /* ---------- fundal ---------- */
  function drawBackground(ctx, state, ui) {
    var g = ctx.createLinearGradient(0, 0, 0, S.h);
    g.addColorStop(0, '#fffdf7');
    g.addColorStop(0.62, '#f8f6ee');
    g.addColorStop(1, '#efede2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S.w, S.h);

    ctx.save();
    ctx.globalAlpha = ui.aspect === 'schematic' ? 0.5 : 0.32;
    ctx.fillStyle = '#c9d3c8';
    for (var x = 50; x < S.w; x += 50) {
      for (var y = 30; y < S.h; y += 50) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    var floor = ctx.createLinearGradient(0, S.baseY - 4, 0, S.h);
    floor.addColorStop(0, '#e7e2d2');
    floor.addColorStop(1, '#dcd6c3');
    ctx.fillStyle = floor;
    ctx.fillRect(0, S.baseY, S.w, S.h - S.baseY);
    ctx.strokeStyle = 'rgba(24,51,47,.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, S.baseY);
    ctx.lineTo(S.w, S.baseY);
    ctx.stroke();

    if (ui.aspect === 'schematic') {
      ctx.strokeStyle = 'rgba(24,51,47,.08)';
      ctx.lineWidth = 1;
      for (var gx = 100; gx < S.w; gx += 100) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, S.h); ctx.stroke();
      }
      for (var gy = 100; gy < S.h; gy += 100) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(S.w, gy); ctx.stroke();
      }
    }
  }


  /* ---------- planuri ---------- */
  function planePolygon(plane, g) {
    return [
      { x: g.apex.x, y: g.apex.y },
      { x: g.end.x, y: g.end.y },
      { x: g.apex.x, y: g.end.y }
    ];
  }

  function drawPlane(ctx, state, plane, ui) {
    var g = P.planeGeometry(plane);
    var mat = P.MATERIALS[plane.surface] || P.MATERIALS.lemn;
    var realistic = ui.aspect !== 'schematic';
    var selected = ui.selectedId === plane.id;
    var hovered = ui.hoverId === plane.id;
    var end = g.end, apex = g.apex;

    /* picioare pentru masa ridicată */
    if (end.y < S.baseY - 4) {
      ctx.fillStyle = realistic ? '#b7ad93' : '#cfd8cd';
      var legW = 12;
      var lx1 = end.x + 26, lx2 = apex.x - 34;
      ctx.fillRect(lx1, end.y + 14, legW, S.baseY - end.y - 14);
      ctx.fillRect(lx2, end.y + 14, legW, S.baseY - end.y - 14);
      ctx.fillStyle = 'rgba(24,51,47,.12)';
      ctx.fillRect(lx1 + legW - 3, end.y + 14, 3, S.baseY - end.y - 14);
      ctx.fillRect(lx2 + legW - 3, end.y + 14, 3, S.baseY - end.y - 14);
    }

    ctx.save();
    if (realistic) {
      ctx.shadowColor = 'rgba(24,51,47,.22)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 7;
    }
    var poly = planePolygon(plane, g);
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (var i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath();

    var fill = ctx.createLinearGradient(apex.x, apex.y, end.x, end.y);
    if (realistic) {
      fill.addColorStop(0, shade(mat.color, 26));
      fill.addColorStop(0.55, mat.color);
      fill.addColorStop(1, shade(mat.color, -26));
    } else {
      fill.addColorStop(0, '#f3f7f0');
      fill.addColorStop(1, '#e7eee4');
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();

    /* textură în interiorul planului */
    if (realistic && plane.angleDeg > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      ctx.lineTo(poly[1].x, poly[1].y);
      ctx.lineTo(poly[2].x, poly[2].y);
      ctx.closePath();
      ctx.clip();
      var rnd = seeded(hash(plane.id + plane.surface));
      if (mat.texture === 'wood') {
        ctx.strokeStyle = 'rgba(70,40,18,.16)';
        ctx.lineWidth = 1;
        for (var k = 0; k < 9; k++) {
          var off = (rnd() - 0.5) * g.lenPx * 0.9;
          var px = apex.x + g.dir.x * (g.lenPx / 2 + off);
          var py = apex.y + g.dir.y * (g.lenPx / 2 + off);
          ctx.beginPath();
          ctx.moveTo(px + g.normal.x * 8, py + g.normal.y * 8);
          ctx.bezierCurveTo(
            px + g.dir.x * 30 + g.normal.x * (8 + rnd() * 10),
            py + g.dir.y * 30 + g.normal.y * (8 + rnd() * 10),
            px - g.dir.x * 30 + g.normal.x * (8 + rnd() * 10),
            py - g.dir.y * 30 + g.normal.y * (8 + rnd() * 10),
            px + g.normal.x * 24,
            py + g.normal.y * 24
          );
          ctx.stroke();
        }
      } else if (mat.texture === 'asphalt' || mat.texture === 'rubber') {
        ctx.fillStyle = 'rgba(255,255,255,.14)';
        for (var n = 0; n < 40; n++) {
          var ss = rnd() * g.lenPx;
          var depth = rnd() * Math.min(70, g.lenPx * 0.5);
          ctx.beginPath();
          ctx.arc(apex.x + g.dir.x * ss + g.normal.x * depth, apex.y + g.dir.y * ss + g.normal.y * depth, rnd() * 1.7 + 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.22)';
        ctx.lineWidth = 1;
        for (var m = 12; m < g.lenPx * 0.7; m += 18) {
          ctx.beginPath();
          ctx.moveTo(apex.x + g.dir.x * m + g.normal.x * 4, apex.y + g.dir.y * m + g.normal.y * 4);
          ctx.lineTo(apex.x + g.dir.x * m + g.normal.x * 40, apex.y + g.dir.y * m + g.normal.y * 40);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    /* muchia de sus, suprafața de contact */
    ctx.lineCap = 'round';
    ctx.strokeStyle = realistic ? shade(mat.edge, -10) : '#4a5f56';
    ctx.lineWidth = realistic ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    if (realistic) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(apex.x + g.normal.x * 2.4, apex.y + g.normal.y * 2.4);
      ctx.lineTo(end.x + g.normal.x * 2.4, end.y + g.normal.y * 2.4);
      ctx.stroke();
    }

    if (selected || hovered) {
      ctx.strokeStyle = selected ? COLORS.petrol : 'rgba(23,104,95,.45)';
      ctx.lineWidth = selected ? 2.4 : 1.6;
      ctx.setLineDash(selected ? [7, 5] : [4, 4]);
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      ctx.lineTo(poly[1].x, poly[1].y);
      ctx.lineTo(poly[2].x, poly[2].y);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    /* etichetă plan */
    var mid = { x: apex.x + g.dir.x * g.lenPx * 0.52, y: apex.y + g.dir.y * g.lenPx * 0.52 };
    var lx = mid.x + g.normal.x * 20;
    var ly = mid.y + g.normal.y * 20;
    drawPill(ctx, plane.label || 'Plan', lx, ly, realistic ? '#fffefa' : '#ffffff', '#334b46', 0.9);

    /* unghi și mâner */
    drawAngle(ctx, plane, g, selected || hovered, realistic);
  }

  function drawAngle(ctx, plane, g, active, realistic) {
    var end = g.end;
    var r = 40;
    ctx.save();
    ctx.strokeStyle = active ? COLORS.petrol : 'rgba(24,51,47,.55)';
    ctx.lineWidth = active ? 2 : 1.4;
    ctx.beginPath();
    ctx.arc(end.x, end.y, r, -g.th, 0);
    ctx.stroke();
    ctx.fillStyle = active ? COLORS.petrol : '#586d63';
    ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('θ = ' + Math.round(plane.angleDeg) + '°', end.x + r + 38, end.y - 11);

    var hp = angleHandlePos(plane);
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, active ? 12 : 10, 0, Math.PI * 2);
    ctx.fillStyle = active ? COLORS.petrol : '#fffefa';
    ctx.fill();
    ctx.strokeStyle = active ? COLORS.mint : 'rgba(23,104,95,.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = active ? COLORS.mint : '#17685f';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, 5.2, 0.4, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hp.x + 3.8, hp.y - 4);
    ctx.lineTo(hp.x + 6.4, hp.y - 1.4);
    ctx.stroke();
    ctx.restore();
  }

  function angleHandlePos(plane) {
    var g = P.planeGeometry(plane);
    var t = g.lenPx * 0.66;
    return {
      x: g.apex.x + g.dir.x * t + g.normal.x * 16,
      y: g.apex.y + g.dir.y * t + g.normal.y * 16
    };
  }

  /* ---------- scripete ---------- */
  function drawPulley(ctx, state, pulley, ui) {
    var pg = P.pulleyGeometry(state, pulley);
    var selected = ui.selectedId === pulley.id;
    var hovered = ui.hoverId === pulley.id;
    var realistic = ui.aspect !== 'schematic';

    ctx.save();
    /* Montajul liber folosește un jug rigid compact, nu un fir suspendat de un plafon fictiv. */
    ctx.save();
    ctx.strokeStyle = realistic ? '#66786c' : '#4a5f56';
    ctx.fillStyle = realistic ? '#899b8c' : '#9aab9e';
    ctx.lineWidth = realistic ? 5 : 3;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'round';
    if (pg.ceiling) {
      var mountTop = pg.y - pg.r - 15;
      var mountSide = pg.r + 4;
      ctx.beginPath();
      ctx.moveTo(pg.x - mountSide, mountTop + 4);
      ctx.lineTo(pg.x - mountSide, pg.y);
      ctx.moveTo(pg.x + mountSide, mountTop + 4);
      ctx.lineTo(pg.x + mountSide, pg.y);
      ctx.stroke();
      ctx.fillRect(pg.x - mountSide - 5, mountTop, mountSide * 2 + 10, 7);
      ctx.fillRect(pg.x - mountSide - 2, pg.y - 2, 4, 5);
      ctx.fillRect(pg.x + mountSide - 2, pg.y - 2, 4, 5);
      ctx.fillStyle = realistic ? '#3d5d50' : '#41594d';
      for (var bolt = -1; bolt <= 1; bolt += 2) {
        ctx.beginPath();
        ctx.arc(pg.x + bolt * (mountSide + 1), mountTop + 3.5, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      var support = { x: pg.x + 0.55 * (pg.x - (pg.plane ? pg.plane.apex.x : pg.x)), y: pg.y + 0.55 * (pg.y - (pg.plane ? pg.plane.apex.y : pg.y)) };
      ctx.beginPath();
      ctx.moveTo(support.x, support.y);
      ctx.lineTo(pg.x, pg.y);
      ctx.stroke();
    }
    ctx.restore();

    if (realistic) {
      ctx.shadowColor = 'rgba(24,51,47,.3)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
    }
    /* disc exterior */
    var grad = ctx.createRadialGradient(pg.x - pg.r * 0.35, pg.y - pg.r * 0.4, 2, pg.x, pg.y, pg.r);
    grad.addColorStop(0, realistic ? '#f8fbf5' : '#ffffff');
    grad.addColorStop(0.65, realistic ? '#dbe6d6' : '#f7f9f3');
    grad.addColorStop(1, realistic ? '#aebfa8' : '#dce5d8');
    ctx.beginPath();
    ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = realistic ? '#17685f' : '#4a5f56';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    /* canal și spițe */
    ctx.strokeStyle = realistic ? '#8aa595' : '#b9c9bd';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(pg.x, pg.y, pg.r * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = realistic ? '#5c7a6b' : '#7e9387';
    ctx.lineWidth = 2;
    var ang = ui.pulleyAngle || 0;
    for (var i = 0; i < 3; i++) {
      var a = ang + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(pg.x + Math.cos(a) * 3, pg.y + Math.sin(a) * 3);
      ctx.lineTo(pg.x + Math.cos(a) * pg.r * 0.6, pg.y + Math.sin(a) * pg.r * 0.6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(pg.x, pg.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = realistic ? '#17685f' : '#4a5f56';
    ctx.fill();

    if (selected || hovered) {
      ctx.strokeStyle = selected ? COLORS.petrol : 'rgba(23,104,95,.5)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pg.x, pg.y, pg.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  /* ---------- fire ---------- */
  function stringEndpoint(geometry, pulleyGeometry) {
    var towardPulley;
    var anchor;
    if (geometry.type === 'plane' && geometry.plane) {
      var plane = geometry.plane;
      var projection = (pulleyGeometry.x - geometry.x) * plane.dir.x + (pulleyGeometry.y - geometry.y) * plane.dir.y;
      var direction = projection >= 0 ? plane.dir : { x: -plane.dir.x, y: -plane.dir.y };
      towardPulley = direction;
      anchor = {
        x: geometry.x + direction.x * geometry.w / 2,
        y: geometry.y + direction.y * geometry.w / 2
      };
    } else {
      towardPulley = { x: 0, y: -1 };
      anchor = { x: geometry.x, y: geometry.y - geometry.h / 2 };
    }

    var normal = { x: -towardPulley.y, y: towardPulley.x };
    var signedDistance = (pulleyGeometry.x - anchor.x) * normal.x + (pulleyGeometry.y - anchor.y) * normal.y;
    var side = signedDistance >= 0 ? 1 : -1;
    var ropeRadius = Math.max(1, pulleyGeometry.r - 1);
    var offset = signedDistance - side * ropeRadius;
    anchor.x += normal.x * offset;
    anchor.y += normal.y * offset;

    return {
      anchor: anchor,
      tangent: {
        x: pulleyGeometry.x - normal.x * side * ropeRadius,
        y: pulleyGeometry.y - normal.y * side * ropeRadius
      }
    };
  }

  function drawString(ctx, state, string, ui) {
    var A = P.findById(state.bodies, string.bodyA);
    var B = P.findById(state.bodies, string.bodyB);
    var pulley = P.findById(state.pulleys, string.pulleyId);
    if (!A || !B) return;
    var pg = P.pulleyGeometry(state, pulley);
    var ga = P.bodyGeometry(state, A);
    var gb = P.bodyGeometry(state, B);
    var endA = stringEndpoint(ga, pg);
    var endB = stringEndpoint(gb, pg);
    var ra = endA.tangent;
    var rb = endB.tangent;
    var a1 = Math.atan2(ra.y - pg.y, ra.x - pg.x);
    var a2 = Math.atan2(rb.y - pg.y, rb.x - pg.x);
    var incoming = { x: ra.x - endA.anchor.x, y: ra.y - endA.anchor.y };
    var positiveTangent = { x: -Math.sin(a1), y: Math.cos(a1) };
    var direction = incoming.x * positiveTangent.x + incoming.y * positiveTangent.y >= 0 ? 1 : -1;
    var delta = a2 - a1;
    if (direction > 0) {
      while (delta <= 0) delta += Math.PI * 2;
    } else {
      while (delta >= 0) delta -= Math.PI * 2;
    }

    var selected = ui.selectedId === string.id;
    ctx.save();
    if (ui.aspect !== 'schematic') {
      ctx.shadowColor = 'rgba(24,51,47,.25)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.5;
    }
    ctx.strokeStyle = selected ? COLORS.tension : COLORS.string;
    ctx.lineWidth = selected ? 2.6 : 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(endA.anchor.x, endA.anchor.y);
    ctx.lineTo(ra.x, ra.y);
    ctx.arc(pg.x, pg.y, pg.r - 1, a1, a2, delta < 0);
    ctx.lineTo(endB.anchor.x, endB.anchor.y);
    ctx.stroke();
    ctx.restore();
    string._anchorA = ra;
    string._anchorB = rb;
    string._dirA = norm(ra.x - endA.anchor.x, ra.y - endA.anchor.y);
    string._dirB = norm(rb.x - endB.anchor.x, rb.y - endB.anchor.y);
  }

  /* ---------- corpuri ---------- */
  function bodyMaterial(body) {
    return P.MATERIALS[body.material] || P.MATERIALS.lemn;
  }

  function drawBody(ctx, state, body, index, ui) {
    var bg = P.bodyGeometry(state, body);
    var mat = bodyMaterial(body);
    var realistic = ui.aspect !== 'schematic';
    var selected = ui.selectedId === body.id;
    var hovered = ui.hoverId === body.id;
    var w = bg.w, h = bg.h;
    var rr = Math.min(7, h * 0.24);

    ctx.save();
    ctx.translate(bg.x, bg.y);
    ctx.rotate(bg.rot || 0);

    if (realistic) {
      ctx.shadowColor = 'rgba(24,51,47,.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
    }
    roundRect(ctx, -w / 2, -h / 2, w, h, rr);
    var fill = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (realistic) {
      fill.addColorStop(0, shade(mat.color, 34));
      fill.addColorStop(0.5, mat.color);
      fill.addColorStop(1, shade(mat.color, -30));
    } else {
      fill.addColorStop(0, '#ffffff');
      fill.addColorStop(1, '#f4f8f1');
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = realistic ? mat.edge : SERIES[index % SERIES.length];
    ctx.lineWidth = realistic ? 2 : 2.2;
    ctx.stroke();

    if (realistic) {
      ctx.fillStyle = 'rgba(255,255,255,.24)';
      roundRect(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, Math.max(2, h * 0.22), 3);
      ctx.fill();

      var rnd = seeded(hash(body.id));
      if (mat.texture === 'wood') {
        ctx.strokeStyle = 'rgba(70,40,18,.18)';
        ctx.lineWidth = 1;
        for (var i = 0; i < 4; i++) {
          var yy = -h / 2 + 5 + rnd() * (h - 10);
          ctx.beginPath();
          ctx.moveTo(-w / 2 + 3, yy);
          ctx.bezierCurveTo(-w / 6, yy + 2, w / 6, yy - 2, w / 2 - 3, yy + 1);
          ctx.stroke();
        }
      } else if (mat.texture === 'metal' || mat.texture === 'metal-light') {
        ctx.strokeStyle = 'rgba(255,255,255,.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-w * 0.32, -h * 0.18);
        ctx.lineTo(w * 0.18, -h * 0.18);
        ctx.stroke();
      } else if (mat.texture === 'rubber') {
        ctx.fillStyle = 'rgba(255,255,255,.11)';
        for (var j = 0; j < 8; j++) {
          ctx.beginPath();
          ctx.arc((rnd() - 0.5) * w * 0.8, (rnd() - 0.5) * h * 0.7, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    /* litera corpului */
    ctx.fillStyle = realistic ? (luminance(mat.color) > 0.66 ? '#18332f' : '#ffffff') : '#18332f';
    ctx.font = '700 ' + Math.max(11, Math.min(16, h * 0.42)) + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(body.label || 'A', 0, 0.5);

    if (selected || hovered) {
      ctx.strokeStyle = selected ? COLORS.petrol : 'rgba(23,104,95,.55)';
      ctx.lineWidth = selected ? 2.2 : 1.5;
      ctx.setLineDash(selected ? [5, 3] : [3, 3]);
      roundRect(ctx, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10, rr + 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    body._g = bg;
    body._index = index;
  }

  /* ---------- vectori ---------- */
  function arrow(ctx, x1, y1, x2, y2, color, width, dashed) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ux = dx / len, uy = dy / len;
    var head = Math.min(10, len * 0.42);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * head * 0.62, y2 - uy * head * 0.62);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head - uy * head * 0.42, y2 - uy * head + ux * head * 0.42);
    ctx.lineTo(x2 - ux * head + uy * head * 0.42, y2 - uy * head - ux * head * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function vecLabel(ctx, text, x, y, color) {
    ctx.save();
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width + 8;
    ctx.fillStyle = 'rgba(255,254,250,.9)';
    roundRect(ctx, x - w / 2, y - 8, w, 16, 8);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawVectors(ctx, state, body, ui) {
    if (!body._g) return;
    var bg = body._g;
    var g = P.gravity(state);
    var plane = body.planeId ? P.findById(state.planes, body.planeId) : null;
    var scale = 2.2;

    function len(v) { return Math.min(118, Math.max(0, Math.abs(v) * scale)); }

    if (ui.showForces) {
      var G = body.mass * g;
      var gLen = len(G);
      arrow(ctx, bg.x, bg.y, bg.x, bg.y + gLen, COLORS.gravity, 2.4);
      vecLabel(ctx, 'G', bg.x + 12, bg.y + gLen + 8, COLORS.gravity);

      if (plane) {
        var N = Math.max(0, body.N || 0);
        if (N > 0.05) {
          var nLen = len(N);
          var gg = P.planeGeometry(plane);
          arrow(ctx, bg.x, bg.y,
            bg.x + gg.normal.x * nLen,
            bg.y + gg.normal.y * nLen,
            COLORS.normal, 2.4);
          vecLabel(ctx, 'N', bg.x + gg.normal.x * nLen, bg.y + gg.normal.y * nLen - 9, COLORS.normal);
        }
        var f = body.friction || 0;
        if (Math.abs(f) > 0.05) {
          var gg2 = P.planeGeometry(plane);
          var fLen = len(f);
          var sgn = Math.sign(f) || 1;
          arrow(ctx, bg.x + gg2.dir.x * 4, bg.y + gg2.dir.y * 4,
            bg.x + gg2.dir.x * (4 + fLen * sgn),
            bg.y + gg2.dir.y * (4 + fLen * sgn),
            COLORS.friction, 2.2);
          vecLabel(ctx, 'f', bg.x + gg2.dir.x * (10 + fLen * sgn), bg.y + gg2.dir.y * (10 + fLen * sgn) + 10, COLORS.friction);
        }
      }

      if ((body.appliedForce || 0) !== 0) {
        var throughSpring = body.forceThroughSpring && body.springK > 0;
        var springAxis = plane ? P.planeGeometry(plane).dir : { x: 0, y: 1 };
        var forceAngle = (Number(body.forceAngleDeg) || 90) * Math.PI / 180;
        var forceDir = throughSpring ? springAxis : { x: Math.cos(forceAngle), y: Math.sin(forceAngle) };
        var aLen = len(body.appliedForce);
        var aSgn = Math.sign(body.appliedForce) || 1;
        var forceOrigin = throughSpring
          ? { x: bg.x - springAxis.x * (plane ? bg.w / 2 : bg.h / 2), y: bg.y - springAxis.y * (plane ? bg.w / 2 : bg.h / 2) }
          : bg;
        arrow(ctx, forceOrigin.x, forceOrigin.y,
          forceOrigin.x + forceDir.x * aLen * aSgn,
          forceOrigin.y + forceDir.y * aLen * aSgn,
          COLORS.applied, 2.2, true);
        vecLabel(ctx, 'F', forceOrigin.x + forceDir.x * (aLen * aSgn + 8), forceOrigin.y + forceDir.y * (aLen * aSgn + 8), COLORS.applied);
      }

      for (var si = 0; si < state.strings.length; si++) {
        var string = state.strings[si];
        if (string.bodyA !== body.id && string.bodyB !== body.id) continue;
        var direction = string.bodyA === body.id ? string._dirA : string._dirB;
        var T = string.tension || 0;
        if (!direction || T <= 0.05) continue;
        var tLen = len(T);
        arrow(ctx, bg.x, bg.y, bg.x + direction.x * tLen, bg.y + direction.y * tLen, COLORS.tension, 2.4);
        vecLabel(ctx, 'T', bg.x + direction.x * tLen, bg.y + direction.y * tLen - 9, COLORS.tension);
      }

      if ((body.stopReaction || 0) > 0.05) {
        var limits = P.coordinateLimits(state, body);
        var atMax = body.s >= limits.max - 1e-6;
        var stopDir = plane ? P.planeGeometry(plane).dir : { x: 0, y: 1 };
        var normalSign = atMax ? -1 : 1;
        var rLen = len(body.stopReaction);
        arrow(ctx, bg.x, bg.y,
          bg.x + stopDir.x * rLen * normalSign,
          bg.y + stopDir.y * rLen * normalSign,
          COLORS.normal, 2.4);
        vecLabel(ctx, 'N', bg.x + stopDir.x * rLen * normalSign, bg.y + stopDir.y * rLen * normalSign - 9, COLORS.normal);
      }
    }

    if (ui.showVelocity && Math.abs(body.v || 0) > 0.02) {
      var ggv = plane ? P.planeGeometry(plane) : null;
      var ux = plane ? ggv.dir.x * Math.sign(body.v) : 0;
      var uy = plane ? ggv.dir.y * Math.sign(body.v) : Math.sign(body.v);
      var vLen = Math.min(95, 20 + Math.abs(body.v) * 18);
      var vx = bg.x + ux * (bg.w / 2 + 6);
      var vy = bg.y + uy * (bg.h / 2 + 6);
      arrow(ctx, vx, vy, vx + ux * vLen, vy + uy * vLen, COLORS.velocity, 2.6);
      vecLabel(ctx, 'v', vx + ux * vLen, vy + uy * vLen - 10, COLORS.velocity);
    }
  }

  function drawSpring(ctx, state, body) {
    if (!(body.springK > 0)) return;
    var bg = P.bodyGeometry(state, body);
    var anchor;
    if (body.planeId) {
      var plane = P.findById(state.planes, body.planeId);
      if (!plane) return;
      var pg = P.planeGeometry(plane);
      anchor = { x: pg.apex.x + pg.normal.x * (bg.h / 2), y: pg.apex.y + pg.normal.y * (bg.h / 2) };
    } else {
      var pulley = P.findById(state.pulleys, body.pulleyId);
      var pulleyGeo = P.pulleyGeometry(state, pulley);
      anchor = { x: pulleyGeo.x, y: pulleyGeo.y };
    }
    var dx = bg.x - anchor.x, dy = bg.y - anchor.y;
    var distance = Math.hypot(dx, dy);
    if (distance < 18) return;
    var ux = dx / distance, uy = dy / distance;
    var nx = -uy, ny = ux;
    var pad = 12, length = Math.max(12, distance - pad * 2), coils = 8, amp = Math.min(7, length / 18);
    ctx.save();
    ctx.strokeStyle = '#9b5b32';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(anchor.x + ux * pad, anchor.y + uy * pad);
    for (var i = 1; i <= coils * 2; i++) {
      var along = pad + length * i / (coils * 2 + 1);
      var side = i % 2 ? amp : -amp;
      ctx.lineTo(anchor.x + ux * along + nx * side, anchor.y + uy * along + ny * side);
    }
    ctx.lineTo(bg.x - ux * pad, bg.y - uy * pad);
    ctx.lineTo(bg.x, bg.y);
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- etichete ---------- */
  function drawPill(ctx, text, x, y, fill, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    var w = ctx.measureText(text).width + 12;
    ctx.fillStyle = fill || '#fffefa';
    roundRect(ctx, x - w / 2, y - 9, w, 18, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,51,47,.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = color || '#334b46';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function drawSceneLabels(ctx, state, ui) {
    ctx.save();
    ctx.fillStyle = 'rgba(24,51,47,.5)';
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('g = ' + (P.gravity(state)).toFixed(2) + ' m/s²', S.w - 16, S.h - 10);
    ctx.restore();
  }

  /* ---------- desen principal ---------- */
  function draw(ctx, state, ui) {
    ui = ui || {};
    if (!state) return;
    ctx.clearRect(0, 0, S.w, S.h);
    drawBackground(ctx, state, ui);

    var i;
    for (i = 0; i < state.planes.length; i++) drawPlane(ctx, state, state.planes[i], ui);
    for (i = 0; i < state.bodies.length; i++) drawSpring(ctx, state, state.bodies[i]);
    for (i = 0; i < state.pulleys.length; i++) drawPulley(ctx, state, state.pulleys[i], ui);
    for (i = 0; i < state.strings.length; i++) drawString(ctx, state, state.strings[i], ui);
    for (i = 0; i < state.bodies.length; i++) drawBody(ctx, state, state.bodies[i], i, ui);
    for (i = 0; i < state.bodies.length; i++) drawVectors(ctx, state, state.bodies[i], ui);
    drawSceneLabels(ctx, state, ui);
  }

  /* ---------- geometrie de interacțiune ---------- */
  function pointInRotRect(px, py, cx, cy, w, h, rot) {
    var dx = px - cx, dy = py - cy;
    var c = Math.cos(-rot), s = Math.sin(-rot);
    var lx = dx * c - dy * s;
    var ly = dx * s + dy * c;
    return Math.abs(lx) <= w / 2 + 4 && Math.abs(ly) <= h / 2 + 4;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) return Math.hypot(px - x1, py - y1);
    var t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function hitTest(state, x, y, ui) {
    if (!state) return null;
    ui = ui || {};
    var i;
    for (i = state.planes.length - 1; i >= 0; i--) {
      var hp = angleHandlePos(state.planes[i]);
      if (Math.hypot(x - hp.x, y - hp.y) <= 18) return { kind: 'plane', id: state.planes[i].id, part: 'handle' };
    }
    for (i = state.pulleys.length - 1; i >= 0; i--) {
      var pg = P.pulleyGeometry(state, state.pulleys[i]);
      if (Math.hypot(x - pg.x, y - pg.y) <= pg.r + 8) return { kind: 'pulley', id: state.pulleys[i].id };
    }
    for (i = state.bodies.length - 1; i >= 0; i--) {
      var b = state.bodies[i];
      var bg = P.bodyGeometry(state, b);
      if (pointInRotRect(x, y, bg.x, bg.y, bg.w, bg.h, bg.rot || 0)) return { kind: 'body', id: b.id };
    }
    for (i = state.strings.length - 1; i >= 0; i--) {
      var s = state.strings[i];
      var cands = stringSegments(state, s);
      for (var k = 0; k < cands.length; k++) {
        var seg = cands[k];
        if (distToSegment(x, y, seg[0], seg[1], seg[2], seg[3]) <= 7) return { kind: 'string', id: s.id };
      }
    }
    for (i = state.planes.length - 1; i >= 0; i--) {
      var plane = state.planes[i];
      var g = P.planeGeometry(plane);
      var poly = planePolygon(plane, g);
      if (pointInPolygon(x, y, poly)) return { kind: 'plane', id: plane.id, part: 'surface' };
      if (distToSegment(x, y, g.apex.x, g.apex.y, g.end.x, g.end.y) <= 12) return { kind: 'plane', id: plane.id, part: 'surface' };
    }
    return null;
  }

  function pointInPolygon(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function stringSegments(state, s) {
    var A = P.findById(state.bodies, s.bodyA);
    var B = P.findById(state.bodies, s.bodyB);
    if (!A || !B) return [];
    var ga = P.bodyGeometry(state, A);
    var gb = P.bodyGeometry(state, B);
    var pg = P.pulleyGeometry(state, P.findById(state.pulleys, s.pulleyId));
    return [[ga.x, ga.y, pg.x, pg.y], [pg.x, pg.y, gb.x, gb.y]];
  }

  /* punctul de pe suprafața planului, la coordonata s */
  function surfacePoint(state, plane, s) {
    var g = P.planeGeometry(plane);
    return {
      x: g.apex.x + g.dir.x * s * S.pxPerM,
      y: g.apex.y + g.dir.y * s * S.pxPerM,
      normal: g.normal,
      dir: g.dir
    };
  }

  /* cel mai apropiat punct de pe un plan, pentru plasarea unui corp */
  function closestPlanePoint(state, x, y, tolerance) {
    var best = null;
    for (var i = 0; i < state.planes.length; i++) {
      var plane = state.planes[i];
      var g = P.planeGeometry(plane);
      var dx = g.end.x - g.apex.x, dy = g.end.y - g.apex.y;
      var l2 = dx * dx + dy * dy || 1;
      var t = ((x - g.apex.x) * dx + (y - g.apex.y) * dy) / l2;
      t = Math.max(0.06, Math.min(0.94, t));
      var px = g.apex.x + dx * t, py = g.apex.y + dy * t;
      var dist = Math.hypot(x - px, y - py);
      if (!best || dist < best.dist) {
        best = {
          plane: plane,
          s: t * plane.lengthM,
          dist: dist,
          x: px, y: py
        };
      }
    }
    if (best && best.dist <= (tolerance == null ? 60 : tolerance)) return best;
    return null;
  }

  root.MecanicaRender = {
    COLORS: COLORS,
    SERIES: SERIES,
    draw: draw,
    hitTest: hitTest,
    angleHandlePos: angleHandlePos,
    surfacePoint: surfacePoint,
    closestPlanePoint: closestPlanePoint,
    distToSegment: distToSegment,
    pointInPolygon: pointInPolygon
  };
})(typeof window !== 'undefined' ? window : globalThis);
