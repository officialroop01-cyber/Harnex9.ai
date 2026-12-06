import type { BillingCycle, PlanTier } from '../types/novyx';

export type PlanCurrency = 'INR' | 'CAD';

export interface PlanDefinition {
  id: PlanTier;
  levelLabel: string;
  name: string;
  tagline: string;
  dimensionNumber: string;
  dimensionTitle: string;
  dimensionSubtitle: string;
  idealFor: string;
  recommended?: boolean;
  pricing: {
    INR: { monthly: number; annual: number };
    CAD: { monthly: number; annual: number };
  };
  creditAllowance: {
    dailyStandardChats: string;
    deepReasoningCredits: string;
    voiceMinutesDaily: string;
    imageAndVisuals: string;
    familyProfiles: string;
  };
  features: string[];
}

export const PLAN_CATALOG: PlanDefinition[] = [
  {
    id: 'free',
    levelLabel: 'Discovery Access',
    name: 'Discovery',
    tagline: 'Start exploring for free',
    dimensionNumber: '00',
    dimensionTitle: 'Discover',
    dimensionSubtitle: 'Everyday introduction',
    idealFor: 'First-time visitors & casual questions',
    pricing: {
      INR: { monthly: 0, annual: 0 },
      CAD: { monthly: 0, annual: 0 },
    },
    creditAllowance: {
      dailyStandardChats: '25 / day',
      deepReasoningCredits: '5 / day',
      voiceMinutesDaily: '5 min / day',
      imageAndVisuals: '5 / day',
      familyProfiles: '1 profile',
    },
    features: [
      'Permanent free discovery experience',
      'Standard everyday Q&A in all languages',
      'Access to 3 Talk Sections (Study, Daily, Funny)',
      'Try Live Voice & Digital Family Characters',
    ],
  },
  {
    id: 'essential',
    levelLabel: 'Level 01 · Entry Membership',
    name: 'Essential',
    tagline: 'Intelligence for Everyone',
    dimensionNumber: '01',
    dimensionTitle: 'Learn',
    dimensionSubtitle: 'Personal intelligence',
    idealFor: 'Ideal for students, families, everyday users and beginners.',
    pricing: {
      INR: { monthly: 1999, annual: 19990 },
      CAD: { monthly: 19.99, annual: 199 },
    },
    creditAllowance: {
      dailyStandardChats: '300 / day',
      deepReasoningCredits: '40 / day',
      voiceMinutesDaily: '45 min / day',
      imageAndVisuals: '30 / day',
      familyProfiles: 'Up to 3 profiles',
    },
    features: [
      'Personal AI assistant for home, school & daily life',
      'Everyday questions, explanations & visual pics',
      'Learning and educational assistance in any language',
      'Writing, translation (Punjabi, Hindi, English & more)',
      'Basic research assistance & personal planning',
      'All 6 Digital Family Characters in Talk Live',
      'Saved conversation history & family-friendly UI',
    ],
  },
  {
    id: 'advanced',
    levelLabel: 'Level 02 · Professional Membership',
    name: 'Advanced',
    tagline: 'Intelligence for Growth',
    dimensionNumber: '02',
    dimensionTitle: 'Think',
    dimensionSubtitle: 'Applied intelligence',
    idealFor: 'Ideal for entrepreneurs, professionals, creators and researchers.',
    recommended: true,
    pricing: {
      INR: { monthly: 4999, annual: 49990 },
      CAD: { monthly: 49.99, annual: 499 },
    },
    creditAllowance: {
      dailyStandardChats: '1,200 / day',
      deepReasoningCredits: '200 / day',
      voiceMinutesDaily: '180 min / day',
      imageAndVisuals: '120 / day',
      familyProfiles: 'Up to 6 family profiles',
    },
    features: [
      'Everything in Essential',
      'Advanced reasoning and deep multi-step research',
      'Camera, Photo Gallery & PDF / document analysis',
      'Visual concept diagrams & creative content',
      'Full HD Live Voice & Digital Family Characters',
      'Project workspaces & persistent memory',
      'Personalised learning pathways & workflows',
      'Higher credit limits & priority speed',
    ],
  },
  {
    id: 'elite',
    levelLabel: 'Level 03 · Premium Membership',
    name: 'Elite',
    tagline: 'Intelligence for Excellence',
    dimensionNumber: '03',
    dimensionTitle: 'Create',
    dimensionSubtitle: 'Extended intelligence',
    idealFor: 'Ideal for business owners, executives, advanced creators and power users.',
    pricing: {
      INR: { monthly: 9999, annual: 99990 },
      CAD: { monthly: 99.99, annual: 999 },
    },
    creditAllowance: {
      dailyStandardChats: '5,000 / day',
      deepReasoningCredits: '1,000 / day',
      voiceMinutesDaily: 'Unlimited priority',
      imageAndVisuals: '500 / day',
      familyProfiles: 'Up to 10 family & team seats',
    },
    features: [
      'Everything in Advanced',
      'Highest available reasoning and research allowances',
      'Multiple specialised AI agents working in parallel',
      'Advanced business & strategic planning',
      'Complex data, spreadsheets & document analysis',
      'Custom AI workflows & personal knowledge ecosystem',
      'Early access to experimental capabilities',
      'Priority support, onboarding & expanded integrations',
    ],
  },
];

