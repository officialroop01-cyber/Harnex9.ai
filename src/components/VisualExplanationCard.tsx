import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';

interface StepOrCycleNode {
  icon?: string;
  badge?: string;
  label: string;
  detail?: string;
}

interface ConceptNode {
  icon?: string;
  label: string;
  detail?: string;
}

interface ComparisonSide {
  icon?: string;
  heading: string;
  points: string[];
}

type VisualPayload =
  | {
      type: 'steps';
      title: string;
      subtitle?: string;
      nodes: StepOrCycleNode[];
    }
  | {
      type: 'cycle';
      title: string;
      subtitle?: string;
      nodes: StepOrCycleNode[];
    }
  | {
      type: 'concept';
      title: string;
      subtitle?: string;
      centerIcon?: string;
      nodes: ConceptNode[];
    }
  | {
      type: 'comparison';
      title: string;
      subtitle?: string;
      left: ComparisonSide;
      right: ComparisonSide;
    };

function safeParseVisual(rawJson: string): VisualPayload | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.title !== 'string') {
      return null;
    }

    if (
      (parsed.type === 'steps' || parsed.type === 'cycle') &&
      Array.isArray(parsed.nodes) &&
      parsed.nodes.length > 0
    ) {
      const nodes = parsed.nodes
        .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
        .map((n) => ({
          icon: typeof n.icon === 'string' ? n.icon : undefined,
          badge: typeof n.badge === 'string' ? n.badge : undefined,
          label: typeof n.label === 'string' ? n.label : '',
          detail: typeof n.detail === 'string' ? n.detail : undefined,
        }))
        .filter((n) => n.label.trim().length > 0);
      if (nodes.length === 0) return null;
      return {
        type: parsed.type,
        title: parsed.title,
        subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : undefined,
        nodes,
      };
    }

    if (parsed.type === 'concept' && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
      const nodes = parsed.nodes
        .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
        .map((n) => ({
          icon: typeof n.icon === 'string' ? n.icon : undefined,
          label: typeof n.label === 'string' ? n.label : '',
          detail: typeof n.detail === 'string' ? n.detail : undefined,
        }))
        .filter((n) => n.label.trim().length > 0);
      if (nodes.length === 0) return null;
      return {
        type: 'concept',
        title: parsed.title,
        subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : undefined,
        centerIcon: typeof parsed.centerIcon === 'string' ? parsed.centerIcon : '🧠',
        nodes,
      };
    }

    if (
      parsed.type === 'comparison' &&
      parsed.left &&
      typeof parsed.left === 'object' &&
      parsed.right &&
      typeof parsed.right === 'object'
    ) {
      const leftObj = parsed.left as Record<string, unknown>;
      const rightObj = parsed.right as Record<string, unknown>;
      const leftHeading = typeof leftObj.heading === 'string' ? leftObj.heading : '';
      const rightHeading = typeof rightObj.heading === 'string' ? rightObj.heading : '';
      const leftPoints = Array.isArray(leftObj.points)
        ? leftObj.points.filter((p): p is string => typeof p === 'string')
        : [];
      const rightPoints = Array.isArray(rightObj.points)
        ? rightObj.points.filter((p): p is string => typeof p === 'string')
        : [];
      if (!leftHeading || !rightHeading) return null;
      return {
        type: 'comparison',
        title: parsed.title,
        subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : undefined,
        left: {
          icon: typeof leftObj.icon === 'string' ? leftObj.icon : undefined,
          heading: leftHeading,
          points: leftPoints,
        },
        right: {
          icon: typeof rightObj.icon === 'string' ? rightObj.icon : undefined,
          heading: rightHeading,
          points: rightPoints,
        },
      };
    }

    return null;
  } catch {
    return null;
  }
}

