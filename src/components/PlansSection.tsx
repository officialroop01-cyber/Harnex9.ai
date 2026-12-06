import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Check,
  Compass,
  GraduationCap,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { BillingCycle, PlanTier } from '../types/novyx';
import {
  ECOSYSTEM_PROGRAMS,
  formatCurrencyValue,
  formatPlanPrice,
  getPlanMeta,
  LAUNCH_ROADMAP,
  PLAN_CATALOG,
  THREE_DIMENSIONS,
  type PlanCurrency,
} from '../lib/plans';

interface PlansSectionProps {
  currentPlan: PlanTier;
  currentBillingCycle: BillingCycle;
  onSelectPlan: (tier: PlanTier, cycle: BillingCycle) => Promise<void> | void;
}

const PROGRAM_ICONS: Record<string, typeof Users> = {
  students: GraduationCap,
  families: HeartHandshake,
  business: Briefcase,
  academy: Award,
};

export function PlansSection({
  currentPlan,
  currentBillingCycle,
  onSelectPlan,
}: PlansSectionProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(currentBillingCycle);
  const [currency, setCurrency] = useState<PlanCurrency>('INR');
  const [savingTier, setSavingTier] = useState<PlanTier | null>(null);

  const [essentialPct, setEssentialPct] = useState(60);
  const [advancedPct, setAdvancedPct] = useState(30);
  const elitePct = Math.max(0, 100 - essentialPct - advancedPct);

  const activePlanMeta = getPlanMeta(currentPlan);

  const handleEssentialSlide = (nextVal: number) => {
    const clamped = Math.max(0, Math.min(100, nextVal));
    setEssentialPct(clamped);
    if (clamped + advancedPct > 100) {
      setAdvancedPct(100 - clamped);
    }
  };

  const handleAdvancedSlide = (nextVal: number) => {
    const clamped = Math.max(0, Math.min(100 - essentialPct, nextVal));
    setAdvancedPct(clamped);
  };

  const simulatorTotals = useMemo(() => {
    const totalSubs = 10_000;
    const essSubs = Math.round((totalSubs * essentialPct) / 100);
    const advSubs = Math.round((totalSubs * advancedPct) / 100);
    const eliSubs = Math.max(0, totalSubs - essSubs - advSubs);

    const essPlan = getPlanMeta('essential');
    const advPlan = getPlanMeta('advanced');
    const eliPlan = getPlanMeta('elite');

    const monthlyRevenue =
      essSubs * essPlan.pricing[currency].monthly +
      advSubs * advPlan.pricing[currency].monthly +
      eliSubs * eliPlan.pricing[currency].monthly;

    return {
      essSubs,
      advSubs,
      eliSubs,
      monthlyRevenue,
      annualRevenue: monthlyRevenue * 12,
    };
  }, [essentialPct, advancedPct, currency]);

  const handleApplyPlan = async (tier: PlanTier) => {
    setSavingTier(tier);
    try {
      await onSelectPlan(tier, billingCycle);
    } finally {
      setSavingTier(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Philosophy */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/12 glass-panel p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
              The Third Perspective · Augmented Human Potential
            </div>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#0F172A] dark:text-[#F4F7FB] tracking-tight">
              Choose &amp; Set Your Membership Plan
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
              Human Intelligence + Artificial Intelligence = Augmented Human Potential. Intelligence should be accessible to everyone, growing deeper across Learn, Think, and Create.
            </p>
          </div>

          {/* Billing Cycle & Currency Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Billing cycle"
              className="inline-flex items-center p-1 rounded-xl pure-black-surface border border-slate-200 dark:border-white/10"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'gloss-button text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  billingCycle === 'annual'
                    ? 'gloss-button text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Annual · Save ~17%
              </button>
            </div>

            <div
              role="group"
              aria-label="Currency"
              className="inline-flex items-center p-1 rounded-xl pure-black-surface border border-slate-200 dark:border-white/10"
            >
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  currency === 'INR'
                    ? 'gloss-button text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('CAD')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  currency === 'CAD'
                    ? 'gloss-button text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                $ CAD
              </button>
            </div>
          </div>
        </div>

        {/* Active Plan Bar */}
        <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
            <div className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F7FB]">
              <span className="font-semibold">Active Plan: {activePlanMeta.name}</span>
              <span className="text-slate-500 dark:text-slate-400">
                {' '}
                · {currentBillingCycle === 'annual' ? 'Annual' : 'Monthly'} ·{' '}
                {activePlanMeta.dimensionNumber}. {activePlanMeta.dimensionTitle} ·{' '}
                {activePlanMeta.creditAllowance.familyProfiles}
              </span>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {activePlanMeta.creditAllowance.dailyStandardChats} chats ·{' '}
            {activePlanMeta.creditAllowance.voiceMinutesDaily} voice
          </div>
        </div>
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {PLAN_CATALOG.map((plan) => {
          const isCurrent = currentPlan === plan.id && currentBillingCycle === billingCycle;
          const isSameTierDifferentCycle = currentPlan === plan.id && currentBillingCycle !== billingCycle;
          const formattedPrice = formatPlanPrice(plan, billingCycle, currency);
          const monthlyCompare = formatPlanPrice(plan, 'monthly', currency);
          const isRecommended = Boolean(plan.recommended);

          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-all ${
                isCurrent
                  ? 'border-cyan-400/60 bg-cyan-500/10 neon-active-card'
                  : isRecommended
                    ? 'border-purple-400/40 glass-panel'
                    : 'border-slate-200 dark:border-white/12 pure-black-surface'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {plan.levelLabel}
                    </div>
                    <h4 className="text-xl font-semibold text-[#0F172A] dark:text-[#F4F7FB] mt-0.5">
                      {plan.name}
                    </h4>
                    <p className="text-xs text-blue-600 dark:text-cyan-400 font-medium">
                      {plan.tagline}
                    </p>
                  </div>
                  <div className="text-right text-[11px] font-semibold text-blue-600 dark:text-cyan-400">
                    {isCurrent
                      ? 'Active Plan'
                      : isRecommended
                        ? 'Recommended'
                        : `${plan.dimensionNumber}. ${plan.dimensionTitle}`}
                  </div>
                </div>

                {/* Price */}
                <div className="pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {formattedPrice}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {plan.pricing[currency][billingCycle] === 0
                        ? 'forever'
                        : billingCycle === 'annual'
                          ? `${currency} / year`
                          : `${currency} / month`}
                    </span>
                  </div>
                  {billingCycle === 'annual' && plan.pricing[currency].monthly > 0 && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                      Regularly {monthlyCompare}/mo · Save ~17% annually
                    </div>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    {plan.idealFor}
                  </p>
                </div>

                {/* Quick Credit Allowance Strip */}
                <div className="grid grid-cols-2 gap-2 text-xs rounded-xl pure-black-surface border border-slate-200 dark:border-white/10 p-3">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Daily Chats</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {plan.creditAllowance.dailyStandardChats}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Deep Reasoning</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {plan.creditAllowance.deepReasoningCredits}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Live Voice</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {plan.creditAllowance.voiceMinutesDaily}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Family Profiles</div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      {plan.creditAllowance.familyProfiles}
                    </div>
                  </div>
                </div>

                {/* Features */}
                <ul className="space-y-1.5">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs text-[#0F172A] dark:text-[#F4F7FB] leading-relaxed"
                    >
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || savingTier === plan.id}
                onClick={() => void handleApplyPlan(plan.id)}
                className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-cyan-500/12 text-blue-700 dark:text-cyan-300 border border-cyan-400/40 cursor-default'
                    : isRecommended
                      ? 'gloss-button text-white'
                      : 'pure-black-surface hover:border-cyan-400/45 text-[#0F172A] dark:text-[#F4F7FB] border border-slate-200 dark:border-white/12'
                }`}
              >
                {savingTier === plan.id
                  ? 'Saving Plan...'
                  : isCurrent
                    ? 'Current Active Plan'
                    : isSameTierDifferentCycle
                      ? `Switch to ${billingCycle === 'annual' ? 'Annual' : 'Monthly'} ${plan.name}`
                      : `Set ${plan.name} Plan`}
              </button>
            </div>
          );
        })}
      </div>

      {/* 3 Dimensions */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            Three Dimensions of Intelligence · Learn → Think → Create
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {THREE_DIMENSIONS.map((dim) => (
            <div
              key={dim.number}
              className="rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface p-4 space-y-1.5"
            >
              <div className="text-xs font-mono font-semibold text-blue-600 dark:text-cyan-400">
                {dim.number}. {dim.title.toUpperCase()}
              </div>
              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                {dim.planName}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {dim.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Credit Allowances Table */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            Intelligent Credit System &amp; Transparent Allowances
          </h4>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080A10] text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3.5 font-semibold">Tier</th>
                <th className="py-2.5 px-3.5 font-semibold">Standard Chats</th>
                <th className="py-2.5 px-3.5 font-semibold">Deep Reasoning</th>
                <th className="py-2.5 px-3.5 font-semibold">Live Voice</th>
                <th className="py-2.5 px-3.5 font-semibold">Visual Pics</th>
                <th className="py-2.5 px-3.5 font-semibold">Profiles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10">
              {PLAN_CATALOG.map((p) => (
                <tr key={p.id} className="text-[#0F172A] dark:text-[#F4F7FB]">
                  <td className="py-2.5 px-3.5 font-semibold whitespace-nowrap">{p.name}</td>
                  <td className="py-2.5 px-3.5 font-mono tabular-nums whitespace-nowrap">
                    {p.creditAllowance.dailyStandardChats}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono tabular-nums whitespace-nowrap">
                    {p.creditAllowance.deepReasoningCredits}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono tabular-nums whitespace-nowrap">
                    {p.creditAllowance.voiceMinutesDaily}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono tabular-nums whitespace-nowrap">
                    {p.creditAllowance.imageAndVisuals}
                  </td>
                  <td className="py-2.5 px-3.5 whitespace-nowrap">{p.creditAllowance.familyProfiles}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4 Ecosystem Opportunities */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            Membership Ecosystem Opportunities
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ECOSYSTEM_PROGRAMS.map((prog) => {
            const Icon = PROGRAM_ICONS[prog.id] || Users;
            return (
              <div
                key={prog.id}
                className="rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface p-4 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-500/12 border border-cyan-400/25 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    {prog.title} · <span className="font-normal text-slate-500 dark:text-slate-400">{prog.subtitle}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {prog.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 10,000-Subscriber Revenue Simulator */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 glass-panel p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
              10,000-Subscriber Revenue Simulator
            </h4>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setEssentialPct(60);
                setAdvancedPct(30);
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-white/12 pure-black-surface text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              Baseline 60/30/10
            </button>
            <button
              type="button"
              onClick={() => {
                setEssentialPct(45);
                setAdvancedPct(40);
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-white/12 pure-black-surface text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              Growth 45/40/15
            </button>
            <button
              type="button"
              onClick={() => {
                setEssentialPct(30);
                setAdvancedPct(45);
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-white/12 pure-black-surface text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              Executive 30/45/25
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F4F7FB]">Essential</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {essentialPct}% ({simulatorTotals.essSubs.toLocaleString()})
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={essentialPct}
              onChange={(e) => handleEssentialSlide(Number(e.target.value))}
              aria-label="Essential subscriber percentage"
              className="w-full accent-blue-600 dark:accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F4F7FB]">Advanced</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {advancedPct}% ({simulatorTotals.advSubs.toLocaleString()})
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100 - essentialPct}
              value={advancedPct}
              onChange={(e) => handleAdvancedSlide(Number(e.target.value))}
              aria-label="Advanced subscriber percentage"
              className="w-full accent-blue-600 dark:accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F4F7FB]">Elite (remainder)</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {elitePct}% ({simulatorTotals.eliSubs.toLocaleString()})
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden mt-2.5">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-500 transition-all"
                style={{ width: `${elitePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl pure-black-surface border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Monthly Gross Subscription Revenue
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB] mt-0.5">
              {formatCurrencyValue(simulatorTotals.monthlyRevenue, currency)}
            </div>
          </div>
          <div className="rounded-xl pure-black-surface border border-slate-200 dark:border-white/10 p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Annualised Gross Revenue (12 months)
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-blue-600 dark:text-cyan-400 mt-0.5">
              {formatCurrencyValue(simulatorTotals.annualRevenue, currency)}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Phase Launch Roadmap */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
            Strategic Rollout Roadmap
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {LAUNCH_ROADMAP.map((stage) => (
            <div
              key={stage.phase}
              className="rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface p-4 space-y-2"
            >
              <div className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
                {stage.phase}
              </div>
              <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {stage.items.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <span aria-hidden="true">·</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Brand Principle Footer */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface p-4 text-center space-y-1">
        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
          Think Beyond. Learn Beyond. Become More.
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          One Humanity. One Intelligence. Infinite Possibilities. · WSN · Wisdom | Strength | Nation
        </div>
      </div>
    </div>
  );
}
