function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function dateOnly(value) {
  if (!value) return "";
  const valueText = String(value);
  const dateText = valueText.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || valueText.length === 10) return dateText;

  // PostgreSQL DATE values can arrive as midnight in the server's local timezone,
  // serialized to the previous UTC day. Read that timestamp back in local time.
  const date = new Date(valueText);
  if (Number.isNaN(date.getTime())) return dateText;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayPhone(value) {
  const digits = digitsOnly(value);
  return digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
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
    address: shop.address,
    registrationDate: dateOnly(shop.registrationDate),
    active: shop.isActive,
  };
}

export function mapProduct(product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category || "Other",
    variety: product.variety || product.name,
    company: product.company || "Local / unbranded",
    color: "green",
    active: product.isActive,
    masterBagWeightGrams: Number(product.masterBagWeightGrams || 30_000),
    masterBagWeightKg: Number(product.masterBagWeightGrams || 30_000) / 1000,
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
    createdBy: "Order entry",
    notes: order.notes || "",
    items: (Array.isArray(order.items) ? order.items : []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      masterBagWeightGrams: Number(item.masterBagWeightGrams || 0),
      variantId: item.variantId,
      variantLabel: item.variantLabel,
      unit: displayUnit(item.unit),
      weight: Number(item.unitWeightGrams ?? item.weightGrams ?? 0) / 1000,
      quantity: Number(item.quantity),
      pricePerKgPaise: item.pricePerKgPaise == null ? null : Number(item.pricePerKgPaise),
      totalAmountPaise: item.totalAmountPaise == null ? null : Number(item.totalAmountPaise),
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
    items: order.items.map((item) => ({
      variantId: item.variantId,
      quantity: Number(item.quantity),
      pricePerKgPaise: Math.round(Number(item.pricePerKg || 0) * 100),
    })),
  };
}
