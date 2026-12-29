import { BrandSettings, OrderInquiry } from "@/types/store";

export async function sendOwnerNotification(
  settings: BrandSettings,
  eventTitle: string,
  lines: string[],
  siteOrigin?: string
): Promise<{ sentTelegram: boolean; sentWebhook: boolean }> {
  let sentTelegram = false;
  let sentWebhook = false;

  const baseUrl =
    siteOrigin ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://the-memory-edit.vercel.app";

  const textBody = [`🎀 *${eventTitle}*`, ...lines, `\n🔗 Studio Admin: ${baseUrl}/admin`].join(
    "\n"
  );

  // 1. Telegram Bot Instant Alert
  if (settings.telegramBotToken && settings.telegramChatId) {
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${settings.telegramBotToken.trim()}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: settings.telegramChatId.trim(),
            text: textBody,
            parse_mode: "Markdown",
          }),
        }
      );
      sentTelegram = tgRes.ok;
    } catch (err) {
      console.error("Telegram alert error:", err);
    }
  }

  // 2. Generic Webhook (Discord / Slack / Make / Zapier)
  if (settings.notificationWebhookUrl) {
    try {
      const url = settings.notificationWebhookUrl.trim();
      const payload = url.includes("discord.com/api/webhooks")
        ? { content: textBody }
        : { text: textBody, event: eventTitle, timestamp: new Date().toISOString() };

      const whRes = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      sentWebhook = whRes.ok;
    } catch (err) {
      console.error("Webhook alert error:", err);
    }
  }

  return { sentTelegram, sentWebhook };
}

export function buildNewOrderAlertLines(
  order: OrderInquiry,
  siteOrigin?: string
): string[] {
  const baseUrl =
    siteOrigin ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://the-memory-edit.vercel.app";

  const shippingParts = [
    order.addressLine1,
    order.addressLine2,
    order.city,
    order.state,
    order.pinCode,
  ].filter(Boolean);

  return [
    `📌 *Order:* ${order.id}`,
    `👤 *Client:* ${order.customerName} (${order.phone})${
      order.email ? ` • ${order.email}` : ""
    }`,
    shippingParts.length > 0
      ? `📍 *Ship To:* ${shippingParts.join(", ")}`
      : "",
    `🎉 *Occasion:* ${order.occasion}${order.occasionDate ? ` (${order.occasionDate})` : ""}`,
    `📖 *Edition:* ${order.designTitle} — ${order.packageName} (${order.totalPages}P)`,
    `💰 *Quote:* ₹${order.finalTotal.toLocaleString("en-IN")}${
      order.paymentOption && order.paymentOption !== "pay_after_dm"
        ? ` (${order.paymentOption === "slot_advance" ? "Slot Advance" : "Full UPI"}: ₹${order.paymentDeclaredAmount || 0})`
        : ""
    }`,
    `📸 *Uploaded Photos:* ${order.uploadedPhotos?.length || 0} files`,
    `🔒 *Privacy:* ${order.keepPrivate ? "Private Vault" : "Standard"}`,
    `📄 *Order Card:* ${baseUrl}/order/${order.id}`,
  ].filter(Boolean);
}
