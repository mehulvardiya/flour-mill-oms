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
  return { quantity, weight };
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}