export const THREE_DIMENSIONS = [
  {
    number: '01',
    title: 'Learn',
    planName: 'Essential · Personal intelligence',
    description:
      'Build knowledge, understand the world, develop skills and improve everyday thinking for students and families.',
  },
  {
    number: '02',
    title: 'Think',
    planName: 'Advanced · Applied intelligence',
    description:
      'Analyse, reason, research, compare perspectives and make better-informed decisions in work and daily life.',
  },
  {
    number: '03',
    title: 'Create',
    planName: 'Elite · Extended intelligence',
    description:
      'Build businesses, develop strategies, automate workflows and coordinate specialised AI agents at full scale.',
  },
];

export const ECOSYSTEM_PROGRAMS = [
  {
    id: 'students',
    title: 'For Students',
    subtitle: 'Educational & campus memberships',
    detail: 'Guided study support, visual explanations, multilingual learning, and exam prep pathways.',
  },
  {
    id: 'families',
    title: 'For Families',
    subtitle: 'Multiple family profiles under one plan',
    detail: 'Easy-to-use shared household intelligence with Mama, Mami, Papa, Mumma, Nana, Nani, Dada, Dadi, Big Brother & Big Sister.',
  },
  {
    id: 'business',
    title: 'For Business',
    subtitle: 'Team & enterprise solutions',
    detail: 'Small teams ₹1,699 ($19.99) · Pro teams ₹3,399 ($39.99) per user/mo · Enterprise custom.',
  },
  {
    id: 'academy',
    title: 'Intelligence Academy',
    subtitle: 'Courses, certifications & guided programmes',
    detail: 'Structured training on augmented human thinking, practical workflows, and leadership.',
  },
];

export const LAUNCH_ROADMAP = [
  {
    phase: 'Phase 1 · Foundation',
    items: [
      'Launch Essential, Advanced and Elite memberships',
      'Permanent free discovery experience',
      'Monthly and annual billing (~17% annual savings)',
      'Transparent usage limits and family-ready controls',
    ],
  },
  {
    phase: 'Phase 2 · Intelligence Ecosystem',
    items: [
      'Specialised multi-agent research & analysis',
      'Intelligence Academy courses & certifications',
      'Shared family and business team memberships',
      'Personalised intelligence & voice profiles',
    ],
  },
  {
    phase: 'Phase 3 · Augmented Network',
    items: [
      'Autonomous multi-agent collaboration',
      'End-to-end business workflow automation',
      'School, university & institutional partnerships',
      'Global multilingual expansion & licensing',
    ],
  },
];

export function getPlanMeta(tier: PlanTier): PlanDefinition {
  return PLAN_CATALOG.find((p) => p.id === tier) ?? PLAN_CATALOG[0];
}

export function formatPlanPrice(
  tier: PlanDefinition,
  cycle: BillingCycle,
  currency: PlanCurrency
): string {
  const val = tier.pricing[currency][cycle];
  if (val === 0) return currency === 'INR' ? '₹0' : '$0';
  if (currency === 'INR') {
    return `₹${val.toLocaleString('en-IN')}`;
  }
  return `$${val.toLocaleString('en-CA', {
    minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrencyValue(amount: number, currency: PlanCurrency): string {
  if (currency === 'INR') {
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }
  return `$${Math.round(amount).toLocaleString('en-CA')}`;
}
