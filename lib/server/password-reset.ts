import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { query } from "@/lib/server/db";
import { getMailConfig, transportFor } from "@/lib/server/mail-config";
import { findUserForReset, recoveryAddress, setPasswordFromReset } from "@/lib/server/users";
import { siteConfig } from "@/lib/site";

/**
 * "Forgot password" for the admin. A link with a random one-time token is emailed to the
 * user's recovery address; only a SHA-256 of the token is stored, it works once, and it
 * expires after RESET_TTL_MINUTES. Using it sets the new password and signs the user out
 * everywhere. Whether an account exists is never revealed to the person asking.
 */

export const RESET_TTL_MINUTES = 30;
/** One email per account every few minutes, however often the form is sent. */
const RESEND_AFTER_SECONDS = 120;

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Sends a reset link if the identifier matches an active account with an email. Never throws. */
export async function requestPasswordReset(identifier: string): Promise<void> {
  try {
    const user = await findUserForReset(identifier);
    const to = user ? recoveryAddress(user) : "";
    if (!user || !to) return;

    const { rows } = await query<{ recent: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM admin_password_resets WHERE user_id = $1 AND created_at > now() - make_interval(secs => $2)) AS recent`,
      [user.id, RESEND_AFTER_SECONDS],
    );
    if (rows[0]?.recent) return;

    const cfg = await getMailConfig();
    if (!cfg) {
      console.error("[auth] Password reset requested, but email (SMTP) isn't configured.");
      return;
    }

    const token = randomBytes(32).toString("base64url");
    // Only the newest link works.
    await query("DELETE FROM admin_password_resets WHERE user_id = $1", [user.id]);
    await query(
      "INSERT INTO admin_password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(mins => $3))",
      [sha256(token), user.id, RESET_TTL_MINUTES],
    );

    // The site's own address (from the environment), never the request's Host header.
    const link = `${siteConfig.url.replace(/\/$/, "")}/admin/reset?token=${token}`;
    const hello = user.name ? `Hi ${user.name.split(" ")[0]},` : "Hi,";
    await transportFor(cfg).sendMail({
      from: cfg.from,
      to,
      subject: "Reset your Picode admin password",
      text: `${hello}\n\nSomeone asked to reset the password for your Picode admin account (${user.login}).\n\nChoose a new password here (the link works once and expires in ${RESET_TTL_MINUTES} minutes):\n${link}\n\nIf this wasn't you, ignore this email: your password stays the same.`,
      html: `<p>${esc(hello)}</p>
<p>Someone asked to reset the password for your Picode admin account (<strong>${esc(user.login)}</strong>).</p>
<p><a href="${esc(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#14b8a6;color:#fff;text-decoration:none;font-weight:600">Choose a new password</a></p>
<p style="color:#6b7280;font-size:13px">The link works once and expires in ${RESET_TTL_MINUTES} minutes. If this wasn't you, ignore this email: your password stays the same.</p>`,
    });
  } catch (error) {
    console.error("[auth] Password reset email failed:", error);
  }
}

/** The user a still-valid reset token belongs to, or null. */
export async function userIdForResetToken(token: string): Promise<string | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const { rows } = await query<{ user_id: string }>(
    `SELECT p.user_id FROM admin_password_resets p JOIN admin_users u ON u.id = p.user_id
      WHERE p.token_hash = $1 AND p.expires_at > now() AND u.active`,
    [sha256(token)],
  );
  return rows[0]?.user_id ?? null;
}

/** Uses a reset token: sets the password, removes the user's reset links. False when the link isn't valid any more. */
export async function resetPasswordWithToken(token: string, password: string): Promise<boolean> {
  const userId = await userIdForResetToken(token);
  if (!userId) return false;
  // Claim the token first so it can't be used twice at the same moment.
  const { rowCount } = await query("DELETE FROM admin_password_resets WHERE token_hash = $1", [sha256(token)]);
  if (!rowCount) return false;
  await setPasswordFromReset(userId, password);
  await query("DELETE FROM admin_password_resets WHERE user_id = $1", [userId]);
  return true;
}
