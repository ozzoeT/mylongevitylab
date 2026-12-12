import "server-only";

/** Public base URL used in email links. Set APP_URL in production (never derive it from request headers). */
export function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Sends a transactional email through Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Needs RESEND_API_KEY and EMAIL_FROM (e.g. "Longevity Lab <noreply@mylongevitylab.it>").
 * Without a key, in development the message is printed to the server console; in production it is skipped.
 */
export async function sendEmail({ to, subject, html, text }: { to: string; subject: string; html: string; text: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") console.log(`\n[email → ${to}] ${subject}\n${text}\n`);
    else console.warn("Email not sent: RESEND_API_KEY or EMAIL_FROM missing.");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html, text }),
  });
  if (!res.ok) {
    console.error("Resend error", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}

export function passwordResetEmail(name: string, link: string) {
  const first = name.split(" ")[0] || "";
  const text = `Ciao ${first},\n\nabbiamo ricevuto una richiesta per reimpostare la password del tuo account Longevity Lab.\nApri questo link entro un'ora per sceglierne una nuova:\n\n${link}\n\nSe non sei stato tu, ignora questa email: la tua password resta invariata.\n`;
  const html = `<div style="font-family:Georgia,serif;background:#F4EEE4;padding:32px;color:#22201C">
<div style="max-width:520px;margin:0 auto;background:#fff;padding:32px;border-top:3px solid #B5532F">
<h1 style="font-size:24px;margin:0 0 16px;color:#1F3A2E">Reimposta la tua password</h1>
<p style="font-size:16px;line-height:1.6">Ciao ${escapeHtml(first)},<br>abbiamo ricevuto una richiesta per reimpostare la password del tuo account Longevity Lab. Il link è valido per un'ora.</p>
<p style="margin:28px 0"><a href="${link}" style="background:#B5532F;color:#fff;padding:12px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:15px">Scegli una nuova password</a></p>
<p style="font-size:13px;color:#6b665e;line-height:1.5">Se il pulsante non funziona, copia questo indirizzo nel browser:<br>${link}</p>
<p style="font-size:13px;color:#6b665e">Se non sei stato tu, ignora questa email: la tua password resta invariata.</p>
</div></div>`;
  return { subject: "Reimposta la password di Longevity Lab", html, text };
}

export function verifyEmailEmail(name: string, link: string) {
  const first = name.split(" ")[0] || "";
  const text = `Ciao ${first},\n\nbenvenuto in Longevity Lab! Conferma il tuo indirizzo email per iniziare i giorni di prova gratuita:\n\n${link}\n\nIl link è valido per 24 ore. Se non ti sei registrato tu, ignora questa email.\n`;
  const html = `<div style="font-family:Georgia,serif;background:#F4EEE4;padding:32px;color:#22201C">
<div style="max-width:520px;margin:0 auto;background:#fff;padding:32px;border-top:3px solid #B5532F">
<h1 style="font-size:24px;margin:0 0 16px;color:#1F3A2E">Conferma il tuo indirizzo email</h1>
<p style="font-size:16px;line-height:1.6">Ciao ${escapeHtml(first)},<br>benvenuto in Longevity Lab! Conferma l'indirizzo per iniziare la tua prova gratuita. Il link è valido per 24 ore.</p>
<p style="margin:28px 0"><a href="${link}" style="background:#B5532F;color:#fff;padding:12px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:15px">Conferma email</a></p>
<p style="font-size:13px;color:#6b665e;line-height:1.5">Se il pulsante non funziona, copia questo indirizzo nel browser:<br>${link}</p>
<p style="font-size:13px;color:#6b665e">Se non ti sei registrato tu, ignora questa email.</p>
</div></div>`;
  return { subject: "Conferma il tuo indirizzo email - Longevity Lab", html, text };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
