(function (global) {
  'use strict';

  const SKIN_TONES = [
    '#9c6644', // warm medium brown
    '#8d5524', // golden brown
    '#ad7452', // light wheatish
    '#7b4b2a', // deep brown
    '#b8805c'  // fair tan
  ];

  const MALE_SHIRTS = [0xf8fafc, 0x2563eb, 0x059669, 0xd97706, 0x334155, 0x0d9488, 0xb91c1c, 0x4f46e5];
  const PANTS_COLORS = [0x0f172a, 0x1e293b, 0x334155, 0x3f2e21, 0x1f2937];
  const FEMALE_SAREE_COLORS = [0xe11d48, 0x0d9488, 0x7c3aed, 0xd97706, 0xdb2777, 0x059669, 0x2563eb];
  const ORNA_COLORS = [0xfef08a, 0xfda4af, 0xa7f3d0, 0xfed7aa, 0xe9d5ff, 0xf8fafc];
  const LUNGI_COLORS = ['#1d4ed8', '#065f46', '#9f1239', '#7c2d12', '#312e81'];

  const CACHE = {
    geo: {},
    mat: {},
    tex: {}
  };

  function getGeo(key, factory) {
    if (!CACHE.geo[key]) CACHE.geo[key] = factory();
    return CACHE.geo[key];
  }

  function getMat(key, factory) {
    if (!CACHE.mat[key]) CACHE.mat[key] = factory();
    return CACHE.mat[key];
  }

  function createFaceTexture(skinHex, styleKey) {
    const cacheKey = `face_${skinHex}_${styleKey}`;
    if (CACHE.tex[cacheKey]) return CACHE.tex[cacheKey];

    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');

    // Base skin
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle cheek/jaw shading
    const grad = ctx.createRadialGradient(64, 62, 10, 64, 66, 56);
    grad.addColorStop(0, 'rgba(255,228,204,0.14)');
    grad.addColorStop(1, 'rgba(35,15,5,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Back & crown hair wrap so seam matches haircap seamlessly
    ctx.fillStyle = styleKey === 'elder' ? '#94a3b8' : '#18181b';
    ctx.fillRect(0, 0, 128, 28);
    ctx.fillRect(0, 0, 32, 128);
    ctx.fillRect(96, 0, 32, 128);

    // Eyebrows
    ctx.strokeStyle = styleKey === 'elder' ? '#64748b' : '#111827';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 48);
    ctx.quadraticCurveTo(49, 44, 56, 47);
    ctx.moveTo(72, 47);
    ctx.quadraticCurveTo(79, 44, 86, 48);
    ctx.stroke();

    if (styleKey === 'sunglasses') {
      // Driver / Officer sunglasses
      ctx.fillStyle = '#09090b';
      ctx.fillRect(40, 52, 20, 12);
      ctx.fillRect(68, 52, 20, 12);
      ctx.fillRect(60, 55, 8, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(43, 54, 7, 3);
      ctx.fillRect(71, 54, 7, 3);
    } else {
      // Realistic eyes (sclera + dark iris + catchlight + upper lid)
      [49, 79].forEach((ex) => {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, 57, 6.2, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(ex, 57, 3.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1, 56, 1.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex - 6.5, 56.5);
        ctx.quadraticCurveTo(ex, 52.5, ex + 6.5, 56.5);
        ctx.stroke();
      });
    }

    // Female forehead bindi
    if (styleKey === 'female') {
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(64, 42, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle nose shadow & nostrils
    ctx.fillStyle = 'rgba(40,18,6,0.28)';
    ctx.beginPath();
    ctx.ellipse(64, 72, 4.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lips
    ctx.fillStyle = styleKey === 'female' ? '#9f1239' : '#6b342b';
    ctx.beginPath();
    ctx.ellipse(64, 86, 8.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(25,10,5,0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(56, 86);
    ctx.lineTo(72, 86);
    ctx.stroke();

    // Mustache / Beard for realistic South Asian variety
    if (styleKey === 'mustache' || styleKey === 'elder' || styleKey === 'sunglasses') {
      ctx.fillStyle = styleKey === 'elder' ? '#cbd5e1' : '#18181b';
      ctx.beginPath();
      ctx.moveTo(53, 81);
      ctx.quadraticCurveTo(64, 77, 75, 81);
      ctx.quadraticCurveTo(64, 83, 53, 81);
      ctx.fill();
    }
    if (styleKey === 'beard' || styleKey === 'elder') {
      ctx.fillStyle = styleKey === 'elder' ? 'rgba(203,213,225,0.9)' : 'rgba(24,24,27,0.86)';
      ctx.beginPath();
      ctx.moveTo(44, 76);
      ctx.quadraticCurveTo(64, 110, 84, 76);
      ctx.lineTo(80, 96);
      ctx.quadraticCurveTo(64, 114, 48, 96);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    CACHE.tex[cacheKey] = tex;
    return tex;
  }

  function createLungiTexture(baseHex) {
    const key = `lungi_${baseHex}`;
    if (CACHE.tex[key]) return CACHE.tex[key];
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 64; i += 8) {
      ctx.fillRect(i, 0, 2, 64);
      ctx.fillRect(0, i, 64, 2);
    }
    ctx.fillStyle = 'rgba(15,23,42,0.45)';
    for (let i = 4; i < 64; i += 16) {
      ctx.fillRect(i, 0, 3, 64);
      ctx.fillRect(0, i, 64, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    CACHE.tex[key] = tex;
    return tex;
  }

  function createGamchaTexture() {
    const key = 'gamcha';
    if (CACHE.tex[key]) return CACHE.tex[key];
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 64; i += 8) {
      ctx.fillRect(i, 0, 3, 64);
      ctx.fillRect(0, i, 64, 3);
    }
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 28, 64, 4);
    ctx.fillRect(28, 0, 4, 64);
    const tex = new THREE.CanvasTexture(c);
    CACHE.tex[key] = tex;
    return tex;
  }

  function buildHeadAssembly(skinHex, styleKey, headgear, hairHex) {
    const headPivot = new THREE.Group();

    const skinMat = getMat(`skin_${skinHex}`, () => new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.72, metalness: 0.02 }));
    const faceTex = createFaceTexture(skinHex, styleKey);
    const headMat = getMat(`head_${skinHex}_${styleKey}`, () => new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.68, metalness: 0.02 }));
    const hairMat = getMat(`hair_${hairHex}`, () => new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 }));

    // Neck
    const neck = new THREE.Mesh(
      getGeo('neck', () => new THREE.CylinderGeometry(0.048, 0.056, 0.11, 10)),
      skinMat
    );
    neck.position.y = -0.095;
    headPivot.add(neck);

    // Sculpted cranium (UV u=0.5 rotated to +Z)
    const cranium = new THREE.Mesh(
      getGeo('cranium', () => new THREE.SphereGeometry(0.132, 16, 12)),
      headMat
    );
    cranium.scale.set(0.92, 1.12, 1.02);
    cranium.rotation.y = -Math.PI / 2;
    headPivot.add(cranium);

    // Nose bridge
    const nose = new THREE.Mesh(
      getGeo('nose', () => new THREE.BoxGeometry(0.024, 0.045, 0.032)),
      skinMat
    );
    nose.position.set(0, -0.012, 0.128);
    nose.rotation.x = -0.18;
    headPivot.add(nose);

    // Ears
    const earGeo = getGeo('ear', () => new THREE.SphereGeometry(0.026, 6, 6));
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.45, 1.05, 0.75);
    earL.position.set(-0.122, -0.005, -0.008);
    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.scale.set(0.45, 1.05, 0.75);
    earR.position.set(0.122, -0.005, -0.008);
    headPivot.add(earL, earR);

    if (headgear === 'hijab') {
      const scarfMat = getMat(`hijab_${hairHex}`, () => new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 }));
      const wrap = new THREE.Mesh(
        getGeo('hijab_wrap', () => new THREE.SphereGeometry(0.146, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        scarfMat
      );
      wrap.scale.set(0.96, 1.14, 1.08);
      wrap.position.set(0, 0.012, -0.018);
      wrap.rotation.x = -0.22;
      headPivot.add(wrap);

      const neckDrape = new THREE.Mesh(
        getGeo('hijab_drape', () => new THREE.CylinderGeometry(0.11, 0.16, 0.14, 10)),
        scarfMat
      );
      neckDrape.position.set(0, -0.11, -0.01);
      headPivot.add(neckDrape);
    } else if (headgear === 'police_cap') {
      const capMat = getMat('cap_navy', () => new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }));
      const crown = new THREE.Mesh(
        getGeo('police_cap_crown', () => new THREE.CylinderGeometry(0.148, 0.13, 0.09, 12)),
        capMat
      );
      crown.position.set(0, 0.11, 0);
      const visor = new THREE.Mesh(
        getGeo('cap_visor', () => new THREE.CylinderGeometry(0.14, 0.14, 0.016, 10, 1, false, -Math.PI * 0.35, Math.PI * 0.7)),
        getMat('visor_black', () => new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.3 }))
      );
      visor.position.set(0, 0.072, 0.055);
      visor.rotation.x = 0.22;
      const badge = new THREE.Mesh(
        getGeo('cap_badge', () => new THREE.BoxGeometry(0.036, 0.036, 0.014)),
        getMat('gold_badge', () => new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 }))
      );
      badge.position.set(0, 0.11, 0.138);
      headPivot.add(crown, visor, badge);
    } else if (headgear === 'helmet') {
      const helmMat = getMat(`helmet_${hairHex}`, () => new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.22, metalness: 0.35 }));
      const shell = new THREE.Mesh(
        getGeo('helmet_shell', () => new THREE.SphereGeometry(0.158, 14, 10)),
        helmMat
      );
      shell.scale.set(0.98, 1.06, 1.08);
      shell.position.y = 0.015;
      const visor = new THREE.Mesh(
        getGeo('helmet_visor', () => new THREE.CylinderGeometry(0.156, 0.156, 0.085, 12, 1, true, -Math.PI * 0.36, Math.PI * 0.72)),
        getMat('helmet_visor_mat', () => new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.8 }))
      );
      visor.position.set(0, 0.01, 0.015);
      headPivot.add(shell, visor);
    } else if (headgear === 'tupi') {
      const tupi = new THREE.Mesh(
        getGeo('tupi', () => new THREE.CylinderGeometry(0.122, 0.132, 0.075, 12)),
        getMat('tupi_white', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }))
      );
      tupi.position.set(0, 0.115, -0.005);
      headPivot.add(tupi);
    } else if (headgear === 'gamcha_head') {
      const band = new THREE.Mesh(
        getGeo('gamcha_band', () => new THREE.CylinderGeometry(0.134, 0.136, 0.055, 12)),
        getMat('gamcha_mat', () => new THREE.MeshStandardMaterial({ map: createGamchaTexture(), roughness: 0.85 }))
      );
      band.position.set(0, 0.075, 0);
      headPivot.add(band);
    } else {
      // Sculpted hair volume on top/back
      const hair = new THREE.Mesh(
        getGeo('hair_cap', () => new THREE.SphereGeometry(0.138, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        hairMat
      );
      hair.scale.set(0.95, 1.12, 1.04);
      hair.position.set(0, 0.02, -0.016);
      hair.rotation.x = -0.22;
      headPivot.add(hair);

      if (styleKey === 'female') {
        const bun = new THREE.Mesh(
          getGeo('hair_bun', () => new THREE.SphereGeometry(0.058, 8, 8)),
          hairMat
        );
        bun.position.set(0, 0.01, -0.15);
        headPivot.add(bun);
      }
    }

    return headPivot;
  }

  function resolveOutfitProfile(index, options) {
    const opt = options || {};
    const role = opt.role || 'civilian';
    const skinHex = SKIN_TONES[index % SKIN_TONES.length];

    if (role === 'driver') {
      return {
        isFemale: false,
        skinHex,
        styleKey: index % 2 === 0 ? 'sunglasses' : 'mustache',
        headgear: 'police_cap',
        hairHex: 0x0f172a,
        torsoHex: 0xe0f2fe,
        bottomHex: 0x0f172a,
        outfitType: 'shirt_pant',
        sleeveColor: 0xe0f2fe,
        shoeHex: 0x111827,
        vestHex: null,
        hasGamcha: false,
        scale: 1.01
      };
    }

    if (role === 'helper') {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'clean',
        headgear: 'hair',
        hairHex: 0x18181b,
        torsoHex: 0x0d9488,
        bottomHex: 0x1e293b,
        outfitType: 'shirt_pant',
        sleeveColor: 0x0d9488,
        shoeHex: 0x1e293b,
        vestHex: null,
        hasGamcha: true,
        scale: 0.98
      };
    }

    if (role === 'police') {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'sunglasses',
        headgear: 'police_cap',
        hairHex: 0x18181b,
        torsoHex: 0xf8fafc,
        bottomHex: 0x0f172a,
        outfitType: 'shirt_pant',
        sleeveColor: 0xf8fafc,
        shoeHex: 0x09090b,
        vestHex: 0x84cc16,
        hasGamcha: false,
        scale: 1.03
      };
    }

    if (role === 'attendant') {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'mustache',
        headgear: 'police_cap',
        hairHex: 0x1e293b,
        torsoHex: 0xf59e0b,
        bottomHex: 0x1e293b,
        outfitType: 'shirt_pant',
        sleeveColor: 0xf59e0b,
        shoeHex: 0x18181b,
        vestHex: 0x065f46,
        hasGamcha: false,
        scale: 1.0
      };
    }

    if (role === 'rickshaw' || role === 'worker') {
      return {
        isFemale: false,
        skinHex,
        styleKey: index % 2 === 0 ? 'mustache' : 'clean',
        headgear: index % 2 === 0 ? 'gamcha_head' : 'hair',
        hairHex: 0x18181b,
        torsoHex: index % 3 === 0 ? 0xf8fafc : index % 3 === 1 ? 0x0284c7 : 0xd97706,
        bottomHex: LUNGI_COLORS[index % LUNGI_COLORS.length],
        outfitType: 'lungi',
        sleeveColor: null,
        shoeHex: 0x3f2e21,
        vestHex: null,
        hasGamcha: true,
        scale: 0.98
      };
    }

    if (role === 'biker') {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'clean',
        headgear: 'helmet',
        hairHex: [0xdc2626, 0x1d4ed8, 0x0f172a, 0xf59e0b][index % 4],
        torsoHex: [0x1e293b, 0x334155, 0x7f1d1d, 0x0f172a][index % 4],
        bottomHex: 0x0f172a,
        outfitType: 'shirt_pant',
        sleeveColor: 0x1e293b,
        shoeHex: 0x09090b,
        vestHex: null,
        hasGamcha: false,
        scale: 1.01
      };
    }

    if (role === 'roadblock') {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'beard',
        headgear: 'gamcha_head',
        hairHex: 0x18181b,
        torsoHex: 0x334155,
        bottomHex: 0x0f172a,
        outfitType: 'shirt_pant',
        sleeveColor: 0x334155,
        shoeHex: 0x09090b,
        vestHex: null,
        hasGamcha: false,
        scale: 1.02
      };
    }

    // Everyday Bangladeshi civilian diversity (~36% women, ~20% panjabi elders, ~16% lungi/villager, ~28% shirt-pant)
    const mod = index % 11;
    const isFemale = mod === 1 || mod === 4 || mod === 7 || mod === 9;
    if (isFemale) {
      const sareeHex = FEMALE_SAREE_COLORS[index % FEMALE_SAREE_COLORS.length];
      const ornaHex = ORNA_COLORS[index % ORNA_COLORS.length];
      const wearsHijab = mod === 1 || mod === 7;
      return {
        isFemale: true,
        skinHex,
        styleKey: 'female',
        headgear: wearsHijab ? 'hijab' : 'hair',
        hairHex: wearsHijab ? ornaHex : 0x18181b,
        torsoHex: sareeHex,
        bottomHex: sareeHex,
        ornaHex,
        outfitType: 'saree',
        sleeveColor: sareeHex,
        shoeHex: 0x451a03,
        vestHex: null,
        hasGamcha: false,
        scale: 0.94 + (index % 3) * 0.02
      };
    }

    if (mod === 2 || mod === 8) {
      const panjabiHex = [0xf8fafc, 0xecfdf5, 0xfef3c7, 0xe0e7ff, 0x065f46][index % 5];
      return {
        isFemale: false,
        skinHex,
        styleKey: mod === 8 ? 'elder' : 'beard',
        headgear: mod === 8 ? 'tupi' : 'hair',
        hairHex: mod === 8 ? 0x94a3b8 : 0x18181b,
        torsoHex: panjabiHex,
        bottomHex: 0xf8fafc,
        outfitType: 'panjabi',
        sleeveColor: panjabiHex,
        shoeHex: 0x451a03,
        vestHex: null,
        hasGamcha: false,
        scale: 0.98 + (index % 3) * 0.025
      };
    }

    if (mod === 5 && !opt.urbanOnly) {
      return {
        isFemale: false,
        skinHex,
        styleKey: 'mustache',
        headgear: 'hair',
        hairHex: 0x18181b,
        torsoHex: MALE_SHIRTS[index % MALE_SHIRTS.length],
        bottomHex: LUNGI_COLORS[index % LUNGI_COLORS.length],
        outfitType: 'lungi',
        sleeveColor: null,
        shoeHex: 0x451a03,
        vestHex: null,
        hasGamcha: index % 2 === 0,
        scale: 0.97 + (index % 3) * 0.02
      };
    }

    const shirtHex = opt.shirtHex || MALE_SHIRTS[index % MALE_SHIRTS.length];
    return {
      isFemale: false,
      skinHex,
      styleKey: mod === 0 ? 'clean' : mod === 3 ? 'mustache' : 'beard',
      headgear: 'hair',
      hairHex: 0x18181b,
      torsoHex: shirtHex,
      bottomHex: PANTS_COLORS[index % PANTS_COLORS.length],
      outfitType: 'shirt_pant',
      sleeveColor: index % 2 === 0 ? shirtHex : null,
      shoeHex: 0x111827,
      vestHex: null,
      hasGamcha: false,
      scale: 0.97 + (index % 4) * 0.02
    };
  }

  function createArticulatedArm(sideSign, skinMat, sleeveMat, fullSleeve) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.215, 1.38, 0);

    const shoulderJoint = new THREE.Mesh(
      getGeo('shoulder_cap', () => new THREE.SphereGeometry(0.052, 8, 6)),
      sleeveMat
    );
    shoulder.add(shoulderJoint);

    const upperArm = new THREE.Mesh(
      getGeo('upper_arm', () => new THREE.CylinderGeometry(0.048, 0.041, 0.25, 8)),
      sleeveMat
    );
    upperArm.position.y = -0.125;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      getGeo('elbow_cap', () => new THREE.SphereGeometry(0.04, 6, 6)),
      fullSleeve ? sleeveMat : skinMat
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      getGeo('forearm', () => new THREE.CylinderGeometry(0.039, 0.031, 0.23, 8)),
      fullSleeve ? sleeveMat : skinMat
    );
    forearm.position.y = -0.115;
    elbow.add(forearm);

    const hand = new THREE.Mesh(
      getGeo('hand', () => new THREE.SphereGeometry(0.036, 8, 6)),
      skinMat
    );
    hand.scale.set(0.76, 1.25, 0.92);
    hand.position.y = -0.245;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  function createArticulatedLeg(sideSign, bottomMat, skinMat, shoeMat, bareAnkle) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.092, 0.84, 0);

    const thigh = new THREE.Mesh(
      getGeo('thigh', () => new THREE.CylinderGeometry(0.072, 0.056, 0.41, 10)),
      bottomMat
    );
    thigh.position.y = -0.205;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.41;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(
      getGeo('knee_cap', () => new THREE.SphereGeometry(0.055, 8, 6)),
      bottomMat
    );
    knee.add(kneeCap);

    const shin = new THREE.Mesh(
      getGeo('shin', () => new THREE.CylinderGeometry(0.054, 0.041, 0.37, 10)),
      bareAnkle ? skinMat : bottomMat
    );
    shin.position.y = -0.185;
    knee.add(shin);

    const shoe = new THREE.Mesh(
      getGeo('shoe', () => new THREE.BoxGeometry(0.092, 0.058, 0.215)),
      shoeMat
    );
    shoe.position.set(0, -0.398, 0.042);
    knee.add(shoe);

    return { hip, knee };
  }

  function createStandingHuman(index, options) {
    const opt = options || {};
    const p = resolveOutfitProfile(index || 0, opt);
    const g = new THREE.Group();

    const skinMat = getMat(`skin_${p.skinHex}`, () => new THREE.MeshStandardMaterial({ color: p.skinHex, roughness: 0.72 }));
    const torsoMat = getMat(`cloth_${p.torsoHex}`, () => new THREE.MeshStandardMaterial({ color: p.torsoHex, roughness: 0.82 }));
    const bottomMat = p.outfitType === 'lungi'
      ? getMat(`lungi_${p.bottomHex}`, () => new THREE.MeshStandardMaterial({ map: createLungiTexture(p.bottomHex), roughness: 0.86 }))
      : getMat(`cloth_${p.bottomHex}`, () => new THREE.MeshStandardMaterial({ color: p.bottomHex, roughness: 0.86 }));
    const shoeMat = getMat(`shoe_${p.shoeHex}`, () => new THREE.MeshStandardMaterial({ color: p.shoeHex, roughness: 0.65 }));

    // Legs (with knees + shoes)
    const bareAnkle = p.outfitType === 'lungi' || p.outfitType === 'saree';
    const legLObj = createArticulatedLeg(-1, bottomMat, skinMat, shoeMat, bareAnkle);
    const legRObj = createArticulatedLeg(1, bottomMat, skinMat, shoeMat, bareAnkle);
    g.add(legLObj.hip, legRObj.hip);

    // Saree or Lungi wrap drape over hips/thighs
    let drape = null;
    if (p.outfitType === 'lungi' || p.outfitType === 'saree') {
      const drapeH = p.outfitType === 'saree' ? 0.68 : 0.62;
      drape = new THREE.Mesh(
        getGeo(`drape_${p.outfitType}`, () => new THREE.CylinderGeometry(0.155, 0.19, drapeH, 12)),
        bottomMat
      );
      drape.scale.set(1.06, 1, 0.78);
      drape.position.y = 0.86 - drapeH * 0.44;
      g.add(drape);
    }

    // Upper body pivot (hips -> torso -> head -> arms)
    const upperBody = new THREE.Group();
    g.add(upperBody);

    // Pelvis / Waist
    const pelvis = new THREE.Mesh(
      getGeo('pelvis', () => new THREE.CylinderGeometry(0.142, 0.154, 0.17, 10)),
      p.outfitType === 'panjabi' ? torsoMat : bottomMat
    );
    pelvis.scale.set(1.12, 1, 0.72);
    pelvis.position.y = 0.89;
    upperBody.add(pelvis);

    if (p.outfitType === 'shirt_pant') {
      const belt = new THREE.Mesh(
        getGeo('belt', () => new THREE.CylinderGeometry(0.147, 0.147, 0.036, 10)),
        getMat('belt_leather', () => new THREE.MeshStandardMaterial({ color: 0x271c15, roughness: 0.5 }))
      );
      belt.scale.set(1.13, 1, 0.73);
      belt.position.y = 0.96;
      upperBody.add(belt);
    }

    // Sculpted Chest & Rounded Shoulders
    const chest = new THREE.Mesh(
      getGeo('chest', () => new THREE.CylinderGeometry(0.184, 0.142, 0.43, 12)),
      torsoMat
    );
    chest.scale.set(p.isFemale ? 1.02 : 1.15, 1, p.isFemale ? 0.66 : 0.69);
    chest.position.y = 1.185;
    upperBody.add(chest);

    const shoulderCap = new THREE.Mesh(
      getGeo('shoulder_bridge', () => new THREE.SphereGeometry(0.182, 12, 8)),
      torsoMat
    );
    shoulderCap.scale.set(p.isFemale ? 1.02 : 1.15, 0.44, 0.68);
    shoulderCap.position.y = 1.38;
    upperBody.add(shoulderCap);

    // Panjabi tunic skirt
    if (p.outfitType === 'panjabi') {
      const skirt = new THREE.Mesh(
        getGeo('panjabi_skirt', () => new THREE.CylinderGeometry(0.15, 0.178, 0.30, 10)),
        torsoMat
      );
      skirt.scale.set(1.1, 1, 0.72);
      skirt.position.y = 0.76;
      upperBody.add(skirt);
    }

    // Saree Aanchol / Orna diagonal drape
    if (p.outfitType === 'saree' && p.ornaHex) {
      const ornaMat = getMat(`orna_${p.ornaHex}`, () => new THREE.MeshStandardMaterial({ color: p.ornaHex, roughness: 0.8 }));
      const aanchol = new THREE.Mesh(
        getGeo('orna_sash', () => new THREE.BoxGeometry(0.13, 0.44, 0.16)),
        ornaMat
      );
      aanchol.position.set(-0.04, 1.2, 0.04);
      aanchol.rotation.z = -0.38;
      upperBody.add(aanchol);
    }

    // Reflective Traffic Police / Attendant Vest
    if (p.vestHex) {
      const vestMat = getMat(`vest_${p.vestHex}`, () => new THREE.MeshStandardMaterial({ color: p.vestHex, roughness: 0.5 }));
      const vest = new THREE.Mesh(
        getGeo('vest_shell', () => new THREE.CylinderGeometry(0.192, 0.154, 0.37, 12)),
        vestMat
      );
      vest.scale.set(1.16, 1, 0.72);
      vest.position.y = 1.18;
      upperBody.add(vest);
    }

    // Gamcha on shoulder (classic Bangladesh helper / rickshaw puller / villager touch)
    if (p.hasGamcha) {
      const gamcha = new THREE.Mesh(
        getGeo('gamcha_shoulder', () => new THREE.BoxGeometry(0.09, 0.42, 0.17)),
        getMat('gamcha_mat', () => new THREE.MeshStandardMaterial({ map: createGamchaTexture(), roughness: 0.85 }))
      );
      gamcha.position.set(0.14, 1.25, 0.01);
      gamcha.rotation.z = 0.12;
      upperBody.add(gamcha);
    }

    // Arms (Articulated Shoulder -> Elbow -> Hand)
    const armLObj = createArticulatedArm(-1, skinMat, torsoMat, !!p.sleeveColor);
    const armRObj = createArticulatedArm(1, skinMat, torsoMat, !!p.sleeveColor);
    if (p.isFemale) {
      armLObj.shoulder.position.x = -0.19;
      armRObj.shoulder.position.x = 0.19;
    }
    upperBody.add(armLObj.shoulder, armRObj.shoulder);

    // Sculpted Head & Neck
    const head = buildHeadAssembly(p.skinHex, p.styleKey, p.headgear, p.hairHex);
    head.position.set(0, 1.56, 0.01);
    upperBody.add(head);

    // Optional travel backpack or shoulder bag
    if (opt.allowLuggage && index % 2 === 0) {
      const bagColor = index % 4 === 0 ? 0x065f46 : 0x7c2d12;
      const bag = new THREE.Mesh(
        getGeo('backpack', () => new THREE.BoxGeometry(0.24, 0.34, 0.13)),
        getMat(`bag_${bagColor}`, () => new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.82 }))
      );
      bag.position.set(0, 1.20, -0.16);
      upperBody.add(bag);
    }

    g.scale.setScalar(p.scale || 1.0);

    // Expose standardized animation hooks compatible with existing systems + richer joints
    g.userData = {
      isSharedHuman: true,
      legL: legLObj.hip,
      legR: legRObj.hip,
      kneeL: legLObj.knee,
      kneeR: legRObj.knee,
      armL: armLObj.shoulder,
      armR: armRObj.shoulder,
      forearmL: armLObj.elbow,
      forearmR: armRObj.elbow,
      torso: upperBody,
      head,
      drape
    };
    return g;
  }

  function createSeatedHuman(index, options) {
    const opt = options || {};
    const p = resolveOutfitProfile(index || 0, opt);
    const g = new THREE.Group();

    const skinMat = getMat(`skin_${p.skinHex}`, () => new THREE.MeshStandardMaterial({ color: p.skinHex, roughness: 0.72 }));
    const torsoMat = getMat(`cloth_${p.torsoHex}`, () => new THREE.MeshStandardMaterial({ color: p.torsoHex, roughness: 0.82 }));
    const bottomMat = p.outfitType === 'lungi'
      ? getMat(`lungi_${p.bottomHex}`, () => new THREE.MeshStandardMaterial({ map: createLungiTexture(p.bottomHex), roughness: 0.86 }))
      : getMat(`cloth_${p.bottomHex}`, () => new THREE.MeshStandardMaterial({ color: p.bottomHex, roughness: 0.86 }));
    const shoeMat = getMat(`shoe_${p.shoeHex}`, () => new THREE.MeshStandardMaterial({ color: p.shoeHex, roughness: 0.65 }));

    // Seated hips & thighs pointing +Z forward
    const hips = new THREE.Mesh(
      getGeo('seated_hips', () => new THREE.CylinderGeometry(0.145, 0.155, 0.15, 10)),
      p.outfitType === 'panjabi' ? torsoMat : bottomMat
    );
    hips.scale.set(1.12, 1, 0.74);
    hips.position.set(0, 0.08, -0.02);
    g.add(hips);

    const thighGeo = getGeo('seated_thigh', () => new THREE.CylinderGeometry(0.070, 0.056, 0.36, 8));
    const shinGeo = getGeo('seated_shin', () => new THREE.CylinderGeometry(0.054, 0.042, 0.35, 8));
    [-0.088, 0.088].forEach((lx) => {
      const thigh = new THREE.Mesh(thighGeo, bottomMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(lx, 0.075, 0.16);
      const shin = new THREE.Mesh(shinGeo, p.outfitType === 'saree' || p.outfitType === 'lungi' ? skinMat : bottomMat);
      shin.position.set(lx, -0.10, 0.33);
      const shoe = new THREE.Mesh(getGeo('shoe', () => new THREE.BoxGeometry(0.092, 0.058, 0.215)), shoeMat);
      shoe.position.set(lx, -0.28, 0.37);
      g.add(thigh, shin, shoe);
    });

    // Upper body group for seated breathing/nodding/leaning
    const upperBody = new THREE.Group();
    g.add(upperBody);

    // Chest & Shoulders
    const chest = new THREE.Mesh(
      getGeo('chest', () => new THREE.CylinderGeometry(0.184, 0.142, 0.43, 12)),
      torsoMat
    );
    chest.scale.set(p.isFemale ? 1.0 : 1.12, 1, 0.68);
    chest.position.set(0, 0.35, -0.03);
    upperBody.add(chest);

    const shoulderCap = new THREE.Mesh(
      getGeo('shoulder_bridge', () => new THREE.SphereGeometry(0.182, 12, 8)),
      torsoMat
    );
    shoulderCap.scale.set(p.isFemale ? 1.0 : 1.12, 0.44, 0.68);
    shoulderCap.position.set(0, 0.54, -0.03);
    upperBody.add(shoulderCap);

    if (p.outfitType === 'saree' && p.ornaHex) {
      const ornaMat = getMat(`orna_${p.ornaHex}`, () => new THREE.MeshStandardMaterial({ color: p.ornaHex, roughness: 0.8 }));
      const aanchol = new THREE.Mesh(
        getGeo('orna_sash', () => new THREE.BoxGeometry(0.12, 0.42, 0.15)),
        ornaMat
      );
      aanchol.position.set(-0.04, 0.36, 0.01);
      aanchol.rotation.z = -0.38;
      upperBody.add(aanchol);
    }

    if (p.hasGamcha) {
      const gamcha = new THREE.Mesh(
        getGeo('gamcha_shoulder', () => new THREE.BoxGeometry(0.085, 0.38, 0.16)),
        getMat('gamcha_mat', () => new THREE.MeshStandardMaterial({ map: createGamchaTexture(), roughness: 0.85 }))
      );
      gamcha.position.set(0.13, 0.41, -0.02);
      upperBody.add(gamcha);
    }

    // Arms posed naturally (driver reaches steering wheel; passenger rests on lap or holds phone)
    const hasPhone = !opt.role && (index % 3 === 1);
    const armL = createArticulatedArm(-1, skinMat, torsoMat, !!p.sleeveColor);
    const armR = createArticulatedArm(1, skinMat, torsoMat, !!p.sleeveColor);
    armL.shoulder.position.set(p.isFemale ? -0.185 : -0.205, 0.53, -0.03);
    armR.shoulder.position.set(p.isFemale ? 0.185 : 0.205, 0.53, -0.03);
    if (opt.role === 'driver') {
      armL.shoulder.rotation.x = -0.85;
      armR.shoulder.rotation.x = -0.85;
      armL.shoulder.rotation.z = -0.14;
      armR.shoulder.rotation.z = 0.14;
      armL.elbow.rotation.x = -0.65;
      armR.elbow.rotation.x = -0.65;
    } else if (opt.role === 'biker') {
      armL.shoulder.rotation.x = -0.78;
      armR.shoulder.rotation.x = -0.78;
      armL.elbow.rotation.x = -0.45;
      armR.elbow.rotation.x = -0.45;
    } else if (hasPhone) {
      armL.shoulder.rotation.x = -0.42;
      armL.elbow.rotation.x = -0.92;
      armR.shoulder.rotation.x = -0.68;
      armR.shoulder.rotation.z = -0.12;
      armR.elbow.rotation.x = -1.18;

      const phoneBody = new THREE.Mesh(
        getGeo('phone_body', () => new THREE.BoxGeometry(0.068, 0.122, 0.012)),
        getMat('phone_case', () => new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.35, metalness: 0.4 }))
      );
      phoneBody.position.set(-0.01, -0.26, 0.025);
      phoneBody.rotation.x = -0.35;
      const phoneScreen = new THREE.Mesh(
        getGeo('phone_screen', () => new THREE.BoxGeometry(0.056, 0.104, 0.004)),
        getMat('phone_glow', () => new THREE.MeshBasicMaterial({ color: 0xbae6fd }))
      );
      phoneScreen.position.set(0, 0, -0.006);
      phoneBody.add(phoneScreen);
      armR.elbow.add(phoneBody);
    } else {
      armL.shoulder.rotation.x = -0.42;
      armR.shoulder.rotation.x = -0.42;
      armL.elbow.rotation.x = -0.92;
      armR.elbow.rotation.x = -0.92;
    }
    upperBody.add(armL.shoulder, armR.shoulder);

    const head = buildHeadAssembly(p.skinHex, p.styleKey, p.headgear, p.hairHex);
    head.position.set(0, 0.72, -0.01);
    upperBody.add(head);

    g.scale.setScalar(p.scale || 1.0);
    g.userData = {
      isSharedHuman: true,
      hasPhone,
      seatSeed: index || 0,
      torso: upperBody,
      head,
      armL: armL.shoulder,
      armR: armR.shoulder,
      forearmL: armL.elbow,
      forearmR: armR.elbow
    };
    return g;
  }

  function animateWalkingHuman(mesh, walkPhase, swingAmp) {
    if (!mesh || !mesh.userData) return;
    const u = mesh.userData;
    const amp = swingAmp || 0.52;
    const swing = Math.sin(walkPhase) * amp;
    if (u.legL) u.legL.rotation.x = swing;
    if (u.legR) u.legR.rotation.x = -swing;
    // Realistic knee bend during trailing/lifting stride
    if (u.kneeL) u.kneeL.rotation.x = Math.max(0, Math.sin(walkPhase + 0.7) * 0.58);
    if (u.kneeR) u.kneeR.rotation.x = Math.max(0, Math.sin(walkPhase + Math.PI + 0.7) * 0.58);
    if (u.armL) u.armL.rotation.x = -swing * 0.78;
    if (u.armR) u.armR.rotation.x = swing * 0.78;
    if (u.forearmL) u.forearmL.rotation.x = -0.32 - Math.max(0, -swing * 0.35);
    if (u.forearmR) u.forearmR.rotation.x = -0.32 - Math.max(0, swing * 0.35);
    if (u.torso) {
      u.torso.position.y = Math.abs(Math.cos(walkPhase)) * 0.025;
      u.torso.rotation.y = Math.sin(walkPhase) * 0.05;
    }
    if (u.head) {
      u.head.rotation.y = Math.sin(walkPhase * 0.25) * 0.08;
    }
  }

  function resetHumanPose(mesh, idlePhase) {
    if (!mesh || !mesh.userData) return;
    const u = mesh.userData;
    if (u.legL) u.legL.rotation.x = 0;
    if (u.legR) u.legR.rotation.x = 0;
    if (u.kneeL) u.kneeL.rotation.x = 0;
    if (u.kneeR) u.kneeR.rotation.x = 0;
    if (u.armL) u.armL.rotation.x = 0;
    if (u.armR) u.armR.rotation.x = 0;
    if (u.forearmL) u.forearmL.rotation.x = -0.14;
    if (u.forearmR) u.forearmR.rotation.x = -0.14;
    if (u.torso) {
      u.torso.position.y = idlePhase !== undefined ? Math.sin(idlePhase * 1.8) * 0.008 : 0;
      u.torso.rotation.y = 0;
    }
    if (u.head && idlePhase !== undefined) {
      u.head.rotation.y = Math.sin(idlePhase * 0.7) * 0.22;
    }
  }

  function animateSeatedIdle(mesh, elapsed, seatIndex, roadMotion) {
    if (!mesh || !mesh.userData) return;
    const u = mesh.userData;
    const phase = elapsed + seatIndex * 1.73;
    const isObj = roadMotion && typeof roadMotion === 'object';
    const bounce = isObj ? (roadMotion.bounce || 0) : (roadMotion || 0);
    const pitch = isObj ? (roadMotion.pitch || 0) : 0;
    const roll = isObj ? (roadMotion.roll || 0) : 0;
    const paxSwayX = isObj ? (roadMotion.paxSwayX || 0) : 0;
    const paxSwayZ = isObj ? (roadMotion.paxSwayZ || 0) : 0;
    const paxBobY = isObj ? (roadMotion.paxBobY || 0) : 0;
    const seatWeight = 0.86 + (seatIndex % 4) * 0.09;
    const seatWave = Math.sin(phase * 2.1 + seatIndex * 0.65) * Math.min(0.035, Math.abs(bounce) * 0.35);

    // Soft-body upper-body sway, lateral roll & seat-cushion bobbing
    if (u.torso) {
      u.torso.rotation.x = Math.sin(phase * 1.45) * 0.018 + (paxSwayZ - pitch * 0.85) * seatWeight + bounce * 0.65 + seatWave;
      u.torso.rotation.z = Math.sin(phase * 0.55) * 0.022 + (paxSwayX - roll * 0.9) * seatWeight + seatWave * 0.6;
      u.torso.position.y = Math.max(-0.07, Math.min(0.07, paxBobY * seatWeight));
    }

    if (u.hasPhone) {
      // Alternating between scrolling on smartphone and briefly looking up out the window
      const glanceCycle = Math.sin(phase * 0.32);
      const lookingAtPhone = glanceCycle > -0.58;
      if (u.head) {
        u.head.rotation.x = (lookingAtPhone
          ? 0.28 + Math.sin(phase * 1.8) * 0.035
          : 0.02 + Math.sin(phase * 0.9) * 0.04) + paxSwayZ * 0.45 + bounce * 0.45;
        u.head.rotation.y = lookingAtPhone
          ? Math.sin(phase * 0.7) * 0.05
          : (seatIndex % 2 === 0 ? -0.35 : 0.35);
        u.head.rotation.z = paxSwayX * 0.48;
      }
      if (u.armR) {
        u.armR.rotation.x = lookingAtPhone ? -0.68 + Math.sin(phase * 1.1) * 0.02 : -0.54;
      }
      if (u.forearmR) {
        u.forearmR.rotation.x = lookingAtPhone ? -1.18 + Math.sin(phase * 3.1) * 0.045 : -0.95;
      }
      return;
    }

    // Natural head & arm idle personalities (window-gazing, nodding/chatting, relaxing)
    const personality = seatIndex % 4;
    if (personality === 0) {
      // Window gazer
      const sideSign = seatIndex % 2 === 0 ? -1 : 1;
      if (u.head) {
        u.head.rotation.y = sideSign * (0.24 + Math.sin(phase * 0.48) * 0.20);
        u.head.rotation.x = Math.sin(phase * 0.72) * 0.06 + paxSwayZ * 0.48 + bounce * 0.5;
        u.head.rotation.z = paxSwayX * 0.52;
      }
      if (u.forearmL) u.forearmL.rotation.x = -0.92 + Math.sin(phase * 0.8) * 0.05;
    } else if (personality === 1) {
      // Conversing / checking neighbor & looking ahead
      if (u.head) {
        u.head.rotation.y = Math.sin(phase * 0.75) * 0.28;
        u.head.rotation.x = Math.sin(phase * 1.9) * 0.055 + paxSwayZ * 0.45 + bounce * 0.45;
        u.head.rotation.z = paxSwayX * 0.48;
      }
      if (u.forearmR) {
        u.forearmR.rotation.x = -0.92 + Math.max(0, Math.sin(phase * 1.5)) * 0.16;
      }
    } else if (personality === 2) {
      // Drowsy traveler gently nodding off & catching balance with bus bumps
      const nod = Math.pow(Math.max(0, Math.sin(phase * 0.42)), 2);
      if (u.head) {
        u.head.rotation.x = 0.05 + nod * 0.24 + paxSwayZ * 0.65 + bounce * 0.7;
        u.head.rotation.y = Math.sin(phase * 0.25) * 0.12;
        u.head.rotation.z = paxSwayX * 0.62;
      }
    } else {
      // Calm seated gaze
      if (u.head) {
        u.head.rotation.y = Math.sin(phase * 0.52) * 0.18;
        u.head.rotation.x = Math.sin(phase * 0.9) * 0.04 + paxSwayZ * 0.45 + bounce * 0.45;
        u.head.rotation.z = paxSwayX * 0.48;
      }
    }
  }

  global.BDHumanFactory = {
    createStandingHuman,
    createSeatedHuman,
    animateWalkingHuman,
    resetHumanPose,
    animateSeatedIdle
  };
})(typeof window !== 'undefined' ? window : globalThis);
