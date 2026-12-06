import nodemailer from 'nodemailer';

export const OWNER_REPORT_EMAIL = 'officialroop01@gmail.com';

export interface ProfileEmailPayload {
  eventType: 'login' | 'profile_update';
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  preferredLanguage: string;
  timestampMs: number;
}

export interface MailDispatchResult {
  delivered: boolean;
  method: 'smtp' | 'resend' | 'stored_pending_mail_config';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isOwnerMailerConfigured(): boolean {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
  return hasResend || hasSmtp;
}

function formatProfileEmail(payload: ProfileEmailPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const actionLabel =
    payload.eventType === 'login'
      ? 'New Harnex9 AI Profile Sign-In'
      : 'Harnex9 AI Profile Updated';
  const isoTime = new Date(payload.timestampMs).toISOString();
  const safeName = payload.displayName || 'Not provided';
  const safeEmail = payload.email || 'Not provided';
  const safeBio = payload.profileBio || 'Not provided';
  const safeLang = payload.preferredLanguage || 'auto';

  const subject = `[Harnex9 AI] ${actionLabel}: ${safeName}`;
  const text = [
    actionLabel,
    '----------------------------------------',
    `Profile Name: ${safeName}`,
    `User Email: ${safeEmail}`,
    `About / Role: ${safeBio}`,
    `Preferred Language: ${safeLang}`,
    `Profile ID: ${payload.uid}`,
    `Time (UTC): ${isoTime}`,
    '',
    'Sent automatically by Harnex9 AI.',
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #f8f7f4; color: #121417; border-radius: 16px; border: 1px solid #d6d3cb;">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #8c6d32; margin-bottom: 8px;">Harnex9 AI · Profile Alert</div>
      <h2 style="margin: 0 0 16px; font-size: 20px; color: #121417;">${escapeHtml(actionLabel)}</h2>
      <table style="width: 100%; border-collapse: collapse; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e2da;">
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69; border-bottom: 1px solid #efece6;">Profile Name</td><td style="padding: 10px 14px; border-bottom: 1px solid #efece6;">${escapeHtml(safeName)}</td></tr>
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69; border-bottom: 1px solid #efece6;">Email Address</td><td style="padding: 10px 14px; border-bottom: 1px solid #efece6;">${escapeHtml(safeEmail)}</td></tr>
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69; border-bottom: 1px solid #efece6;">About / Role</td><td style="padding: 10px 14px; border-bottom: 1px solid #efece6;">${escapeHtml(safeBio)}</td></tr>
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69; border-bottom: 1px solid #efece6;">Language</td><td style="padding: 10px 14px; border-bottom: 1px solid #efece6;">${escapeHtml(safeLang)}</td></tr>
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69; border-bottom: 1px solid #efece6;">Profile ID</td><td style="padding: 10px 14px; font-family: monospace; font-size: 12px; border-bottom: 1px solid #efece6;">${escapeHtml(payload.uid)}</td></tr>
        <tr><td style="padding: 10px 14px; font-weight: 600; color: #575d69;">Time (UTC)</td><td style="padding: 10px 14px; font-size: 12px;">${escapeHtml(isoTime)}</td></tr>
      </table>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendProfileEmailToOwner(
  payload: ProfileEmailPayload
): Promise<MailDispatchResult> {
  const { subject, text, html } = formatProfileEmail(payload);

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const fromAddress = process.env.EMAIL_FROM?.trim() || 'Harnex9 AI <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [OWNER_REPORT_EMAIL],
          reply_to: payload.email,
          subject,
          text,
          html,
        }),
      });
      if (resp.ok) {
        return { delivered: true, method: 'resend' };
      }
    } catch {
      // fall through to SMTP or stored fallback
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || '465') || 465;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: process.env.EMAIL_FROM?.trim() || `Harnex9 AI <${smtpUser}>`,
        to: OWNER_REPORT_EMAIL,
        replyTo: payload.email,
        subject,
        text,
        html,
      });
      return { delivered: true, method: 'smtp' };
    } catch {
      return { delivered: false, method: 'stored_pending_mail_config' };
    }
  }

  return { delivered: false, method: 'stored_pending_mail_config' };
}
