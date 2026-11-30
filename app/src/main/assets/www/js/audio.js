(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.engineGain = null;
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineFilter = null;
      this.turboOsc = null;
      this.turboGain = null;
      this.noiseBuffer = null;
      this.rainGain = null;
      this.rainFilter = null;
      this.weatherMasterGain = null;
      this.heavyRainRoofFilter = null;
      this.heavyRainRoofGain = null;
      this.heavyRainWashFilter = null;
      this.heavyRainWashGain = null;
      this.stormRumbleFilter = null;
      this.stormRumbleGain = null;
      this.stormNoiseBuffer = null;
      this.windGain = null;
      this.tireGain = null;
      this.tireFilter = null;
      this.riverGain = null;
      this.roadBedGain = null;
      this.roadBedFilter = null;
      this.bazaarGain = null;
      this.cabinGain = null;
      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornOscs = [];
      this.hornGain = null;
      this._hornMelodyTimer = null;
      this.hornType = 'air';
      this.enabled = true;
      this.volume = 0.8;
      this.settingsVolumeFactor = 0.8;
      this.weatherId = 'sunny';
      this.weatherEffectsEnabled = true;
      this.weatherIntensitySetting = null;
      this.weatherLayerIntensity = 0;
      this.weatherThunderTimer = 4.5;
      this._lastThunderAt = -10;
      this._prevStormAudioActive = false;
      this._prevAudioWeatherId = 'sunny';
      this.initialized = false;
      this.horning = false;
      this.ambienceTimer = 1.5;
      this.streetChatterTimer = 2.4;
      this.bridgeDistAccum = 0;
      this.paxCount = 0;
    }

    setHornType(type) {
      if (type === 'air' || type === 'pipe' || type === 'melody') {
        this.hornType = type;
      } else {
        this.hornType = 'air';
      }
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume * 0.45 : 0;
        this.masterGain.connect(this.ctx.destination);

        // Shared 1.5s white noise buffer for rain, wind, tire friction, thunder & river flow
        const bufLen = Math.floor(this.ctx.sampleRate * 1.5);
        this.noiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // 1. Diesel Engine Dual-Oscillator + Lowpass
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 180;
        this.engineFilter.Q.value = 2.4;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.001;

        this.engineOsc1 = this.ctx.createOscillator();
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc1.frequency.value = 38;

        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = 'triangle';
        this.engineOsc2.frequency.value = 76;

        this.engineOsc1.connect(this.engineFilter);
        this.engineOsc2.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);

        this.engineOsc1.start();
        this.engineOsc2.start();

        // 2. Turbocharger Spool Whine
        this.turboOsc = this.ctx.createOscillator();
        this.turboOsc.type = 'sine';
        this.turboOsc.frequency.value = 950;
        this.turboGain = this.ctx.createGain();
        this.turboGain.gain.value = 0.0001;
        this.turboOsc.connect(this.turboGain);
        this.turboGain.connect(this.masterGain);
        this.turboOsc.start();

        // 3. Looping Noise Channels (Rain on roof, Wind, Tire/Road friction, River flow)
        const makeLoopNoise = (filterType, freq, q) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          src.loop = true;
          const filter = this.ctx.createBiquadFilter();
          filter.type = filterType;
          filter.frequency.value = freq;
          if (q) filter.Q.value = q;
          const gain = this.ctx.createGain();
          gain.gain.value = 0.0001;
          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain);
          src.start();
          return { filter, gain };
        };

        const rainCh = makeLoopNoise('bandpass', 1550, 0.8);
        this.rainFilter = rainCh.filter;
        this.rainGain = rainCh.gain;

        // 3b. Dynamic Heavy Rain & Thunderstorm Audio Layer (pink-weighted storm buffer + dedicated bus)
        const stormBufLen = Math.floor(this.ctx.sampleRate * 2.0);
        this.stormNoiseBuffer = this.ctx.createBuffer(1, stormBufLen, this.ctx.sampleRate);
        const stormData = this.stormNoiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < stormBufLen; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.96300 * b1 + white * 0.2965164;
          b2 = 0.57000 * b2 + white * 1.0526913;
          stormData[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.18));
        }

        this.weatherMasterGain = this.ctx.createGain();
        this.weatherMasterGain.gain.value = 0.0001;
        this.weatherMasterGain.connect(this.masterGain);

        const makeWeatherNoise = (filterType, freq, q) => {
          const src = this.ctx.createBufferSource();
          src.buffer = this.stormNoiseBuffer;
          src.loop = true;
          const filter = this.ctx.createBiquadFilter();
          filter.type = filterType;
          filter.frequency.value = freq;
          if (q) filter.Q.value = q;
          const gain = this.ctx.createGain();
          gain.gain.value = 0.0001;
          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.weatherMasterGain);
          src.start();
          return { filter, gain };
        };

        const roofRainCh = makeWeatherNoise('bandpass', 780, 0.72);
        this.heavyRainRoofFilter = roofRainCh.filter;
        this.heavyRainRoofGain = roofRainCh.gain;

        const washRainCh = makeWeatherNoise('bandpass', 2850, 0.55);
        this.heavyRainWashFilter = washRainCh.filter;
        this.heavyRainWashGain = washRainCh.gain;

        const stormRumbleCh = makeWeatherNoise('lowpass', 115, 0.85);
        this.stormRumbleFilter = stormRumbleCh.filter;
        this.stormRumbleGain = stormRumbleCh.gain;

        const windCh = makeLoopNoise('lowpass', 380, 0.7);
        this.windGain = windCh.gain;

        const tireCh = makeLoopNoise('bandpass', 620, 1.1);
        this.tireFilter = tireCh.filter;
        this.tireGain = tireCh.gain;

        const riverCh = makeLoopNoise('lowpass', 520, 0.5);
        this.riverGain = riverCh.gain;

        // Roadbed asphalt rumble & surface resonance
        const roadCh = makeLoopNoise('lowpass', 240, 0.9);
        this.roadBedFilter = roadCh.filter;
        this.roadBedGain = roadCh.gain;

        // City street / bazaar / terminal crowd ambient hum
        const bazaarCh = makeLoopNoise('bandpass', 720, 0.65);
        this.bazaarGain = bazaarCh.gain;

        // In-cabin passenger warm murmur bed
        const cabinCh = makeLoopNoise('bandpass', 540, 0.85);
        this.cabinGain = cabinCh.gain;

        this.initialized = true;
      } catch (_) {
        // Ignore audio init errors on restricted devices
      }
    }

    setConfig(enabled, volumePct) {
      this.enabled = !!enabled;
      const clampedVol = Math.max(0, Math.min(1, (volumePct ?? 80) / 100));
      this.volume = clampedVol;
      this.settingsVolumeFactor = clampedVol;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.enabled ? this.volume * 0.45 : 0,
          this.ctx.currentTime,
          0.05
        );
      }
      if (this.weatherMasterGain && this.ctx && !this.enabled) {
        this.weatherMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
    }

    _normalizeVolumeSetting(val) {
      if (typeof val !== 'number' || !Number.isFinite(val)) return this.settingsVolumeFactor;
      return val > 1 ? Math.max(0, Math.min(1, val / 100)) : Math.max(0, Math.min(1, val));
    }

    _normalizeIntensitySetting(val) {
      if (typeof val !== 'number' || !Number.isFinite(val)) return null;
      return val > 1 ? Math.max(0, Math.min(1, val / 100)) : Math.max(0, Math.min(1, val));
    }

    setWeatherSettings(settings) {
      if (!settings || typeof settings !== 'object') return;
      if (typeof settings.weather === 'string' && settings.weather) {
        this.weatherId = settings.weather;
      } else if (typeof settings.weatherId === 'string' && settings.weatherId) {
        this.weatherId = settings.weatherId;
      }
      if (typeof settings.weatherEffects === 'boolean') {
        this.weatherEffectsEnabled = settings.weatherEffects;
      }
      if (typeof settings.soundOn === 'boolean' && settings.soundOn !== this.enabled) {
        this.setConfig(settings.soundOn, typeof settings.volume === 'number' ? settings.volume : this.volume * 100);
      } else if (typeof settings.volume === 'number') {
        const nextVolPct = settings.volume > 1 ? settings.volume : settings.volume * 100;
        if (Math.abs(nextVolPct / 100 - this.volume) > 0.005) {
          this.setConfig(this.enabled, nextVolPct);
        }
      }
      if (typeof settings.weatherIntensity === 'number') {
        this.weatherIntensitySetting = this._normalizeIntensitySetting(settings.weatherIntensity);
      } else if (typeof settings.intensity === 'number') {
        this.weatherIntensitySetting = this._normalizeIntensitySetting(settings.intensity);
      }
    }

    updateWeatherAudio(dt, ctx = {}) {
      if (ctx && typeof ctx === 'object') {
        if (typeof ctx.weatherId === 'string' && ctx.weatherId) {
          this.weatherId = ctx.weatherId;
        } else if (typeof ctx.weather === 'string' && ctx.weather) {
          this.weatherId = ctx.weather;
        }
        if (typeof ctx.weatherEffects === 'boolean') {
          this.weatherEffectsEnabled = ctx.weatherEffects;
        }
        if (typeof ctx.volume === 'number') {
          const nextVol = this._normalizeVolumeSetting(ctx.volume);
          if (Math.abs(nextVol - this.volume) > 0.005) {
            this.setConfig(this.enabled, nextVol * 100);
          }
        }
      }

      // Resolve weather trigger ('heavy_rain' or 'thunderstorm'), with rainIntensity fallback if caller omitted weatherId
      let activeWeather = this.weatherId;
      if ((!ctx.weatherId && !ctx.weather && (!activeWeather || activeWeather === 'sunny')) && typeof ctx.rainIntensity === 'number') {
        if (ctx.rainIntensity >= 0.94) activeWeather = 'thunderstorm';
        else if (ctx.rainIntensity >= 0.80) activeWeather = 'heavy_rain';
      }

      const isThunderstorm = activeWeather === 'thunderstorm';
      const isHeavyRain = activeWeather === 'heavy_rain';
      const weatherAudioTriggered = isHeavyRain || isThunderstorm;
      const fxAllowed = this.enabled && this.weatherEffectsEnabled;

      const explicitIntensity = this._normalizeIntensitySetting(
        ctx.weatherIntensity ?? ctx.intensity ?? this.weatherIntensitySetting
      );
      const basePresetIntensity = isThunderstorm ? 1.0 : isHeavyRain ? 0.84 : 0;
      const interpolatedRain = typeof ctx.rainIntensity === 'number'
        ? Math.max(0, Math.min(1, ctx.rainIntensity))
        : basePresetIntensity;
      const intensityScalar = explicitIntensity !== null
        ? explicitIntensity
        : (0.4 + 0.6 * this.settingsVolumeFactor);
      const layerStrength = weatherAudioTriggered && fxAllowed
        ? Math.max(0, Math.min(1.25, Math.max(basePresetIntensity * 0.65, interpolatedRain) * intensityScalar))
        : 0;

      this.weatherLayerIntensity = layerStrength;

      if (!this.initialized || !this.ctx || !this.weatherMasterGain) return;

      const now = this.ctx.currentTime;
      const drivingScale = ctx.isDriving === false ? 0.45 : 1.0;
      const windAmt = Math.max(0, Math.min(1, ctx.windStrength || (isThunderstorm ? 0.95 : 0.65)));

      if (!weatherAudioTriggered || !fxAllowed || layerStrength <= 0.01) {
        this.weatherMasterGain.gain.setTargetAtTime(0.0001, now, 0.22);
        if (this.heavyRainRoofGain) this.heavyRainRoofGain.gain.setTargetAtTime(0.0001, now, 0.22);
        if (this.heavyRainWashGain) this.heavyRainWashGain.gain.setTargetAtTime(0.0001, now, 0.22);
        if (this.stormRumbleGain) this.stormRumbleGain.gain.setTargetAtTime(0.0001, now, 0.25);
        this._prevStormAudioActive = false;
        this._prevAudioWeatherId = activeWeather;
        return;
      }

      // Smoothly activate heavy rain / thunderstorm environmental audio bus
      this.weatherMasterGain.gain.setTargetAtTime(Math.min(1.0, (0.35 + 0.65 * layerStrength) * drivingScale), now, 0.25);

      if (this.heavyRainRoofFilter && this.heavyRainRoofGain) {
        this.heavyRainRoofFilter.frequency.setTargetAtTime(680 + layerStrength * 260 + windAmt * 140, now, 0.2);
        this.heavyRainRoofGain.gain.setTargetAtTime(0.11 + layerStrength * 0.14, now, 0.2);
      }

      if (this.heavyRainWashFilter && this.heavyRainWashGain) {
        this.heavyRainWashFilter.frequency.setTargetAtTime(2400 + windAmt * 950, now, 0.2);
        this.heavyRainWashGain.gain.setTargetAtTime(0.065 + layerStrength * 0.095, now, 0.2);
      }

      if (this.stormRumbleFilter && this.stormRumbleGain) {
        const rumbleBase = isThunderstorm ? 0.13 : 0.055;
        this.stormRumbleFilter.frequency.setTargetAtTime(isThunderstorm ? 128 : 98, now, 0.25);
        this.stormRumbleGain.gain.setTargetAtTime(rumbleBase * (0.45 + 0.55 * layerStrength), now, 0.25);
      }

      // Autonomous dynamic thunder triggers when weather is 'thunderstorm' or 'heavy_rain'
      if (!this._prevStormAudioActive) {
        this._prevStormAudioActive = true;
        this.weatherThunderTimer = isThunderstorm ? 1.2 + Math.random() * 1.8 : 4.5 + Math.random() * 4.5;
      } else if (isThunderstorm && this._prevAudioWeatherId !== 'thunderstorm') {
        this.weatherThunderTimer = Math.min(this.weatherThunderTimer, 1.2 + Math.random() * 1.8);
      }
      this._prevAudioWeatherId = activeWeather;

      const safeDt = typeof dt === 'number' && dt > 0 ? Math.min(0.25, dt) : 0;
      if (safeDt > 0 && ctx.isDriving !== false) {
        this.weatherThunderTimer -= safeDt;
        if (this.weatherThunderTimer <= 0) {
          this.weatherThunderTimer = isThunderstorm
            ? 6.5 + Math.random() * 8.5
            : 14.0 + Math.random() * 10.0;
          if (now - this._lastThunderAt >= 4.2) {
            const thunderStrength = (isThunderstorm ? 0.78 + Math.random() * 0.3 : 0.34 + Math.random() * 0.22)
              * Math.max(0.25, Math.min(1.15, intensityScalar));
            this.playThunder(thunderStrength);
          }
        }
      }
    }

    updateEngine(rpmNormalized, throttle, isDriving) {
      if (!this.initialized || !this.ctx || !this.engineGain) return;
      const now = this.ctx.currentTime;
      if (!isDriving || !this.enabled) {
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
        if (this.turboGain) this.turboGain.gain.setTargetAtTime(0.0001, now, 0.08);
        return;
      }
      const baseFreq = 34 + rpmNormalized * 78;
      this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(140 + rpmNormalized * 460 + throttle * 180, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.18 + throttle * 0.16, now, 0.06);

      // Turbo spool whine above moderate load
      if (this.turboOsc && this.turboGain) {
        const turboLvl = Math.max(0, (rpmNormalized - 0.35) * (0.4 + throttle * 0.6));
        this.turboOsc.frequency.setTargetAtTime(920 + rpmNormalized * 1650, now, 0.08);
        this.turboGain.gain.setTargetAtTime(turboLvl * 0.028, now, 0.08);
      }
    }

    updateEnvironmentAudio(dt, ctx) {
      this.updateWeatherAudio(dt, ctx || {});
      if (!this.initialized || !this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const active = !!ctx.isDriving;

      // Rain patter on vehicle body (baseline light/medium rain)
      const rainAmt = active ? (ctx.rainIntensity || 0) : (ctx.rainIntensity || 0) * 0.35;
      if (this.rainGain && this.rainFilter) {
        this.rainFilter.frequency.setTargetAtTime(1100 + rainAmt * 950, now, 0.15);
        this.rainGain.gain.setTargetAtTime(rainAmt * 0.14 * (0.4 + 0.6 * this.settingsVolumeFactor), now, 0.15);
      }

      // Wind rush noise (speed + storm wind)
      const windLevel = active
        ? Math.min(1, (ctx.speedKmh || 0) / 130) * 0.75 + (ctx.windStrength || 0) * 0.35
        : (ctx.windStrength || 0) * 0.12;
      if (this.windGain) {
        this.windGain.gain.setTargetAtTime(windLevel * 0.09, now, 0.12);
      }

      // Tire friction / wet spray / gravel rumble / hard brake squeal
      if (this.tireGain && this.tireFilter) {
        if (!active || (ctx.speedKmh || 0) < 4) {
          this.tireGain.gain.setTargetAtTime(0.0001, now, 0.08);
        } else {
          const spdN = Math.min(1, ctx.speedKmh / 100);
          const brakingHard = ctx.isBraking && ctx.speedKmh > 22;
          const rough = ctx.surfaceType === 'village' || ctx.surfaceType === 'grass' || ctx.isBrokenRoad;
          const freq = brakingHard ? 1450 : rough ? 260 : ctx.rainIntensity > 0.2 ? 980 : 540;
          const lvl = brakingHard ? 0.11 : rough ? spdN * 0.09 : spdN * (0.04 + (ctx.rainIntensity || 0) * 0.05);
          this.tireFilter.frequency.setTargetAtTime(freq, now, 0.08);
          this.tireGain.gain.setTargetAtTime(lvl, now, 0.08);
        }
      }

      // River water flow ambience
      if (this.riverGain) {
        this.riverGain.gain.setTargetAtTime(ctx.nearRiver ? 0.065 : 0.0001, now, 0.25);
      }

      // Highway asphalt rolling bed & rough road rumble
      const spd = ctx.speedKmh || 0;
      if (this.roadBedGain && this.roadBedFilter) {
        if (!active || spd < 3) {
          this.roadBedGain.gain.setTargetAtTime(0.0001, now, 0.12);
        } else {
          const spdN = Math.min(1, spd / 120);
          const rough = ctx.surfaceType === 'village' || ctx.surfaceType === 'grass' || ctx.isBrokenRoad;
          this.roadBedFilter.frequency.setTargetAtTime(rough ? 160 + spdN * 140 : 210 + spdN * 260, now, 0.1);
          this.roadBedGain.gain.setTargetAtTime(rough ? spdN * 0.16 : spdN * 0.095, now, 0.1);
        }
      }

      // City / Terminal / Bazaar crowd & street hubbub
      if (this.bazaarGain) {
        const streetActivity = ctx.nearCity ? (active ? 0.055 : 0.032) : (active ? 0.014 : 0.006);
        this.bazaarGain.gain.setTargetAtTime(streetActivity, now, 0.35);
      }

      // In-cabin passenger presence murmur
      this.paxCount = ctx.paxCount || 0;
      if (this.cabinGain) {
        const cabinLevel = active && this.paxCount > 0 ? Math.min(0.038, 0.008 + this.paxCount * 0.0011) : 0.0001;
        this.cabinGain.gain.setTargetAtTime(cabinLevel, now, 0.3);
      }

      if (!active) return;

      // Bridge expansion joint rhythmic clacks
      if (ctx.isBridge && spd > 12) {
        this.bridgeDistAccum += (spd / 3.6) * dt;
        if (this.bridgeDistAccum >= 28) {
          this.bridgeDistAccum = 0;
          this.playBridgeExpansionClick(spd);
        }
      }

      // Periodic Bangladesh Environment & Street Ambience (birds, night crickets, rickshaw bell, CNG/traffic horns)
      this.ambienceTimer -= dt;
      if (this.ambienceTimer <= 0) {
        this.ambienceTimer = ctx.nearCity ? (2.6 + Math.random() * 2.8) : (4.2 + Math.random() * 4.2);
        if (ctx.isDark && (ctx.rainIntensity || 0) < 0.3) {
          this.playCricketChirp();
        } else if (!ctx.isDark && (ctx.rainIntensity || 0) < 0.25 && spd < 50) {
          this.playBirdChirp();
        }
        if (ctx.nearCity && Math.random() < 0.72) {
          setTimeout(() => this.playRickshawBell(), 320);
        }
      }

      // Street traffic background horn / bike / CNG ambience
      this.streetChatterTimer -= dt;
      if (this.streetChatterTimer <= 0) {
        this.streetChatterTimer = ctx.nearCity ? (3.8 + Math.random() * 3.5) : (7.0 + Math.random() * 5.5);
        if (ctx.nearCity && Math.random() < 0.65) {
          const kinds = ['cng', 'car', 'bike'];
          this.playOtherHorn(kinds[Math.floor(Math.random() * kinds.length)], 0.55);
        }
      }
    }

    playBridgeExpansionClick(speedKmh = 50) {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const lvl = Math.min(0.11, 0.04 + (speedKmh / 140) * 0.07);
      this.playTone(95, 0.045, 'triangle', lvl);
      setTimeout(() => this.playTone(72, 0.04, 'triangle', lvl * 0.75), 55);
    }

    playTrafficPassBy(relSpeed = 18, kind = 'car') {
      if (!this.initialized || !this.enabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const isHeavy = kind === 'truck' || kind === 'bus';
      const dur = isHeavy ? 0.62 : 0.38;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = isHeavy ? 1.2 : 1.8;
      filter.frequency.setValueAtTime(isHeavy ? 380 : 880, now);
      filter.frequency.exponentialRampToValueAtTime(isHeavy ? 120 : 280, now + dur);

      const g = this.ctx.createGain();
      const peak = Math.min(0.22, (isHeavy ? 0.14 : 0.09) * Math.min(1.5, relSpeed / 20));
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + dur * 0.38);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.03);
    }

    playOtherHorn(kind = 'car', distanceAtten = 1.0) {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const att = Math.max(0.25, Math.min(1.0, distanceAtten));
      if (kind === 'rickshaw' || kind === 'bicycle') {
        this.playRickshawBell();
        return;
      }
      if (kind === 'cng') {
        this.playTone(540, 0.11, 'sawtooth', 0.055 * att);
        this.playTone(710, 0.11, 'square', 0.035 * att);
        setTimeout(() => this.playTone(540, 0.09, 'sawtooth', 0.045 * att), 140);
      } else if (kind === 'truck' || kind === 'bus') {
        this.playTone(215, 0.24, 'sawtooth', 0.07 * att);
        this.playTone(272, 0.24, 'sawtooth', 0.06 * att);
      } else if (kind === 'bike') {
        this.playTone(690, 0.08, 'square', 0.045 * att);
      } else {
        this.playTone(440, 0.1, 'sawtooth', 0.055 * att);
        this.playTone(554, 0.1, 'sawtooth', 0.045 * att);
      }
    }

    playConductorWhistle() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2480, now);
      osc.frequency.linearRampToValueAtTime(2720, now + 0.08);
      osc.frequency.linearRampToValueAtTime(2540, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    playTicketCoin() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      this.playTone(1318.5, 0.07, 'sine', 0.09);
      setTimeout(() => this.playTone(1760, 0.1, 'sine', 0.08), 55);
    }

    playBirdChirp() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = 2100 + Math.random() * 700;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.14);
      g.gain.setValueAtTime(0.03, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    playCricketChirp() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      for (let i = 0; i < 3; i++) {
        setTimeout(() => this.playTone(4200, 0.035, 'sine', 0.02), i * 65);
      }
    }

    playRickshawBell() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      this.playTone(1760, 0.08, 'triangle', 0.06);
      setTimeout(() => this.playTone(1760, 0.1, 'triangle', 0.055), 95);
    }

    playWiperSweep() {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      this.playTone(145, 0.06, 'sine', 0.045);
    }

    playDoorPneumatic() {
      this.playAirBrake();
    }

    playSuspensionThud() {
      this.playTone(68, 0.11, 'triangle', 0.14);
    }

    playThunder(intensity = 0.9) {
      this.init();
      if (!this.initialized || !this.enabled || !this.weatherEffectsEnabled || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this._lastThunderAt < 0.75) return;
      this._lastThunderAt = now;

      const settingScalar = this.weatherIntensitySetting !== null
        ? this.weatherIntensitySetting
        : (0.35 + 0.65 * this.settingsVolumeFactor);
      const scaledIntensity = Math.max(0.12, Math.min(1.25, intensity * settingScalar));

      // 1. Sharp atmospheric crack for nearby thunderstorm strikes
      if (scaledIntensity >= 0.52) {
        const crackSrc = this.ctx.createBufferSource();
        crackSrc.buffer = this.noiseBuffer;
        const crackFilter = this.ctx.createBiquadFilter();
        crackFilter.type = 'bandpass';
        crackFilter.Q.value = 0.9;
        crackFilter.frequency.setValueAtTime(520, now);
        crackFilter.frequency.exponentialRampToValueAtTime(140, now + 0.45);
        const crackGain = this.ctx.createGain();
        crackGain.gain.setValueAtTime(0.001, now);
        crackGain.gain.linearRampToValueAtTime(0.22 * scaledIntensity, now + 0.025);
        crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        crackSrc.connect(crackFilter);
        crackFilter.connect(crackGain);
        crackGain.connect(this.masterGain);
        crackSrc.start(now);
        crackSrc.stop(now + 0.56);
      }

      // 2. Deep rolling thunder tail
      const rumbleBuf = this.stormNoiseBuffer || this.noiseBuffer;
      const src = this.ctx.createBufferSource();
      src.buffer = rumbleBuf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240 + scaledIntensity * 70, now);
      filter.frequency.exponentialRampToValueAtTime(48, now + 2.35);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.42 * scaledIntensity, now + 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.45);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 2.5);

      // 3. Sub-bass pressure wave
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(58, now);
      subOsc.frequency.exponentialRampToValueAtTime(32, now + 1.15);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.14 * scaledIntensity, now + 0.06);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      subOsc.connect(subGain);
      subGain.connect(this.masterGain);
      subOsc.start(now);
      subOsc.stop(now + 1.3);
    }

    startHorn(overrideType) {
      this.init();
      if (!this.initialized || !this.enabled || !this.ctx) return;
      if (this.horning) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.horning = true;
      const mode = overrideType || this.hornType || 'air';
      const now = this.ctx.currentTime;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);

      const toneFilter = this.ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.value = mode === 'pipe' ? 980 : mode === 'melody' ? 1680 : 1480;
      toneFilter.Q.value = 1.1;

      const brassRes = this.ctx.createBiquadFilter();
      brassRes.type = 'peaking';
      brassRes.frequency.value = mode === 'pipe' ? 420 : 650;
      brassRes.Q.value = 1.3;
      brassRes.gain.value = 4.5;

      toneFilter.connect(brassRes);
      brassRes.connect(gain);
      gain.connect(this.masterGain);

      this.hornGain = gain;
      this.hornOscs = [];

      if (mode === 'melody') {
        gain.gain.linearRampToValueAtTime(0.24, now + 0.035);
        const notes = [349.23, 440.0, 523.25, 440.0, 392.0, 523.25, 587.33, 440.0];
        let stepIdx = 0;
        const oMain = this.ctx.createOscillator();
        const oSub = this.ctx.createOscillator();
        oMain.type = 'sawtooth';
        oSub.type = 'triangle';
        oMain.frequency.setValueAtTime(notes[0], now);
        oSub.frequency.setValueAtTime(notes[0] * 0.5, now);
        oMain.connect(toneFilter);
        oSub.connect(toneFilter);
        oMain.start(now);
        oSub.start(now);
        this.hornOscs.push(oMain, oSub);
        this.hornOsc1 = oMain;
        this.hornOsc2 = oSub;

        this._hornMelodyTimer = setInterval(() => {
          if (!this.horning || !this.ctx || !this.hornGain) return;
          stepIdx = (stepIdx + 1) % notes.length;
          const t = this.ctx.currentTime;
          const f = notes[stepIdx];
          oMain.frequency.setTargetAtTime(f, t, 0.014);
          oSub.frequency.setTargetAtTime(f * 0.5, t, 0.014);
          this.hornGain.gain.setValueAtTime(0.15, t);
          this.hornGain.gain.linearRampToValueAtTime(0.25, t + 0.03);
        }, 145);
      } else {
        const freqs = mode === 'pipe'
          ? [196.0, 246.94, 392.0]
          : [277.18, 349.23, 554.37];
        const targetGain = mode === 'pipe' ? 0.30 : 0.27;
        gain.gain.linearRampToValueAtTime(targetGain, now + 0.045);

        freqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          osc.type = idx === 2 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(f * 0.96, now);
          osc.frequency.exponentialRampToValueAtTime(f, now + 0.045);
          if (idx === 2) {
            const subG = this.ctx.createGain();
            subG.gain.value = 0.28;
            osc.connect(subG);
            subG.connect(toneFilter);
          } else {
            osc.connect(toneFilter);
          }
          osc.start(now);
          this.hornOscs.push(osc);
        });
        this.hornOsc1 = this.hornOscs[0] || null;
        this.hornOsc2 = this.hornOscs[1] || null;
      }
    }

    stopHorn() {
      if (this._hornMelodyTimer) {
        clearInterval(this._hornMelodyTimer);
        this._hornMelodyTimer = null;
      }
      if (!this.horning || !this.ctx) {
        this.horning = false;
        return;
      }
      this.horning = false;
      const now = this.ctx.currentTime;
      const g = this.hornGain;
      const oscs = this.hornOscs ? this.hornOscs.slice() : [];
      if (g) {
        g.gain.setTargetAtTime(0.0001, now, 0.045);
      }
      setTimeout(() => {
        oscs.forEach((osc) => {
          try {
            if (osc) osc.stop();
          } catch (_) {}
        });
      }, 160);
      this.hornOscs = [];
      this.hornOsc1 = null;
      this.hornOsc2 = null;
      this.hornGain = null;
    }

    playHornPreview(type) {
      this.stopHorn();
      this.startHorn(type);
      setTimeout(() => this.stopHorn(), 260);
    }

    playTone(freq, duration, type = 'sine', gainVal = 0.15) {
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playTick(high = true) {
      this.playTone(high ? 950 : 720, 0.035, 'square', 0.06);
    }

    playGearShift() {
      this.playTone(130, 0.09, 'triangle', 0.16);
    }

    playAirBrake() {
      if (!this.initialized || !this.enabled || !this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.22);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start();
      src.stop(this.ctx.currentTime + 0.24);
    }

    playCrash(intensity = 0.7) {
      this.init();
      if (!this.initialized || !this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
      g.gain.setValueAtTime(Math.min(0.45, 0.2 + intensity * 0.25), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    playChime() {
      this.init();
      this.playTone(587.33, 0.16, 'triangle', 0.18);
      setTimeout(() => this.playTone(880, 0.24, 'triangle', 0.18), 110);
    }
  }

  global.BDSoundEngine = SoundEngine;
})(typeof window !== 'undefined' ? window : globalThis);
