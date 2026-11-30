/**
 * Oman Events — WhatsApp Utilities
 * Pre-filled message generators for all WhatsApp CTAs
 */

const DEFAULT_WA_NUMBER = "97655228";

export function getWhatsAppNumber(): string {
  // Can be overridden by CMS setting
  return (window as any).__OE_WA_NUMBER__ ?? DEFAULT_WA_NUMBER;
}

export function buildWhatsAppUrl(message: string, number?: string): string {
  const num = number ?? getWhatsAppNumber();
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${num}?text=${encoded}`;
}

export function reserveEventMessage(params: {
  eventTitle: string;
  eventDate: string;
  tierName: string;
  quantity: number;
  price: string;
}): string {
  return `Hi Oman Events! 👋

I'd like to reserve tickets for:

🎟️ *${params.eventTitle}*
📅 ${params.eventDate}
🎫 Tier: ${params.tierName}
🔢 Quantity: ${params.quantity}
💰 Price: ${params.price} OMR

Please confirm availability. Thank you!`;
}

export function supportMessage(params?: {
  eventTitle?: string;
  orderRef?: string;
}): string {
  if (params?.orderRef) {
    return `Hi Oman Events Support! 👋\n\nI need help with my order:\n📋 Order Ref: *${params.orderRef}*\n\nPlease assist. Thank you!`;
  }
  if (params?.eventTitle) {
    return `Hi Oman Events! 👋\n\nI have a question about: *${params.eventTitle}*\n\nCould you help me? Thank you!`;
  }
  return `Hi Oman Events! 👋\n\nI need some help. Could you assist me? Thank you!`;
}

export function shareEventMessage(params: {
  eventTitle: string;
  eventDate: string;
  venueName: string;
  url: string;
}): string {
  return `🎉 Check out this event!\n\n*${params.eventTitle}*\n📅 ${params.eventDate}\n📍 ${params.venueName}\n\n🎟️ Get tickets: ${params.url}`;
}

export function ticketConfirmationMessage(params: {
  eventTitle: string;
  eventDate: string;
  orderRef: string;
  guestName: string;
}): string {
  return `Hi ${params.guestName}! 🎉\n\nYour tickets are confirmed!\n\n*${params.eventTitle}*\n📅 ${params.eventDate}\n📋 Order Ref: ${params.orderRef}\n\nSee you there! — Oman Events`;
}
