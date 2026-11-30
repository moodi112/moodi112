/**
 * Owner notifications (new enquiries etc.), sent by email to ADMIN_EMAILS.
 * Never throws: a failed notification must not fail the user's request.
 */
import { sendAdminNotificationEmail } from "../emailService";
import { ENV } from "./env";

export type NotificationPayload = {
  title: string;
  content: string;
};

export async function notifyOwner(payload: NotificationPayload): Promise<boolean> {
  const title = payload.title.trim().slice(0, 300);
  const content = payload.content.trim().slice(0, 20000);
  if (!title || !content || ENV.adminEmails.length === 0) return false;
  try {
    const result = await sendAdminNotificationEmail({ to: ENV.adminEmails, title, content });
    return result.success;
  } catch (err) {
    console.warn("[Notification] Failed to notify owner:", err);
    return false;
  }
}
