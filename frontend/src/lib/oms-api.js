const statusLabels = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  FULFILLED: "Fulfilled",
  CANCELLED: "Cancelled",
};

const whatsappStatusLabels = {
  NOT_SENT: "Not sent",
  OPENED: "Opened",
  SENT: "Sent",
  PENDING: "Pending",
  DELIVERED: "Delivered",
  READ: "Read",
  FAILED: "Failed",
};

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function dateOnly(value) {
  return String(value || "").slice(0, 10);
}

function displayPhone(value) {
  const digits = digitsOnly(value);
  return digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
}

function displayWhatsApp(value) {
  const digits = digitsOnly(value);
  if (!digits) return "";
  return digits.startsWith("91") && digits.length === 12 ? digits : `91${digits}`;
}

function displayUnit(value) {
  const units = { BAG: "Bag", PACKET: "Packet", BOX: "Box" };
  const normalized = String(value || "").toUpperCase();
  return units[normalized] || value || "Packet";
}

export function mapShop(shop) {
  return {
    id: shop.id,
    name: shop.name,
    owner: shop.ownerName,
    phone: displayPhone(shop.mobileNumber),
    whatsapp: displayWhatsApp(shop.whatsappNumber),
    address: shop.address,
    registrationDate: dateOnly(shop.registrationDate),
    active: shop.isActive,
  };
}

export function mapProduct(product) {
  return {
    id: product.id,
    name: product.name,
    color: "green",
    active: product.isActive,
    variants: (Array.isArray(product.variants) ? product.variants : []).map((variant) => ({
      id: variant.id,
      label: variant.label,
      weight: Number(variant.weightGrams || 0) / 1000,
      unit: displayUnit(variant.unit),
      active: variant.isActive !== false,
    })),
  };
}

export function mapOrder(order) {
  return {
    id: `ORD-${String(order.orderNumber).padStart(4, "0")}`,
    databaseId: order.id,
    shopId: order.shopId,
    date: dateOnly(order.orderDate),
    status: statusLabels[order.status] || "Pending",
    whatsappStatus:
      whatsappStatusLabels[String(order.whatsappStatus || "NOT_SENT").toUpperCase()] ||
      String(order.whatsappStatus),
    createdBy: order.createdBy?.name || "Local OMS",
    createdById: order.createdById,
    notes: order.notes || "",
    items: (Array.isArray(order.items) ? order.items : []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantLabel: item.variantLabel,
      unit: displayUnit(item.unit),
      weight: Number(item.unitWeightGrams ?? item.weightGrams ?? 0) / 1000,
      quantity: Number(item.quantity),
    })),
  };
}

export async function omsRequest(path, { method = "GET", body } = {}) {
  const response = await fetch(`/api/oms/${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  if (response.status === 204) return null;

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The local API returned an invalid response (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(payload.error || `The local API request failed (${response.status}).`);
  }
  return payload.data;
}

export async function loadOmsSnapshot() {
  const data = await omsRequest("bootstrap");
  return {
    shops: data.shops.map(mapShop),
    products: data.products.map(mapProduct),
    orders: data.orders.map(mapOrder),
  };
}

export function orderPayload(order) {
  return {
    shopId: order.shopId,
    orderDate: order.date,
    notes: order.notes || "",
    status: order.status.toUpperCase(),
    items: order.items.map((item) => ({
      variantId: item.variantId,
      quantity: Number(item.quantity),
    })),
  };
}
