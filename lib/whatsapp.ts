import type { OrderStatus } from "./order-status";

type OrderStatusMessageInput = {
  customerName: string;
  orderNumber: string;
  deliveryDate: string;
  status: OrderStatus;
};

function formatDeliveryDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-ZW", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function createOrderStatusMessage(order: OrderStatusMessageInput) {
  const { customerName, orderNumber, status } = order;
  const deliveryDate = formatDeliveryDate(order.deliveryDate);
  const templates: Record<OrderStatus, string> = {
    PENDING: `Hello ${customerName}!\n\nWe've received your cake order #${orderNumber} for delivery on ${deliveryDate}.\n\nYour order is currently pending confirmation. We'll keep you updated shortly.\n\nThank you for choosing Cake Box!`,
    CONFIRMED: `Hello ${customerName}!\n\nGreat news! Your cake order #${orderNumber} has been confirmed for delivery on ${deliveryDate}.\n\nWe're looking forward to preparing your order.\n\nThank you for choosing Cake Box!`,
    BAKING: `Hello ${customerName}!\n\nYour cake order #${orderNumber} is now being prepared for delivery on ${deliveryDate}.\n\nWe'll keep you updated as it gets closer to completion.\n\nThank you for your patience!`,
    OUT_FOR_DELIVERY: `Hello ${customerName}!\n\nYour cake order #${orderNumber} is now out for delivery on ${deliveryDate}.\n\nPlease keep your phone nearby so we can coordinate delivery.\n\nThank you for choosing Cake Box!`,
    COMPLETED: `Hello ${customerName}!\n\nYour cake order #${orderNumber}, scheduled for ${deliveryDate}, has been completed. We hope you enjoy it!\n\nThank you for choosing Cake Box!`,
    CANCELLED: `Hello ${customerName},\n\nUnfortunately, your cake order #${orderNumber} has been cancelled.\n\nPlease contact us if you have any questions or would like assistance with another order.\n\nThank you for considering Cake Box.`,
  };

  return templates[status];
}

export function normalizeWhatsAppPhone(
  phone: string | null | undefined,
): string | null {
  if (!phone?.trim()) return null;

  const digits = phone.replace(/\D/g, "");
  const explicitInternational =
    phone.trim().startsWith("+") || digits.startsWith("00");

  if (explicitInternational) {
    const international = digits.startsWith("00") ? digits.slice(2) : digits;
    if (international.startsWith("263")) {
      const national = international.slice(3).replace(/^0/, "");
      return /^\d{9}$/.test(national) ? `263${national}` : null;
    }
    return /^[1-9]\d{7,14}$/.test(international) ? international : null;
  }

  if (digits.startsWith("263")) {
    const national = digits.slice(3).replace(/^0/, "");
    return /^\d{9}$/.test(national) ? `263${national}` : null;
  }

  const national = digits.startsWith("0") ? digits.slice(1) : digits;
  return /^\d{9}$/.test(national) ? `263${national}` : null;
}

export function createWhatsAppUrl(
  phone: string | null | undefined,
  message: string,
) {
  const normalizedPhone = normalizeWhatsAppPhone(phone);
  if (!normalizedPhone) return null;

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
