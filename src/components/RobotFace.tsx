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
  const showWarmBindi =
    characterId === 'mumma' ||
    characterId === 'mami' ||
    characterId === 'nani' ||
    characterId === 'dadi';

  const auraRef = useRef<HTMLDivElement | null>(null);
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

  // 60fps facial animation, blinking, head motion, and real-time audio lip-sync
  useEffect(() => {
    let rafId = 0;
    let smoothedAi = 0;
    let smoothedMic = 0;
    let blinkStart = performance.now() + 2600;
    let isBlinking = false;

    const tick = (nowMs: number) => {
      const t = nowMs / 1000;
      const curStatus = statusRef.current;
      const speaking = speakingRef.current;
      const muted = mutedRef.current;

      const rawAi = speaking ? Math.max(aiLevelRef.current, 0.08) : aiLevelRef.current;
      const rawMic = muted ? 0 : micLevelRef.current;

      // Smooth envelope for natural organic robotic movement
      smoothedAi = smoothedAi * 0.62 + Math.min(1, rawAi * 2.8) * 0.38;
      smoothedMic = smoothedMic * 0.72 + Math.min(1, rawMic * 3.0) * 0.28;

      // Natural blinking timer
      let eyeScaleY = 1;
      if (curStatus === 'connecting') {
        eyeScaleY = 0.65 + Math.sin(t * 5) * 0.15;
      } else if (muted && !speaking) {
        eyeScaleY = 0.28;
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
            blinkStart = nowMs + 2400 + Math.random() * 2400;
          }
        } else if (speaking) {
          eyeScaleY = 1 + smoothedAi * 0.08;
        }
      }

      if (leftEyeScaleRef.current) {
        leftEyeScaleRef.current.setAttribute('transform', `scale(1 ${eyeScaleY.toFixed(3)})`);
      }
      if (rightEyeScaleRef.current) {
        rightEyeScaleRef.current.setAttribute('transform', `scale(1 ${eyeScaleY.toFixed(3)})`);
      }

      // Head movement: gentle breathing + speaking nod/tilt + attentive listening tilt
      const breathY = Math.sin(t * 2.1) * 2.2;
      const speakBobY = speaking ? Math.sin(t * 11) * (1.8 + smoothedAi * 3.5) : 0;
      const speakTilt = speaking ? Math.sin(t * 4.5) * (1.4 + smoothedAi * 2.6) : 0;
      const listenTilt = !speaking && smoothedMic > 0.05 ? Math.sin(t * 3.2) * (smoothedMic * 3.2) : 0;
      const totalY = breathY + speakBobY;
      const totalRot = speakTilt + listenTilt;

      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `translate(120 120) rotate(${totalRot.toFixed(2)}) translate(-120 ${(totalY - 120).toFixed(2)})`
        );
      }

      // Real-time lip-sync mouth shape & jaw articulation
      const speechMod = speaking
        ? Math.max(0.14, smoothedAi * (0.68 + 0.32 * Math.abs(Math.sin(t * 21) * 0.65 + Math.cos(t * 13) * 0.35)))
        : smoothedAi * 0.4;
      const openAmt = Math.min(1, speechMod);

      // Jaw drops slightly as mouth opens
      const jawDrop = openAmt * 5.2;
      if (jawGroupRef.current) {
        jawGroupRef.current.setAttribute('transform', `translate(0 ${jawDrop.toFixed(2)})`);
      }

      // Dynamic curved mouth path centered at (120, 154)
      const halfW = 19 + openAmt * 7;
      const topCurveY = 153 - openAmt * 4.5;
      const bottomCurveY = 155 + openAmt * 15.5;
      const smileLift = speaking ? 2 : muted ? -1 : 4;

      const outerD =
        openAmt < 0.06
          ? `M ${(120 - halfW).toFixed(1)} ${(154 - smileLift * 0.3).toFixed(1)} Q 120 ${(156 + smileLift).toFixed(1)} ${(120 + halfW).toFixed(1)} ${(154 - smileLift * 0.3).toFixed(1)}`
          : `M ${(120 - halfW).toFixed(1)} 153 Q 120 ${topCurveY.toFixed(1)} ${(120 + halfW).toFixed(1)} 153 Q 120 ${bottomCurveY.toFixed(1)} ${(120 - halfW).toFixed(1)} 153 Z`;

      const innerD =
        openAmt < 0.08
          ? ''
          : `M ${(120 - halfW * 0.72).toFixed(1)} 153.5 Q 120 ${(topCurveY + 2).toFixed(1)} ${(120 + halfW * 0.72).toFixed(1)} 153.5 Q 120 ${(bottomCurveY - 2.2).toFixed(1)} ${(120 - halfW * 0.72).toFixed(1)} 153.5 Z`;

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

      // Subtle voice equalizer bars inside open mouth
      const barH1 = Math.max(0, openAmt * 6.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 26))));
      const barH2 = Math.max(0, openAmt * 8.5 * (0.7 + 0.3 * Math.abs(Math.cos(t * 19))));
      const barH3 = Math.max(0, openAmt * 6.5 * (0.6 + 0.4 * Math.abs(Math.sin(t * 23 + 1))));
      const midY = 154 + openAmt * 3.5;

      const updateBar = (ref: React.MutableRefObject<SVGLineElement | null>, h: number) => {
        if (!ref.current) return;
        ref.current.setAttribute('y1', (midY - h).toFixed(1));
        ref.current.setAttribute('y2', (midY + h).toFixed(1));
        ref.current.style.opacity = openAmt > 0.14 ? '0.85' : '0';
      };
      updateBar(mouthBar1Ref, barH1);
      updateBar(mouthBar2Ref, barH2);
      updateBar(mouthBar3Ref, barH3);

      // Cheek & ear glow reactivity
      const cheekOpacity = speaking ? 0.32 + smoothedAi * 0.48 : muted ? 0.12 : 0.24 + smoothedMic * 0.3;
      if (cheekLeftRef.current) cheekLeftRef.current.style.opacity = cheekOpacity.toFixed(2);
      if (cheekRightRef.current) cheekRightRef.current.style.opacity = cheekOpacity.toFixed(2);

      const earOpacity = speaking ? 0.65 + smoothedAi * 0.35 : 0.4 + smoothedMic * 0.5;
      if (earGlowLeftRef.current) earGlowLeftRef.current.style.opacity = earOpacity.toFixed(2);
      if (earGlowRightRef.current) earGlowRightRef.current.style.opacity = earOpacity.toFixed(2);

      // Outer backdrop aura scale
      if (auraRef.current) {
        const auraScale = 1 + Math.sin(t * 2.2) * 0.03 + Math.max(smoothedAi * 0.24, smoothedMic * 0.16);
        auraRef.current.style.transform = `scale(${auraScale.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [aiLevelRef, micLevelRef]);

  return (
    <div className="relative flex items-center justify-center w-56 h-56 sm:w-64 sm:h-64 shrink-0 select-none">
      {/* Ambient Voice Aura */}
      <div
        ref={auraRef}
        className="absolute inset-4 rounded-full blur-2xl transition-colors duration-300 pointer-events-none"
        style={{
          background: isMuted && !isAiSpeaking
            ? 'rgba(148, 163, 184, 0.16)'
            : `radial-gradient(circle, ${accentHex}40 0%, ${secondaryHex}28 55%, transparent 78%)`,
        }}
      />

      {/* Animated SVG AI Robotic Face (Girl or Boy persona) */}
      <svg
        viewBox="0 0 240 240"
        className="relative w-full h-full drop-shadow-md overflow-visible"
        role="img"
        aria-label={`${charMeta ? charMeta.label : isGirl ? 'Girl' : 'Boy'} AI robotic face (${voice.name})`}
      >
        <defs>
          <linearGradient id="novyxShellGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#E9EEF6" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#D3DFEE" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="novyxShellDarkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2A2D34" />
            <stop offset="60%" stopColor="#1E2026" />
            <stop offset="100%" stopColor="#14161A" />
          </linearGradient>
          <linearGradient id="novyxVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <linearGradient id="novyxAccentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={accentHex} />
            <stop offset="100%" stopColor={secondaryHex} />
          </linearGradient>
          <linearGradient id="novyxMouthFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.85" />
            <stop offset="100%" stopColor={secondaryHex} stopOpacity="0.95" />
          </linearGradient>
          <filter id="novyxEyeGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g ref={headGroupRef}>
          {/* Side Ear / Hair-Fin Modules */}
          {isGirl ? (
            <>
              {/* Sleek futuristic girl side-swept cyber hair fins */}
              <path
                d="M 52 96 C 32 104, 28 144, 42 174 C 46 182, 56 178, 56 168 L 54 106 Z"
                fill="url(#novyxAccentGrad)"
                opacity="0.88"
              />
              <path
                d="M 188 96 C 208 104, 212 144, 198 174 C 194 182, 184 178, 184 168 L 186 106 Z"
                fill="url(#novyxAccentGrad)"
                opacity="0.88"
              />
              <circle
                ref={earGlowLeftRef as React.RefObject<SVGCircleElement>}
                cx="43"
                cy="126"
                r="7"
                fill="#FFFFFF"
                opacity="0.7"
              />
              <circle
                ref={earGlowRightRef as React.RefObject<SVGCircleElement>}
                cx="197"
                cy="126"
                r="7"
                fill="#FFFFFF"
                opacity="0.7"
              />
              {/* Sleek cyber-tiara crown arc */}
              <path
                d="M 78 52 Q 120 34 162 52"
                fill="none"
                stroke="url(#novyxAccentGrad)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="120" cy="41" r="4.5" fill={accentHex} filter="url(#novyxEyeGlow)" />
            </>
          ) : (
            <>
              {/* Sharp geometric boy cyber-ear pods & twin antennas */}
              <rect
                x="35"
                y="98"
                width="16"
                height="48"
                rx="7"
                fill="url(#novyxAccentGrad)"
              />
              <rect
                x="189"
                y="98"
                width="16"
                height="48"
                rx="7"
                fill="url(#novyxAccentGrad)"
              />
              <line
                x1="43"
                y1="98"
                x2="43"
                y2="72"
                stroke={accentHex}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <line
                x1="197"
                y1="98"
                x2="197"
                y2="72"
                stroke={secondaryHex}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle
                ref={earGlowLeftRef as React.RefObject<SVGCircleElement>}
                cx="43"
                cy="69"
                r="4.5"
                fill={accentHex}
                filter="url(#novyxEyeGlow)"
              />
              <circle
                ref={earGlowRightRef as React.RefObject<SVGCircleElement>}
                cx="197"
                cy="69"
                r="4.5"
                fill={secondaryHex}
                filter="url(#novyxEyeGlow)"
              />
              {/* Sleek boy top crest */}
              <path
                d="M 96 48 L 106 38 L 134 38 L 144 48 Z"
                fill="url(#novyxAccentGrad)"
              />
            </>
          )}

          {/* Neck Joint */}
          <rect
            x="103"
            y="186"
            width="34"
            height="18"
            rx="8"
            className="fill-[#CBD5E1] dark:fill-[#262932]"
          />

          {/* Robot Head Chassis */}
          {isGirl ? (
            <path
              d="M 52 114 C 52 68, 78 48, 120 48 C 162 48, 188 68, 188 114 C 188 158, 162 192, 120 192 C 78 192, 52 158, 52 114 Z"
              className="fill-[#F4F7FB] dark:fill-[#1F232C] stroke-[#CBD5E1] dark:stroke-[#383E4C]"
              strokeWidth="2.5"
            />
          ) : (
            <path
              d="M 50 104 C 50 64, 72 48, 120 48 C 168 48, 190 64, 190 104 L 186 154 C 184 176, 158 193, 120 193 C 82 193, 56 176, 54 154 Z"
              className="fill-[#F1F5FA] dark:fill-[#1D212A] stroke-[#CBD5E1] dark:stroke-[#383E4C]"
              strokeWidth="2.5"
            />
          )}

          {/* Inner Dark Glass Visor / Face Screen */}
          {isGirl ? (
            <path
              d="M 65 112 C 65 78, 86 64, 120 64 C 154 64, 175 78, 175 112 C 175 148, 153 176, 120 176 C 87 176, 65 148, 65 112 Z"
              fill="url(#novyxVisorGrad)"
              stroke="url(#novyxAccentGrad)"
              strokeWidth="2"
            />
          ) : (
            <path
              d="M 64 102 C 64 74, 82 63, 120 63 C 158 63, 176 74, 176 102 L 173 145 C 171 163, 150 177, 120 177 C 90 177, 69 163, 67 145 Z"
              fill="url(#novyxVisorGrad)"
              stroke="url(#novyxAccentGrad)"
              strokeWidth="2"
            />
          )}

          {/* Subtle Visor Reflection */}
          <path
            d="M 80 78 Q 120 68 158 78"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.16"
          />

          {/* Cheek Glows */}
          <circle
            ref={cheekLeftRef}
            cx="82"
            cy="134"
            r={isGirl ? 8 : 5.5}
            fill={cheekHex}
            opacity="0.28"
          />
          <circle
            ref={cheekRightRef}
            cx="158"
            cy="134"
            r={isGirl ? 8 : 5.5}
            fill={cheekHex}
            opacity="0.28"
          />

          {/* Warm Luminous Bindi Dot for Mumma Ji / Mami Ji / Nani Ji */}
          {showWarmBindi && (
            <circle
              cx="120"
              cy="91"
              r="3.2"
              fill={secondaryHex}
              filter="url(#novyxEyeGlow)"
            />
          )}

          {/* Eyebrows */}
          {isGirl ? (
            <>
              <path
                d="M 79 94 Q 93 87 106 94"
                fill="none"
                stroke={accentHex}
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.9"
              />
              <path
                d="M 134 94 Q 147 87 161 94"
                fill="none"
                stroke={accentHex}
                strokeWidth="2.8"
                strokeLinecap="round"
                opacity="0.9"
              />
            </>
          ) : (
            <>
              <path
                d="M 78 93 L 106 97"
                fill="none"
                stroke={accentHex}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d="M 162 93 L 134 97"
                fill="none"
                stroke={accentHex}
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Luminous Digital Eyes (with blink scaling centered at y=112) */}
          <g transform="translate(93 112)">
            <g ref={leftEyeScaleRef}>
              {isGirl ? (
                <>
                  <path
                    d="M -13 -6 L -17 -11 M -9 -9 L -11 -14"
                    stroke={accentHex}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="11.5"
                    ry="13"
                    fill={accentHex}
                    filter="url(#novyxEyeGlow)"
                  />
                  <circle cx="3" cy="-4" r="3.8" fill="#FFFFFF" opacity="0.92" />
                  <circle cx="-3" cy="4" r="1.8" fill="#FFFFFF" opacity="0.7" />
                </>
              ) : (
                <>
                  <rect
                    x="-12"
                    y="-9.5"
                    width="24"
                    height="19"
                    rx="7"
                    fill={accentHex}
                    filter="url(#novyxEyeGlow)"
                  />
                  <circle cx="3.5" cy="-3" r="3.4" fill="#FFFFFF" opacity="0.9" />
                </>
              )}
            </g>
          </g>

          <g transform="translate(147 112)">
            <g ref={rightEyeScaleRef}>
              {isGirl ? (
                <>
                  <path
                    d="M 13 -6 L 17 -11 M 9 -9 L 11 -14"
                    stroke={accentHex}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="11.5"
                    ry="13"
                    fill={accentHex}
                    filter="url(#novyxEyeGlow)"
                  />
                  <circle cx="3" cy="-4" r="3.8" fill="#FFFFFF" opacity="0.92" />
                  <circle cx="-3" cy="4" r="1.8" fill="#FFFFFF" opacity="0.7" />
                </>
              ) : (
                <>
                  <rect
                    x="-12"
                    y="-9.5"
                    width="24"
                    height="19"
                    rx="7"
                    fill={accentHex}
                    filter="url(#novyxEyeGlow)"
                  />
                  <circle cx="3.5" cy="-3" r="3.4" fill="#FFFFFF" opacity="0.9" />
                </>
              )}
            </g>
          </g>

          {/* Wise Elder Cyber-Glasses for Nana Ji & Nani Ji */}
          {isElder && (
            <g opacity="0.92">
              <circle
                cx="93"
                cy="112"
                r="17.5"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2.4"
              />
              <circle
                cx="147"
                cy="112"
                r="17.5"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2.4"
              />
              <path
                d="M 110.5 111 Q 120 107 129.5 111"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <line x1="68" y1="109" x2="75.5" y2="111" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="164.5" y1="111" x2="172" y2="109" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}

          {/* Animated Mouth & Subtle Jaw Section */}
          <g ref={jawGroupRef}>
            {/* Subtle cyber chin indicator */}
            <path
              d={isGirl ? 'M 108 179 Q 120 183 132 179' : 'M 102 180 L 138 180'}
              fill="none"
              stroke={accentHex}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.45"
            />
            <path
              ref={mouthOuterPathRef}
              d="M 101 154 Q 120 160 139 154"
              fill="none"
              stroke={accentHex}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#novyxEyeGlow)"
            />
            <path
              ref={mouthInnerPathRef}
              d=""
              fill="#070B14"
              opacity="0"
            />
            <line
              ref={mouthBar1Ref}
              x1="112"
              y1="154"
              x2="112"
              y2="154"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0"
            />
            <line
              ref={mouthBar2Ref}
              x1="120"
              y1="154"
              x2="120"
              y2="154"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0"
            />
            <line
              ref={mouthBar3Ref}
              x1="128"
              y1="154"
              x2="128"
              y2="154"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
