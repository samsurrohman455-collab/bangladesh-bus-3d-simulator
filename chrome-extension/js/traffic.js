(function (global) {
  'use strict';

  const SHARED = {};

  function ensureShared() {
    if (SHARED.ready) return;
    SHARED.ready = true;
    SHARED.wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
    SHARED.rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.255, 10);
    SHARED.hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.27, 8);
    SHARED.smallWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.16, 14);
    SHARED.smallRimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.175, 10);
    SHARED.thinWheelGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.08, 14);
    SHARED.thinRimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.09, 10);
    SHARED.bigWheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 14);
    SHARED.bigRimGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.355, 10);

    SHARED.wheelMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.88, metalness: 0.08 });
    SHARED.rimMat = new THREE.MeshStandardMaterial({ color: 0xbfc8d2, roughness: 0.34, metalness: 0.62 });
    SHARED.hubMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    SHARED.glassMat = new THREE.MeshStandardMaterial({ color: 0x101c2c, roughness: 0.12, metalness: 0.72, envMapIntensity: 1.45 });
    SHARED.headLightMat = new THREE.MeshBasicMaterial({ color: 0xf7e7a6 });
    SHARED.tailLightMat = new THREE.MeshBasicMaterial({ color: 0xa82424 });
    SHARED.tailLightBrakeMat = new THREE.MeshBasicMaterial({ color: 0xf23838 });
    SHARED.amberMat = new THREE.MeshBasicMaterial({ color: 0xd98a26 });
    SHARED.darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1b232e, roughness: 0.76, metalness: 0.18 });
    SHARED.rubberMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.86, metalness: 0.08 });
    SHARED.chromeMat = new THREE.MeshStandardMaterial({ color: 0xbac4ce, roughness: 0.32, metalness: 0.68 });
    SHARED.grilleMat = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.62, metalness: 0.48 });
    SHARED.plateGreenMat = new THREE.MeshStandardMaterial({ color: 0x175434, roughness: 0.52 });
    SHARED.plateWhiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfd8, roughness: 0.55 });
    SHARED.reflectorMat = new THREE.MeshBasicMaterial({ color: 0xd46a2c });
    SHARED.driverSilhouetteMat = new THREE.MeshStandardMaterial({ color: 0x26313e, roughness: 0.85 });

    SHARED.beamPoolGeo = new THREE.PlaneGeometry(3.4, 9.5);
    SHARED.smallBeamPoolGeo = new THREE.PlaneGeometry(2.2, 6.2);
    const flareTex = global.BDTextures && global.BDTextures.createLensFlareTexture
      ? global.BDTextures.createLensFlareTexture()
      : null;
    SHARED.beamPoolMat = new THREE.MeshBasicMaterial({
      map: flareTex,
      color: 0xf6e696,
      transparent: true,
      opacity: flareTex ? 0.38 : 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  function addHeadGlow(g, isSmall, zPos) {
    const glow = new THREE.Mesh(isSmall ? SHARED.smallBeamPoolGeo : SHARED.beamPoolGeo, SHARED.beamPoolMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(0, 0.08, zPos);
    glow.visible = false;
    g.add(glow);
    return glow;
  }

  function addWheel(g, wheelsArr, x, y, z, sizeKind) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);

    let tireGeo = SHARED.wheelGeo;
    let rimGeo = SHARED.rimGeo;
    let spokeW = 0.265;
    let spokeLen = 0.36;
    if (sizeKind === 'small') {
      tireGeo = SHARED.smallWheelGeo;
      rimGeo = SHARED.smallRimGeo;
      spokeW = 0.182;
      spokeLen = 0.27;
    } else if (sizeKind === 'thin') {
      tireGeo = SHARED.thinWheelGeo;
      rimGeo = SHARED.thinRimGeo;
      spokeW = 0.095;
      spokeLen = 0.38;
    } else if (sizeKind === 'big') {
      tireGeo = SHARED.bigWheelGeo;
      rimGeo = SHARED.bigRimGeo;
      spokeW = 0.365;
      spokeLen = 0.48;
    }

    const tire = new THREE.Mesh(tireGeo, SHARED.wheelMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, SHARED.rimMat);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(SHARED.hubGeo, SHARED.hubMat);
    hub.scale.set(sizeKind === 'big' ? 1.35 : sizeKind === 'thin' ? 0.65 : 1.0, sizeKind === 'thin' ? 0.36 : sizeKind === 'big' ? 1.36 : sizeKind === 'small' ? 0.68 : 1.0, sizeKind === 'big' ? 1.35 : sizeKind === 'thin' ? 0.65 : 1.0);
    hub.rotation.z = Math.PI / 2;
    const spokeBar = new THREE.Mesh(new THREE.BoxGeometry(spokeW, spokeLen, 0.055), SHARED.hubMat);

    wg.add(tire, rim, hub, spokeBar);
    g.add(wg);
    if (wheelsArr) wheelsArr.push(wg);
    return wg;
  }

  function addLights(g, tailLightsArr, halfW, y, frontZ, rearZ, includeIndicators) {
    const hlGeo = new THREE.BoxGeometry(0.30, 0.14, 0.07);
    const tlGeo = new THREE.BoxGeometry(0.30, 0.13, 0.07);
    const indGeo = new THREE.BoxGeometry(0.11, 0.11, 0.07);
    [-halfW + 0.24, halfW - 0.24].forEach((lx) => {
      const hl = new THREE.Mesh(hlGeo, SHARED.headLightMat);
      hl.position.set(lx, y, frontZ);
      const tl = new THREE.Mesh(tlGeo, SHARED.tailLightMat);
      tl.position.set(lx, y, rearZ);
      g.add(hl, tl);
      if (tailLightsArr) tailLightsArr.push(tl);
      if (includeIndicators) {
        const indSign = lx < 0 ? -1 : 1;
        const fInd = new THREE.Mesh(indGeo, SHARED.amberMat);
        fInd.position.set(lx + indSign * 0.16, y, frontZ + 0.01);
        const rInd = new THREE.Mesh(indGeo, SHARED.amberMat);
        rInd.position.set(lx + indSign * 0.16, y + 0.02, rearZ - 0.01);
        g.add(fInd, rInd);
      }
    });
  }

  function addPlate(bg, x, y, z, isGreen, w = 0.38, h = 0.13) {
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.03),
      isGreen ? SHARED.plateGreenMat : SHARED.plateWhiteMat
    );
    plate.position.set(x, y, z);
    bg.add(plate);
  }

  function addSideMirrors(bg, halfW, y, z) {
    const geo = new THREE.BoxGeometry(0.14, 0.11, 0.09);
    const armGeo = new THREE.BoxGeometry(0.1, 0.03, 0.04);
    [-1, 1].forEach((side) => {
      const m = new THREE.Mesh(geo, SHARED.darkTrimMat);
      m.position.set(side * (halfW + 0.08), y, z);
      const arm = new THREE.Mesh(armGeo, SHARED.darkTrimMat);
      arm.position.set(side * (halfW + 0.02), y - 0.02, z + 0.02);
      bg.add(m, arm);
    });
  }

  function addInteriorDriver(bg, x, y, z) {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.22), SHARED.driverSilhouetteMat);
    torso.position.set(x, y, z);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), SHARED.driverSilhouetteMat);
    head.position.set(x, y + 0.27, z);
    bg.add(torso, head);
  }

  function buildTrafficMesh(kind, variantIdx) {
    ensureShared();
    const g = new THREE.Group();
    const bg = new THREE.Group(); // Body group for soft suspension bounce/pitch
    g.add(bg);
    const wheels = [];
    const tailLights = [];
    const BodyMatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    if (kind === 'cng') {
      const bodyMat = new BodyMatClass({ color: 0x1b6338, roughness: 0.32, metalness: 0.24, envMapIntensity: 1.25 });
      if (BodyMatClass === THREE.MeshPhysicalMaterial) {
        bodyMat.clearcoat = 0.62;
        bodyMat.clearcoatRoughness = 0.16;
      }
      const trimYellowMat = new THREE.MeshStandardMaterial({ color: 0xd19c26, roughness: 0.42, metalness: 0.18 });
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e2630, roughness: 0.72 });

      // Main rear passenger tub & sculpted tapered nose
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 1.72), bodyMat);
      body.position.set(0, 0.72, 0.28);
      body.castShadow = true;
      body.receiveShadow = true;
      bg.add(body);

      const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 0.72), bodyMat);
      frontCowl.position.set(0, 0.68, -0.78);
      frontCowl.castShadow = true;
      bg.add(frontCowl);

      const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.36), bodyMat);
      noseSlope.position.set(0, 0.82, -1.04);
      noseSlope.rotation.x = 0.42;
      bg.add(noseSlope);

      // Iconic Dhaka CNG yellow bumper & side accent band
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 0.2), trimYellowMat);
      bumper.position.set(0, 0.38, -1.14);
      const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 0.14), SHARED.chromeMat);
      rearBumper.position.set(0, 0.38, 1.18);
      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.39, 0.12, 1.68), trimYellowMat);
      sideStripe.position.set(0, 0.86, 0.28);
      bg.add(bumper, rearBumper, sideStripe);

      // Rounded canopy top & windshield frame + safety side grille bars
      const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 1.88), canopyMat);
      canopyTop.position.set(0, 1.82, 0.14);
      canopyTop.castShadow = true;
      const canopyBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.22), canopyMat);
      canopyBack.position.set(0, 1.46, 1.04);
      const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.08), SHARED.glassMat);
      wsFrame.position.set(0, 1.38, -0.74);
      wsFrame.rotation.x = 0.22;
      bg.add(canopyTop, canopyBack, wsFrame);

      // Side security grille pillars + front wheel mudguard
      [-0.65, 0.65].forEach((sx) => {
        const postF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), SHARED.darkTrimMat);
        postF.position.set(sx, 1.44, -0.58);
        const postM = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), SHARED.darkTrimMat);
        postM.position.set(sx, 1.44, 0.18);
        const gateBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.78), SHARED.chromeMat);
        gateBar.position.set(sx, 1.24, 0.56);
        bg.add(postF, postM, gateBar);
      });
      const fenderF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.46), bodyMat);
      fenderF.position.set(0, 0.52, -0.96);
      bg.add(fenderF);

      addInteriorDriver(bg, 0, 1.06, -0.22);
      addSideMirrors(bg, 0.62, 1.36, -0.68);
      addPlate(bg, 0, 0.58, 1.16, true, 0.34, 0.12);
      addPlate(bg, 0, 0.44, -1.24, true, 0.30, 0.11);

      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), SHARED.headLightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(0, 0.74, -1.16);
      bg.add(hl);
      addLights(bg, tailLights, 0.60, 0.64, -1.16, 1.16, true);
      addWheel(g, wheels, 0, 0.28, -0.96, 'small');
      addWheel(g, wheels, -0.68, 0.28, 0.78, 'small');
      addWheel(g, wheels, 0.68, 0.28, 0.78, 'small');
      const headGlow = addHeadGlow(g, true, -4.2);
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.28, tailLights, headGlow, radius: 1.5, baseSpeed: 10.8 };
    }

    if (kind === 'rickshaw') {
      const seatColors = [0xa1263d, 0x226348, 0xb56821, 0x5c3a82];
      const hoodColors = [0x2a4f87, 0xa32929, 0x206963, 0x9c2c61];
      const frameColor = [0x155e42, 0x8f2424, 0x1d4e7a, 0x8a5216][variantIdx % 4];
      const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.45, metalness: 0.25 });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 1.15), SHARED.darkTrimMat);
      chassis.position.set(0, 0.44, 0.22);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.1), frameMat);
      stem.position.set(0, 0.68, -0.66);
      stem.rotation.x = -0.25;
      const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.05), SHARED.chromeMat);
      handlebar.position.set(0, 0.98, -0.58);
      bg.add(chassis, stem, handlebar);

      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.46, 0.96),
        new THREE.MeshStandardMaterial({ color: seatColors[variantIdx % seatColors.length], roughness: 0.55 })
      );
      seat.position.set(0, 0.72, 0.48);
      seat.castShadow = true;
      bg.add(seat);

      // Decorative painted rear rickshaw art panel & footrest
      const artBack = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.36, 0.07),
        new THREE.MeshStandardMaterial({ color: hoodColors[(variantIdx + 1) % hoodColors.length], roughness: 0.48 })
      );
      artBack.position.set(0, 0.72, 0.98);
      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.72, 1.12),
        new THREE.MeshStandardMaterial({ color: hoodColors[variantIdx % hoodColors.length], roughness: 0.45 })
      );
      hood.position.set(0, 1.38, 0.56);
      hood.castShadow = true;
      const hoodRib = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.14), SHARED.chromeMat);
      hoodRib.position.set(0, 1.56, 0.04);
      bg.add(artBack, hood, hoodRib);

      if (global.BDHumanFactory) {
        const puller = global.BDHumanFactory.createSeatedHuman(variantIdx, { role: 'rickshaw' });
        puller.position.set(0, 0.88, -0.45);
        puller.rotation.y = Math.PI;
        bg.add(puller);
        if (variantIdx % 2 === 0) {
          const pax = global.BDHumanFactory.createSeatedHuman(variantIdx + 4);
          pax.position.set(0, 0.94, 0.44);
          pax.rotation.y = Math.PI;
          bg.add(pax);
        }
      } else {
        const rider = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.35), new THREE.MeshStandardMaterial({ color: 0xd98a26 }));
        rider.position.set(0, 1.05, -0.55);
        bg.add(rider);
      }
      addWheel(g, wheels, 0, 0.30, -0.82, 'thin');
      addWheel(g, wheels, -0.62, 0.30, 0.55, 'thin');
      addWheel(g, wheels, 0.62, 0.30, 0.55, 'thin');
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.30, tailLights, radius: 1.3, baseSpeed: 5.4 };
    }

    if (kind === 'bicycle') {
      const frameMat = new THREE.MeshStandardMaterial({ color: [0x146c63, 0x8c2929, 0x224a7a][variantIdx % 3], roughness: 0.42, metalness: 0.35 });
      const topTube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.72), frameMat);
      topTube.position.set(0, 0.76, -0.02);
      const downTube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.76), frameMat);
      downTube.position.set(0, 0.56, -0.14);
      downTube.rotation.x = 0.52;
      const seatTube = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.06), frameMat);
      seatTube.position.set(0, 0.62, 0.22);
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.07), frameMat);
      fork.position.set(0, 0.56, -0.52);
      fork.rotation.x = -0.22;
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.04), SHARED.chromeMat);
      handleBar.position.set(0, 0.92, -0.46);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.24), SHARED.darkTrimMat);
      saddle.position.set(0, 0.90, 0.24);
      bg.add(topTube, downTube, seatTube, fork, handleBar, saddle);

      if (global.BDHumanFactory) {
        const rider = global.BDHumanFactory.createSeatedHuman(variantIdx + 2, { role: 'biker' });
        rider.position.set(0, 0.9, 0.06);
        rider.rotation.y = Math.PI;
        bg.add(rider);
      } else {
        const rider = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.85, 0.32), SHARED.plateWhiteMat);
        rider.position.set(0, 1.18, 0.05);
        bg.add(rider);
      }
      addWheel(g, wheels, 0, 0.30, -0.62, 'thin');
      addWheel(g, wheels, 0, 0.30, 0.62, 'thin');
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.30, tailLights, radius: 1.0, baseSpeed: 4.6 };
    }

    if (kind === 'bike') {
      const bikeColors = [0x9e2525, 0x264882, 0x161c26, 0x1f5c45];
      const paintMat = new BodyMatClass({ color: bikeColors[variantIdx % bikeColors.length], roughness: 0.24, metalness: 0.42, envMapIntensity: 1.3 });
      if (BodyMatClass === THREE.MeshPhysicalMaterial) {
        paintMat.clearcoat = 0.82;
        paintMat.clearcoatRoughness = 0.1;
      }

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 1.25), SHARED.darkTrimMat);
      chassis.position.set(0, 0.52, 0.02);
      chassis.castShadow = true;
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.54), paintMat);
      tank.position.set(0, 0.78, -0.22);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.68), SHARED.rubberMat);
      seat.position.set(0, 0.74, 0.32);
      const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.34), paintMat);
      cowl.position.set(0, 0.88, -0.68);
      cowl.rotation.x = 0.28;
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.10), SHARED.chromeMat);
      fork.position.set(0, 0.58, -0.60);
      fork.rotation.x = -0.25;
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.85, 8), SHARED.chromeMat);
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(0.22, 0.36, 0.42);
      const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.04, 0.05), SHARED.darkTrimMat);
      handlebar.position.set(0, 0.96, -0.46);
      bg.add(chassis, tank, seat, cowl, fork, exhaust, handlebar);

      if (global.BDHumanFactory) {
        const rider = global.BDHumanFactory.createSeatedHuman(variantIdx, { role: 'biker' });
        rider.position.set(0, 0.92, 0.14);
        rider.rotation.y = Math.PI;
        bg.add(rider);
      } else {
        const rider = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.84, 0.42), SHARED.darkTrimMat);
        rider.position.set(0, 1.18, 0.12);
        bg.add(rider);
      }
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.08), SHARED.headLightMat);
      hl.position.set(0, 0.84, -0.86);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), SHARED.tailLightMat);
      tl.position.set(0, 0.78, 0.86);
      tailLights.push(tl);
      bg.add(hl, tl);
      addWheel(g, wheels, 0, 0.28, -0.68, 'small');
      addWheel(g, wheels, 0, 0.28, 0.68, 'small');
      const headGlow = addHeadGlow(g, true, -3.9);
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.28, tailLights, headGlow, radius: 1.1, baseSpeed: 14.5 };
    }

    if (kind === 'pickup') {
      const cabColors = [0x264882, 0xb56a21, 0xc2c9d1, 0x1f5c45];
      const cabMat = new BodyMatClass({ color: cabColors[variantIdx % cabColors.length], roughness: 0.26, metalness: 0.30, envMapIntensity: 1.28 });
      if (BodyMatClass === THREE.MeshPhysicalMaterial) {
        cabMat.clearcoat = 0.76;
        cabMat.clearcoatRoughness = 0.12;
      }
      const bedMat = new THREE.MeshStandardMaterial({ color: 0x225946, roughness: 0.58, metalness: 0.16, envMapIntensity: 0.9 });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 4.35), SHARED.darkTrimMat);
      chassis.position.set(0, 0.44, 0.05);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.22, 1.62), cabMat);
      cab.position.set(0, 1.14, -1.08);
      cab.castShadow = true;
      cab.receiveShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.56, 0.64), cabMat);
      hood.position.set(0, 0.84, -2.02);
      hood.rotation.x = 0.08;
      hood.castShadow = true;
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.06), SHARED.grilleMat);
      grille.position.set(0, 0.78, -2.35);
      const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.20, 0.16), SHARED.darkTrimMat);
      fBumper.position.set(0, 0.46, -2.32);
      const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.20, 0.14), SHARED.darkTrimMat);
      rBumper.position.set(0, 0.46, 2.34);

      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.62, 0.08), SHARED.glassMat);
      ws.position.set(0, 1.42, -1.89);
      ws.rotation.x = 0.22;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.91, 0.48, 1.05), SHARED.glassMat);
      sideGlass.position.set(0, 1.42, -1.06);

      // Open cargo bed + side safety rails (Bangladeshi pickup dala)
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.76, 2.52), bedMat);
      bed.position.set(0, 0.92, 1.02);
      bed.castShadow = true;
      bed.receiveShadow = true;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.48), SHARED.chromeMat);
      railL.position.set(-0.92, 1.48, 1.02);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 2.48), SHARED.chromeMat);
      railR.position.set(0.92, 1.48, 1.02);
      const reflectorStrip = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.10, 0.04), SHARED.reflectorMat);
      reflectorStrip.position.set(0, 0.68, 2.30);
      bg.add(chassis, cab, hood, grille, fBumper, rBumper, ws, sideGlass, bed, railL, railR, reflectorStrip);

      addInteriorDriver(bg, 0.42, 1.18, -1.16);
      addSideMirrors(bg, 0.94, 1.32, -1.55);
      addPlate(bg, 0, 0.56, -2.38, false, 0.42, 0.13);
      addPlate(bg, 0, 0.56, 2.38, false, 0.42, 0.13);
      addLights(bg, tailLights, 0.92, 0.74, -2.35, 2.30, true);
      addWheel(g, wheels, -0.96, 0.36, -1.38, 'normal');
      addWheel(g, wheels, 0.96, 0.36, -1.38, 'normal');
      addWheel(g, wheels, -0.96, 0.36, 1.35, 'normal');
      addWheel(g, wheels, 0.96, 0.36, 1.35, 'normal');
      const headGlow = addHeadGlow(g, false, -6.8);
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.36, tailLights, headGlow, radius: 2.3, baseSpeed: 14.8 };
    }

    if (kind === 'truck') {
      const cabColors = [0xbd791e, 0xa32929, 0x235e7a, 0x205c45];
      const cargoColors = [0x245954, 0x8f2836, 0x264882, 0x9c5e1a];
      const cabMat = new BodyMatClass({ color: cabColors[variantIdx % cabColors.length], roughness: 0.3, metalness: 0.28, envMapIntensity: 1.24 });
      if (BodyMatClass === THREE.MeshPhysicalMaterial) {
        cabMat.clearcoat = 0.70;
        cabMat.clearcoatRoughness = 0.14;
      }
      const cargoMat = new THREE.MeshStandardMaterial({ color: cargoColors[variantIdx % cargoColors.length], roughness: 0.58, metalness: 0.14, envMapIntensity: 0.88 });
      const folkYellowMat = new THREE.MeshStandardMaterial({ color: 0xd49b28, roughness: 0.45 });
      const folkRedMat = new THREE.MeshStandardMaterial({ color: 0xa1283a, roughness: 0.45 });

      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.32, 7.1), SHARED.darkTrimMat);
      frame.position.set(0, 0.58, 0.1);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.30, 1.98, 1.96), cabMat);
      cab.position.set(0, 1.62, -2.28);
      cab.castShadow = true;
      cab.receiveShadow = true;
      // Classic Bangladeshi Tata/Bedford protruding truck nose + sun visor
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.05, 0.65), cabMat);
      nose.position.set(0, 1.18, -3.38);
      nose.castShadow = true;
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 0.08), SHARED.grilleMat);
      grille.position.set(0, 1.14, -3.72);
      const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.10), SHARED.chromeMat);
      grilleBar.position.set(0, 1.14, -3.72);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.34), folkYellowMat);
      visor.position.set(0, 2.54, -3.28);
      visor.rotation.x = 0.24;
      const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.26, 0.22), folkYellowMat);
      fBumper.position.set(0, 0.58, -3.74);

      const ws = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 0.08), SHARED.glassMat);
      ws.position.set(0, 2.02, -3.26);
      const sideCabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.33, 0.64, 1.25), SHARED.glassMat);
      sideCabGlass.position.set(0, 2.02, -2.25);

      // Detailed colourful BD truck cargo box (wooden ribs + folk stripes + optional tarp crown)
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.95, 4.98), cargoMat);
      cargo.position.set(0, 1.72, 1.28);
      cargo.castShadow = true;
      cargo.receiveShadow = true;
      const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.28, 5.00), folkRedMat);
      stripe1.position.set(0, 1.38, 1.28);
      const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 5.00), folkYellowMat);
      stripe2.position.set(0, 2.15, 1.28);
      bg.add(frame, cab, nose, grille, grilleBar, visor, fBumper, ws, sideCabGlass, cargo, stripe1, stripe2);

      for (let rz = -0.8; rz <= 3.3; rz += 1.02) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.50, 1.92, 0.08), SHARED.darkTrimMat);
        rib.position.set(0, 1.72, rz);
        bg.add(rib);
      }
      if (variantIdx % 2 === 0) {
        const tarp = new THREE.Mesh(
          new THREE.BoxGeometry(2.34, 0.56, 4.82),
          new THREE.MeshStandardMaterial({ color: 0x2c4b6e, roughness: 0.85 })
        );
        tarp.position.set(0, 2.92, 1.28);
        tarp.castShadow = true;
        bg.add(tarp);
      }

      // Rear underride safety bar & mudflaps
      const rearBar = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.18, 0.16), folkYellowMat);
      rearBar.position.set(0, 0.54, 3.78);
      bg.add(rearBar);

      addInteriorDriver(bg, 0.56, 1.72, -2.42);
      addSideMirrors(bg, 1.15, 1.92, -3.12);
      addPlate(bg, 0, 0.82, -3.76, false, 0.48, 0.14);
      addPlate(bg, 0, 0.78, 3.80, false, 0.48, 0.14);
      addLights(bg, tailLights, 1.08, 0.82, -3.74, 3.78, true);
      addWheel(g, wheels, -1.16, 0.48, -2.55, 'big');
      addWheel(g, wheels, 1.16, 0.48, -2.55, 'big');
      addWheel(g, wheels, -1.16, 0.48, 0.9, 'big');
      addWheel(g, wheels, 1.16, 0.48, 0.9, 'big');
      addWheel(g, wheels, -1.16, 0.48, 2.45, 'big');
      addWheel(g, wheels, 1.16, 0.48, 2.45, 'big');
      const headGlow = addHeadGlow(g, false, -8.2);
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.48, tailLights, headGlow, radius: 3.1, baseSpeed: 13.0 };
    }

    if (kind === 'bus') {
      const liveries = [
        { p: 0x1c5c45, a: 0xd8dfd8, s: 0xb8333a },
        { p: 0xa8431e, a: 0xeadfce, s: 0x24467c },
        { p: 0x264882, a: 0xe3e8ef, s: 0xc99224 },
        { p: 0x7d2138, a: 0xebe0e3, s: 0x20684d },
        { p: 0x215954, a: 0xe0e8e6, s: 0xc26e22 }
      ];
      const liv = liveries[variantIdx % liveries.length];
      const busMat = new BodyMatClass({ color: liv.p, roughness: 0.22, metalness: 0.30, envMapIntensity: 1.32 });
      if (BodyMatClass === THREE.MeshPhysicalMaterial) {
        busMat.clearcoat = 0.82;
        busMat.clearcoatRoughness = 0.10;
      }
      const accentMat = new THREE.MeshStandardMaterial({ color: liv.a, roughness: 0.34, metalness: 0.18 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: liv.s, roughness: 0.32, metalness: 0.22 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.66, 9.75), busMat);
      body.position.y = 1.78;
      body.castShadow = true;
      body.receiveShadow = true;
      const accentBand = new THREE.Mesh(new THREE.BoxGeometry(2.51, 0.32, 9.45), accentMat);
      accentBand.position.set(0, 1.46, 0.05);
      const liveryStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.14, 9.25), stripeMat);
      liveryStripe.position.set(0, 1.22, 0.05);

      const frontMask = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.02, 0.12), SHARED.darkTrimMat);
      frontMask.position.set(0, 1.02, -4.88);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.08), SHARED.chromeMat);
      grille.position.set(0, 0.92, -4.93);
      const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.28, 0.24), SHARED.darkTrimMat);
      fBumper.position.set(0, 0.56, -4.90);
      const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.28, 0.22), SHARED.darkTrimMat);
      rBumper.position.set(0, 0.56, 4.90);

      // Wrap-around dark tinted windows + angled front windshield + vertical window pillars
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.51, 1.06, 8.95), SHARED.glassMat);
      win.position.set(0, 2.34, 0.05);
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.24, 0.10), SHARED.glassMat);
      frontWin.position.set(0, 2.30, -4.87);
      frontWin.rotation.x = 0.06;
      const destBoard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.20, 0.06), SHARED.amberMat);
      destBoard.position.set(0, 2.94, -4.91);

      const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 3.65), accentMat);
      acPod.position.set(0, 3.24, -0.35);
      acPod.castShadow = true;
      const acGrille = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.30, 2.15), SHARED.darkTrimMat);
      acGrille.position.set(0, 3.25, -0.35);

      bg.add(body, accentBand, liveryStripe, frontMask, grille, fBumper, rBumper, win, frontWin, destBoard, acPod, acGrille);
      for (let pz = -3.5; pz <= 3.6; pz += 1.42) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.53, 1.08, 0.11), SHARED.darkTrimMat);
        pillar.position.set(0, 2.34, pz);
        bg.add(pillar);
      }

      addInteriorDriver(bg, 0.64, 1.92, -3.95);
      addSideMirrors(bg, 1.26, 2.18, -4.78);
      addPlate(bg, 0, 0.66, -4.96, false, 0.52, 0.15);
      addPlate(bg, 0, 0.68, 4.96, false, 0.52, 0.15);
      addLights(bg, tailLights, 1.12, 0.88, -4.92, 4.92, true);
      addWheel(g, wheels, -1.2, 0.48, -2.9, 'big');
      addWheel(g, wheels, 1.2, 0.48, -2.9, 'big');
      addWheel(g, wheels, -1.2, 0.48, 2.8, 'big');
      addWheel(g, wheels, 1.2, 0.48, 2.8, 'big');
      const headGlow = addHeadGlow(g, false, -9.6);
      return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.48, tailLights, headGlow, radius: 4.1, baseSpeed: 17.8 };
    }

    // Car: 0 = Sedan (Corolla/Axio), 1 = SUV (Prado/Pajero), 2 = Microbus (Hiace/Noah)
    const carColors = [0xc2c8ce, 0x343d48, 0x899098, 0x253e6b, 0x7d2326, 0x225452, 0x1c1e22];
    const carStyle = variantIdx % 3;
    const isSuv = carStyle === 1;
    const isMicro = carStyle === 2;
    const carCol = carColors[variantIdx % carColors.length];
    const bodyMat = new BodyMatClass({ color: carCol, roughness: 0.16, metalness: 0.38, envMapIntensity: 1.4 });
    if (BodyMatClass === THREE.MeshPhysicalMaterial) {
      bodyMat.clearcoat = 0.92;
      bodyMat.clearcoatRoughness = 0.08;
    }

    const bodyLen = isMicro ? 4.65 : isSuv ? 4.45 : 4.35;
    const bodyW = isMicro ? 1.92 : 1.88;
    const carBody = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW, isMicro ? 0.94 : 0.72, bodyLen),
      bodyMat
    );
    carBody.position.y = isMicro ? 0.76 : 0.68;
    carBody.castShadow = true;
    carBody.receiveShadow = true;
    bg.add(carBody);

    if (isMicro) {
      // Hiace / Noah Microbus (very common on BD highways)
      const upperVan = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.78, 3.85), bodyMat);
      upperVan.position.set(0, 1.56, 0.34);
      upperVan.castShadow = true;
      const frontSlope = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.72, 0.76), SHARED.glassMat);
      frontSlope.position.set(0, 1.48, -1.78);
      frontSlope.rotation.x = 0.38;
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.56, 3.45), SHARED.glassMat);
      sideGlass.position.set(0, 1.54, 0.34);
      const roofRackL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 2.95), SHARED.darkTrimMat);
      roofRackL.position.set(-0.68, 1.98, 0.4);
      const roofRackR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 2.95), SHARED.darkTrimMat);
      roofRackR.position.set(0.68, 1.98, 0.4);
      bg.add(upperVan, frontSlope, sideGlass, roofRackL, roofRackR);
    } else {
      const cabLen = isSuv ? 2.95 : 2.15;
      const cabZ = isSuv ? 0.35 : 0.18;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, isSuv ? 0.74 : 0.62, cabLen), bodyMat);
      cabin.position.set(0, isSuv ? 1.42 : 1.32, cabZ);
      cabin.castShadow = true;
      cabin.receiveShadow = true;

      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.70, isSuv ? 0.54 : 0.46, cabLen - 0.16), SHARED.glassMat);
      glassBand.position.set(0, isSuv ? 1.42 : 1.32, cabZ);

      // Sloped windshield & rear glass + B/C pillars for true automotive silhouette
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 0.08), SHARED.glassMat);
      frontGlass.position.set(0, isSuv ? 1.38 : 1.28, cabZ - cabLen * 0.5 - 0.12);
      frontGlass.rotation.x = isSuv ? 0.42 : 0.58;
      const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.52, 0.08), SHARED.glassMat);
      rearGlass.position.set(0, isSuv ? 1.38 : 1.26, cabZ + cabLen * 0.5 + 0.10);
      rearGlass.rotation.x = isSuv ? -0.30 : -0.58;
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(1.72, isSuv ? 0.56 : 0.48, 0.14), SHARED.darkTrimMat);
      bPillar.position.set(0, isSuv ? 1.42 : 1.32, cabZ - 0.05);
      bg.add(cabin, glassBand, frontGlass, rearGlass, bPillar);

      if (isSuv) {
        const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12), SHARED.darkTrimMat);
        spare.rotation.x = Math.PI / 2;
        spare.position.set(0, 1.04, 2.30);
        bg.add(spare);
      }
    }

    const frontZ = -(bodyLen * 0.5);
    const rearZ = bodyLen * 0.5;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 0.06), SHARED.grilleMat);
    grille.position.set(0, 0.66, frontZ - 0.02);
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.22, 0.16), SHARED.darkTrimMat);
    fBumper.position.set(0, 0.42, frontZ);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.22, 0.16), SHARED.darkTrimMat);
    rBumper.position.set(0, 0.42, rearZ);
    bg.add(grille, fBumper, rBumper);

    addInteriorDriver(bg, 0.38, isMicro ? 1.28 : 1.14, isMicro ? -1.12 : -0.12);
    addSideMirrors(bg, bodyW * 0.5, isMicro ? 1.24 : 1.08, isMicro ? -1.62 : -0.78);
    addPlate(bg, 0, 0.48, frontZ - 0.06, false, 0.40, 0.12);
    addPlate(bg, 0, 0.58, rearZ + 0.05, false, 0.40, 0.12);
    addLights(bg, tailLights, bodyW * 0.47, 0.72, frontZ - 0.02, rearZ + 0.02, true);
    addWheel(g, wheels, -0.94, 0.36, -1.32, 'normal');
    addWheel(g, wheels, 0.94, 0.36, -1.32, 'normal');
    addWheel(g, wheels, -0.94, 0.36, 1.32, 'normal');
    addWheel(g, wheels, 0.94, 0.36, 1.32, 'normal');

    const headGlow = addHeadGlow(g, false, isSuv ? -6.9 : -6.8);
    return { mesh: g, bodyGroup: bg, wheels, wheelRadius: 0.36, tailLights, headGlow, radius: 2.3, baseSpeed: isSuv ? 16.5 : isMicro ? 15.8 : 17.6 };
  }

  class TrafficManager {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;
      this.vehicles = [];
      this.activeCount = 20;
      this.poolTypes = [
        'car', 'cng', 'car', 'pickup', 'bike', 'bus', 'car', 'truck',
        'car', 'cng', 'car', 'bike', 'pickup', 'bus', 'car', 'truck',
        'car', 'rickshaw', 'cng', 'car'
      ];
      this.nodeEdgesMap = new Map();
      this._globalHornCooldown = 2.0;
      this.buildAdjacency();
      this.spawnAll(40);
    }

    getVehicleMass(kind) {
      switch (kind) {
        case 'bicycle': return 0.1;
        case 'bike': return 0.14;
        case 'rickshaw': return 0.15;
        case 'cng': return 0.24;
        case 'car': return 0.48;
        case 'pickup': return 0.58;
        case 'truck': return 1.35;
        case 'bus': return 1.5;
        default: return 0.5;
      }
    }

    resetVehicleKnockState(v) {
      v.pushOffsetX = 0;
      v.pushOffsetZ = 0;
      v.pushVelX = 0;
      v.pushVelZ = 0;
      v.pushYaw = 0;
      v.pushSpinVel = 0;
      v.knockTimer = 0;
    }

    buildAdjacency() {
      const edges = this.world.roadEdges;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (!this.nodeEdgesMap.has(e.from)) this.nodeEdgesMap.set(e.from, []);
        if (!this.nodeEdgesMap.has(e.to)) this.nodeEdgesMap.set(e.to, []);
        this.nodeEdgesMap.get(e.from).push(i);
        this.nodeEdgesMap.get(e.to).push(i);
      }
    }

    getEdgeDistSqToPoint(edge, px, pz) {
      const samples = edge.samples;
      if (!samples || !samples.length) return Infinity;
      let best = Infinity;
      const step = Math.max(1, Math.floor(samples.length / 8));
      for (let i = 0; i < samples.length; i += step) {
        const s = samples[i];
        const dSq = (s.x - px) ** 2 + (s.z - pz) ** 2;
        if (dSq < best) best = dSq;
      }
      const last = samples[samples.length - 1];
      const lastD = (last.x - px) ** 2 + (last.z - pz) ** 2;
      return Math.min(best, lastD);
    }

    findNearestEdges(px, pz, maxCount) {
      const edges = this.world.roadEdges;
      const scored = [];
      for (let i = 0; i < edges.length; i++) {
        scored.push({ idx: i, dSq: this.getEdgeDistSqToPoint(edges[i], px, pz) });
      }
      scored.sort((a, b) => a.dSq - b.dSq);
      return scored.slice(0, Math.min(maxCount, scored.length));
    }

    laneForVehicle(kind, dir, edge) {
      const isSlow = kind === 'rickshaw' || kind === 'bicycle';
      const isVillage = edge && edge.type === 'village';
      // Keep slow rickshaws/bicycles far left on the road shoulder so highway cars pass freely
      const base = isSlow ? (isVillage ? 3.5 : 5.4) : (isVillage ? 2.2 : 3.15);
      return dir > 0 ? -base : base;
    }

    isSpaceClearOnEdge(edgeIdx, dir, t, minMeters, excludeVehicle) {
      const edge = this.world.roadEdges[edgeIdx];
      if (!edge) return true;
      for (let i = 0; i < this.activeCount && i < this.vehicles.length; i++) {
        const other = this.vehicles[i];
        if (other === excludeVehicle || other.edgeIndex !== edgeIdx || other.dir !== dir) continue;
        if (Math.abs(other.t - t) * edge.dist < minMeters) return false;
      }
      return true;
    }

    spawnAll(maxCount) {
      const edges = this.world.roadEdges;
      if (!edges || !edges.length) return;
      for (let i = 0; i < maxCount; i++) {
        const kind = this.poolTypes[i % this.poolTypes.length];
        const built = buildTrafficMesh(kind, i);
        const edgeIdx = i % edges.length;
        const edge = edges[edgeIdx];
        const dir = i % 2 === 0 ? 1 : -1;
        const baseLane = this.laneForVehicle(kind, dir, edge);

        this.scene.add(built.mesh);
        const vObj = {
          kind,
          mass: this.getVehicleMass(kind),
          mesh: built.mesh,
          bodyGroup: built.bodyGroup || null,
          wheels: built.wheels || null,
          wheelRadius: built.wheelRadius || 0.36,
          tailLights: built.tailLights || null,
          headGlow: built.headGlow || null,
          radius: built.radius,
          baseSpeed: built.baseSpeed,
          currentSpeed: built.baseSpeed,
          edgeIndex: edgeIdx,
          dir,
          baseLane,
          laneOffset: baseLane,
          overtakeTimer: 0,
          hornYieldTimer: 0,
          _suspPhase: i * 0.9,
          _prevSpeed: built.baseSpeed,
          _isBraking: false,
          t: (0.08 + (i * 0.13)) % 0.86,
          x: edge.p1.x,
          y: 0,
          z: edge.p1.z
        };
        this.resetVehicleKnockState(vObj);
        this.vehicles.push(vObj);
      }
      this.populateNear(0, 0);
    }

    populateNear(px, pz) {
      const edges = this.world.roadEdges;
      if (!edges || !edges.length) return;
      const nearest = this.findNearestEdges(px, pz, 6);
      if (!nearest.length) return;

      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        // Spread traffic across nearest 4–6 roads so no single road gets congested
        const edgeRank = i % Math.min(4, nearest.length);
        const chosenEdgeIdx = nearest[edgeRank].idx;
        const edge = edges[chosenEdgeIdx];

        v.edgeIndex = chosenEdgeIdx;
        v.dir = i % 2 === 0 ? 1 : -1;
        v.baseLane = this.laneForVehicle(v.kind, v.dir, edge);
        v.laneOffset = v.baseLane;
        v.currentSpeed = v.baseSpeed;
        v.overtakeTimer = 0;
        v.hornYieldTimer = 0;
        v.stuckTimer = 0;
        this.resetVehicleKnockState(v);

        // Evenly distribute along road while staying > 55 units from player and > 42 units from other AI
        let chosenT = (0.06 + ((i * 0.217) % 0.88));
        let bestPt = this.sampleEdge(edge, chosenT);
        for (let attempt = 0; attempt < 12; attempt++) {
          const candT = (0.06 + ((i * 0.13 + attempt * 0.09) % 0.88));
          const pt = this.sampleEdge(edge, candT);
          const dSq = (pt.x - px) ** 2 + (pt.z - pz) ** 2;
          if (dSq > 55 * 55 && dSq < 560 * 560 && this.isSpaceClearOnEdge(chosenEdgeIdx, v.dir, candT, 45, v)) {
            chosenT = candT;
            bestPt = pt;
            break;
          }
        }
        v.t = chosenT;
        v.x = bestPt.x + bestPt.rx * v.laneOffset;
        v.y = bestPt.y;
        v.z = bestPt.z + bestPt.rz * v.laneOffset;
        v.mesh.position.set(v.x, v.y, v.z);
        const mx = v.dir > 0 ? bestPt.tx : -bestPt.tx;
        const mz = v.dir > 0 ? bestPt.tz : -bestPt.tz;
        v.mesh.rotation.y = Math.atan2(-mx, -mz);
        const ndSq = (v.x - px) ** 2 + (v.z - pz) ** 2;
        v.mesh.visible = i < this.activeCount && ndSq < 600 * 600;
        if (v.headGlow) v.headGlow.visible = false;
      }
    }

    setDensity(count) {
      this.activeCount = Math.min(count, this.vehicles.length);
      for (let i = 0; i < this.vehicles.length; i++) {
        if (i >= this.activeCount) {
          this.vehicles[i].mesh.visible = false;
          if (this.vehicles[i].headGlow) this.vehicles[i].headGlow.visible = false;
        }
      }
    }

    sampleEdge(edge, t) {
      const clampedT = Math.max(0, Math.min(1, t));
      const idxF = clampedT * (edge.samples.length - 1);
      const i0 = Math.floor(idxF);
      const i1 = Math.min(edge.samples.length - 1, i0 + 1);
      const frac = idxF - i0;
      const s0 = edge.samples[i0];
      const s1 = edge.samples[i1];
      return {
        x: s0.x + (s1.x - s0.x) * frac,
        y: s0.y + (s1.y - s0.y) * frac,
        z: s0.z + (s1.z - s0.z) * frac,
        tx: s0.tx,
        tz: s0.tz,
        rx: s0.rx,
        rz: s0.rz
      };
    }

    relocateVehicleNear(v, idx, px, pz, nearestEdges) {
      const edges = this.world.roadEdges;
      if (!nearestEdges.length) return;
      const pickSlot = (idx + Math.floor(Math.random() * 4)) % Math.min(5, nearestEdges.length);
      const edgeIdx = nearestEdges[pickSlot].idx;
      const edge = edges[edgeIdx];

      for (let attempt = 0; attempt < 10; attempt++) {
        const candT = 0.06 + Math.random() * 0.88;
        const pt = this.sampleEdge(edge, candT);
        const dSq = (pt.x - px) ** 2 + (pt.z - pz) ** 2;
        const candDir = Math.random() < 0.5 ? 1 : -1;
        if (dSq > 125 * 125 && dSq < 560 * 560 && this.isSpaceClearOnEdge(edgeIdx, candDir, candT, 45, v)) {
          v.edgeIndex = edgeIdx;
          v.dir = candDir;
          v.baseLane = this.laneForVehicle(v.kind, v.dir, edge);
          v.laneOffset = v.baseLane;
          v.t = candT;
          v.currentSpeed = v.baseSpeed;
          v.overtakeTimer = 0;
          v.hornYieldTimer = 0;
          v.stuckTimer = 0;
          this.resetVehicleKnockState(v);
          v.x = pt.x + pt.rx * v.laneOffset;
          v.y = pt.y;
          v.z = pt.z + pt.rz * v.laneOffset;
          v.mesh.position.set(v.x, v.y, v.z);
          return;
        }
      }
    }

    update(dt, playerBus, sound, lightsOn) {
      const clampedDt = Math.min(dt, 0.05);
      const edges = this.world.roadEdges;
      if (!edges || !edges.length) return;
      const showHeadGlow = Boolean(lightsOn);

      if (this._globalHornCooldown > 0) this._globalHornCooldown -= clampedDt;

      const refX = playerBus ? playerBus.x : 0;
      const refZ = playerBus ? playerBus.z : 0;
      const playerHorning = Boolean(playerBus && playerBus.isHorning);
      const pFx = playerBus ? -Math.sin(playerBus.yaw || 0) : 0;
      const pFz = playerBus ? -Math.cos(playerBus.yaw || 0) : -1;
      const pRx = -pFz;
      const pRz = pFx;
      let nearestEdges = null;

      for (let i = 0; i < this.activeCount && i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        if (v._passCooldown > 0) v._passCooldown -= clampedDt;
        if (v._hornCooldown > 0) v._hornCooldown -= clampedDt;
        let edge = edges[v.edgeIndex];
        let targetSpeed = v.baseSpeed;
        let blockedBySlow = false;
        let stoppedAtRed = false;

        // Player horn reaction: ahead vehicles yield toward outer shoulder & small vehicles chirp back
        if (playerHorning) {
          const pdx = v.x - refX;
          const pdz = v.z - refZ;
          const ahead = pdx * pFx + pdz * pFz;
          const lat = Math.abs(pdx * pRx + pdz * pRz);
          if (ahead > 2.0 && ahead < 44.0 && lat < 5.5) {
            const canYieldKind = v.kind === 'rickshaw' || v.kind === 'bicycle' || v.kind === 'cng' || v.kind === 'bike' || v.kind === 'pickup' || v.kind === 'car';
            if (canYieldKind) {
              v.hornYieldTimer = 2.6;
              v.overtakeTimer = 0;
            }
            if (
              sound &&
              sound.playOtherHorn &&
              (v._hornCooldown || 0) <= 0 &&
              this._globalHornCooldown <= 0 &&
              ahead < 34
            ) {
              const att = Math.max(0.3, 1 - ahead / 46);
              sound.playOtherHorn(v.kind, att);
              v._hornCooldown = 5.5;
              this._globalHornCooldown = 1.6;
            }
          }
        }

        // 1. Check Red Traffic Lights near vehicle
        const tl = this.world.getTrafficLightNear(v.x, v.z);
        if (tl && tl.state === 'red') {
          targetSpeed = 0;
          stoppedAtRed = true;
        }

        // 2. Check Vehicle Ahead in SAME lane (smooth spacing + proactive overtaking)
        for (let j = 0; j < this.activeCount; j++) {
          if (i === j) continue;
          const other = this.vehicles[j];
          if (other.edgeIndex !== v.edgeIndex || other.dir !== v.dir) continue;
          if (Math.abs(other.laneOffset - v.laneOffset) > 1.85) continue;
          const dT = (other.t - v.t) * v.dir;
          const distM = dT * edge.dist;
          if (distM > 0.5 && distM < 22) {
            if (v.baseSpeed > other.baseSpeed + 1.2 && !edge.bridge && v.overtakeTimer <= 0 && distM > 4.5 && (v.hornYieldTimer || 0) <= 0) {
              v.overtakeTimer = 2.8;
            } else {
              targetSpeed = Math.min(targetSpeed, Math.max(2.5, other.currentSpeed * 0.96));
              if (distM < 4.5) targetSpeed = 0;
              blockedBySlow = true;
            }
          }
        }

        // Smooth lane offset for horn yield (outer shoulder) or overtaking (center)
        if ((v.hornYieldTimer || 0) > 0 && !edge.bridge) {
          v.hornYieldTimer -= clampedDt;
          const shoulderMag = edge.type === 'village' ? 3.85 : 5.75;
          const yieldLane = v.dir > 0 ? -shoulderMag : shoulderMag;
          v.laneOffset += (yieldLane - v.laneOffset) * Math.min(1, 3.8 * clampedDt);
          if (!stoppedAtRed) targetSpeed *= 0.85;
        } else if (v.overtakeTimer > 0) {
          v.overtakeTimer -= clampedDt;
          const overtakeLane = v.dir > 0 ? -0.9 : 0.9;
          v.laneOffset += (overtakeLane - v.laneOffset) * Math.min(1, 3.8 * clampedDt);
        } else {
          v.laneOffset += (v.baseLane - v.laneOffset) * Math.min(1, 3.2 * clampedDt);
        }

        // 3. Yield ONLY if player bus is actually ahead in the SAME lane (never block oncoming traffic)
        const curPt = this.sampleEdge(edge, v.t);
        if (playerBus && !blockedBySlow) {
          const dx = playerBus.x - v.x;
          const dz = playerBus.z - v.z;
          const fwdX = v.dir > 0 ? curPt.tx : -curPt.tx;
          const fwdZ = v.dir > 0 ? curPt.tz : -curPt.tz;
          const along = dx * fwdX + dz * fwdZ;
          const lat = Math.abs(dx * curPt.rx + dz * curPt.rz);
          if (along > 2 && along < 15 && lat < 3.2) {
            targetSpeed = Math.min(targetSpeed, Math.max(2.0, (playerBus.speedMs || 0) * 0.9));
          }
        }

        // Anti-jam safeguard: if stuck for > 2.5s (not at red light), overtake around blocker
        if (!stoppedAtRed && v.currentSpeed < 1.5 && targetSpeed < 2.0) {
          v.stuckTimer = (v.stuckTimer || 0) + clampedDt;
          if (v.stuckTimer > 2.5) {
            v.overtakeTimer = 3.0;
            targetSpeed = v.baseSpeed * 0.75;
            v.stuckTimer = 0;
          }
        } else {
          v.stuckTimer = 0;
        }

        const handledKnock = playerBus && playerBus.stepPushedVehicleMotion
          ? playerBus.stepPushedVehicleMotion(v, clampedDt, refX, refZ)
          : false;
        if (!handledKnock) {
          v.currentSpeed += (targetSpeed - v.currentSpeed) * Math.min(1, 4.0 * clampedDt);
          v.t += (v.dir * v.currentSpeed * clampedDt) / edge.dist;
        }

        if (v.t >= 0.96 || v.t <= 0.04) {
          const nodeId = v.t >= 0.96 ? edge.to : edge.from;
          const conn = this.nodeEdgesMap.get(nodeId) || [];
          const others = conn.filter((idx) => idx !== v.edgeIndex);
          if (others.length > 0 && Math.random() < 0.65) {
            const nextEdgeIdx = others[Math.floor(Math.random() * others.length)];
            const nextEdge = edges[nextEdgeIdx];
            v.edgeIndex = nextEdgeIdx;
            if (nextEdge.from === nodeId) {
              v.dir = 1;
              v.t = 0.05;
            } else {
              v.dir = -1;
              v.t = 0.95;
            }
            edge = nextEdge;
            v.baseLane = this.laneForVehicle(v.kind, v.dir, edge);
            v.laneOffset = v.baseLane;
          } else {
            v.dir *= -1;
            v.baseLane = this.laneForVehicle(v.kind, v.dir, edge);
            v.laneOffset = v.baseLane;
            v.t = Math.max(0.05, Math.min(0.95, v.t));
          }
        }

        const pt = this.sampleEdge(edge, v.t);
        v.x = pt.x + pt.rx * v.laneOffset + (v.pushOffsetX || 0);
        v.y = pt.y;
        v.z = pt.z + pt.rz * v.laneOffset + (v.pushOffsetZ || 0);
        v.mesh.position.set(v.x, v.y, v.z);

        // Keep all active vehicles inside a lively 650-unit bubble around player
        if (playerBus) {
          const pdx = v.x - refX;
          const pdz = v.z - refZ;
          const dSq = pdx * pdx + pdz * pdz;
          if (dSq > 660 * 660) {
            if (!nearestEdges) {
              nearestEdges = this.findNearestEdges(refX, refZ, 5);
            }
            this.relocateVehicleNear(v, i, refX, refZ, nearestEdges);
          }
          const ndx = v.x - refX;
          const ndz = v.z - refZ;
          const distSq = ndx * ndx + ndz * ndz;
          v.mesh.visible = distSq < 600 * 600;
          if (v.headGlow) v.headGlow.visible = showHeadGlow && v.mesh.visible && distSq < 260 * 260;

          // Realistic street traffic pass-by sound & horns near the player bus
          if (sound && v.mesh.visible) {
            if (distSq < 18 * 18 && (v._passCooldown || 0) <= 0) {
              const relSpd = Math.abs(v.currentSpeed) + Math.abs(playerBus.speedMs || 0);
              if (relSpd > 8 && sound.playTrafficPassBy) {
                sound.playTrafficPassBy(relSpd, v.kind);
                v._passCooldown = 3.4;
              }
            }
            if (
              distSq < 58 * 58 &&
              this._globalHornCooldown <= 0 &&
              (v._hornCooldown || 0) <= 0 &&
              (v.overtakeTimer > 1.5 || blockedBySlow || Math.random() < 0.008)
            ) {
              const dist = Math.sqrt(distSq);
              const att = Math.max(0.25, 1 - dist / 62);
              if (sound.playOtherHorn) sound.playOtherHorn(v.kind, att);
              v._hornCooldown = 7.5;
              this._globalHornCooldown = 3.6;
            }
          }
        } else {
          const ndx = v.x - refX;
          const ndz = v.z - refZ;
          const distSq = ndx * ndx + ndz * ndz;
          v.mesh.visible = distSq < 600 * 600;
          if (v.headGlow) v.headGlow.visible = showHeadGlow && v.mesh.visible && distSq < 260 * 260;
        }

        const activeEdge = edges[v.edgeIndex];
        const activePt = activeEdge === edge ? pt : this.sampleEdge(activeEdge, v.t);
        const mx = v.dir > 0 ? activePt.tx : -activePt.tx;
        const mz = v.dir > 0 ? activePt.tz : -activePt.tz;
        v.mesh.rotation.y = Math.atan2(-mx, -mz) + (v.pushYaw || 0);

        // Animate spinning wheels, brake lights & soft suspension micro-bounce on visible vehicles
        if (v.mesh.visible) {
          const spd = Math.max(0, v.currentSpeed || 0);
          if (v.wheels && v.wheels.length) {
            const wDelta = (spd * clampedDt) / Math.max(0.2, v.wheelRadius || 0.36);
            for (let wi = 0; wi < v.wheels.length; wi++) {
              v.wheels[wi].rotation.x -= wDelta;
            }
          }
          const brakingNow = stoppedAtRed || spd < 0.8 || (targetSpeed < (v._prevSpeed || spd) - 0.9);
          v._prevSpeed = spd;
          if (v.tailLights && v.tailLights.length && brakingNow !== v._isBraking) {
            v._isBraking = brakingNow;
            const tlMat = brakingNow ? SHARED.tailLightBrakeMat : SHARED.tailLightMat;
            for (let ti = 0; ti < v.tailLights.length; ti++) {
              v.tailLights[ti].material = tlMat;
            }
          }
          if (v.bodyGroup) {
            v._suspPhase = (v._suspPhase || 0) + spd * clampedDt * 0.85;
            const isRough = activeEdge.type === 'village';
            const bounceAmp = (isRough ? 0.032 : 0.010) * Math.min(1, spd / 5);
            v.bodyGroup.position.y = Math.sin(v._suspPhase * 1.9) * bounceAmp;
            const targetPitch = brakingNow && spd > 1.2 ? -0.028 : (targetSpeed > spd + 1.2 ? 0.018 : 0);
            v.bodyGroup.rotation.x += (targetPitch - v.bodyGroup.rotation.x) * Math.min(1, 7 * clampedDt);
          }
        }
      }
    }

    checkPlayerCollisions(busPhysics) {
      let maxImpact = 0;
      for (let i = 0; i < this.activeCount && i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        if (!v.mesh.visible) continue;
        const mass = typeof v.mass === 'number' ? v.mass : this.getVehicleMass(v.kind);
        const impact = busPhysics.resolveTrafficCollision(v, v.radius + 1.85, mass);
        if (impact && impact > maxImpact) {
          maxImpact = impact;
          this.lastHitX = v.x;
          this.lastHitZ = v.z;
        }
      }
      return maxImpact;
    }

    getNearbyDots(px, pz, radius) {
      const rSq = radius * radius;
      const dots = [];
      for (let i = 0; i < this.activeCount && i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        const dx = v.x - px;
        const dz = v.z - pz;
        if (dx * dx + dz * dz < rSq) {
          dots.push({ x: v.x, z: v.z, kind: v.kind });
        }
      }
      return dots;
    }
  }

  global.BDTrafficManager = TrafficManager;
})(typeof window !== 'undefined' ? window : globalThis);
