import React, { useEffect, useRef } from 'react';
import {
  getFamilyCharacterMeta,
  getVoiceMeta,
  type FamilyCharacterId,
  type LiveVoiceName,
} from '../lib/voices';

interface RobotFaceProps {
  voiceName: LiveVoiceName;
  characterId?: FamilyCharacterId;
  status: 'connecting' | 'ready' | 'error';
  isAiSpeaking: boolean;
  isMuted: boolean;
  aiLevelRef: React.MutableRefObject<number>;
  micLevelRef: React.MutableRefObject<number>;
}

export function RobotFace({
  voiceName,
  characterId = 'none',
  status,
  isAiSpeaking,
  isMuted,
  aiLevelRef,
  micLevelRef,
}: RobotFaceProps) {
  const voice = getVoiceMeta(voiceName);
  const charMeta = getFamilyCharacterMeta(characterId);
  const isGirl = charMeta ? charMeta.persona === 'girl' : voice.persona === 'girl';
  const accentHex = charMeta ? charMeta.accentHex : voice.accentHex;
  const secondaryHex = charMeta ? charMeta.secondaryHex : voice.secondaryHex;
  const cheekHex = charMeta ? charMeta.cheekHex : voice.cheekHex;
  const isElder = Boolean(charMeta?.isElder);
  const showWarmBindi = characterId === 'mumma';

  const auraRef = useRef<HTMLDivElement | null>(null);
  const torsoGroupRef = useRef<SVGGElement | null>(null);
  const leftArmGroupRef = useRef<SVGGElement | null>(null);
  const leftForearmRef = useRef<SVGGElement | null>(null);
  const rightArmGroupRef = useRef<SVGGElement | null>(null);
  const rightForearmRef = useRef<SVGGElement | null>(null);
  const chestRingRef = useRef<SVGCircleElement | null>(null);
  const chestBar1Ref = useRef<SVGLineElement | null>(null);
  const chestBar2Ref = useRef<SVGLineElement | null>(null);
  const chestBar3Ref = useRef<SVGLineElement | null>(null);
  const chestBar4Ref = useRef<SVGLineElement | null>(null);
  const chestBar5Ref = useRef<SVGLineElement | null>(null);
  const corePulseGlowRef = useRef<SVGCircleElement | null>(null);
  const coreInfinityRef = useRef<SVGPathElement | null>(null);
  const geoOuterGroupRef = useRef<SVGGElement | null>(null);
  const geoInnerGroupRef = useRef<SVGGElement | null>(null);
  const particlesGroupRef = useRef<SVGGElement | null>(null);

  const headGroupRef = useRef<SVGGElement | null>(null);
  const jawGroupRef = useRef<SVGGElement | null>(null);
  const leftEyeScaleRef = useRef<SVGGElement | null>(null);
  const rightEyeScaleRef = useRef<SVGGElement | null>(null);
  const mouthOuterPathRef = useRef<SVGPathElement | null>(null);
  const mouthInnerPathRef = useRef<SVGPathElement | null>(null);
  const mouthBar1Ref = useRef<SVGLineElement | null>(null);
  const mouthBar2Ref = useRef<SVGLineElement | null>(null);
  const mouthBar3Ref = useRef<SVGLineElement | null>(null);
  const cheekLeftRef = useRef<SVGCircleElement | null>(null);
  const cheekRightRef = useRef<SVGCircleElement | null>(null);
  const earGlowLeftRef = useRef<SVGElement | null>(null);
  const earGlowRightRef = useRef<SVGElement | null>(null);

  const statusRef = useRef(status);
  const speakingRef = useRef(isAiSpeaking);
  const mutedRef = useRef(isMuted);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    speakingRef.current = isAiSpeaking;
  }, [isAiSpeaking]);

  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  // 60fps full upper-body gesture animation, torso breathing, blinking, head motion, geometric light & core pulse
  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.classList.contains('reduce-motion'));

    let rafId = 0;
    let smoothedAi = 0;
    let smoothedMic = 0;
    let speakActivity = 0;
    let blinkStart = performance.now() + 2600;
    let isBlinking = false;

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      const curStatus = statusRef.current;
      const speaking = speakingRef.current;
      const muted = mutedRef.current;

      const rawAi = speaking ? Math.max(aiLevelRef.current, 0.08) : aiLevelRef.current;
      const rawMic = muted ? 0 : micLevelRef.current;

      smoothedAi = smoothedAi * 0.64 + Math.min(1, rawAi * 2.8) * 0.36;
      smoothedMic = smoothedMic * 0.72 + Math.min(1, rawMic * 3.0) * 0.28;
      speakActivity = speakActivity * 0.9 + (speaking ? 1 : 0) * 0.1;

      // Natural blinking timer
      let eyeScaleY = 1;
      if (curStatus === 'connecting') {
        eyeScaleY = 0.65 + Math.sin(t * 4.5) * 0.12;
      } else if (muted && !speaking) {
        eyeScaleY = 0.3;
      } else {
        if (!isBlinking && nowMs >= blinkStart) {
          isBlinking = true;
        }
        if (isBlinking) {
          const elapsed = nowMs - blinkStart;
          if (elapsed < 75) {
            eyeScaleY = Math.max(0.08, 1 - elapsed / 75);
          } else if (elapsed < 155) {
            eyeScaleY = Math.min(1, (elapsed - 75) / 80);
          } else {
            isBlinking = false;
            blinkStart = nowMs + 2500 + Math.random() * 2600;
          }
        } else if (speaking) {
          eyeScaleY = 1 + smoothedAi * 0.06;
        }
      }

      if (leftEyeScaleRef.current) {
        leftEyeScaleRef.current.setAttribute('transform', `scale(1 ${eyeScaleY.toFixed(3)})`);
      }
      if (rightEyeScaleRef.current) {
        rightEyeScaleRef.current.setAttribute('transform', `scale(1 ${eyeScaleY.toFixed(3)})`);
      }

      // Upper-body breathing + expressive speaking posture
      const motionScale = reducedMotion ? 0 : 1;
      const breathY = Math.sin(t * 1.9) * 2.4 * motionScale;
      const speakTorsoY = speaking ? Math.sin(t * 4.2) * (1.2 + smoothedAi * 2.8) * motionScale : 0;
      const torsoLean =
        (speaking
          ? Math.sin(t * 2.1) * (1.6 + smoothedAi * 2.2)
          : !muted && smoothedMic > 0.05
            ? Math.sin(t * 1.6) * smoothedMic * 1.8
            : Math.sin(t * 0.9) * 0.5) * motionScale;

      if (torsoGroupRef.current) {
        const ty = breathY + speakTorsoY;
        torsoGroupRef.current.setAttribute(
          'transform',
          `translate(140 296) rotate(${torsoLean.toFixed(2)}) translate(-140 ${(ty - 296).toFixed(2)})`
        );
      }

      // Asymmetric conversational arm & forearm gestures during speaking
      const idleArmWaveL = Math.sin(t * 1.7) * 1.8 * motionScale;
      const idleArmWaveR = Math.cos(t * 1.5) * 1.8 * motionScale;

      const speakUpperL =
        speakActivity * (5 + smoothedAi * 8 + Math.sin(t * 2.7) * (3 + smoothedAi * 4)) * motionScale;
      const speakForearmL =
        -speakActivity *
        (16 + smoothedAi * 24 + Math.max(0, Math.sin(t * 3.4)) * (10 + smoothedAi * 14)) *
        motionScale;

      const speakUpperR =
        -speakActivity * (4 + smoothedAi * 7 + Math.cos(t * 2.4 + 0.8) * (3 + smoothedAi * 4)) * motionScale;
      const speakForearmR =
        speakActivity *
        (14 + smoothedAi * 22 + Math.max(0, Math.cos(t * 3.1 + 0.6)) * (9 + smoothedAi * 14)) *
        motionScale;

      const listenNodArm = !speaking && smoothedMic > 0.08 ? smoothedMic * 4 * motionScale : 0;

      if (leftArmGroupRef.current) {
        const deg = idleArmWaveL + speakUpperL + listenNodArm;
        leftArmGroupRef.current.setAttribute('transform', `rotate(${deg.toFixed(2)} 88 202)`);
      }
      if (leftForearmRef.current) {
        const deg = -6 - idleArmWaveL * 0.6 + speakForearmL - listenNodArm * 1.8;
        leftForearmRef.current.setAttribute('transform', `rotate(${deg.toFixed(2)} 66 246)`);
      }
      if (rightArmGroupRef.current) {
        const deg = idleArmWaveR + speakUpperR - listenNodArm;
        rightArmGroupRef.current.setAttribute('transform', `rotate(${deg.toFixed(2)} 192 202)`);
      }
      if (rightForearmRef.current) {
        const deg = 6 - idleArmWaveR * 0.6 + speakForearmR + listenNodArm * 1.8;
        rightForearmRef.current.setAttribute('transform', `rotate(${deg.toFixed(2)} 214 246)`);
      }

      // Chest acoustic energy core + harmonic pulse
      const chestActive = speaking ? Math.max(0.26, smoothedAi) : 0.14 + smoothedMic * 0.5;
      if (chestRingRef.current) {
        chestRingRef.current.style.opacity = (0.55 + chestActive * 0.45).toFixed(2);
        const ringScale = 1 + Math.sin(t * 3.2) * 0.03 * motionScale + chestActive * 0.08;
        chestRingRef.current.setAttribute(
          'transform',
          `translate(140 236) scale(${ringScale.toFixed(3)}) translate(-140 -236)`
        );
      }
      if (corePulseGlowRef.current) {
        const coreScale = 1 + Math.sin(t * 2.6) * 0.06 * motionScale + chestActive * 0.24;
        corePulseGlowRef.current.setAttribute(
          'transform',
          `translate(140 236) scale(${coreScale.toFixed(3)}) translate(-140 -236)`
        );
        corePulseGlowRef.current.style.opacity = (0.42 + chestActive * 0.5).toFixed(2);
      }
      if (coreInfinityRef.current) {
        coreInfinityRef.current.style.opacity = (0.45 + chestActive * 0.5).toFixed(2);
      }

      // Shifting geometric light lattices & celestial particles
      const geoSpeed = 1 + speakActivity * 0.85 + smoothedAi * 1.1;
      if (geoOuterGroupRef.current) {
        const degOuter = (t * 9 * geoSpeed * motionScale) % 360;
        const pulseOuter = 1 + Math.sin(t * 1.8) * 0.025 * motionScale + chestActive * 0.05;
        geoOuterGroupRef.current.setAttribute(
          'transform',
          `translate(140 164) rotate(${degOuter.toFixed(2)}) scale(${pulseOuter.toFixed(3)}) translate(-140 -164)`
        );
      }
      if (geoInnerGroupRef.current) {
        const degInner = (-t * 14 * geoSpeed * motionScale) % 360;
        const pulseInner = 1 + Math.cos(t * 2.2) * 0.03 * motionScale + chestActive * 0.06;
        geoInnerGroupRef.current.setAttribute(
          'transform',
          `translate(140 164) rotate(${degInner.toFixed(2)}) scale(${pulseInner.toFixed(3)}) translate(-140 -164)`
        );
      }
      if (particlesGroupRef.current) {
        const degOrbit = (t * 6.5 * motionScale) % 360;
        const driftY = Math.sin(t * 1.4) * 3.5 * motionScale;
        particlesGroupRef.current.setAttribute(
          'transform',
          `translate(140 ${(164 + driftY).toFixed(2)}) rotate(${degOrbit.toFixed(2)}) translate(-140 -164)`
        );
        particlesGroupRef.current.style.opacity = (0.65 + chestActive * 0.35).toFixed(2);
      }

      const updateChestBar = (
        ref: React.MutableRefObject<SVGLineElement | null>,
        phase: number,
        maxHalf: number
      ) => {
        if (!ref.current) return;
        const h = 2.4 + chestActive * maxHalf * (0.45 + 0.55 * Math.abs(Math.sin(t * 14 + phase)));
        ref.current.setAttribute('y1', (236 - h).toFixed(1));
        ref.current.setAttribute('y2', (236 + h).toFixed(1));
        ref.current.style.opacity = (0.55 + chestActive * 0.45).toFixed(2);
      };
      updateChestBar(chestBar1Ref, 0.0, 5.5);
      updateChestBar(chestBar2Ref, 1.1, 8.5);
      updateChestBar(chestBar3Ref, 2.2, 10.5);
      updateChestBar(chestBar4Ref, 3.3, 8.5);
      updateChestBar(chestBar5Ref, 4.4, 5.5);

      // Head movement relative to torso neck pivot (140, 174)
      const headBobY = (speaking ? Math.sin(t * 9.5) * (1.2 + smoothedAi * 2.4) : 0) * motionScale;
      const headTilt =
        (speaking
          ? Math.sin(t * 3.8) * (1.5 + smoothedAi * 2.8)
          : !muted && smoothedMic > 0.05
            ? Math.sin(t * 2.6) * (smoothedMic * 3.4)
            : Math.sin(t * 1.1) * 0.7) * motionScale;

      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `translate(140 174) rotate(${headTilt.toFixed(2)}) translate(-140 ${(headBobY - 174).toFixed(2)})`
        );
      }

      // Real-time lip-sync mouth shape & jaw articulation centered at (140, 134)
      const speechMod = speaking
        ? Math.max(0.14, smoothedAi * (0.68 + 0.32 * Math.abs(Math.sin(t * 20) * 0.65 + Math.cos(t * 13) * 0.35)))
        : smoothedAi * 0.35;
      const openAmt = Math.min(1, speechMod);

      const jawDrop = openAmt * 4.6;
      if (jawGroupRef.current) {
        jawGroupRef.current.setAttribute('transform', `translate(0 ${jawDrop.toFixed(2)})`);
      }

      const halfW = 16.5 + openAmt * 5.8;
      const topCurveY = 133 - openAmt * 3.8;
      const bottomCurveY = 135 + openAmt * 13.5;
      const smileLift = speaking ? 2 : muted ? -1 : 3.5;

      const outerD =
        openAmt < 0.06
          ? `M ${(140 - halfW).toFixed(1)} ${(134 - smileLift * 0.3).toFixed(1)} Q 140 ${(136 + smileLift).toFixed(1)} ${(140 + halfW).toFixed(1)} ${(134 - smileLift * 0.3).toFixed(1)}`
          : `M ${(140 - halfW).toFixed(1)} 133 Q 140 ${topCurveY.toFixed(1)} ${(140 + halfW).toFixed(1)} 133 Q 140 ${bottomCurveY.toFixed(1)} ${(140 - halfW).toFixed(1)} 133 Z`;

      const innerD =
        openAmt < 0.08
          ? ''
          : `M ${(140 - halfW * 0.72).toFixed(1)} 133.5 Q 140 ${(topCurveY + 1.8).toFixed(1)} ${(140 + halfW * 0.72).toFixed(1)} 133.5 Q 140 ${(bottomCurveY - 2.0).toFixed(1)} ${(140 - halfW * 0.72).toFixed(1)} 133.5 Z`;

      if (mouthOuterPathRef.current) {
        mouthOuterPathRef.current.setAttribute('d', outerD);
        mouthOuterPathRef.current.setAttribute(
          'fill',
          openAmt < 0.06 ? 'none' : 'url(#novyxMouthFill)'
        );
      }
      if (mouthInnerPathRef.current) {
        mouthInnerPathRef.current.setAttribute('d', innerD);
        mouthInnerPathRef.current.style.opacity = openAmt >= 0.08 ? '0.95' : '0';
      }

      const barH1 = Math.max(0, openAmt * 5.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 25))));
      const barH2 = Math.max(0, openAmt * 7.2 * (0.7 + 0.3 * Math.abs(Math.cos(t * 18))));
      const barH3 = Math.max(0, openAmt * 5.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 22 + 1))));
      const midY = 134 + openAmt * 3.0;

      const updateBar = (ref: React.MutableRefObject<SVGLineElement | null>, h: number) => {
        if (!ref.current) return;
        ref.current.setAttribute('y1', (midY - h).toFixed(1));
        ref.current.setAttribute('y2', (midY + h).toFixed(1));
        ref.current.style.opacity = openAmt > 0.14 ? '0.88' : '0';
      };
      updateBar(mouthBar1Ref, barH1);
      updateBar(mouthBar2Ref, barH2);
      updateBar(mouthBar3Ref, barH3);

      const cheekOpacity = speaking ? 0.28 + smoothedAi * 0.4 : muted ? 0.1 : 0.2 + smoothedMic * 0.25;
      if (cheekLeftRef.current) cheekLeftRef.current.style.opacity = cheekOpacity.toFixed(2);
      if (cheekRightRef.current) cheekRightRef.current.style.opacity = cheekOpacity.toFixed(2);

      const earOpacity = speaking ? 0.6 + smoothedAi * 0.35 : 0.38 + smoothedMic * 0.4;
      if (earGlowLeftRef.current) earGlowLeftRef.current.style.opacity = earOpacity.toFixed(2);
      if (earGlowRightRef.current) earGlowRightRef.current.style.opacity = earOpacity.toFixed(2);

      if (auraRef.current) {
        const auraScale = 1 + Math.sin(t * 2.0) * 0.02 + Math.max(smoothedAi * 0.16, smoothedMic * 0.1);
        auraRef.current.style.transform = `scale(${auraScale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [aiLevelRef, micLevelRef]);

  return (
    <div className="relative flex items-center justify-center w-60 h-[268px] sm:w-72 sm:h-[320px] shrink-0 select-none">
      {/* Radiant Energy Halo Behind Companion */}
      <div
        ref={auraRef}
        className="absolute inset-4 rounded-full blur-2xl transition-colors duration-300 pointer-events-none"
        style={{
          background:
            isMuted && !isAiSpeaking
              ? 'radial-gradient(circle, rgba(56,189,248,0.14) 0%, rgba(168,85,247,0.08) 55%, transparent 78%)'
              : `radial-gradient(circle, ${accentHex}45 0%, ${secondaryHex}2e 45%, rgba(168,85,247,0.18) 68%, transparent 82%)`,
        }}
      />

      {/* Articulated Talking Avatar + Infinite Intelligence Energy Core & Shifting Geometric Light */}
      <svg
        viewBox="0 0 280 315"
        className="relative w-full h-full drop-shadow-[0_0_26px_rgba(34,211,238,0.28)] dark:drop-shadow-[0_0_38px_rgba(59,130,246,0.42)] overflow-visible"
        role="img"
        aria-label={`${charMeta ? charMeta.label : isGirl ? 'Girl' : 'Boy'} animated avatar with glowing energy core (${voice.name})`}
      >
        <defs>
          <linearGradient id="novyxBodyLightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#ECEAE3" />
            <stop offset="100%" stopColor="#D7D3C8" />
          </linearGradient>
          <linearGradient id="novyxBodyDarkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1B202C" />
            <stop offset="52%" stopColor="#0E1118" />
            <stop offset="100%" stopColor="#050609" />
          </linearGradient>
          <linearGradient id="novyxVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0C1018" />
            <stop offset="100%" stopColor="#020305" />
          </linearGradient>
          <linearGradient id="novyxVisorGloss" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="48%" stopColor={accentHex} stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="novyxAccentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={accentHex} />
            <stop offset="100%" stopColor={secondaryHex} />
          </linearGradient>
          <linearGradient id="novyxGeoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.72" />
            <stop offset="50%" stopColor={accentHex} stopOpacity="0.52" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0.78" />
          </linearGradient>
          <radialGradient id="novyxEnergyCoreGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#22D3EE" stopOpacity="0.82" />
            <stop offset="62%" stopColor={secondaryHex} stopOpacity="0.42" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="novyxMouthFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.88" />
            <stop offset="100%" stopColor={secondaryHex} stopOpacity="0.96" />
          </linearGradient>
          <filter id="novyxSoftEmissive" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="novyxQuantumBloom" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="5.5" result="wideBlur" />
            <feGaussianBlur stdDeviation="2" result="tightBlur" />
            <feMerge>
              <feMergeNode in="wideBlur" />
              <feMergeNode in="tightBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Shifting Geometric Light Field (Human Genius + Artificial Creation Fusion) */}
        <g ref={geoOuterGroupRef} opacity="0.62">
          <circle
            cx="140"
            cy="164"
            r="128"
            fill="none"
            stroke="url(#novyxGeoGrad)"
            strokeWidth="1"
            strokeDasharray="10 7 3 7"
          />
          {/* Outer Sacred Hexagon */}
          <polygon
            points="140,42 246,103 246,225 140,286 34,225 34,103"
            fill="none"
            stroke="url(#novyxGeoGrad)"
            strokeWidth="0.95"
            opacity="0.45"
          />
          {/* Geometric Cardinal Light Nodes */}
          <circle cx="140" cy="42" r="2.2" fill="#22D3EE" filter="url(#novyxSoftEmissive)" />
          <circle cx="246" cy="103" r="1.9" fill="#A855F7" filter="url(#novyxSoftEmissive)" />
          <circle cx="246" cy="225" r="2.2" fill="#3B82F6" filter="url(#novyxSoftEmissive)" />
          <circle cx="140" cy="286" r="1.9" fill="#22D3EE" filter="url(#novyxSoftEmissive)" />
          <circle cx="34" cy="225" r="2.2" fill="#A855F7" filter="url(#novyxSoftEmissive)" />
          <circle cx="34" cy="103" r="1.9" fill="#3B82F6" filter="url(#novyxSoftEmissive)" />
        </g>

        <g ref={geoInnerGroupRef} opacity="0.58">
          <circle
            cx="140"
            cy="164"
            r="104"
            fill="none"
            stroke="url(#novyxGeoGrad)"
            strokeWidth="1.1"
            strokeDasharray="24 10"
          />
          {/* Counter-Rotating Inner Diamond Lattice */}
          <polygon
            points="140,62 242,164 140,266 38,164"
            fill="none"
            stroke={accentHex}
            strokeWidth="0.9"
            opacity="0.38"
          />
          <polygon
            points="68,92 212,92 212,236 68,236"
            fill="none"
            stroke="#A855F7"
            strokeWidth="0.85"
            opacity="0.28"
          />
        </g>

        {/* Orbiting Celestial Particles */}
        <g ref={particlesGroupRef} filter="url(#novyxSoftEmissive)">
          <circle cx="24" cy="126" r="2.1" fill="#22D3EE" opacity="0.92" />
          <circle cx="256" cy="138" r="2.3" fill="#A855F7" opacity="0.9" />
          <circle cx="48" cy="54" r="1.8" fill="#FFFFFF" opacity="0.88" />
          <circle cx="232" cy="56" r="1.7" fill="#60A5FA" opacity="0.85" />
          <circle cx="18" cy="212" r="1.6" fill="#A855F7" opacity="0.8" />
          <circle cx="262" cy="218" r="2" fill="#22D3EE" opacity="0.88" />
          <circle cx="88" cy="26" r="1.5" fill="#22D3EE" opacity="0.78" />
          <circle cx="196" cy="24" r="1.9" fill="#FFFFFF" opacity="0.82" />
          <circle cx="52" cy="276" r="1.8" fill="#60A5FA" opacity="0.82" />
          <circle cx="228" cy="274" r="1.7" fill="#FFFFFF" opacity="0.78" />
          {/* 4-point celestial star glints */}
          <path
            d="M 244 82 L 245.4 86.6 L 250 88 L 245.4 89.4 L 244 94 L 242.6 89.4 L 238 88 L 242.6 86.6 Z"
            fill="#FFFFFF"
            opacity="0.9"
          />
          <path
            d="M 32 82 L 33.2 85.8 L 37 87 L 33.2 88.2 L 32 92 L 30.8 88.2 L 27 87 L 30.8 85.8 Z"
            fill="#22D3EE"
            opacity="0.88"
          />
        </g>

        {/* Grounded Subtle Pedestal Reflection */}
        <ellipse
          cx="140"
          cy="305"
          rx="62"
          ry="7.5"
          className="fill-cyan-500/15 dark:fill-cyan-400/15"
        />

        {/* Animated Upper Body Group (Torso + Arms + Neck + Head) */}
        <g ref={torsoGroupRef}>
          {/* Left Arm & Articulated Forearm + Hand */}
          <g ref={leftArmGroupRef}>
            {/* Shoulder Joint */}
            <circle
              cx="88"
              cy="202"
              r="11.5"
              className="fill-[#E2E8F0] dark:fill-[#0F131C] stroke-slate-400/70 dark:stroke-white/15"
              strokeWidth="1.8"
            />
            <circle cx="88" cy="202" r="4.5" fill="url(#novyxAccentGrad)" opacity="0.75" />
            {/* Left Upper Arm */}
            <path
              d={
                isGirl
                  ? 'M 79 202 L 59 243 C 56 249, 69 254, 73 247 L 94 207 Z'
                  : 'M 77 201 L 56 243 C 53 250, 70 256, 75 248 L 96 207 Z'
              }
              className="fill-[#F1F5F9] dark:fill-[#0B0E15] stroke-slate-400/70 dark:stroke-white/15"
              strokeWidth="1.8"
            />
            {/* Left Forearm & Expressive Hand pivoted at elbow (66, 246) */}
            <g ref={leftForearmRef}>
              <circle
                cx="66"
                cy="246"
                r="7.5"
                className="fill-[#CBD5E1] dark:fill-[#080A0F] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.6"
              />
              {/* Forearm */}
              <path
                d="M 59 247 L 67 283 C 68 287, 79 286, 80 281 L 74 246 Z"
                className="fill-[#F1F5F9] dark:fill-[#0D111A] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.8"
              />
              {/* Wrist Accent Cuff */}
              <path
                d="M 67 279 L 80 278"
                stroke={accentHex}
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* Articulated Hand & Fingers */}
              <path
                d="M 67 284 C 65 292, 68 300, 73 301 C 76 301, 78 296, 79 292 C 81 296, 84 294, 83 288 L 80 283 Z"
                className="fill-[#E2E8F0] dark:fill-[#131722] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.5"
              />
            </g>
          </g>

          {/* Right Arm & Articulated Forearm + Hand */}
          <g ref={rightArmGroupRef}>
            {/* Shoulder Joint */}
            <circle
              cx="192"
              cy="202"
              r="11.5"
              className="fill-[#E2E8F0] dark:fill-[#0F131C] stroke-slate-400/70 dark:stroke-white/15"
              strokeWidth="1.8"
            />
            <circle cx="192" cy="202" r="4.5" fill="url(#novyxAccentGrad)" opacity="0.75" />
            {/* Right Upper Arm */}
            <path
              d={
                isGirl
                  ? 'M 201 202 L 221 243 C 224 249, 211 254, 207 247 L 186 207 Z'
                  : 'M 203 201 L 224 243 C 227 250, 210 256, 205 248 L 184 207 Z'
              }
              className="fill-[#F1F5F9] dark:fill-[#0B0E15] stroke-slate-400/70 dark:stroke-white/15"
              strokeWidth="1.8"
            />
            {/* Right Forearm & Expressive Hand pivoted at elbow (214, 246) */}
            <g ref={rightForearmRef}>
              <circle
                cx="214"
                cy="246"
                r="7.5"
                className="fill-[#CBD5E1] dark:fill-[#080A0F] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.6"
              />
              {/* Forearm */}
              <path
                d="M 221 247 L 213 283 C 212 287, 201 286, 200 281 L 206 246 Z"
                className="fill-[#F1F5F9] dark:fill-[#0D111A] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.8"
              />
              {/* Wrist Accent Cuff */}
              <path
                d="M 213 279 L 200 278"
                stroke={accentHex}
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.85"
              />
              {/* Articulated Hand & Fingers */}
              <path
                d="M 213 284 C 215 292, 212 300, 207 301 C 204 301, 202 296, 201 292 C 199 296, 196 294, 197 288 L 200 283 Z"
                className="fill-[#E2E8F0] dark:fill-[#131722] stroke-slate-400/70 dark:stroke-white/15"
                strokeWidth="1.5"
              />
            </g>
          </g>

          {/* Articulated Neck Column */}
          <rect
            x="126"
            y="164"
            width="28"
            height="22"
            rx="8"
            className="fill-[#CBD5E1] dark:fill-[#090B11] stroke-slate-400/60 dark:stroke-white/15"
            strokeWidth="1.6"
          />
          <line x1="130" y1="175" x2="150" y2="175" stroke={accentHex} strokeWidth="1.5" opacity="0.55" />

          {/* Sculpted Tailored Upper Torso */}
          {isGirl ? (
            <path
              d="M 90 202 C 90 185, 114 179, 140 179 C 166 179, 190 185, 190 202 L 180 286 C 176 298, 160 302, 140 302 C 120 302, 104 298, 100 286 Z"
              className="fill-[#F8FAFC] dark:fill-[#090B12] stroke-slate-400/75 dark:stroke-white/15"
              strokeWidth="2"
            />
          ) : (
            <path
              d="M 84 202 C 84 184, 110 179, 140 179 C 170 179, 196 184, 196 202 L 185 288 C 181 299, 163 302, 140 302 C 117 302, 99 299, 95 288 Z"
              className="fill-[#F8FAFC] dark:fill-[#080A10] stroke-slate-400/75 dark:stroke-white/15"
              strokeWidth="2"
            />
          )}

          {/* Architectural Collar Lapel & Seam Details */}
          <path
            d="M 106 184 Q 140 204 174 184"
            fill="none"
            stroke={accentHex}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 104 218 L 116 286 M 176 218 L 164 286"
            fill="none"
            className="stroke-slate-300/80 dark:stroke-white/10"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Dynamic Pulsing Infinite Intelligence Energy Core */}
          <circle
            ref={corePulseGlowRef}
            cx="140"
            cy="236"
            r="34"
            fill="url(#novyxEnergyCoreGrad)"
            filter="url(#novyxQuantumBloom)"
            opacity="0.65"
          />
          <circle
            cx="140"
            cy="236"
            r="23"
            fill="url(#novyxVisorGrad)"
            stroke="url(#novyxGeoGrad)"
            strokeWidth="1.8"
          />
          <circle
            ref={chestRingRef}
            cx="140"
            cy="236"
            r="19.5"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.9"
            filter="url(#novyxSoftEmissive)"
            opacity="0.72"
          />
          {/* Infinity Energy Crest (Human Genius + Artificial Creation) */}
          <path
            ref={coreInfinityRef}
            d="M 127 236 C 127 229.5, 136 229.5, 140 236 C 144 242.5, 153 242.5, 153 236 C 153 229.5, 144 229.5, 140 236 C 136 242.5, 127 242.5, 127 236 Z"
            fill="none"
            stroke="url(#novyxGeoGrad)"
            strokeWidth="1.5"
            opacity="0.65"
          />
          {/* 5 Acoustic Chest Core Equalizer Bars */}
          <line ref={chestBar1Ref} x1="128" y1="233" x2="128" y2="239" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" filter="url(#novyxSoftEmissive)" />
          <line ref={chestBar2Ref} x1="134" y1="230" x2="134" y2="242" stroke={secondaryHex} strokeWidth="2.2" strokeLinecap="round" filter="url(#novyxSoftEmissive)" />
          <line ref={chestBar3Ref} x1="140" y1="227" x2="140" y2="245" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" filter="url(#novyxSoftEmissive)" />
          <line ref={chestBar4Ref} x1="146" y1="230" x2="146" y2="242" stroke={secondaryHex} strokeWidth="2.2" strokeLinecap="round" filter="url(#novyxSoftEmissive)" />
          <line ref={chestBar5Ref} x1="152" y1="233" x2="152" y2="239" stroke={accentHex} strokeWidth="2.2" strokeLinecap="round" filter="url(#novyxSoftEmissive)" />

          {/* Articulated Head Group pivoted at neck base (140, 174) */}
          <g ref={headGroupRef}>
            {/* Side Ear / Hair-Fin Modules */}
            {isGirl ? (
              <>
                <path
                  d="M 78 82 C 58 90, 54 128, 68 156 C 72 164, 82 160, 82 150 L 80 92 Z"
                  fill="url(#novyxAccentGrad)"
                  opacity="0.82"
                />
                <path
                  d="M 202 82 C 222 90, 226 128, 212 156 C 208 164, 198 160, 198 150 L 200 92 Z"
                  fill="url(#novyxAccentGrad)"
                  opacity="0.82"
                />
                <circle
                  ref={earGlowLeftRef as React.RefObject<SVGCircleElement>}
                  cx="69"
                  cy="110"
                  r="5.5"
                  fill="#FFFFFF"
                  opacity="0.72"
                />
                <circle
                  ref={earGlowRightRef as React.RefObject<SVGCircleElement>}
                  cx="211"
                  cy="110"
                  r="5.5"
                  fill="#FFFFFF"
                  opacity="0.72"
                />
                {/* Refined Crown Arc */}
                <path
                  d="M 102 42 Q 140 26 178 42"
                  fill="none"
                  stroke="url(#novyxAccentGrad)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="140" cy="32" r="3.8" fill={accentHex} filter="url(#novyxSoftEmissive)" />
              </>
            ) : (
              <>
                <rect x="63" y="84" width="14" height="44" rx="6.5" fill="url(#novyxAccentGrad)" opacity="0.86" />
                <rect x="203" y="84" width="14" height="44" rx="6.5" fill="url(#novyxAccentGrad)" opacity="0.86" />
                <line x1="70" y1="84" x2="70" y2="60" stroke={accentHex} strokeWidth="3" strokeLinecap="round" />
                <line x1="210" y1="84" x2="210" y2="60" stroke={secondaryHex} strokeWidth="3" strokeLinecap="round" />
                <circle
                  ref={earGlowLeftRef as React.RefObject<SVGCircleElement>}
                  cx="70"
                  cy="57"
                  r="4"
                  fill={accentHex}
                  filter="url(#novyxSoftEmissive)"
                />
                <circle
                  ref={earGlowRightRef as React.RefObject<SVGCircleElement>}
                  cx="210"
                  cy="57"
                  r="4"
                  fill={secondaryHex}
                  filter="url(#novyxSoftEmissive)"
                />
                <path d="M 118 39 L 127 30 L 153 30 L 162 39 Z" fill="url(#novyxAccentGrad)" opacity="0.9" />
              </>
            )}

            {/* Head Outer Shell */}
            {isGirl ? (
              <path
                d="M 78 98 C 78 56, 102 38, 140 38 C 178 38, 202 56, 202 98 C 202 138, 178 170, 140 170 C 102 170, 78 138, 78 98 Z"
                className="fill-[#F8FAFC] dark:fill-[#090B11] stroke-slate-400/75 dark:stroke-white/18"
                strokeWidth="2.2"
              />
            ) : (
              <path
                d="M 76 90 C 76 54, 96 38, 140 38 C 184 38, 204 54, 204 90 L 200 135 C 198 156, 174 171, 140 171 C 106 171, 82 156, 80 135 Z"
                className="fill-[#F8FAFC] dark:fill-[#080A10] stroke-slate-400/75 dark:stroke-white/18"
                strokeWidth="2.2"
              />
            )}

            {/* Dark Sapphire-Obsidian Face Visor */}
            {isGirl ? (
              <>
                <path
                  d="M 90 96 C 90 66, 109 53, 140 53 C 171 53, 190 66, 190 96 C 190 129, 170 155, 140 155 C 110 155, 90 129, 90 96 Z"
                  fill="url(#novyxVisorGrad)"
                  stroke="url(#novyxAccentGrad)"
                  strokeWidth="2"
                />
                <path
                  d="M 93 91 C 93 66, 111 56, 140 56 C 166 56, 183 64, 187 84 C 164 78, 124 91, 93 105 Z"
                  fill="url(#novyxVisorGloss)"
                />
              </>
            ) : (
              <>
                <path
                  d="M 89 88 C 89 62, 105 52, 140 52 C 175 52, 191 62, 191 88 L 188 127 C 186 144, 167 156, 140 156 C 113 156, 94 144, 92 127 Z"
                  fill="url(#novyxVisorGrad)"
                  stroke="url(#novyxAccentGrad)"
                  strokeWidth="2"
                />
                <path
                  d="M 92 84 C 92 63, 107 55, 140 55 C 168 55, 184 62, 188 79 C 164 75, 124 87, 92 100 Z"
                  fill="url(#novyxVisorGloss)"
                />
              </>
            )}

            {/* Visor Specular Rim */}
            <path
              d="M 104 66 Q 140 57 174 66"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.2"
            />

            {/* Cheek Glows */}
            <circle ref={cheekLeftRef} cx="105" cy="116" r={isGirl ? 7 : 5} fill={cheekHex} opacity="0.24" />
            <circle ref={cheekRightRef} cx="175" cy="116" r={isGirl ? 7 : 5} fill={cheekHex} opacity="0.24" />

            {/* Warm Bindi for Mumma Ji */}
            {showWarmBindi && (
              <circle cx="140" cy="77" r="3" fill={secondaryHex} filter="url(#novyxSoftEmissive)" />
            )}

            {/* Eyebrows */}
            {isGirl ? (
              <>
                <path d="M 102 80 Q 115 74 127 80" fill="none" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
                <path d="M 153 80 Q 165 74 178 80" fill="none" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
              </>
            ) : (
              <>
                <path d="M 101 79 L 127 83" fill="none" stroke={accentHex} strokeWidth="3.2" strokeLinecap="round" />
                <path d="M 179 79 L 153 83" fill="none" stroke={accentHex} strokeWidth="3.2" strokeLinecap="round" />
              </>
            )}

            {/* Eyes */}
            <g transform="translate(115 96)">
              <g ref={leftEyeScaleRef}>
                {isGirl ? (
                  <>
                    <path d="M -12 -5 L -16 -9 M -8 -8 L -10 -12" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
                    <ellipse cx="0" cy="0" rx="10.2" ry="11.5" fill={accentHex} filter="url(#novyxSoftEmissive)" />
                    <circle cx="2.6" cy="-3.4" r="3.4" fill="#FFFFFF" opacity="0.9" />
                    <circle cx="-2.4" cy="3.5" r="1.5" fill="#FFFFFF" opacity="0.65" />
                  </>
                ) : (
                  <>
                    <rect x="-11" y="-8.5" width="22" height="17" rx="6" fill={accentHex} filter="url(#novyxSoftEmissive)" />
                    <circle cx="3" cy="-2.6" r="3" fill="#FFFFFF" opacity="0.9" />
                  </>
                )}
              </g>
            </g>

            <g transform="translate(165 96)">
              <g ref={rightEyeScaleRef}>
                {isGirl ? (
                  <>
                    <path d="M 12 -5 L 16 -9 M 8 -8 L 10 -12" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
                    <ellipse cx="0" cy="0" rx="10.2" ry="11.5" fill={accentHex} filter="url(#novyxSoftEmissive)" />
                    <circle cx="2.6" cy="-3.4" r="3.4" fill="#FFFFFF" opacity="0.9" />
                    <circle cx="-2.4" cy="3.5" r="1.5" fill="#FFFFFF" opacity="0.65" />
                  </>
                ) : (
                  <>
                    <rect x="-11" y="-8.5" width="22" height="17" rx="6" fill={accentHex} filter="url(#novyxSoftEmissive)" />
                    <circle cx="3" cy="-2.6" r="3" fill="#FFFFFF" opacity="0.9" />
                  </>
                )}
              </g>
            </g>

            {/* Glasses if elder */}
            {isElder && (
              <g opacity="0.9">
                <circle cx="115" cy="96" r="15.5" fill="none" stroke={accentHex} strokeWidth="2" />
                <circle cx="165" cy="96" r="15.5" fill="none" stroke={accentHex} strokeWidth="2" />
                <path d="M 130.5 95 Q 140 92 149.5 95" fill="none" stroke={accentHex} strokeWidth="2" strokeLinecap="round" />
              </g>
            )}

            {/* Animated Mouth & Jaw */}
            <g ref={jawGroupRef}>
              <path
                d={isGirl ? 'M 129 158 Q 140 162 151 158' : 'M 124 159 L 156 159'}
                fill="none"
                stroke={accentHex}
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.45"
              />
              <path
                ref={mouthOuterPathRef}
                d="M 123.5 134 Q 140 139.5 156.5 134"
                fill="none"
                stroke={accentHex}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#novyxSoftEmissive)"
              />
              <path ref={mouthInnerPathRef} d="" fill="#090A0E" opacity="0" />
              <line ref={mouthBar1Ref} x1="133" y1="134" x2="133" y2="134" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0" />
              <line ref={mouthBar2Ref} x1="140" y1="134" x2="140" y2="134" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0" />
              <line ref={mouthBar3Ref} x1="147" y1="134" x2="147" y2="134" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
