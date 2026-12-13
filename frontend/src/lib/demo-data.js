export function dateOffset(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOrderTotals(order) {
  const quantity = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const weight = order.items.reduce(
    (sum, item) => sum + Number(item.weight || 0) * Number(item.quantity || 0),
    0,
  );
  const hasPrices = order.items.length > 0 && order.items.every((item) => Number(item.pricePerKgPaise) > 0);
  const amountPaise = hasPrices
    ? order.items.reduce((sum, item) => {
        if (item.totalAmountPaise !== null && item.totalAmountPaise !== undefined && Number.isFinite(Number(item.totalAmountPaise))) {
          return sum + Number(item.totalAmountPaise);
        }
        const weightGrams = Number(item.weight || 0) * Number(item.quantity || 0) * 1000;
        return sum + Math.round(weightGrams * Number(item.pricePerKgPaise) / 1000);
      }, 0)
    : null;
  return { quantity, weight, amountPaise };
}

export function formatRupees(amountPaise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amountPaise || 0) / 100);
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}
