(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createHighwayTexture() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');

    // Base weathered dark tarmac
    ctx.fillStyle = '#262a30';
    ctx.fillRect(0, 0, 512, 512);

    // Earthen & brick-dust road shoulders (কাঁচা/ইটের ধার) with softer gravel feathering
    ctx.fillStyle = '#634c39';
    ctx.fillRect(0, 0, 28, 512);
    ctx.fillRect(484, 0, 28, 512);
    ctx.fillStyle = '#40562c';
    ctx.fillRect(0, 0, 10, 512);
    ctx.fillRect(502, 0, 10, 512);
    ctx.fillStyle = 'rgba(104, 80, 60, 0.4)';
    ctx.fillRect(28, 0, 6, 512);
    ctx.fillRect(478, 0, 6, 512);

    // Fine asphalt aggregate & soil speckling
    for (let i = 0; i < 11000; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      if (x < 28 || x > 484) {
        ctx.fillStyle = i % 3 === 0 ? '#785c45' : '#4d3a2b';
      } else {
        const v = 32 + (i % 30);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 3})`;
      }
      ctx.fillRect(x, y, 2, 2);
    }

    // Occasional subtle darker bitumen repair patches & tar crack seals
    ctx.fillStyle = 'rgba(16, 18, 22, 0.42)';
    ctx.fillRect(88, 92, 58, 36);
    ctx.fillRect(344, 310, 62, 44);
    ctx.strokeStyle = 'rgba(12, 14, 18, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(118, 0);
    ctx.bezierCurveTo(128, 140, 104, 340, 118, 512);
    ctx.moveTo(392, 0);
    ctx.bezierCurveTo(378, 170, 408, 360, 392, 512);
    ctx.stroke();

    // Tire wear polish tracks along 4 lanes
    ctx.fillStyle = 'rgba(14, 16, 20, 0.30)';
    ctx.fillRect(84, 0, 38, 512);
    ctx.fillRect(172, 0, 38, 512);
    ctx.fillRect(302, 0, 38, 512);
    ctx.fillRect(390, 0, 38, 512);

    // Weathered natural ochre-yellow outer highway edge lines
    ctx.fillStyle = '#c98a28';
    ctx.fillRect(34, 0, 8, 512);
    ctx.fillRect(470, 0, 8, 512);

    // Dashed sub-lane markings
    ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
    for (let y = 20; y < 512; y += 84) {
      ctx.fillRect(146, y, 5, 36);
      ctx.fillRect(361, y, 5, 36);
    }

    // Center weathered off-white dashed highway divider line + cat's-eye road studs
    for (let y = 12; y < 512; y += 88) {
      ctx.fillStyle = '#cbd5df';
      ctx.fillRect(251, y, 10, 48);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(254, y + 62, 4, 5);
    }
    ctx.fillStyle = '#fb923c';
    for (let y = 32; y < 512; y += 128) {
      ctx.fillRect(43, y, 4, 4);
      ctx.fillRect(465, y, 4, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function createVillageRoadTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');

    // Grassy/muddy rural edge shoulders
    ctx.fillStyle = '#4e6b31';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#73533a';
    ctx.fillRect(16, 0, 224, 256);

    // Red-brick herringbone / worn rural road center
    ctx.fillStyle = '#8b4130';
    ctx.fillRect(30, 0, 196, 256);

    // Brick course lines
    ctx.fillStyle = 'rgba(58, 28, 20, 0.35)';
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(30, y, 196, 2);
      const offset = ((y / 16) % 2) * 14;
      for (let x = 30 + offset; x < 224; x += 28) {
        ctx.fillRect(x, y, 2, 16);
      }
    }

    // Dusty tire tracks from buses/rickshaws/vans
    ctx.fillStyle = 'rgba(66, 48, 36, 0.32)';
    ctx.fillRect(62, 0, 34, 256);
    ctx.fillRect(160, 0, 34, 256);

    for (let i = 0; i < 2400; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(164, 114, 84, 0.25)' : 'rgba(52, 34, 24, 0.22)';
      ctx.fillRect(x, y, 3, 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createCityRoadTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#29323d';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 3200; i++) {
      const x = (i * 61) % 256;
      const y = (i * 113) % 256;
      const v = 35 + (i % 20);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Authentic Bangladeshi black-and-white painted city curbs (softened contrast)
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#bcc6d0' : '#1e293b';
      ctx.fillRect(0, y, 14, 32);
      ctx.fillRect(242, y, 14, 32);
    }

    ctx.fillStyle = '#eab308';
    ctx.fillRect(16, 0, 4, 256);
    ctx.fillRect(236, 0, 4, 256);

    ctx.fillStyle = '#cbd5df';
    for (let y = 10; y < 256; y += 64) {
      ctx.fillRect(124, y, 8, 34);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createHazardStripeTexture() {
    const c = makeCanvas(128, 64);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#d8d5ce';
    for (let x = -32; x < 160; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x - 16, 64);
      ctx.lineTo(x - 32, 64);
      ctx.closePath();
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function createGrassTexture() {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#264d26';
    ctx.fillRect(0, 0, 512, 512);

    // Rich subtropical Bangladeshi paddy & crop field plots (সবুজ ধানক্ষেত ও মাটির আইল)
    const fieldColors = [
      '#264e25', '#315c2b', '#3e6a2e', '#2b5528',
      '#4b6f30', '#5b7233', '#224722', '#657536'
    ];
    const plotSize = 128;
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 4; gy++) {
        const col = fieldColors[(gx * 5 + gy * 3) % fieldColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(gx * plotSize + 4, gy * plotSize + 4, plotSize - 8, plotSize - 8);

        // Subtle crop furrow lines inside each paddy plot
        ctx.fillStyle = 'rgba(22, 40, 18, 0.16)';
        for (let r = 8; r < plotSize - 8; r += 10) {
          if ((gx + gy) % 2 === 0) {
            ctx.fillRect(gx * plotSize + 6, gy * plotSize + r, plotSize - 12, 2);
          } else {
            ctx.fillRect(gx * plotSize + r, gy * plotSize + 6, 2, plotSize - 12);
          }
        }
      }
    }

    // Narrow earthy field bunds (জমির আইল)
    ctx.strokeStyle = '#504a33';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 512; i += plotSize) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Natural organic grass & soil speckling
    for (let i = 0; i < 6500; i++) {
      const x = (i * 41) % 512;
      const y = (i * 83) % 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(104, 128, 54, 0.14)' : 'rgba(22, 42, 20, 0.18)';
      ctx.fillRect(x, y, 3, 4);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    // 3600 / 72 = 50 units per repeat -> matches 400-unit groundMesh snap cleanly (8 repeats)
    tex.repeat.set(72, 72);
    return tex;
  }

  function createWaterTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#27494d');
    grad.addColorStop(0.5, '#31575a');
    grad.addColorStop(1, '#224044');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(195, 214, 218, 0.16)';
    for (let i = 0; i < 140; i++) {
      const x = (i * 61) % 228;
      const y = (i * 37) % 244;
      ctx.fillRect(x, y, 18 + (i % 18), 2);
    }
    ctx.fillStyle = 'rgba(220, 230, 232, 0.1)';
    for (let i = 0; i < 45; i++) {
      const x = (i * 79) % 236;
      const y = (i * 53) % 240;
      ctx.fillRect(x, y, 8 + (i % 8), 1);
    }
    ctx.fillStyle = 'rgba(12, 74, 110, 0.28)';
    for (let i = 0; i < 80; i++) {
      const x = (i * 43) % 224;
      const y = (i * 71) % 242;
      ctx.fillRect(x, y, 26, 3);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 22);
    return tex;
  }

  function createSignTexture(bgColor, borderColor, textColor, line1, line2) {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 232);

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 50px sans-serif';
    ctx.fillText(line1, 256, line2 ? 96 : 128);

    if (line2) {
      ctx.font = 'bold 32px sans-serif';
      ctx.fillText(line2, 256, 174);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createPlateTexture(text) {
    const c = makeCanvas(256, 64);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 33);
    return new THREE.CanvasTexture(c);
  }

  function createDestinationLedTexture(routeBn, companyName) {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 120);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(routeBn, 256, 46);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(companyName.toUpperCase(), 256, 94);
    return new THREE.CanvasTexture(c);
  }

  function createDashboardTexture() {
    const c = makeCanvas(512, 192);
    const ctx = c.getContext('2d');

    // Recessed brushed dark coach instrument bezel
    const bg = ctx.createLinearGradient(0, 0, 0, 192);
    bg.addColorStop(0, '#090f1d');
    bg.addColorStop(1, '#111c33');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 184);

    function drawDial(cx, cy, r, accent, redFromFrac, labels, needleAngle) {
      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.stroke();

      const startA = Math.PI * 0.78;
      const spanA = Math.PI * 1.44;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, startA + spanA * redFromFrac);
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA + spanA * redFromFrac, startA + spanA);
      ctx.stroke();

      const steps = labels.length - 1;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= steps * 2; i++) {
        const f = i / (steps * 2);
        const a = startA + f * spanA;
        const isMajor = i % 2 === 0;
        const rIn = isMajor ? r - 11 : r - 6;
        ctx.strokeStyle = f >= redFromFrac ? '#f87171' : '#e2e8f0';
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
        ctx.stroke();
        if (isMajor) {
          const lx = cx + Math.cos(a) * (r - 22);
          const ly = cy + Math.sin(a) * (r - 22);
          ctx.fillStyle = f >= redFromFrac ? '#fca5a5' : '#cbd5e1';
          ctx.fillText(labels[i / 2], lx, ly);
        }
      }

      // Glowing needle
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(needleAngle) * (r - 12), cy + Math.sin(needleAngle) * (r - 12));
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    drawDial(118, 102, 68, '#38bdf8', 0.72, ['0', '20', '40', '60', '80', '100', '120', '140'], Math.PI * 1.15);
    drawDial(394, 102, 68, '#22c55e', 0.75, ['0', '1', '2', '3', '4'], Math.PI * 1.05);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KM/H', 118, 134);
    ctx.fillText('x1000 RPM', 394, 134);

    // Center backlit digital coach LCD cluster
    ctx.fillStyle = '#052e16';
    ctx.fillRect(204, 34, 104, 128);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.strokeRect(204, 34, 104, 128);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('BD EXPRESS', 256, 54);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('AIR  8.4 BAR', 256, 78);
    ctx.fillText('TEMP   84 C', 256, 98);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('FUEL ██████░', 256, 118);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '11px monospace';
    ctx.fillText('24.2V  D-AUTO', 256, 142);

    // Top telltale indicator LEDs
    const leds = [
      [182, 20, '#22c55e'], [208, 20, '#38bdf8'], [256, 20, '#fbbf24'], [304, 20, '#ef4444'], [330, 20, '#22c55e']
    ];
    leds.forEach(([lx, ly, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    return new THREE.CanvasTexture(c);
  }

  function createTinRoofTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 12) {
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 4, 0, 4, 256);
    }
    ctx.fillStyle = 'rgba(120, 53, 15, 0.14)';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect((i * 41) % 230, (i * 67) % 240, 22, 9);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createBrickWallTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(0, 0, 256, 256);
    const rowH = 16;
    const brickW = 32;
    for (let row = 0; row < 16; row++) {
      const y = row * rowH;
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(0, y, 256, 2);
      const off = (row % 2) * (brickW * 0.5);
      for (let x = -off; x < 256; x += brickW) {
        ctx.fillStyle = (row + Math.floor(x / brickW)) % 3 === 0 ? '#7c2d12' : '#b45309';
        ctx.fillRect(x + 2, y + 2, brickW - 3, rowH - 3);
        ctx.fillStyle = '#d6d3d1';
        ctx.fillRect(x, y, 2, rowH);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function createCoachFloorTexture() {
    const c = makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);
    // Textured non-slip rubber floor studs under seats
    ctx.fillStyle = '#334155';
    for (let y = 6; y < 512; y += 14) {
      for (let x = 8; x < 256; x += 14) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
    // Red-emerald Bangladeshi coach center aisle carpet runner
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(96, 0, 64, 512);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(96, 0, 4, 512);
    ctx.fillRect(156, 0, 4, 512);
    ctx.fillStyle = '#991b1b';
    for (let y = 0; y < 512; y += 32) {
      ctx.fillRect(106, y + 8, 44, 12);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createAsphaltRoughnessTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(0, 0, 256, 256);
    // Polished wheel tracks for realistic GTA-style wet highway sheen
    ctx.fillStyle = 'rgba(130, 130, 130, 0.35)';
    ctx.fillRect(46, 0, 28, 256);
    ctx.fillRect(102, 0, 28, 256);
    ctx.fillRect(158, 0, 28, 256);
    ctx.fillRect(200, 0, 26, 256);
    // Smooth dark puddles across wheel tracks for mirror-like wet-road reflections
    const puddles = [[68, 52, 24, 38], [184, 118, 28, 44], [92, 185, 26, 32], [168, 218, 20, 30]];
    puddles.forEach(([x, y, rx, ry]) => {
      const grad = ctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
      grad.addColorStop(0, '#101010');
      grad.addColorStop(0.65, '#464646');
      grad.addColorStop(1, '#cccccc');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createCloudTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    const puffs = [[82, 68, 46], [128, 54, 54], [174, 70, 44], [52, 78, 32], [202, 78, 30]];
    puffs.forEach(([x, y, r]) => {
      const grad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
      grad.addColorStop(0, 'rgba(226,232,238,0.82)');
      grad.addColorStop(0.65, 'rgba(208,217,226,0.48)');
      grad.addColorStop(1, 'rgba(208,217,226,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
    return new THREE.CanvasTexture(c);
  }

  function createRaindropTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 110; i++) {
      const x = (i * 47 + 13) % 248 + 4;
      const y = (i * 89 + 7) % 120 + 4;
      const r = 1.5 + (i % 4) * 0.9;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(x - 0.5, y - r * 0.5, 1, 1);
    }
    return new THREE.CanvasTexture(c);
  }

  function createAsphaltNormalTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        const h1 = Math.sin(x * 0.48 + y * 0.37) * Math.cos(x * 0.31 - y * 0.59);
        const n = ((x * 73856093 ^ y * 19349663) & 255) / 255 - 0.5;
        const nx = Math.max(-1, Math.min(1, h1 * 0.25 + n * 0.42));
        const ny = Math.max(-1, Math.min(1, -h1 * 0.22 + ((x * 83492791 ^ y * 2971215073) & 255) / 255 * 0.42 - 0.21));
        d[idx] = Math.round(128 + nx * 64);
        d[idx + 1] = Math.round(128 + ny * 64);
        d[idx + 2] = 242;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createWaterNormalTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    const TAU = Math.PI * 2;
    for (let y = 0; y < 256; y++) {
      const v = (y / 256) * TAU;
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * TAU;
        const idx = (y * 256 + x) * 4;
        const dux = Math.cos(u * 4 + v * 2) * 0.42 + Math.cos(u * 9 - v * 5) * 0.26;
        const duy = Math.sin(u * 3 + v * 6) * 0.46 + Math.cos(u * 7 + v * 8) * 0.24;
        d[idx] = Math.round(128 + Math.max(-1, Math.min(1, dux)) * 75);
        d[idx + 1] = Math.round(128 + Math.max(-1, Math.min(1, duy)) * 75);
        d[idx + 2] = 238;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTerrainNormalTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    const TAU = Math.PI * 2;
    for (let y = 0; y < 256; y++) {
      const v = (y / 256) * TAU;
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * TAU;
        const idx = (y * 256 + x) * 4;
        const bundX = (x % 64 < 4) ? 0.45 : 0;
        const bundY = (y % 64 < 4) ? 0.45 : 0;
        const nx = Math.sin(u * 6 + v * 3) * 0.25 + bundX;
        const ny = Math.cos(u * 4 - v * 7) * 0.25 + bundY;
        d[idx] = Math.round(128 + Math.max(-1, Math.min(1, nx)) * 68);
        d[idx + 1] = Math.round(128 + Math.max(-1, Math.min(1, ny)) * 68);
        d[idx + 2] = 240;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(72, 72);
    return tex;
  }

  function createLensFlareTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 250, 235, 0.95)');
    g.addColorStop(0.32, 'rgba(253, 224, 150, 0.45)');
    g.addColorStop(0.68, 'rgba(251, 146, 60, 0.16)');
    g.addColorStop(0.84, 'rgba(254, 240, 138, 0.24)');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  global.BDTextures = {
    createHighwayTexture,
    createVillageRoadTexture,
    createCityRoadTexture,
    createHazardStripeTexture,
    createGrassTexture,
    createWaterTexture,
    createAsphaltRoughnessTexture,
    createAsphaltNormalTexture,
    createWaterNormalTexture,
    createTerrainNormalTexture,
    createLensFlareTexture,
    createCloudTexture,
    createRaindropTexture,
    createSignTexture,
    createPlateTexture,
    createDestinationLedTexture,
    createDashboardTexture,
    createTinRoofTexture,
    createBrickWallTexture,
    createCoachFloorTexture
  };
})(typeof window !== 'undefined' ? window : globalThis);
