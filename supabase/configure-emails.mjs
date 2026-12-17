// Syncs NxtStep custom email subjects, NxtStep-branded HTML templates (with
// verification code {{ .Token }} and verification links), and sender name to Supabase Auth.
// Usage:
//   $env:SUPABASE_PROJECT_REF="your_project_ref"
//   $env:SUPABASE_ACCESS_TOKEN="sbp_your_personal_access_token"
//   node supabase/configure-emails.mjs

const RAW_PROJECT_REF = process.env.SUPABASE_PROJECT_REF?.trim();
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN?.trim();

function extractProjectRef(value) {
  if (!value) return "";
  const match = /^https?:\/\/([a-z0-9-]+)\.supabase\.co/i.exec(value);
  return match?.[1] ?? value.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

const PROJECT_REF = extractProjectRef(RAW_PROJECT_REF);

if (!PROJECT_REF || !ACCESS_TOKEN) {
  console.error("Missing SUPABASE_PROJECT_REF or SUPABASE_ACCESS_TOKEN environment variables.");
  process.exit(1);
}

function renderEmailLayout({ preheader, badge, heading, body, ctaLabel, showOtp }) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F6F2;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171717;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border:1px solid #E5E3DC;border-radius:16px;padding:36px 32px;">
          <tr>
            <td>
              <p style="margin:0 0 12px 0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#7565E8;">
                NXTSTEP &middot; ${badge}
              </p>
              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:700;color:#171717;">
                ${heading}
              </h1>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#525252;">
                ${body}
              </p>

              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px 0;">
                <tr>
                  <td style="border-radius:12px;background-color:#7565E8;">
                    <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:12px;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>

              ${
                showOtp
                  ? `
              <div style="background-color:#F7F6F2;border:1px solid #E5E3DC;border-radius:12px;padding:16px 20px;margin:0 0 24px 0;">
                <p style="margin:0 0 6px 0;font-size:12px;font-weight:600;color:#737373;text-transform:uppercase;letter-spacing:0.08em;">
                  Or enter this verification code in the app
                </p>
                <p style="margin:0;font-size:28px;font-weight:700;letter-spacing:0.24em;color:#171717;font-variant-numeric:tabular-nums;">
                  {{ .Token }}
                </p>
              </div>`
                  : ""
              }

              <hr style="border:none;border-top:1px solid #E5E3DC;margin:24px 0;" />
              <p style="margin:0;font-size:12px;line-height:1.5;color:#737373;">
                Sent by <strong>NxtStep</strong> &mdash; Search. Plan. Progress. If you didn&rsquo;t request this email, you can safely ignore it.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();
}

const payload = {
  smtp_sender_name: "NxtStep",
  mailer_otp_length: 6,

  mailer_subjects_confirmation: "Confirm your NxtStep account",
  mailer_templates_confirmation_content: renderEmailLayout({
    preheader: "Confirm your email to unlock your NxtStep AI roadmap.",
    badge: "Welcome",
    heading: "Confirm your email address",
    body: "Thanks for joining <strong>NxtStep</strong>. Verify your email below to finish creating your workspace and save your personalized roadmap.",
    ctaLabel: "Confirm Email Address",
    showOtp: true,
  }),

  mailer_subjects_magic_link: "Your NxtStep sign-in code",
  mailer_templates_magic_link_content: renderEmailLayout({
    preheader: "Your NxtStep verification code is inside.",
    badge: "Sign In",
    heading: "Sign in to NxtStep",
    body: "Use the button or enter the verification code below in the app to access your NxtStep account.",
    ctaLabel: "Continue to NxtStep",
    showOtp: true,
  }),

  mailer_subjects_recovery: "Reset your NxtStep password",
  mailer_templates_recovery_content: renderEmailLayout({
    preheader: "Reset your NxtStep password securely.",
    badge: "Security",
    heading: "Reset your password",
    body: "We received a request to reset the password for <strong>{{ .Email }}</strong>. Click below or use the verification code to choose a new password.",
    ctaLabel: "Reset Password",
    showOtp: true,
  }),

  mailer_subjects_email_change: "Confirm your new NxtStep email",
  mailer_templates_email_change_content: renderEmailLayout({
    preheader: "Verify your new email address for NxtStep.",
    badge: "Account Update",
    heading: "Confirm your new email",
    body: "Confirm updating your NxtStep account email from {{ .Email }} to <strong>{{ .NewEmail }}</strong>.",
    ctaLabel: "Confirm Email Change",
    showOtp: true,
  }),
};

const response = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
  method: "PATCH",
  headers: {
    Authorization: `Bearer ${ACCESS_TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(payload),
});

if (!response.ok) {
  const errText = await response.text();
  console.error(`Failed (${response.status}):`, errText);
  process.exit(1);
}

console.log("Success! NxtStep sender name and custom email templates are live on Supabase.");
