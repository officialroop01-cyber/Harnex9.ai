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
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-[#F1F5F9] dark:bg-[#0B1114] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              The Third Perspective · Augmented Human Potential
            </div>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
              Choose &amp; Set Your Membership Plan
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] max-w-2xl">
              Human Intelligence + Artificial Intelligence = Augmented Human Potential. Intelligence should be accessible to everyone, growing deeper across Learn, Think, and Create.
            </p>
          </div>

          {/* Billing Cycle & Currency Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Billing cycle"
              className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238]"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  billingCycle === 'annual'
                    ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Annual · Save ~17%
              </button>
            </div>

            <div
              role="group"
              aria-label="Currency"
              className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238]"
            >
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  currency === 'INR'
                    ? 'bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1]'
                    : 'text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency('CAD')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  currency === 'CAD'
                    ? 'bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1]'
                    : 'text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                $ CAD
              </button>
            </div>
          </div>
        </div>

        {/* Active Plan Bar */}
        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#253238] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
            <div className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]">
              <span className="font-semibold">Active Plan: {activePlanMeta.name}</span>
              <span className="text-[#475569] dark:text-[#CBD5E1]">
                {' '}
                · {currentBillingCycle === 'annual' ? 'Annual' : 'Monthly'} ·{' '}
                {activePlanMeta.dimensionNumber}. {activePlanMeta.dimensionTitle} ·{' '}
                {activePlanMeta.creditAllowance.familyProfiles}
              </span>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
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
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 transition-colors ${
                isCurrent
                  ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#102A29]'
                  : isRecommended
                    ? 'border-[#0F766E]/60 dark:border-[#2DD4BF]/60 bg-white dark:bg-[#131B1F]'
                    : 'border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                      {plan.levelLabel}
                    </div>
                    <h4 className="text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                      {plan.name}
                    </h4>
                    <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                      {plan.tagline}
                    </p>
                  </div>
                  <div className="text-right text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {isCurrent
                      ? 'Active Plan'
                      : isRecommended
                        ? 'Recommended'
                        : `${plan.dimensionNumber}. ${plan.dimensionTitle}`}
                  </div>
                </div>

                {/* Price */}
                <div className="pb-4 border-b border-[#E2E8F0] dark:border-[#253238]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {formattedPrice}
                    </span>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {plan.pricing[currency][billingCycle] === 0
                        ? 'forever'
                        : billingCycle === 'annual'
                          ? `${currency} / year`
                          : `${currency} / month`}
                    </span>
                  </div>
                  {billingCycle === 'annual' && plan.pricing[currency].monthly > 0 && (
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1 font-mono tabular-nums">
                      Regularly {monthlyCompare}/mo · Save ~17% annually
                    </div>
                  )}
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] mt-2">
                    {plan.idealFor}
                  </p>
                </div>

                {/* Quick Credit Allowance Strip */}
                <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] p-3">
                  <div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Daily Chats</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {plan.creditAllowance.dailyStandardChats}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Deep Reasoning</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {plan.creditAllowance.deepReasoningCredits}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Live Voice</div>
                    <div className="font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {plan.creditAllowance.voiceMinutesDaily}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Family Profiles</div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {plan.creditAllowance.familyProfiles}
                    </div>
                  </div>
                </div>

                {/* Features */}
                <ul className="space-y-1.5">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed"
                    >
                      <Check className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || savingTier === plan.id}
                onClick={() => void handleApplyPlan(plan.id)}
                className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1] cursor-default'
                    : isRecommended
                      ? 'bg-[#0F766E] hover:bg-[#115E59] text-white dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#042F2E]'
                      : 'bg-[#F1F5F9] hover:bg-[#E2E8F0] dark:bg-[#1A2429] dark:hover:bg-[#253238] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#253238]'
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

      {/* 3 Dimensions: Learn -> Think -> Create */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Three Dimensions of Intelligence · Learn → Think → Create
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {THREE_DIMENSIONS.map((dim) => (
            <div
              key={dim.number}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-4 space-y-1.5"
            >
              <div className="text-xs font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {dim.number}. {dim.title.toUpperCase()}
              </div>
              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {dim.planName}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                {dim.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Credit Allowances Table */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Intelligent Credit System &amp; Transparent Allowances
          </h4>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#253238] bg-[#F8FAFC] dark:bg-[#0B1114] text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-3.5 font-semibold">Tier</th>
                <th className="py-2.5 px-3.5 font-semibold">Standard Chats</th>
                <th className="py-2.5 px-3.5 font-semibold">Deep Reasoning</th>
                <th className="py-2.5 px-3.5 font-semibold">Live Voice</th>
                <th className="py-2.5 px-3.5 font-semibold">Visual Pics</th>
                <th className="py-2.5 px-3.5 font-semibold">Profiles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#253238]">
              {PLAN_CATALOG.map((p) => (
                <tr key={p.id} className="text-[#0F172A] dark:text-[#F1F5F9]">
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
          <Users className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Membership Ecosystem Opportunities
          </h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ECOSYSTEM_PROGRAMS.map((prog) => {
            const Icon = PROGRAM_ICONS[prog.id] || Users;
            return (
              <div
                key={prog.id}
                className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-4 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[#E6F7F5] dark:bg-[#133A38] text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {prog.title} · <span className="font-normal text-[#475569] dark:text-[#CBD5E1]">{prog.subtitle}</span>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">
                    {prog.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive 10,000-Subscriber Revenue Simulator */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-[#F8FAFC] dark:bg-[#0B1114] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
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
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              Baseline 60/30/10
            </button>
            <button
              type="button"
              onClick={() => {
                setEssentialPct(45);
                setAdvancedPct(40);
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              Growth 45/40/15
            </button>
            <button
              type="button"
              onClick={() => {
                setEssentialPct(30);
                setAdvancedPct(45);
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              Executive 30/45/25
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">Essential</span>
              <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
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
              className="w-full accent-[#0F766E] dark:accent-[#2DD4BF] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">Advanced</span>
              <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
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
              className="w-full accent-[#0F766E] dark:accent-[#2DD4BF] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">Elite (remainder)</span>
              <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
                {elitePct}% ({simulatorTotals.eliSubs.toLocaleString()})
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#253238] overflow-hidden mt-2.5">
              <div
                className="h-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all"
                style={{ width: `${elitePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#253238] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Monthly Gross Subscription Revenue
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {formatCurrencyValue(simulatorTotals.monthlyRevenue, currency)}
            </div>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Annualised Gross Revenue (12 months)
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F766E] dark:text-[#2DD4BF] mt-0.5">
              {formatCurrencyValue(simulatorTotals.annualRevenue, currency)}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Phase Launch Roadmap */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Strategic Rollout Roadmap
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {LAUNCH_ROADMAP.map((stage) => (
            <div
              key={stage.phase}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-4 space-y-2"
            >
              <div className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {stage.phase}
              </div>
              <ul className="space-y-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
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
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-[#F1F5F9] dark:bg-[#0B1114] p-4 text-center space-y-1">
        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          Think Beyond. Learn Beyond. Become More.
        </div>
        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          One Humanity. One Intelligence. Infinite Possibilities. · WSN · Wisdom | Strength | Nation
        </div>
      </div>
    </div>
  );
}
