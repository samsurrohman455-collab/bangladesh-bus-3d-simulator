(function (global) {
  'use strict';

  const Geo = global.BDGeoData || {};

  const ROLES = {
    helper: { label: '🗣️ হেলপার', css: 'voice-helper', pitch: 1.14, rate: 1.12 },
    driver: { label: '🧑‍✈️ ড্রাইভার', css: 'voice-driver', pitch: 0.86, rate: 0.98 },
    passenger: { label: '🧍 যাত্রী', css: 'voice-passenger', pitch: 1.05, rate: 1.02 },
    roadside: { label: '🏪 রাস্তার মানুষ', css: 'voice-roadside', pitch: 1.18, rate: 1.08 },
    police: { label: '🚓 ট্রাফিক পুলিশ', css: 'voice-police', pitch: 0.92, rate: 1.02 }
  };

  function pickRandom(list, lastUsed) {
    if (!Array.isArray(list) || list.length === 0) return '';
    if (list.length === 1) return list[0];
    let choice = list[Math.floor(Math.random() * list.length)];
    if (choice === lastUsed) {
      choice = list[(list.indexOf(choice) + 1) % list.length];
    }
    return choice;
  }

  function getLocNameBn(locId) {
    const locs = Geo.BANGLADESH_LOCATIONS || (global.BDGameConfig && global.BDGameConfig.BANGLADESH_LOCATIONS) || {};
    const l = locId ? locs[locId] : null;
    return l ? (l.nameBn || l.nameEn || locId) : 'সামনের স্টপেজ';
  }

  class VoiceDialogueManager {
    constructor(soundEngine) {
      this.sound = soundEngine;
      this.enabled = true;
      this.soundEnabled = true;
      this.volume = 0.85;
      this.ambientTimer = 6.5;
      this.lastSpokenAt = 0;
      this.lastLine = '';
      this.lastDoorState = false;
      this.lastStopAnnouncedId = null;
      this.lastReverseCueAt = 0;
      this.hideSubtitleTimer = null;
    }

    setConfig(voiceEnabled, soundEnabled, volumePct) {
      this.enabled = voiceEnabled !== false;
      this.soundEnabled = soundEnabled !== false;
      this.volume = Math.max(0, Math.min(1, (volumePct ?? 80) / 100));
      if (!this.enabled || !this.soundEnabled) {
        this.stop();
      }
    }

    stop() {
      try {
        if (global.AndroidBridge && global.AndroidBridge.stopSpeech) {
          global.AndroidBridge.stopSpeech();
        } else if (global.speechSynthesis && global.speechSynthesis.cancel) {
          global.speechSynthesis.cancel();
        }
      } catch (_) {}
      const pill = typeof document !== 'undefined' ? document.getElementById('hud-voice-pill') : null;
      if (pill) pill.classList.add('hidden');
    }

    speak(roleKey, text, options = {}) {
      if (!this.enabled || !text) return false;
      const nowMs = Date.now();
      const minGapMs = options.urgent ? 1400 : 3800;
      if (!options.force && nowMs - this.lastSpokenAt < minGapMs) return false;
      if (text === this.lastLine && nowMs - this.lastSpokenAt < 12000) return false;

      this.lastSpokenAt = nowMs;
      this.lastLine = text;

      const role = ROLES[roleKey] || ROLES.helper;
      const pitch = options.pitch ?? (role.pitch + (roleKey === 'passenger' ? (Math.random() - 0.5) * 0.28 : 0));
      const rate = options.rate ?? role.rate;

      // Update live compact HUD subtitle pill
      this.showSubtitle(role, text);

      if (!this.soundEnabled || this.volume <= 0.02) return true;

      // Trigger native Android Bengali TextToSpeech if inside APK, otherwise Web Speech fallback
      let spokeNative = false;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.speak === 'function') {
          global.AndroidBridge.speak(text, pitch, rate, Math.min(1, this.volume * 1.05));
          spokeNative = true;
        }
      } catch (_) {}

      if (!spokeNative) {
        try {
          if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance !== 'undefined') {
            global.speechSynthesis.cancel();
            const utter = new global.SpeechSynthesisUtterance(text);
            utter.lang = 'bn-BD';
            utter.pitch = Math.max(0.65, Math.min(1.5, pitch));
            utter.rate = Math.max(0.75, Math.min(1.35, rate));
            utter.volume = Math.min(1, this.volume);
            global.speechSynthesis.speak(utter);
          }
        } catch (_) {}
      }

      return true;
    }

    showSubtitle(role, text) {
      if (typeof document === 'undefined') return;
      const pill = document.getElementById('hud-voice-pill');
      const roleEl = document.getElementById('hud-voice-role');
      const textEl = document.getElementById('hud-voice-text');
      if (!pill || !roleEl || !textEl) return;

      roleEl.textContent = role.label;
      textEl.textContent = text;
      pill.classList.remove('hidden', 'voice-helper', 'voice-driver', 'voice-passenger', 'voice-roadside', 'voice-police');
      pill.classList.add(role.css);

      clearTimeout(this.hideSubtitleTimer);
      this.hideSubtitleTimer = setTimeout(() => {
        pill.classList.add('hidden');
      }, 3900);
    }

    onTripStart(routeOrLocName, isCareer) {
      const targetName = routeOrLocName || 'গন্তব্য';
      this.speak(
        'driver',
        isCareer
          ? `বিসমিল্লাহ! ${targetName} রুটে গাড়ি ছাড়ার প্রস্তুতি নিচ্ছি, সবাই সিটে বসে যান।`
          : `বিসমিল্লাহ! ${targetName} থেকে যাত্রা শুরু করলাম, হেলপার গেট দেখো।`,
        { force: true }
      );
    }

    onDoorChanged(isOpen, stopNameBn, nextDestBn, onboardCount, waitingCount) {
      if (isOpen === this.lastDoorState) return;
      this.lastDoorState = isOpen;
      if (isOpen) {
        const destTxt = nextDestBn || stopNameBn || 'ঢাকা';
        const line = waitingCount > 0
          ? `এই যে ${destTxt}! ডাইরেক্ট গাড়ি, সিট খালি আছে! তাড়াতাড়ি উঠেন উঠেন!`
          : `${stopNameBn || 'স্টপেজ'} গেট খুলেছি ওস্তাদ! যাত্রী নামা-ওঠা করছে।`;
        this.speak('helper', line, { urgent: true });
      } else {
        if (this.sound && this.sound.playConductorWhistle) {
          this.sound.playConductorWhistle();
        }
        const line = onboardCount > 0
          ? 'ওস্তাদ গেট লাগাইছি! ডাইনে ক্লিয়ার আছে, আস্তে টান দেন!'
          : 'ওস্তাদ গেট বন্ধ, সামনে ফাঁকা আছে, চলেন!';
        this.speak('helper', line, { urgent: true });
      }
    }

    onPassengerBoard(destId, fare) {
      const destBn = getLocNameBn(destId);
      const lines = [
        `মামা, ${destBn}-এর টিকিট দেন! জানালার পাশের সিট আছে নাকি?`,
        `ভাই, ${destBn} নামবো, ভাড়া ${fare} টাকা দিলাম।`,
        `এই যে সিট খালি আছে? ভাই একটু চাপেন তো, ব্যাগটা রাখি।`,
        `ওস্তাদ, ${destBn} কতক্ষণ লাগবে যাইতে? এসি-টা একটু ছাড়েন তো!`
      ];
      this.speak('passenger', pickRandom(lines, this.lastLine), { urgent: true });
    }

    onPassengerAlight(stop) {
      const stopBn = (stop && (stop.nameBn || stop.nameEn)) || 'স্টপেজ';
      const lines = [
        `ধন্যবাদ ওস্তাদ, ${stopBn} আসছি! সাবধানে থামান, নামবো।`,
        `হেলপার ভাই, ব্যাগটা নামিয়ে দেন, আসসালামু আলাইকুম।`,
        `ভালো থাকবেন ড্রাইভার ভাই, দারুণ চালালেন!`
      ];
      this.speak('passenger', pickRandom(lines, this.lastLine), { urgent: true });
    }

    onTollPaid(bridgeName) {
      const bName = bridgeName || 'সেতু';
      this.speak('driver', `${bName} টোল প্লাজায় টোল দিলাম, এখন সামনে এগোই।`, { urgent: true });
    }

    onPowerMode(isPower) {
      if (isPower) {
        this.speak('helper', 'ওস্তাদ পাওয়ার মোড দিছেন! সামনে ফাঁকা হাইওয়ে, টান দেন!', { urgent: true });
      } else {
        this.speak('driver', 'ইকো মোডে দিলাম, এখন আরামে ক্রুজ করবো।', { urgent: true });
      }
    }

    onHornNearTraffic() {
      const lines = [
        'এই সামনে সাইড দেন ভাই! বড় বাস যাচ্ছে!',
        'হেলপার, বামে দেখো তো, রিকশাটা সাইড দিচ্ছে কিনা!'
      ];
      this.speak('driver', pickRandom(lines, this.lastLine));
    }

    onWeatherShift(weatherId) {
      if (weatherId === 'heavy_rain' || weatherId === 'thunderstorm') {
        this.speak('driver', 'হেলপার, জোরে বৃষ্টি নামছে! ওয়াইপার আর লাইট চালু রাখো।');
      } else if (weatherId === 'fog' || weatherId === 'winter_mist') {
        this.speak('driver', 'রাস্তায় ঘন কুয়াশা, সামনের ফগ লাইট দেখে ধীরে চালাচ্ছি।');
      }
    }

    onPoliceWarning(reason) {
      this.speak('police', `এই বাস! ${reason || 'গতি কমান'}, সামনে ট্রাফিক চেকপোস্ট!`, { urgent: true });
    }

    update(dt, ctx) {
      if (!this.enabled || !ctx || !ctx.isDriving) return;

      // Immediate Helper Reverse Guidance
      if (ctx.gear === 'R' && ctx.speedKmh > 1 && Date.now() - this.lastReverseCueAt > 7500) {
        this.lastReverseCueAt = Date.now();
        this.speak('helper', 'পেছনে দেখে ওস্তাদ! আস্তে আস্তে... হ্যাঁ, ডান দিকে জায়গা আছে!', { urgent: true });
        return;
      }

      // Approaching next bus stop announcement
      if (ctx.nearStop && ctx.nearestStop && ctx.nearestStop.id !== this.lastStopAnnouncedId && ctx.nearestDist < 42) {
        this.lastStopAnnouncedId = ctx.nearestStop.id;
        const stopBn = ctx.nearestStop.nameBn || ctx.nearestStop.nameEn;
        if (ctx.alightingCount > 0) {
          this.speak('helper', `সামনে ${stopBn} চলে আসছে! যারা নামবেন, রেডি হয়ে দরজায় আসেন!`, { urgent: true });
        } else {
          this.speak('helper', `ওস্তাদ সামনে ${stopBn} বাস স্টপ, যাত্রী দাঁড়িয়ে হাত দেখাচ্ছে!`, { urgent: true });
        }
        return;
      }

      this.ambientTimer -= dt;
      if (this.ambientTimer > 0) return;
      this.ambientTimer = 9.5 + Math.random() * 7.5;

      // Priority 1: Busy Market / Roadside Street Voices
      if ((ctx.nearCity || ctx.nearStop) && ctx.speedKmh < 55) {
        const nextStopBn = ctx.targetStopNameBn || 'টার্মিনাল';
        const roadLines = [
          'এই চা-কফি, ঝালমুড়ি, ঠান্ডা পানি লাগবে নাকি ভাই!',
          'এই রিকশা! ডান দিকে যাও, পেছনে বড় কোচ গাড়ি আসছে!',
          'সিএনজি ভাই একটু বামে চাপো তো, বাসটা বের হোক!',
          `হেলপার ভাই, গাড়ি কি ${nextStopBn} হয়ে যাবে?`,
          'বিস্কুট, চিপস, মিনারেল ওয়াটার... টাটকা সিঙ্গারা গরম গরম!'
        ];
        this.speak('roadside', pickRandom(roadLines, this.lastLine));
        return;
      }

      // Priority 2: Bridge Crossing Dialogue
      if (ctx.isBridge && ctx.speedKmh > 25) {
        this.speak(
          Math.random() < 0.5 ? 'passenger' : 'driver',
          Math.random() < 0.5
            ? 'বাহ! নিচের নদী আর নৌকা কী সুন্দর দেখা যাচ্ছে সেতুর উপর থেকে!'
            : 'সেতুর উপর ওভারটেক করা যাবে না, নিজের লেনে সাবধানে যাচ্ছি।'
        );
        return;
      }

      // Priority 3: Onboard Passenger & Driver/Helper Highway Banter
      if ((ctx.paxCount || 0) > 0 && ctx.speedKmh > 18) {
        const roll = Math.random();
        if (roll < 0.42) {
          const paxLines = [
            'ড্রাইভার ভাই, সামনের হাইওয়ে হোটেলে চা-নাস্তার বিরতি দিবেন নাকি?',
            'আরে ওস্তাদ, আজকে গাড়ি মাখনির মতো চলছে!',
            'ভাই পেছনের এসি-র বাতাস একটু কম লাগছে, হালকা বাড়ায়া দেন তো।',
            'মামা আর কত দূরে আছে গন্তব্য? বাসায় ফোন দিয়ে রেখেছি।'
          ];
          this.speak('passenger', pickRandom(paxLines, this.lastLine));
        } else if (roll < 0.72) {
          const helperLines = [
            'সবাই টিকিট হাতের কাছে রাখবেন, সামনে চেকার উঠতে পারে!',
            'ওস্তাদ সামনে ট্রাকটা ইন্ডিকেটর দিছে, একটু চেপে পাস করেন!',
            'সব ঠিক আছে ওস্তাদ, ডাইনে-বাঁয়ে রাস্তা পরিষ্কার!'
          ];
          this.speak('helper', pickRandom(helperLines, this.lastLine));
        } else {
          const driverLines = [
            'চিন্তা করবেন না, সময়মতো নিরাপদে পৌঁছে দেবো ইনশাআল্লাহ।',
            'হেলপার, গাড়ির মিটার আর টেম্পারেচার ঠিক আছে তো?'
          ];
          this.speak('driver', pickRandom(driverLines, this.lastLine));
        }
      } else if (ctx.speedKmh > 20) {
        // Solo driver & helper highway commentary
        this.speak(
          Math.random() < 0.5 ? 'driver' : 'helper',
          Math.random() < 0.5
            ? 'হাইওয়েটা দারুণ পরিষ্কার, সময়মতো টার্মিনালে ঢুকবো।'
            : 'ওস্তাদ ডাইনে মোটরসাইকেল আছে, হালকা হর্ন দেন!'
        );
      }
    }
  }

  global.BDVoiceDialogue = VoiceDialogueManager;
})(typeof window !== 'undefined' ? window : globalThis);
