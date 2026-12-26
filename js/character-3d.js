/**
 * VoxelRealms — Interactive 3D Blocky Character Viewer
 * Specs from Blocky Character Custom Color-Swapped Rig Sheet (sculta/character-spec.json)
 * UV Zones: Head (8x8x8), Torso (8x12x4), Arms (4x12x4 Classic / 3x12x4 Slim), Legs (4x12x4)
 * Pure HTML5 Canvas 3D renderer (no external CDN required, works offline).
 */
(function () {
  var SKIN_LIGHT = '#D89B75';
  var SKIN_MID = '#C2825E';
  var SKIN_DARK = '#A86B49';
  var HAIR_BROWN = '#4A2E1B';
  var HAIR_DARK = '#362012';
  var EYE_WHITE = '#F8FAFC';
  var EYE_PUPIL = '#312E81';
  var EYE_DARK = '#111827';

  var OUTFITS = {
    ninja: {
      id: 'ninja',
      label: '01 | Red / Black Ninja',
      swatches: ['#B22222', '#1A1A1A', '#2D2D2D', '#D12C2C'],
      colors: {
        primary: '#B22222',
        accent: '#D12C2C',
        base: '#1A1A1A',
        shade: '#2D2D2D',
        trim: '#D12C2C'
      }
    },
    knight: {
      id: 'knight',
      label: '02 | Royal Blue / Gold Knight',
      swatches: ['#1E40AF', '#EAB308', '#64748B', '#1E293B'],
      colors: {
        primary: '#1E40AF',
        accent: '#EAB308',
        base: '#1E293B',
        shade: '#64748B',
        trim: '#EAB308'
      }
    },
    ranger: {
      id: 'ranger',
      label: '03 | Green / Brown Ranger',
      swatches: ['#2E6F40', '#78350F', '#4D7C0F', '#D97706'],
      colors: {
        primary: '#2E6F40',
        accent: '#4D7C0F',
        base: '#78350F',
        shade: '#D97706',
        trim: '#D97706'
      }
    },
    futuristic: {
      id: 'futuristic',
      label: '04 | Purple / Cyan Futuristic',
      swatches: ['#581C87', '#06B6D4', '#0F172A', '#312E81'],
      colors: {
        primary: '#581C87',
        accent: '#06B6D4',
        base: '#0F172A',
        shade: '#312E81',
        trim: '#06B6D4'
      }
    }
  };

  var CAPE_COLORS = {
    'Migrator Cape': { body: '#991B1B', trim: '#EAB308' },
    'Cherry Blossom Cape': { body: '#F472B6', trim: '#FCE7F3' },
    'Trial Chambers Cape': { body: '#B45309', trim: '#06B6D4' },
    'None': null
  };

  var SOCKETS = [
    { name: 'HEAD_SOCKET', pos: [0, 33, 0], color: '#EAB308' },
    { name: 'BACK_SOCKET', pos: [0, 23, -2.6], color: '#06B6D4' },
    { name: 'R_HAND_SOCKET', pos: [-6, 12.8, 0.4], color: '#EF4444' },
    { name: 'L_HAND_SOCKET', pos: [6, 12.8, 0.4], color: '#3B82F6' },
    { name: 'ROOT_JOINT', pos: [0, 0, 0], color: '#88D982' }
  ];

  // --- Hex shading helpers ---
  function hexToRgb(hex) {
    var clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function shadeHex(hex, factor) {
    var c = hexToRgb(hex);
    var r = Math.max(0, Math.min(255, Math.round(c[0] * factor)));
    var g = Math.max(0, Math.min(255, Math.round(c[1] * factor)));
    var b = Math.max(0, Math.min(255, Math.round(c[2] * factor)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // --- 3D math ---
  function rotX(v, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
  }
  function rotY(v, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  }
  function rotZ(v, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
  }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function norm(v) {
    var len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  // Build local-space box faces with optional pixel-grid texture painter
  function createBoxFaces(w, h, d, offset, faceColors, facePainter) {
    var hw = w / 2, hh = h / 2, hd = d / 2;
    var ox = offset[0], oy = offset[1], oz = offset[2];
    var corners = [
      [-hw + ox, -hh + oy, -hd + oz], // 0 back-bottom-left
      [ hw + ox, -hh + oy, -hd + oz], // 1 back-bottom-right
      [ hw + ox,  hh + oy, -hd + oz], // 2 back-top-right
      [-hw + ox,  hh + oy, -hd + oz], // 3 back-top-left
      [-hw + ox, -hh + oy,  hd + oz], // 4 front-bottom-left
      [ hw + ox, -hh + oy,  hd + oz], // 5 front-bottom-right
      [ hw + ox,  hh + oy,  hd + oz], // 6 front-top-right
      [-hw + ox,  hh + oy,  hd + oz]  // 7 front-top-left
    ];
    // [faceName, tl, tr, br, bl] looking at face from outside
    var defs = [
      ['front',  corners[7], corners[6], corners[5], corners[4]],
      ['back',   corners[2], corners[3], corners[0], corners[1]],
      ['right',  corners[6], corners[2], corners[1], corners[5]],
      ['left',   corners[3], corners[7], corners[4], corners[0]],
      ['top',    corners[3], corners[2], corners[6], corners[7]],
      ['bottom', corners[4], corners[5], corners[1], corners[0]]
    ];
    return defs.map(function (df) {
      return {
        name: df[0],
        verts: [df[1], df[2], df[3], df[4]],
        color: faceColors[df[0]] || faceColors.all || '#888888',
        paint: facePainter ? facePainter(df[0]) : null
      };
    });
  }

  // Pixel-grid helpers for authentic Steve-style 8x8 / 8x12 / 4x12 detail
  function headFrontColor(outfitId, col, row) {
    var o = OUTFITS[outfitId].colors;
    if (outfitId === 'ninja') {
      if (row === 0) return o.base;
      if (row === 1 || row === 2) return (row === 1 && (col === 2 || col === 5)) ? o.accent : o.primary;
      if (row === 3) {
        if (col === 0 || col === 7) return o.base;
        if (col === 2 || col === 5) return EYE_DARK;
        if (col === 3 || col === 4) return SKIN_LIGHT;
        return SKIN_MID;
      }
      if (row === 4) {
        if (col === 0 || col === 7) return o.base;
        if (col === 1 || col === 6) return SKIN_LIGHT;
        if (col === 2) return EYE_WHITE;
        if (col === 3 || col === 4) return SKIN_MID;
        if (col === 5) return EYE_DARK;
      }
      return (row === 5) ? o.shade : o.base;
    }
    if (outfitId === 'futuristic') {
      if (row <= 1) return (col >= 1 && col <= 6) ? o.primary : o.shade;
      if (row === 2 || row === 3) return (col >= 1 && col <= 6) ? o.accent : o.shade;
      if (row === 4) {
        if (col === 0 || col === 7) return o.accent;
        return SKIN_MID;
      }
      if (row >= 5) {
        if (col === 0 || col === 7) return o.shade;
        if (row === 6 && col >= 2 && col <= 5) return HAIR_DARK;
        return (row === 7) ? SKIN_DARK : SKIN_LIGHT;
      }
    }
    // Knight & Ranger Steve-style face
    var hairMain = outfitId === 'knight' ? o.primary : HAIR_BROWN;
    var hairAlt = outfitId === 'knight' ? '#1E3A8A' : HAIR_DARK;
    if (row === 0 || row === 1) return (col % 2 === 0) ? hairMain : hairAlt;
    if (row === 2) return (col === 0 || col === 7) ? hairMain : SKIN_MID;
    if (row === 3) {
      if (col === 0 || col === 7) return hairMain;
      return SKIN_LIGHT;
    }
    if (row === 4) {
      if (col === 1 || col === 6) return EYE_WHITE;
      if (col === 2 || col === 5) return EYE_PUPIL;
      return SKIN_MID;
    }
    if (row === 5) return (col === 3 || col === 4) ? SKIN_DARK : SKIN_LIGHT;
    if (row === 6) return (col >= 2 && col <= 5) ? HAIR_BROWN : SKIN_MID;
    return (col >= 2 && col <= 5) ? HAIR_DARK : SKIN_DARK;
  }

  function torsoFrontColor(outfitId, col, row) {
    var o = OUTFITS[outfitId].colors;
    if (outfitId === 'ninja') {
      if (row === 8 || row === 9) return (col === 4 || col === 5) ? o.accent : o.primary;
      if (col === row - 1 || col === row) return o.primary;
      if (row <= 2 && (col === 2 || col === 5)) return o.shade;
      if (row === 10 || row === 11) return o.shade;
      return (row % 3 === 0) ? o.shade : o.base;
    }
    if (outfitId === 'knight') {
      if (row >= 1 && row <= 4 && col >= 1 && col <= 6) {
        if (row === 1 || row === 4 || col === 1 || col === 6) return o.accent;
        return o.shade;
      }
      if (row === 8) return (col === 3 || col === 4) ? o.accent : o.base;
      if (row === 9) return (col === 3 || col === 4) ? o.accent : o.primary;
      return (col === 0 || col === 7) ? o.accent : o.primary;
    }
    if (outfitId === 'ranger') {
      if (row === 0 || row === 1) return (col === 3 || col === 4) ? o.accent : o.base;
      if (row === 8) return (col === 3 || col === 4) ? o.shade : o.base;
      if (row === 9 && (col === 1 || col === 6)) return o.shade;
      if (col === 2 || col === 5) return o.base;
      if (row >= 2 && row <= 7 && (col === 3 || col === 4)) return o.accent;
      return o.primary;
    }
    // Futuristic
    if (row === 3 && (col === 5)) return o.accent;
    if (col === 3 || col === 4) {
      return (row >= 2 && row <= 9) ? o.base : o.shade;
    }
    if (row === 2 || row === 6 || row === 9) return o.accent;
    if (col === 0 || col === 7) return o.shade;
    return o.primary;
  }

  function armFrontColor(outfitId, col, row, armW) {
    var o = OUTFITS[outfitId].colors;
    if (outfitId === 'ninja') {
      if (row <= 3) return o.primary;
      if (row >= 4 && row <= 6) return SKIN_LIGHT;
      if (row === 10 || row === 11) return o.accent;
      return o.base;
    }
    if (outfitId === 'knight') {
      if (row <= 2) return o.accent;
      if (row >= 6 && row <= 8) return o.shade;
      if (row >= 9) return o.base;
      return o.primary;
    }
    if (outfitId === 'ranger') {
      if (row <= 3) return o.primary;
      if (row >= 4 && row <= 5) return SKIN_LIGHT;
      if (row === 6 || row === 7) return o.shade;
      if (row >= 8 && row <= 9) return o.base;
      return SKIN_MID;
    }
    // Futuristic
    if (row === 2 || row === 7) return o.accent;
    if (row >= 9) return o.base;
    return (col === 0 || col === armW - 1) ? o.shade : o.primary;
  }

  function legFrontColor(outfitId, col, row) {
    var o = OUTFITS[outfitId].colors;
    if (outfitId === 'ninja') {
      if (row <= 1) return o.primary;
      if (row === 8 || row === 9) return o.accent;
      if (row >= 10) return o.base;
      return o.shade;
    }
    if (outfitId === 'knight') {
      if (row === 2 || row === 8) return o.accent;
      if (row >= 9) return o.shade;
      return (col === 0 || col === 3) ? o.base : o.primary;
    }
    if (outfitId === 'ranger') {
      if (row <= 5) return o.primary;
      if (row === 6) return o.accent;
      if (row >= 7 && row <= 9) return o.shade;
      return o.base;
    }
    // Futuristic
    if (row === 3 || row === 8) return o.accent;
    if (row >= 10) return o.base;
    return (col === 1 || col === 2) ? o.shade : o.primary;
  }

  function mountCharacterViewer() {
    var container = document.getElementById('character-3d-stage');
    if (!container) return;

    var canvas = document.getElementById('character-3d-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');

    var state = {
      outfit: 'ninja',
      rig: 'Classic (4px)',
      cape: 'Migrator Cape',
      pose: 'idle',
      showSockets: false,
      autoSpin: true,
      yaw: -0.45,
      pitch: 0.22,
      zoom: 1.0,
      time: 0
    };

    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    function resize() {
      var rect = container.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(260, Math.round(rect.width));
      var h = Math.max(260, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.viewW = w;
      state.viewH = h;
    }

    function project(pt) {
      // Center vertically around Y=16
      var p = [pt[0], pt[1] - 16, pt[2]];
      p = rotY(p, state.yaw);
      p = rotX(p, state.pitch);
      var camDist = 64 / state.zoom;
      var z = camDist - p[2];
      var fov = Math.min(state.viewW, state.viewH) * 0.92;
      var scale = fov / Math.max(10, z);
      return {
        x: state.viewW * 0.5 + p[0] * scale,
        y: state.viewH * 0.52 - p[1] * scale,
        z: p[2],
        world: pt
      };
    }

    function drawQuad(verts, fillStyle, strokeStyle) {
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      ctx.lineTo(verts[1].x, verts[1].y);
      ctx.lineTo(verts[2].x, verts[2].y);
      ctx.lineTo(verts[3].x, verts[3].y);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    function interpQuad(v, u, t) {
      // Bilinear interpolation across quad [tl, tr, br, bl]
      var top = [
        v[0][0] + (v[1][0] - v[0][0]) * u,
        v[0][1] + (v[1][1] - v[0][1]) * u,
        v[0][2] + (v[1][2] - v[0][2]) * u
      ];
      var bot = [
        v[3][0] + (v[2][0] - v[3][0]) * u,
        v[3][1] + (v[2][1] - v[3][1]) * u,
        v[3][2] + (v[2][2] - v[3][2]) * u
      ];
      return [
        top[0] + (bot[0] - top[0]) * t,
        top[1] + (bot[1] - top[1]) * t,
        top[2] + (bot[2] - top[2]) * t
      ];
    }

    function transformFaces(faces, pivot, rX, rY, rZ, translation) {
      return faces.map(function (f) {
        var verts = f.verts.map(function (v) {
          var p = v;
          if (rX) p = rotX(p, rX);
          if (rZ) p = rotZ(p, rZ);
          if (rY) p = rotY(p, rY);
          return add(add(p, pivot), translation || [0, 0, 0]);
        });
        return { name: f.name, verts: verts, color: f.color, paint: f.paint };
      });
    }

    function buildCharacterFaces(t) {
      var o = OUTFITS[state.outfit].colors;
      var armW = state.rig.indexOf('Slim') !== -1 ? 3 : 4;
      var armX = 4 + armW / 2;

      var bobY = 0;
      var headRx = 0, headRy = 0;
      var rArmRx = 0, rArmRz = 0;
      var lArmRx = 0, lArmRz = 0;
      var rLegRx = 0, lLegRx = 0;
      var capeRx = 0.14;

      if (state.pose === 'idle') {
        bobY = Math.sin(t * 2.2) * 0.25;
        headRy = Math.sin(t * 1.1) * 0.08;
        rArmRz = -0.05 - Math.sin(t * 2.2) * 0.03;
        lArmRz = 0.05 + Math.sin(t * 2.2) * 0.03;
        capeRx = 0.14 + Math.sin(t * 2.4) * 0.06;
      } else if (state.pose === 'walk') {
        var swing = Math.sin(t * 6.0);
        bobY = Math.abs(swing) * 0.55;
        rArmRx = swing * 0.65;
        lArmRx = -swing * 0.65;
        rLegRx = -swing * 0.65;
        lLegRx = swing * 0.65;
        capeRx = 0.28 + Math.abs(swing) * 0.12;
      } else if (state.pose === 'wave') {
        bobY = Math.sin(t * 2.6) * 0.2;
        lArmRx = -2.35;
        lArmRz = 0.25 + Math.sin(t * 7.5) * 0.28;
        rArmRz = -0.08;
        headRy = -0.15;
        capeRx = 0.12 + Math.sin(t * 2.8) * 0.05;
      } else if (state.pose === 'action') {
        bobY = Math.sin(t * 3.5) * 0.35;
        rArmRx = -0.9 + Math.sin(t * 5.0) * 0.25;
        rArmRz = -0.2;
        lArmRx = -0.55;
        lArmRz = 0.28;
        rLegRx = 0.28;
        lLegRx = -0.28;
        headRx = 0.08;
        capeRx = 0.38 + Math.sin(t * 4.5) * 0.08;
      }

      var allFaces = [];
      var hairOrHelm = state.outfit === 'ninja' ? o.base :
        state.outfit === 'knight' ? o.primary :
        state.outfit === 'futuristic' ? o.primary : HAIR_BROWN;

      // Head (8x8x8)
      var headFaces = createBoxFaces(
        8, 8, 8, [0, 4, 0],
        { front: SKIN_LIGHT, back: hairOrHelm, left: hairOrHelm, right: hairOrHelm, top: hairOrHelm, bottom: SKIN_DARK },
        function (faceName) {
          if (faceName === 'front') {
            return { cols: 8, rows: 8, fn: function (c, r) { return headFrontColor(state.outfit, c, r); } };
          }
          if (faceName === 'left' || faceName === 'right' || faceName === 'back') {
            if (state.outfit === 'ninja') {
              return { cols: 8, rows: 8, fn: function (c, r) { return (r === 1 || r === 2) ? o.primary : o.base; } };
            }
            if (state.outfit === 'futuristic') {
              return { cols: 8, rows: 8, fn: function (c, r) { return (r === 2 || r === 3) ? o.accent : (r === 0 || r === 7) ? o.shade : o.primary; } };
            }
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(headFaces, [0, 24 + bobY, 0], headRx, headRy, 0));

      // Outfit-specific 3D head accessories (HEAD_SOCKET)
      if (state.outfit === 'ninja') {
        var tailFaces = createBoxFaces(1.4, 4.5, 0.8, [0, -2.2, 0], { all: o.primary });
        allFaces = allFaces.concat(transformFaces(tailFaces, [-4.3, 30.2 + bobY, -3.2], 0.35 + Math.sin(t * 4) * 0.12, 0, -0.4));
      } else if (state.outfit === 'futuristic') {
        var visorFaces = createBoxFaces(8.6, 2.0, 1.0, [0, 0, 0], { all: o.accent });
        allFaces = allFaces.concat(transformFaces(visorFaces, [0, 29.2 + bobY, 4.1], headRx, headRy, 0));
      }

      // Torso (8x12x4)
      var torsoFaces = createBoxFaces(
        8, 12, 4, [0, 0, 0],
        { front: o.primary, back: o.primary, left: o.shade, right: o.shade, top: o.primary, bottom: o.base },
        function (faceName) {
          if (faceName === 'front' || faceName === 'back') {
            return { cols: 8, rows: 12, fn: function (c, r) { return torsoFrontColor(state.outfit, c, r); } };
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(torsoFaces, [0, 18 + bobY, 0], 0, 0, 0));

      // Right Arm (pivot at top shoulder)
      var rArmFaces = createBoxFaces(
        armW, 12, 4, [0, -5, 0],
        { front: o.primary, back: o.primary, left: o.shade, right: o.shade, top: o.primary, bottom: SKIN_DARK },
        function (faceName) {
          if (faceName === 'front' || faceName === 'back' || faceName === 'right' || faceName === 'left') {
            return { cols: armW, rows: 12, fn: function (c, r) { return armFrontColor(state.outfit, c, r, armW); } };
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(rArmFaces, [-armX, 23 + bobY, 0], rArmRx, 0, rArmRz));

      // Left Arm (pivot at top shoulder)
      var lArmFaces = createBoxFaces(
        armW, 12, 4, [0, -5, 0],
        { front: o.primary, back: o.primary, left: o.shade, right: o.shade, top: o.primary, bottom: SKIN_DARK },
        function (faceName) {
          if (faceName === 'front' || faceName === 'back' || faceName === 'right' || faceName === 'left') {
            return { cols: armW, rows: 12, fn: function (c, r) { return armFrontColor(state.outfit, c, r, armW); } };
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(lArmFaces, [armX, 23 + bobY, 0], lArmRx, 0, lArmRz));

      // Right Leg (4x12x4)
      var rLegFaces = createBoxFaces(
        4, 12, 4, [0, -6, 0],
        { front: o.base, back: o.base, left: o.shade, right: o.shade, top: o.base, bottom: '#111827' },
        function (faceName) {
          if (faceName === 'front' || faceName === 'back' || faceName === 'right' || faceName === 'left') {
            return { cols: 4, rows: 12, fn: function (c, r) { return legFrontColor(state.outfit, c, r); } };
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(rLegFaces, [-2, 12 + bobY, 0], rLegRx, 0, 0));

      // Left Leg (4x12x4)
      var lLegFaces = createBoxFaces(
        4, 12, 4, [0, -6, 0],
        { front: o.base, back: o.base, left: o.shade, right: o.shade, top: o.base, bottom: '#111827' },
        function (faceName) {
          if (faceName === 'front' || faceName === 'back' || faceName === 'right' || faceName === 'left') {
            return { cols: 4, rows: 12, fn: function (c, r) { return legFrontColor(state.outfit, c, r); } };
          }
          return null;
        }
      );
      allFaces = allFaces.concat(transformFaces(lLegFaces, [2, 12 + bobY, 0], lLegRx, 0, 0));

      // Cape (BACK_SOCKET)
      var capeCfg = CAPE_COLORS[state.cape];
      if (capeCfg) {
        var capeFaces = createBoxFaces(
          10, 15, 0.9, [0, -7.5, -0.45],
          { front: capeCfg.body, back: capeCfg.body, left: capeCfg.trim, right: capeCfg.trim, top: capeCfg.trim, bottom: capeCfg.trim },
          function (faceName) {
            if (faceName === 'back') {
              return {
                cols: 5,
                rows: 8,
                fn: function (c, r) {
                  return (r === 0 || r === 7 || c === 0 || c === 4 || (r === 3 && c === 2)) ? capeCfg.trim : capeCfg.body;
                }
              };
            }
            return null;
          }
        );
        allFaces = allFaces.concat(transformFaces(capeFaces, [0, 23.5 + bobY, -2.1], -capeRx, 0, 0));
      }

      return allFaces;
    }

    function drawTurntableFloor() {
      var cx = state.viewW * 0.5;
      var ringPts = [];
      for (var i = 0; i < 36; i++) {
        var ang = (i / 36) * Math.PI * 2;
        ringPts.push(project([Math.cos(ang) * 14, 0, Math.sin(ang) * 14]));
      }
      ctx.save();
      ctx.beginPath();
      ringPts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(136, 217, 130, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(136, 217, 130, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ground shadow ellipse
      var shadow = project([0, 0, 0]);
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y, 26 * state.zoom, 9 * state.zoom, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();
      ctx.restore();
    }

    function drawSockets() {
      SOCKETS.forEach(function (s) {
        var pt = project(s.pos);
        ctx.save();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = '#0B0F0A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '600 9px "Source Code Pro", monospace';
        ctx.fillStyle = s.color;
        ctx.fillText(s.name, pt.x + 7, pt.y + 3);
        ctx.restore();
      });
    }

    var lightDir = norm([0.45, 0.72, 0.65]);

    function render(dt) {
      state.time += dt;
      if (state.autoSpin && !dragging) {
        state.yaw += dt * 0.55;
      }

      ctx.clearRect(0, 0, state.viewW, state.viewH);

      // Subtle studio backdrop grid gradient
      var grad = ctx.createRadialGradient(
        state.viewW * 0.5, state.viewH * 0.45, 20,
        state.viewW * 0.5, state.viewH * 0.5, state.viewW * 0.7
      );
      grad.addColorStop(0, '#232B22');
      grad.addColorStop(1, '#10150F');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, state.viewW, state.viewH);

      drawTurntableFloor();

      var faces = buildCharacterFaces(state.time);
      var projected = faces.map(function (f) {
        var pVerts = f.verts.map(project);
        var avgZ = (pVerts[0].z + pVerts[1].z + pVerts[2].z + pVerts[3].z) / 4;
        var e1 = sub(f.verts[1], f.verts[0]);
        var e2 = sub(f.verts[3], f.verts[0]);
        var n = norm(cross(e2, e1));
        var shade = 0.68 + Math.max(0, dot(n, lightDir)) * 0.42;
        return { raw: f, pVerts: pVerts, avgZ: avgZ, shade: shade };
      });

      projected.sort(function (a, b) { return a.avgZ - b.avgZ; });

      projected.forEach(function (item) {
        var f = item.raw;
        if (f.paint) {
          var cols = f.paint.cols;
          var rows = f.paint.rows;
          for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
              var u0 = c / cols, u1 = (c + 1) / cols;
              var t0 = r / rows, t1 = (r + 1) / rows;
              var q = [
                project(interpQuad(f.verts, u0, t0)),
                project(interpQuad(f.verts, u1, t0)),
                project(interpQuad(f.verts, u1, t1)),
                project(interpQuad(f.verts, u0, t1))
              ];
              var colHex = f.paint.fn(c, r);
              drawQuad(q, shadeHex(colHex, item.shade), shadeHex(colHex, item.shade * 0.94));
            }
          }
        } else {
          drawQuad(item.pVerts, shadeHex(f.color, item.shade), 'rgba(0,0,0,0.18)');
        }
      });

      if (state.showSockets) {
        drawSockets();
      }
    }

    // Pointer interaction
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      state.autoSpin = false;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.yaw += dx * 0.012;
      state.pitch = Math.max(-0.65, Math.min(0.85, state.pitch + dy * 0.01));
    });
    canvas.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('pointercancel', function () { dragging = false; });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      state.zoom = Math.max(0.65, Math.min(1.65, state.zoom - e.deltaY * 0.0008));
    }, { passive: false });

    // UI bindings
    var outfitBtns = document.querySelectorAll('[data-outfit-btn]');
    outfitBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-outfit-btn');
        if (!OUTFITS[id]) return;
        state.outfit = id;
        outfitBtns.forEach(function (b) {
          var active = b === btn;
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
          b.className = active
            ? 'outfit-btn px-gutter-xs py-gutter-xs bg-dark-primary/15 text-dark-primary border-2 border-dark-primary rounded-sm font-label text-label-sm flex items-center justify-center gap-1'
            : 'outfit-btn px-gutter-xs py-gutter-xs bg-dark-surface-container-low text-dark-on-surface border-2 border-dark-outline-variant rounded-sm font-label text-label-sm flex items-center justify-center gap-1 hover:border-dark-primary';
        });
        var labelEl = document.getElementById('character-outfit-label');
        if (labelEl) labelEl.textContent = OUTFITS[id].label;
      });
    });

    var poseBtns = document.querySelectorAll('[data-pose-btn]');
    poseBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.pose = btn.getAttribute('data-pose-btn');
        poseBtns.forEach(function (b) {
          var active = b === btn;
          b.className = active
            ? 'pose-btn px-gutter-xs py-1 bg-dark-primary text-dark-on-primary border border-dark-on-surface rounded-sm font-mono text-mono-sm'
            : 'pose-btn px-gutter-xs py-1 bg-dark-surface-container-lowest text-dark-on-surface-variant border border-dark-outline-variant rounded-sm font-mono text-mono-sm hover:border-dark-primary';
        });
      });
    });

    var socketToggle = document.getElementById('toggle-sockets-btn');
    if (socketToggle) {
      socketToggle.addEventListener('click', function () {
        state.showSockets = !state.showSockets;
        socketToggle.textContent = state.showSockets ? 'Sockets: ON' : 'Sockets: OFF';
        socketToggle.className = state.showSockets
          ? 'px-gutter-xs py-1 bg-dark-secondary text-dark-on-secondary border border-dark-on-surface rounded-sm font-mono text-mono-sm'
          : 'px-gutter-xs py-1 bg-dark-surface-container-lowest text-dark-on-surface-variant border border-dark-outline-variant rounded-sm font-mono text-mono-sm hover:border-dark-primary';
      });
    }

    var spinToggle = document.getElementById('toggle-spin-btn');
    if (spinToggle) {
      spinToggle.addEventListener('click', function () {
        state.autoSpin = !state.autoSpin;
        spinToggle.textContent = state.autoSpin ? 'Spin: ON' : 'Spin: OFF';
      });
    }

    document.querySelectorAll('[data-rig-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.rig = btn.getAttribute('data-rig-btn');
      });
    });

    var capeSelect = document.getElementById('cape-select');
    if (capeSelect) {
      state.cape = capeSelect.value;
      capeSelect.addEventListener('change', function () {
        state.cape = capeSelect.value;
      });
    }

    resize();
    window.addEventListener('resize', resize);

    var prev = performance.now();
    function loop(now) {
      var dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      render(dt);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    window.VoxelCharacter3D = {
      setOutfit: function (id) { if (OUTFITS[id]) state.outfit = id; },
      setPose: function (pose) { state.pose = pose; },
      setRig: function (rig) { state.rig = rig; },
      setCape: function (cape) { state.cape = cape; },
      getState: function () { return Object.assign({}, state); }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountCharacterViewer);
  } else {
    mountCharacterViewer();
  }
})();