function StepConnector({ isCycle }: { isCycle?: boolean }) {
  return (
    <>
      <div className="hidden md:flex items-center justify-center shrink-0 text-[#8C6D32] dark:text-[#D4B679]">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 12H20M20 12L14 6M20 12L14 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex md:hidden items-center justify-center py-0.5 text-[#8C6D32] dark:text-[#D4B679]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d={isCycle ? 'M12 4V20M12 20L7 15M12 20L17 15' : 'M12 4V20M12 20L6 14M12 20L18 14'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </>
  );
}

export function VisualExplanationCard({ rawJson }: { rawJson: string }) {
  const visual = useMemo(() => safeParseVisual(rawJson), [rawJson]);

  if (!visual) {
    return (
      <div className="my-4 rounded-2xl border border-stone-300/80 dark:border-white/12 glass-panel p-4">
        <div className="flex items-center gap-2.5 text-xs font-medium text-[#575D69] dark:text-[#9CA3AF]">
          <Sparkles className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] animate-pulse shrink-0" />
          <span>Sketching visual guide...</span>
        </div>
      </div>
    );
  }

  return (
    <figure className="my-4 rounded-3xl border border-stone-300/80 dark:border-white/12 glass-panel p-4 sm:p-5 overflow-hidden">
      {/* Header */}
      <figcaption className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D32] dark:text-[#D4B679] mb-1">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Visual Explanation</span>
          </div>
          <h4 className="font-display text-[15px] sm:text-base font-semibold text-[#121417] dark:text-[#F3F2EE] leading-snug">
            {visual.title}
          </h4>
          {visual.subtitle && (
            <p className="text-xs text-[#575D69] dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
              {visual.subtitle}
            </p>
          )}
        </div>
      </figcaption>

      {/* 1 & 2. Steps or Cycle Diagram */}
      {(visual.type === 'steps' || visual.type === 'cycle') && (
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-stretch gap-2">
            {visual.nodes.map((node, index) => (
              <React.Fragment key={`${node.label}_${index}`}>
                <div className="flex-1 min-w-0 rounded-2xl glass-surface border border-stone-300/80 dark:border-white/10 p-3.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-9 h-9 rounded-xl bg-[#B5924C]/12 dark:bg-[#D4B679]/14 border border-[#B5924C]/25 dark:border-[#D4B679]/25 flex items-center justify-center text-lg shrink-0">
                      {node.icon || (visual.type === 'cycle' ? '🔄' : '✨')}
                    </span>
                    <span className="text-[11px] font-medium text-[#8C6D32] dark:text-[#D4B679] whitespace-nowrap">
                      {node.badge || `${visual.type === 'cycle' ? 'Phase' : 'Step'} ${index + 1}`}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-[#121417] dark:text-[#F3F2EE] leading-snug">
                    {node.label}
                  </div>
                  {node.detail && (
                    <p className="text-xs text-[#575D69] dark:text-[#9CA3AF] leading-relaxed m-0">
                      {node.detail}
                    </p>
                  )}
                </div>
                {index < visual.nodes.length - 1 && (
                  <StepConnector isCycle={visual.type === 'cycle'} />
                )}
              </React.Fragment>
            ))}
          </div>

          {visual.type === 'cycle' && visual.nodes.length >= 2 && (
            <div className="flex items-center justify-center gap-2 pt-1 text-xs font-medium text-[#8C6D32] dark:text-[#D4B679]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M21 12A9 9 0 1 1 18.36 5.64M21 3V9H15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Continuous loop back to {visual.nodes[0].label}</span>
            </div>
          )}
        </div>
      )}

      {/* 3. Concept Hub & Spoke Diagram */}
      {visual.type === 'concept' && (
        <div className="space-y-3">
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl gloss-button text-white">
              <span className="text-xl leading-none">{visual.centerIcon || '🧠'}</span>
              <span className="text-sm font-semibold">{visual.title}</span>
            </div>
            <svg width="180" height="24" viewBox="0 0 180 24" fill="none" className="text-[#B5924C]/55 dark:text-[#D4B679]/55" aria-hidden="true">
              <path d="M90 0V12M20 12H160M20 12V24M90 12V24M160 12V24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {visual.nodes.map((node, idx) => (
              <div
                key={`${node.label}_${idx}`}
                className="rounded-2xl glass-surface border border-stone-300/80 dark:border-white/10 p-3.5 flex items-start gap-2.5"
              >
                <span className="w-8 h-8 rounded-xl bg-[#B5924C]/12 dark:bg-[#D4B679]/14 border border-[#B5924C]/25 dark:border-[#D4B679]/25 flex items-center justify-center text-base shrink-0">
                  {node.icon || '📌'}
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#121417] dark:text-[#F3F2EE] leading-snug">
                    {node.label}
                  </div>
                  {node.detail && (
                    <p className="text-xs text-[#575D69] dark:text-[#9CA3AF] mt-0.5 leading-relaxed m-0">
                      {node.detail}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Side-by-Side Comparison Diagram */}
      {visual.type === 'comparison' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative">
          {[visual.left, visual.right].map((side, idx) => (
            <div
              key={`${side.heading}_${idx}`}
              className="rounded-2xl glass-surface border border-stone-300/80 dark:border-white/10 p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2.5 pb-2 border-b border-stone-300/70 dark:border-white/10">
                <span className="w-8 h-8 rounded-xl bg-[#B5924C]/12 dark:bg-[#D4B679]/14 border border-[#B5924C]/25 dark:border-[#D4B679]/25 flex items-center justify-center text-base shrink-0">
                  {side.icon || (idx === 0 ? '🔹' : '🔸')}
                </span>
                <h5 className="text-[14px] font-semibold text-[#121417] dark:text-[#F3F2EE] leading-snug">
                  {side.heading}
                </h5>
              </div>
              <ul className="space-y-1.5 m-0 p-0 list-none">
                {side.points.map((pt, pIdx) => (
                  <li
                    key={pIdx}
                    className="flex items-start gap-2 text-xs text-[#575D69] dark:text-[#9CA3AF] leading-relaxed"
                  >
                    <span className="text-[#8C6D32] dark:text-[#D4B679] font-bold shrink-0">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </figure>
  );
}
