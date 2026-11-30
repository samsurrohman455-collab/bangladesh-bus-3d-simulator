(function (global) {
  'use strict';

  const GEAR_RATIOS = {
    R: { label: 'R', dir: -1, maxKmh: 32, torque: 1.15 },
    N: { label: 'N', dir: 0, maxKmh: 0, torque: 0 },
    1: { label: '1', dir: 1, maxKmh: 28, torque: 1.72 },
    2: { label: '2', dir: 1, maxKmh: 54, torque: 1.38 },
    3: { label: '3', dir: 1, maxKmh: 84, torque: 1.12 },
    4: { label: '4', dir: 1, maxKmh: 118, torque: 0.90 },
    5: { label: '5', dir: 1, maxKmh: 158, torque: 0.74 },
    6: { label: '6', dir: 1, maxKmh: 280, torque: 0.62 }
  };

  const MANUAL_SEQUENCE = ['R', 'N', '1', '2', '3', '4', '5', '6'];

  class BusPhysics {
    constructor() {
      this.powerMode = false;
      this.reset(0, 0, 0, 0);
    }

    reset(x, y, z, yaw) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.yaw = yaw;
      this.speedMs = 0;
      this.steerAngle = 0;
      this.rpm = 800;
      this.gear = '1';
      this.autoDriveMode = 'D';
      this.handbrake = false;
      this.isBraking = false;
      this.beamMode = 0; // 0=OFF, 1=LOW, 2=HIGH
      this.indLeft = false;
      this.indRight = false;
      this.hazardOn = false;
      this.doorOpen = false;
      this.suspPitch = 0;
      this.suspPitchVel = 0;
      this.suspRoll = 0;
      this.suspRollVel = 0;
      this.suspBounce = 0;
      this.suspBounceVel = 0;
      this.paxSwayX = 0;
      this.paxSwayXVel = 0;
      this.paxSwayZ = 0;
      this.paxSwayZVel = 0;
      this.paxBobY = 0;
      this.paxBobYVel = 0;
      this.bouncePhase = 0;
      this.roadPhaseL = 0;
      this.roadPhaseR = 0;
      this.prevOnSpeedBump = false;
      this.rearBumpDelayTimer = 0;
      this.rearBumpImpulse = 0;
      this.surfaceRoughness = 0;
      this.lastDt = 0.016;
      this.surfaceType = 'asphalt';
      this.hitCooldown = 0;
      this.accEnabled = false;
      this.accSetSpeedKmh = 80;
      this.accTargetSpeedKmh = 80;
      this.accLeadVehicle = null;
      this.accBraking = false;
      this.accStatus = 'OFF';
    }

    get headlightsOn() {
      return this.beamMode > 0;
    }

    set headlightsOn(v) {
      this.beamMode = v ? (this.beamMode || 1) : 0;
    }

    shiftUp(transmission) {
      if (transmission === 'auto') {
        if (this.autoDriveMode === 'R') this.autoDriveMode = 'N';
        else if (this.autoDriveMode === 'N') {
          this.autoDriveMode = 'D';
          this.gear = '1';
        }
        return this.autoDriveMode;
      }
      const idx = MANUAL_SEQUENCE.indexOf(this.gear);
      if (idx < MANUAL_SEQUENCE.length - 1) {
        this.gear = MANUAL_SEQUENCE[idx + 1];
      }
      return this.gear;
    }

    shiftDown(transmission) {
      if (transmission === 'auto') {
        if (this.autoDriveMode === 'D') {
          this.autoDriveMode = 'N';
          this.gear = 'N';
        } else if (this.autoDriveMode === 'N' && Math.abs(this.speedMs) < 3.2) {
          this.autoDriveMode = 'R';
          this.gear = 'R';
        }
        return this.autoDriveMode;
      }
      const idx = MANUAL_SEQUENCE.indexOf(this.gear);
      if (idx > 0) {
        if (MANUAL_SEQUENCE[idx - 1] === 'R' && Math.abs(this.speedMs) >= 3.2) {
          return this.gear;
        }
        this.gear = MANUAL_SEQUENCE[idx - 1];
      }
      return this.gear;
    }

    toggleReverse(transmission) {
      const isRev = transmission === 'auto' ? this.autoDriveMode === 'R' : this.gear === 'R';
      if (Math.abs(this.speedMs) > 3.2) {
        return { ok: false, isReverse: isRev };
      }
      if (isRev) {
        if (transmission === 'auto') {
          this.autoDriveMode = 'D';
        }
        this.gear = '1';
        return { ok: true, isReverse: false };
      }
      if (transmission === 'auto') {
        this.autoDriveMode = 'R';
      }
      this.gear = 'R';
      this.disableAcc();
      return { ok: true, isReverse: true };
    }

    disableAcc() {
      this.accEnabled = false;
      this.accBraking = false;
      this.accLeadVehicle = null;
      this.accStatus = 'OFF';
    }

    toggleAcc(transmission, surfaceInfo, busSpec, upgrades) {
      if (this.accEnabled) {
        this.disableAcc();
        return { ok: true, enabled: false, setSpeedKmh: this.accSetSpeedKmh };
      }
      const inReverse = transmission === 'auto' ? this.autoDriveMode === 'R' : this.gear === 'R';
      const inNeutral = transmission === 'auto' ? this.autoDriveMode === 'N' : this.gear === 'N';
      if (inReverse || inNeutral) {
        return { ok: false, reason: 'gear' };
      }
      if (this.handbrake) {
        return { ok: false, reason: 'handbrake' };
      }
      if (this.doorOpen) {
        return { ok: false, reason: 'door' };
      }
      const surf = (surfaceInfo && surfaceInfo.surface) || this.surfaceType || 'asphalt';
      if (surf === 'grass') {
        return { ok: false, reason: 'offroad' };
      }
      const speedKmh = Math.abs(this.speedMs) * 3.6;
      if (speedKmh < 20) {
        return { ok: false, reason: 'min_speed' };
      }
      const engBoost = (1 + ((upgrades && upgrades.engine) || 0) * 0.12) * (this.powerMode ? 1.14 : 1.0);
      const maxCap = Math.min(145, Math.round(((busSpec && busSpec.topSpeedKmh) || 120) * engBoost));
      this.accSetSpeedKmh = Math.max(30, Math.min(maxCap, Math.round(speedKmh)));
      this.accTargetSpeedKmh = this.accSetSpeedKmh;
      this.accEnabled = true;
      this.accBraking = false;
      this.accLeadVehicle = null;
      this.accStatus = 'CRUISE';
      return { ok: true, enabled: true, setSpeedKmh: this.accSetSpeedKmh };
    }

    adjustAccSpeed(deltaKmh, busSpec, upgrades) {
      if (!this.accEnabled) return this.accSetSpeedKmh;
      const engBoost = (1 + ((upgrades && upgrades.engine) || 0) * 0.12) * (this.powerMode ? 1.14 : 1.0);
      const maxCap = Math.min(145, Math.round(((busSpec && busSpec.topSpeedKmh) || 120) * engBoost));
      this.accSetSpeedKmh = Math.max(30, Math.min(maxCap, this.accSetSpeedKmh + deltaKmh));
      return this.accSetSpeedKmh;
    }

    step(dt, input, busSpec, upgrades, sensitivity, transmission, fuel, surfaceInfo, rainInput, mechMods, weatherState, trafficAhead, paxLoadRatio = 0) {
      const clampedDt = Math.min(dt, 0.05);
      this.lastDt = clampedDt;
      if (this.hitCooldown > 0) this.hitCooldown -= clampedDt;

      const mods = mechMods || { engineStalled: false, powerMult: 1, brakeMult: 1, steerPull: 0, suspMult: 1, fatigueDrift: 0 };
      const wState = weatherState || { rainIntensity: rainInput ? 0.85 : 0, windStrength: 0.1, gripFactor: rainInput ? 0.78 : 1.0 };
      const loadRatio = Math.max(0, Math.min(1, paxLoadRatio || 0));
      const loadAccelScale = 1 - loadRatio * 0.11;
      const loadBrakeScale = 1 - loadRatio * 0.08;
      const evEnergyScale = busSpec && busSpec.isElectric ? 0.76 : 1.0;

      this.surfaceType = surfaceInfo.surface || 'asphalt';
      const engLvl = upgrades.engine || 0;
      const pwrSpeedMult = this.powerMode ? 1.14 : 1.0;
      const pwrTorqueMult = this.powerMode ? 1.28 : 1.0;
      const engineBoost = (1 + engLvl * 0.12) * (mods.powerMult || 1) * pwrSpeedMult;
      const engineTorqueBoost = (1 + engLvl * 0.18) * (mods.powerMult || 1) * pwrTorqueMult * loadAccelScale;
      const brakeBoost = (1 + (upgrades.brakes || 0) * 0.14) * (mods.brakeMult || 1) * loadBrakeScale;
      const suspBoost = (1 + (upgrades.suspension || 0) * 0.12) * (mods.suspMult || 1);
      const fuelEff = (1 - (upgrades.tank || 0) * 0.14) * (this.powerMode ? 1.12 : 1.0) * (1 + loadRatio * 0.14) * evEnergyScale;

      const maxForwardKmh = busSpec.topSpeedKmh * engineBoost;
      const maxForwardMs = maxForwardKmh / 3.6;
      const speedKmh = Math.abs(this.speedMs) * 3.6;

      // Auto-close passenger door once moving faster than 6 km/h
      if (this.doorOpen && speedKmh > 6) {
        this.doorOpen = false;
      }

      const gas = input.gas ? 1 : 0;
      const brake = input.brake ? 1 : 0;

      if (transmission === 'auto') {
        if (this.autoDriveMode === 'D') {
          if (speedKmh > 122) this.gear = '6';
          else if (speedKmh > 92) this.gear = '5';
          else if (speedKmh > 64) this.gear = '4';
          else if (speedKmh > 40) this.gear = '3';
          else if (speedKmh > 20) this.gear = '2';
          else this.gear = '1';
        } else if (this.autoDriveMode === 'R') {
          this.gear = 'R';
        } else {
          this.gear = 'N';
        }
      }

      const gearCfg = GEAR_RATIOS[this.gear] || GEAR_RATIOS['1'];
      const hasFuel = fuel > 0.1 && !mods.engineStalled;

      const steerTarget = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      const steerSpeed = 2.6 * sensitivity;
      const maxSteer = 0.52 / (1 + Math.abs(this.speedMs) * 0.032);
      if (steerTarget !== 0) {
        this.steerAngle += (steerTarget * maxSteer - this.steerAngle) * Math.min(1, steerSpeed * 2.2 * clampedDt);
      } else {
        this.steerAngle += (0 - this.steerAngle) * Math.min(1, 5.2 * clampedDt);
      }

      // Apply puncture pull, fatigue micro-drift & storm wind gust sway
      const speedFactor = Math.min(1, Math.abs(this.speedMs) / 8);
      const windGust = (wState.windStrength || 0) > 0.5 ? Math.sin(this.bouncePhase * 0.25) * 0.018 * wState.windStrength : 0;
      const effectiveSteer = this.steerAngle + ((mods.steerPull || 0) + windGust + (mods.fatigueDrift || 0) * Math.sin(this.bouncePhase * 0.45)) * speedFactor;

      const offRoad = this.surfaceType === 'grass';
      const villageRoad = this.surfaceType === 'village';
      const brokenRoad = !!surfaceInfo.isBrokenRoad;
      const wetFactor = wState.gripFactor || 1.0;

      const rollingDrag = offRoad ? 2.4 : brokenRoad ? 1.35 : villageRoad ? 0.95 : 0.36;
      const aeroDrag = 0.0018 * this.speedMs * Math.abs(this.speedMs);

      // Adaptive Cruise Control (ACC)
      let accDisengagedReason = null;
      if (this.accEnabled) {
        if (brake > 0) accDisengagedReason = 'brake';
        else if (this.handbrake) accDisengagedReason = 'handbrake';
        else if (this.doorOpen) accDisengagedReason = 'door';
        else if (!hasFuel) accDisengagedReason = 'engine';
        else if (gearCfg.dir <= 0) accDisengagedReason = 'gear';
        else if (offRoad) accDisengagedReason = 'offroad';
        if (accDisengagedReason) {
          this.disableAcc();
        }
      }

      let effectiveThrottle = gas;
      let accBrakeFactor = 0;
      if (this.accEnabled) {
        const capKmh = Math.min(this.accSetSpeedKmh, maxForwardKmh);
        let desiredKmh = capKmh;
        if (trafficAhead && trafficAhead.distanceM < 72) {
          this.accLeadVehicle = trafficAhead;
          const leadKmh = Math.max(0, trafficAhead.speedKmh || 0);
          const safeGapM = 9.0 + Math.max(0, this.speedMs) * 1.15;
          const detectRangeM = Math.max(safeGapM * 1.65, 36);
          if (trafficAhead.distanceM <= 8.5) {
            desiredKmh = 0;
          } else if (trafficAhead.distanceM < detectRangeM) {
            const followCapKmh = Math.min(capKmh, Math.max(0, leadKmh * 0.94));
            if (trafficAhead.distanceM < safeGapM) {
              const closeScale = Math.max(0, (trafficAhead.distanceM - 8.5) / Math.max(1, safeGapM - 8.5));
              desiredKmh = followCapKmh * (0.42 + 0.58 * closeScale);
            } else {
              const gapRatio = Math.max(0, Math.min(1, (trafficAhead.distanceM - safeGapM) / Math.max(1, detectRangeM - safeGapM)));
              desiredKmh = followCapKmh + (capKmh - followCapKmh) * gapRatio;
            }
          }
        } else {
          this.accLeadVehicle = null;
        }
        this.accTargetSpeedKmh = desiredKmh;

        if (gas > 0) {
          this.accBraking = false;
          this.accStatus = 'OVERRIDE';
        } else {
          const targetMs = desiredKmh / 3.6;
          const errMs = targetMs - this.speedMs;
          const rainScale = 1 - (wState.rainIntensity || 0) * 0.1;
          const estBaseAccel = Math.max(1.0, 6.8 * busSpec.accelPower * engineTorqueBoost * Math.max(0.5, gearCfg.torque) * rainScale);
          const holdThrottle = (rollingDrag + Math.abs(aeroDrag)) / estBaseAccel;

          if (errMs > 0.35 && desiredKmh > 1) {
            effectiveThrottle = Math.max(0, Math.min(1, holdThrottle + errMs * 0.42));
            this.accBraking = false;
          } else if (errMs < -0.55) {
            effectiveThrottle = 0;
            const urgency = trafficAhead && trafficAhead.distanceM < 18 ? 1.85 : 1.0;
            accBrakeFactor = Math.min(0.92, (-errMs - 0.55) * 0.22 * urgency);
            this.accBraking = accBrakeFactor > 0.06;
          } else {
            effectiveThrottle = desiredKmh > 1 ? Math.max(0, Math.min(0.55, holdThrottle + errMs * 0.35)) : 0;
            this.accBraking = false;
          }
          this.accStatus = this.accBraking ? 'BRAKING' : this.accLeadVehicle ? 'FOLLOW' : 'CRUISE';
        }
      } else {
        this.accBraking = false;
        this.accLeadVehicle = null;
        this.accStatus = 'OFF';
      }

      let accelForce = 0;
      if (effectiveThrottle > 0 && hasFuel && gearCfg.dir !== 0) {
        const gearCapMs = this.gear === '6'
          ? maxForwardMs
          : Math.min(maxForwardMs, (gearCfg.maxKmh * engineBoost) / 3.6);
        const currentInDir = this.speedMs * gearCfg.dir;
        if (currentInDir < gearCapMs) {
          const rainScale = 1 - (wState.rainIntensity || 0) * 0.1;
          const baseAccel = 6.8 * busSpec.accelPower * engineTorqueBoost * gearCfg.torque * rainScale;
          accelForce = gearCfg.dir * baseAccel * effectiveThrottle;
        }
      }

      this.isBraking = brake > 0 || this.accBraking;
      let brakeDecel = 0;
      if (brake > 0) {
        brakeDecel += 15.5 * busSpec.brakePower * brakeBoost * wetFactor;
      } else if (accBrakeFactor > 0) {
        brakeDecel += 15.5 * busSpec.brakePower * brakeBoost * wetFactor * accBrakeFactor;
      }
      if (this.handbrake) {
        brakeDecel += 22.0 * brakeBoost * wetFactor;
      }

      this.speedMs += accelForce * clampedDt;

      const totalResist = (rollingDrag + Math.abs(aeroDrag) + brakeDecel) * clampedDt;
      if (this.speedMs > 0) {
        this.speedMs = Math.max(0, this.speedMs - totalResist);
      } else if (this.speedMs < 0) {
        this.speedMs = Math.min(0, this.speedMs + totalResist);
      }
      if (this.handbrake && Math.abs(this.speedMs) < 0.25) {
        this.speedMs = 0;
      }

      if (offRoad && Math.abs(this.speedMs) > 12) {
        this.speedMs *= 1 - 1.5 * clampedDt;
      }
      if (brokenRoad && Math.abs(this.speedMs) > 16) {
        this.speedMs *= 1 - 0.8 * clampedDt;
      }

      const wheelbase = 6.4;
      const grip = (offRoad ? 0.65 : wetFactor) * busSpec.handling * suspBoost;
      const angularVel = (this.speedMs / wheelbase) * Math.tan(effectiveSteer) * Math.min(1.25, grip);
      this.yaw += angularVel * clampedDt;

      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      this.x += fx * this.speedMs * clampedDt;
      this.z += fz * this.speedMs * clampedDt;

      const targetY = surfaceInfo.elevation || 0;
      this.y += (targetY - this.y) * Math.min(1, 14 * clampedDt);

      const gearMax = Math.max(20, gearCfg.maxKmh);
      const ratioSpeed = gearCfg.dir === 0 ? 0 : Math.min(1, speedKmh / gearMax);
      const powerRpmBonus = this.powerMode && effectiveThrottle > 0.1 ? 240 : 0;
      const targetRpm = gearCfg.dir === 0
        ? 850 + effectiveThrottle * 2400
        : 850 + ratioSpeed * 2650 + effectiveThrottle * 380 + powerRpmBonus;
      this.rpm += (targetRpm - this.rpm) * Math.min(1, 8 * clampedDt);

      const suspState = this.stepSoftBodySuspension(
        clampedDt,
        this.speedMs,
        accelForce,
        brakeDecel,
        angularVel,
        surfaceInfo,
        suspBoost,
        mods.suspMult || 1,
        wState.windStrength || 0,
        loadRatio
      );

      const distanceMeters = Math.abs(this.speedMs) * clampedDt;
      const fuelBurn = (distanceMeters * 0.0042 + (effectiveThrottle > 0 ? 0.015 * effectiveThrottle * clampedDt : 0)) * fuelEff;

      return {
        distanceMeters,
        fuelBurn,
        speedKmh: Math.round(Math.abs(this.speedMs) * 3.6),
        rpmNormalized: Math.max(0, Math.min(1, (this.rpm - 750) / 3000)),
        throttle: effectiveThrottle,
        suspension: suspState,
        acc: {
          enabled: this.accEnabled,
          setSpeedKmh: this.accSetSpeedKmh,
          targetSpeedKmh: Math.round(this.accTargetSpeedKmh),
          status: this.accStatus,
          braking: this.accBraking,
          leadVehicle: this.accLeadVehicle,
          disengagedReason: accDisengagedReason
        }
      };
    }

    stepSoftBodySuspension(dt, speedMs, accelForce, brakeDecel, angularVel, surfaceInfo, suspBoost, suspWearMult, windStrength, paxLoadRatio = 0) {
      const absSpeed = Math.abs(speedMs);
      const speedNorm = Math.min(1, absSpeed / 7.5);
      const loadRatio = Math.max(0, Math.min(1, paxLoadRatio || 0));
      const surf = (surfaceInfo && surfaceInfo.surface) || this.surfaceType || 'asphalt';
      const isOffRoad = surf === 'grass';
      const isVillage = surf === 'village';
      const isBroken = !!(surfaceInfo && surfaceInfo.isBrokenRoad);
      const isConstruction = !!(surfaceInfo && surfaceInfo.inConstruction);
      const isBridge = !!(surfaceInfo && surfaceInfo.isBridge);
      const onSpeedBump = !!(surfaceInfo && surfaceInfo.onSpeedBump);

      // Advance left & right wheel track travel phases independently for authentic village rut rock
      const distStep = absSpeed * dt;
      this.bouncePhase += distStep * (isOffRoad || isBroken ? 1.15 : isVillage ? 0.78 : 0.48);
      this.roadPhaseL += distStep * (isVillage || isBroken || isOffRoad ? 0.46 : 0.34);
      this.roadPhaseR += distStep * (isVillage || isBroken || isOffRoad ? 0.51 : 0.37);

      // Characteristic heavy coach road excitation profile
      let heaveAmp = 0.012;
      let rollWaveAmp = 0.007;
      let pitchWaveAmp = 0.006;
      let roughness = 0.1;

      if (isBroken) {
        heaveAmp = 0.125;
        rollWaveAmp = 0.048;
        pitchWaveAmp = 0.036;
        roughness = 0.95;
      } else if (isOffRoad) {
        heaveAmp = 0.11;
        rollWaveAmp = 0.042;
        pitchWaveAmp = 0.030;
        roughness = 0.88;
      } else if (isVillage) {
        // Uneven village roads: 10-16m rolling undulations + asymmetric ruts near coach natural frequency
        heaveAmp = 0.092;
        rollWaveAmp = 0.038;
        pitchWaveAmp = 0.026;
        roughness = 0.76;
      } else if (isConstruction) {
        heaveAmp = 0.072;
        rollWaveAmp = 0.028;
        pitchWaveAmp = 0.022;
        roughness = 0.62;
      } else if (isBridge) {
        heaveAmp = 0.019;
        rollWaveAmp = 0.008;
        pitchWaveAmp = 0.010;
        roughness = 0.18;
      }
      this.surfaceRoughness = roughness * speedNorm;

      // Multi-harmonic L/R wheel track height sampling (long village dips + sharper rut harmonics)
      const waveL =
        Math.sin(this.roadPhaseL * 1.12) * 0.62 +
        Math.sin(this.roadPhaseL * 2.28 + 0.7) * 0.28 +
        Math.pow(Math.max(0, Math.sin(this.roadPhaseL * 0.72)), 3) * 0.34;
      const waveR =
        Math.sin(this.roadPhaseR * 1.21 + 1.35) * 0.60 +
        Math.cos(this.roadPhaseR * 2.15 + 0.35) * 0.28 +
        Math.pow(Math.max(0, Math.sin(this.roadPhaseR * 0.78 + 1.85)), 3) * 0.34;
      const waveForeAft = Math.sin(this.bouncePhase * 1.18) * 0.68 + Math.cos(this.bouncePhase * 2.35) * 0.32;

      // Front & rear axle speed-bump impulse (6.4m wheelbase timing)
      if (onSpeedBump && !this.prevOnSpeedBump && absSpeed > 1.5) {
        const bumpEnergy = Math.min(1.45, 0.38 + absSpeed / 12.5);
        this.suspBounceVel += 0.68 * bumpEnergy;
        this.suspPitchVel += 0.36 * bumpEnergy;
        this.suspRollVel += ((Math.sin(this.roadPhaseL) >= 0 ? 1 : -1) * 0.09) * bumpEnergy;
        this.rearBumpDelayTimer = Math.min(0.95, 6.4 / Math.max(3.2, absSpeed));
        this.rearBumpImpulse = bumpEnergy * 0.92;
      }
      this.prevOnSpeedBump = onSpeedBump;

      if (this.rearBumpDelayTimer > 0) {
        this.rearBumpDelayTimer -= dt;
        if (this.rearBumpDelayTimer <= 0) {
          this.suspBounceVel += 0.58 * this.rearBumpImpulse;
          this.suspPitchVel -= 0.40 * this.rearBumpImpulse;
          this.rearBumpImpulse = 0;
        }
      }

      // Road targets + passenger static sag + longitudinal/lateral weight transfer + storm wind gust
      const loadStaticSag = -loadRatio * 0.022;
      const roadHeaveTarget = ((waveL + waveR) * 0.5) * heaveAmp * speedNorm + (onSpeedBump ? 0.048 * speedNorm : 0) + loadStaticSag;
      const brakePitch = this.isBraking && absSpeed > 0.4 ? Math.sign(speedMs) * Math.min(0.042, (brakeDecel / 16) * 0.036) : 0;
      const accelPitch = accelForce * 0.0052;
      const roadPitchTarget = waveForeAft * pitchWaveAmp * speedNorm;
      const targetPitch = accelPitch - brakePitch + roadPitchTarget;

      const cornerRoll = -angularVel * Math.min(1.25, absSpeed / 11.5) * 0.135 / suspBoost;
      const roadRollTarget = (waveL - waveR) * rollWaveAmp * speedNorm;
      const windRoll = windStrength > 0.45 ? Math.sin(this.bouncePhase * 0.35 + 0.5) * 0.016 * windStrength : 0;
      const targetRoll = cornerRoll + roadRollTarget + windRoll;

      // Soft-body spring-damper integration (2 substeps for stability across any frame rate)
      const subSteps = 2;
      const h = dt / subSteps;
      const wear = Math.max(0.45, Math.min(1.3, suspWearMult || 1));
      const loadFreqScale = 1 - loadRatio * 0.06;
      const stiffScale = Math.sqrt(Math.max(0.5, suspBoost)) * loadFreqScale;
      const dampScale = Math.sqrt(wear);

      const omegaY = 7.6 * stiffScale;
      const zetaY = 0.23 * dampScale;
      const omegaP = 6.4 * stiffScale;
      const zetaP = 0.28 * dampScale;
      const omegaR = 5.4 * stiffScale;
      const zetaR = 0.26 * dampScale;

      const latG = angularVel * absSpeed;
      const longForce = accelForce - (this.isBraking && absSpeed > 0.4 ? Math.sign(speedMs) * Math.min(12, brakeDecel * 0.7) : 0);

      for (let s = 0; s < subSteps; s++) {
        // Chassis heave
        const accY = (omegaY * omegaY) * (roadHeaveTarget - this.suspBounce) - (2 * zetaY * omegaY) * this.suspBounceVel;
        this.suspBounceVel += accY * h;
        this.suspBounce += this.suspBounceVel * h;
        if (this.suspBounce > 0.22) { this.suspBounce = 0.22; this.suspBounceVel *= -0.25; }
        else if (this.suspBounce < -0.20) { this.suspBounce = -0.20; this.suspBounceVel *= -0.25; }

        // Chassis pitch
        const accP = (omegaP * omegaP) * (targetPitch - this.suspPitch) - (2 * zetaP * omegaP) * this.suspPitchVel;
        this.suspPitchVel += accP * h;
        this.suspPitch += this.suspPitchVel * h;
        if (this.suspPitch > 0.085) { this.suspPitch = 0.085; this.suspPitchVel *= -0.2; }
        else if (this.suspPitch < -0.085) { this.suspPitch = -0.085; this.suspPitchVel *= -0.2; }

        // Chassis roll
        const accR = (omegaR * omegaR) * (targetRoll - this.suspRoll) - (2 * zetaR * omegaR) * this.suspRollVel;
        this.suspRollVel += accR * h;
        this.suspRoll += this.suspRollVel * h;
        if (this.suspRoll > 0.105) { this.suspRoll = 0.105; this.suspRollVel *= -0.2; }
        else if (this.suspRoll < -0.105) { this.suspRoll = -0.105; this.suspRollVel *= -0.2; }

        // Secondary soft-body passenger upper-body inertia springs inside the coach
        const targetPaxX = Math.max(-0.24, Math.min(0.24,
          latG * 0.024 - this.suspRoll * 1.65 - this.suspRollVel * 0.24
        ));
        const accPaxX = (5.2 * 5.2) * (targetPaxX - this.paxSwayX) - (2 * 0.32 * 5.2) * this.paxSwayXVel;
        this.paxSwayXVel += accPaxX * h;
        this.paxSwayX += this.paxSwayXVel * h;

        const targetPaxZ = Math.max(-0.22, Math.min(0.22,
          -longForce * 0.011 - this.suspPitch * 1.55 - this.suspPitchVel * 0.22
        ));
        const accPaxZ = (5.4 * 5.4) * (targetPaxZ - this.paxSwayZ) - (2 * 0.34 * 5.4) * this.paxSwayZVel;
        this.paxSwayZVel += accPaxZ * h;
        this.paxSwayZ += this.paxSwayZVel * h;

        const targetPaxBob = Math.max(-0.075, Math.min(0.075, -this.suspBounceVel * 0.16 - this.suspBounce * 0.32));
        const accPaxBob = (7.4 * 7.4) * (targetPaxBob - this.paxBobY) - (2 * 0.32 * 7.4) * this.paxBobYVel;
        this.paxBobYVel += accPaxBob * h;
        this.paxBobY += this.paxBobYVel * h;
      }

      this.paxSwayX = Math.max(-0.26, Math.min(0.26, this.paxSwayX));
      this.paxSwayZ = Math.max(-0.24, Math.min(0.24, this.paxSwayZ));
      this.paxBobY = Math.max(-0.085, Math.min(0.085, this.paxBobY));

      return {
        bounce: this.suspBounce,
        pitch: this.suspPitch,
        roll: this.suspRoll,
        paxSwayX: this.paxSwayX,
        paxSwayZ: this.paxSwayZ,
        paxBobY: this.paxBobY,
        roughness: this.surfaceRoughness
      };
    }

    resolveCollision(otherX, otherZ, minDist, restitution = 0.45) {
      const dx = this.x - otherX;
      const dz = this.z - otherZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDist * minDist || distSq < 0.0001) return null;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      this.x += nx * (overlap + 0.08);
      this.z += nz * (overlap + 0.08);

      const impactSpeed = Math.abs(this.speedMs);
      this.speedMs = -this.speedMs * restitution;
      if (Math.abs(this.speedMs) < 1.2) this.speedMs = 0;

      if (this.hitCooldown <= 0 && impactSpeed > 2.8) {
        this.hitCooldown = 0.95;
        return Math.min(18, impactSpeed * 0.78);
      }
      return 0;
    }

    resolveTrafficCollision(vehicle, minDist, massRatio = 0.5) {
      if (!vehicle) return 0;
      const dx = vehicle.x - this.x;
      const dz = vehicle.z - this.z;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDist * minDist || distSq < 0.0001) return 0;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      // Heavy traffic (truck / bus) uses rigid collision with a light nudge
      if (massRatio >= 0.85) {
        const impact = this.resolveCollision(vehicle.x, vehicle.z, minDist, 0.42);
        if (impact && impact > 0) {
          vehicle.pushOffsetX = (vehicle.pushOffsetX || 0) + nx * 0.35;
          vehicle.pushOffsetZ = (vehicle.pushOffsetZ || 0) + nz * 0.35;
          vehicle.knockTimer = Math.max(vehicle.knockTimer || 0, 0.9);
          vehicle.currentSpeed = 0;
        }
        return impact || 0;
      }

      // Smaller AI vehicle (car, CNG, rickshaw, bike, bicycle, pickup):
      // Smoothly push vehicle aside along collision normal + lateral clearing vector
      const busFwdX = -Math.sin(this.yaw || 0);
      const busFwdZ = -Math.cos(this.yaw || 0);
      const busRightX = -busFwdZ;
      const busRightZ = busFwdX;
      const sideDot = dx * busRightX + dz * busRightZ;
      const sideSign = sideDot >= 0 ? 1 : -1;

      const pushDirX = nx * 0.68 + busRightX * sideSign * 0.73;
      const pushDirZ = nz * 0.68 + busRightZ * sideSign * 0.73;
      const pushNorm = Math.max(0.001, Math.hypot(pushDirX, pushDirZ));
      const px = pushDirX / pushNorm;
      const pz = pushDirZ / pushNorm;

      // Progressive separation: move smaller vehicle ~88% of overlap, bus only ~12%
      const vSep = overlap * 0.88 + 0.28;
      vehicle.pushOffsetX = (vehicle.pushOffsetX || 0) + px * vSep;
      vehicle.pushOffsetZ = (vehicle.pushOffsetZ || 0) + pz * vSep;
      vehicle.x += px * vSep;
      vehicle.z += pz * vSep;
      if (vehicle.mesh && vehicle.mesh.position) {
        vehicle.mesh.position.set(vehicle.x, vehicle.y || 0, vehicle.z);
      }

      const busNudge = Math.min(0.16, overlap * 0.12);
      this.x -= px * busNudge;
      this.z -= pz * busNudge;

      const absBusSpeed = Math.abs(this.speedMs);
      let impact = 0;
      if ((vehicle.hitDebounce || 0) <= 0) {
        vehicle.hitDebounce = 0.18;
        const fwdSign = this.speedMs >= 0 ? 1 : -1;
        const knockSpeed = Math.max(4.8, absBusSpeed * (1.28 - massRatio * 0.52));
        vehicle.pushVelX = px * knockSpeed * 0.76 + busFwdX * fwdSign * absBusSpeed * 0.46;
        vehicle.pushVelZ = pz * knockSpeed * 0.76 + busFwdZ * fwdSign * absBusSpeed * 0.46;
        vehicle.pushSpinVel = -sideSign * Math.min(5.2, (1.15 - massRatio) * (1.5 + absBusSpeed * 0.21));
        vehicle.knockTimer = Math.max(vehicle.knockTimer || 0, 2.35 + (1 - massRatio) * 1.15);

        // Smooth momentum transfer on bus (never stop or bounce backward on small vehicles)
        const speedKeep = Math.max(0.68, 1 - massRatio * 0.22);
        this.speedMs *= speedKeep;
        if (Math.abs(this.speedMs) < 0.6) this.speedMs = 0;
        this.suspPitch -= 0.012 * massRatio;
        this.suspPitchVel -= 0.24 * massRatio;
        this.suspRoll += sideSign * 0.018 * massRatio;
        this.suspRollVel += sideSign * 0.30 * massRatio;
        this.suspBounceVel += 0.16 * massRatio;
        this.paxSwayXVel += sideSign * 0.45 * massRatio;
        this.paxSwayZVel += 0.42 * massRatio;

        if (this.hitCooldown <= 0 && absBusSpeed > 2.8) {
          this.hitCooldown = 0.75;
          impact = Math.min(12, absBusSpeed * (0.3 + massRatio * 0.48));
        }
      }
      return impact;
    }

    stepPushedVehicleMotion(vehicle, dt, refX, refZ) {
      if (!vehicle) return false;
      if ((vehicle.hitDebounce || 0) > 0) {
        vehicle.hitDebounce = Math.max(0, vehicle.hitDebounce - dt);
      }
      if ((vehicle.knockTimer || 0) > 0) {
        vehicle.knockTimer = Math.max(0, vehicle.knockTimer - dt);
        vehicle.pushOffsetX = (vehicle.pushOffsetX || 0) + (vehicle.pushVelX || 0) * dt;
        vehicle.pushOffsetZ = (vehicle.pushOffsetZ || 0) + (vehicle.pushVelZ || 0) * dt;
        const pushMag = Math.hypot(vehicle.pushOffsetX, vehicle.pushOffsetZ);
        if (pushMag > 4.2) {
          const scale = 4.2 / pushMag;
          vehicle.pushOffsetX *= scale;
          vehicle.pushOffsetZ *= scale;
        }
        const linDamp = Math.exp(-3.1 * dt);
        vehicle.pushVelX = (vehicle.pushVelX || 0) * linDamp;
        vehicle.pushVelZ = (vehicle.pushVelZ || 0) * linDamp;
        vehicle.pushYaw = (vehicle.pushYaw || 0) + (vehicle.pushSpinVel || 0) * dt;
        vehicle.pushSpinVel = (vehicle.pushSpinVel || 0) * Math.exp(-3.8 * dt);
        vehicle.currentSpeed *= Math.exp(-4.5 * dt);
        return true;
      }

      const distFromBusSq = (vehicle.x - refX) ** 2 + (vehicle.z - refZ) ** 2;
      if (distFromBusSq > 95) {
        const ease = Math.min(1, 1.8 * dt);
        vehicle.pushOffsetX = (vehicle.pushOffsetX || 0) * (1 - ease);
        vehicle.pushOffsetZ = (vehicle.pushOffsetZ || 0) * (1 - ease);
        vehicle.pushYaw = (vehicle.pushYaw || 0) * (1 - ease);
        if (Math.abs(vehicle.pushOffsetX) < 0.02) vehicle.pushOffsetX = 0;
        if (Math.abs(vehicle.pushOffsetZ) < 0.02) vehicle.pushOffsetZ = 0;
        if (Math.abs(vehicle.pushYaw) < 0.01) vehicle.pushYaw = 0;
      }
      return false;
    }

    applyRoadBoundary(bound, dt) {
      if (!bound || !bound.clamped) return { hit: false, intensity: 0 };
      const prevX = this.x;
      const prevZ = this.z;
      this.x = bound.x;
      this.z = bound.z;

      let nx = bound.nx;
      let nz = bound.nz;
      if (typeof nx !== 'number' || typeof nz !== 'number' || (nx === 0 && nz === 0)) {
        const dx = bound.x - prevX;
        const dz = bound.z - prevZ;
        const len = Math.hypot(dx, dz);
        if (len > 1e-5) {
          nx = dx / len;
          nz = dz / len;
        } else {
          return { hit: true, intensity: 0 };
        }
      }

      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const vx = fx * this.speedMs;
      const vz = fz * this.speedMs;
      const vOut = -(vx * nx + vz * nz);
      if (vOut <= 0.02) {
        return { hit: true, intensity: 0 };
      }

      // Project velocity along road tangent so bus glides smoothly along road edge without driving off-road
      const tx = -nz;
      const tz = nx;
      const vTan = vx * tx + vz * tz;
      const fwdAlign = fx * tx + fz * tz;
      if (Math.abs(fwdAlign) > 0.14) {
        const dtSafe = Math.min(0.05, Math.max(0.004, dt || 0.016));
        const curbFriction = Math.exp(-0.75 * dtSafe);
        this.speedMs = (vTan / fwdAlign) * curbFriction * Math.min(1, Math.abs(fwdAlign) * 1.45);
        const tangentYaw = Math.atan2(-(fwdAlign >= 0 ? tx : -tx), -(fwdAlign >= 0 ? tz : -tz));
        let yawDiff = tangentYaw - this.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        const alignRate = Math.min(0.35, (vOut / Math.max(3, Math.abs(this.speedMs) + 2)) * 3.2 * dtSafe);
        this.yaw += yawDiff * alignRate;
      } else {
        this.speedMs *= 0.15;
        if (Math.abs(this.speedMs) < 0.8) this.speedMs = 0;
      }

      if (vOut > 2.2) {
        this.suspRollVel += (fx * nz - fz * nx) * Math.min(0.45, vOut * 0.05);
        this.suspBounceVel -= Math.min(0.25, vOut * 0.03);
      }
      return { hit: true, intensity: vOut };
    }
  }

  global.BDBusPhysics = BusPhysics;
})(typeof window !== 'undefined' ? window : globalThis);
