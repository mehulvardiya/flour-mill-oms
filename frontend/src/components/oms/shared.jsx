import {
  ArrowUpRight,
  Edit3,
  Package,
  Trash2,
} from "lucide-react";
import {
  formatDate,
  formatRupees,
  getOrderTotals,
} from "@/lib/demo-data";

export const PRODUCT_COLORS = ["#e76f00", "#ffbe0b", "#ef476f", "#7856d8", "#18a999"];

export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}

export function getShop(shops, id) {
  return shops.find((shop) => shop.id === id);
}

export function StatCard({ title, value, note, icon: Icon, trend, tone = "green" }) {
  return (
    <article className="stat-card rounded-[18px] border border-[#e5ebe4] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-semibold text-[#657167]">{title}</p>
        <span className={classNames(
          "flex size-9 items-center justify-center rounded-[11px]",
          tone === "amber" && "bg-[#fff0d3] text-[#bd5b18]",
          tone === "blue" && "bg-[#fff4df] text-[#bd5b18]",
          tone === "purple" && "bg-[#fff0d3] text-[#bd5b18]",
          tone === "green" && "bg-[#fff0d3] text-[#bd5b18]",
        )}>
          <Icon size={17} strokeWidth={1.9} />
        </span>
      </div>
      <div className="mt-5 flex items-end justify-between gap-2">
        <p className="text-[29px] font-bold leading-none tracking-[-0.045em] text-[#25352a]">{value}</p>
        {trend && (
          <span className="flex items-center gap-0.5 rounded-full bg-[#fff1d7] px-2 py-1 text-[10px] font-semibold text-[#ad4d16]">
            <ArrowUpRight size={12} />
            {trend}
          </span>
        )}
      </div>
      <p className="mt-3 text-[11px] text-[#818c82]">{note}</p>
    </article>
  );
}

export function StatusPill({ status }) {
  const styles = {
    Active: { tint: "#e8f7ed", border: "#b8e3c9", text: "#247347", dot: "#35a66a", halo: "#d3f0dd" },
    Inactive: { tint: "#f2f4f2", border: "#dfe4e0", text: "#667067", dot: "#929a93", halo: "#e5e9e6" },
    Confirmed: { tint: "#fff4d8", border: "#f4d28f", text: "#95600c", dot: "#e5a323", halo: "#ffedbf" },
    Fulfilled: { tint: "#e3f7f3", border: "#a9e3da", text: "#137769", dot: "#19a58f", halo: "#d1f1ea" },
    Pending: { tint: "#fff0e4", border: "#f5c29e", text: "#a34c1b", dot: "#e87831", halo: "#ffe3cf" },
    Cancelled: { tint: "#fff0f2", border: "#f2b9c0", text: "#a63a4d", dot: "#dc5369", halo: "#ffe0e5" },
    Delivered: { tint: "#e5f8f1", border: "#a8e4d1", text: "#167555", dot: "#23a77a", halo: "#d1f1e4" },
    Read: { tint: "#edf5ff", border: "#b9d5f7", text: "#315f9d", dot: "#5289d0", halo: "#dfeeff" },
    Opened: { tint: "#f2edff", border: "#d2c5f6", text: "#6847a5", dot: "#8966cb", halo: "#e8e0ff" },
    "Not sent": { tint: "#f2f4f2", border: "#dfe4e0", text: "#667067", dot: "#929a93", halo: "#e5e9e6" },
  };
  const style = styles[status] || styles["Not sent"];
  return (
    <span
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold tracking-[0.01em]"
      style={{
        backgroundImage: `linear-gradient(135deg, #fffdfa 0%, ${style.tint} 100%)`,
        borderColor: style.border,
        color: style.text,
        boxShadow: "inset 0 1px 0 rgb(255 255 255 / 90%), 0 2px 6px rgb(83 55 24 / 8%)",
      }}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot, boxShadow: `0 0 0 2px ${style.halo}` }}
      />
      {status}
    </span>
  );
}

function getOrderItemDetails(item, products) {
  const product = products.find((entry) => entry.id === item.productId);
  const bagCapacity = Number(item.masterBagWeightGrams || product?.masterBagWeightGrams || 0);
  const weightKg = Number(item.weight || 0) * Number(item.quantity || 0);
  const bagCount = bagCapacity > 0 ? weightKg * 1000 / bagCapacity : 0;
  const halfOrFullBag = Math.abs(bagCount * 2 - Math.round(bagCount * 2)) < 1e-8;
  const quantityLabel = halfOrFullBag && bagCount > 0
    ? bagCount === 0.5 ? "half bag" : `${bagCount} ${bagCount === 1 ? "bag" : "bags"}`
    : weightKg > 0 ? `${Number(weightKg.toFixed(3))} kg` : `${item.quantity} ${item.unit || "units"}`;
  const packageQuantity = Number(item.quantity);
  const packageUnit = String(item.unit || "packet").toLowerCase();
  const packageUnitPlural = { bag: "bags", packet: "packets", box: "boxes" }[packageUnit] || `${packageUnit}s`;
  const packageQuantityLabel = quantityLabel.endsWith(" kg") && packageQuantity > 0
    ? ` (${packageQuantity} ${packageQuantity === 1 ? packageUnit : packageUnitPlural})`
    : "";
  return { quantityLabel, packageQuantityLabel };
}

export function OrderTable({
  orders,
  shops,
  products = [],
  onEdit,
  onDelete,
  isAdmin = true,
  canEdit = isAdmin,
  compact = false,
}) {
  const displayOrders = orders;
  const showActions = compact
    ? canEdit && Boolean(onEdit)
    : isAdmin || canEdit;
  return (
    <div className={`overscroll-contain overflow-auto ${compact ? "max-h-[680px] lg:max-h-[420px]" : "max-h-[1100px] lg:max-h-[620px]"}`}>
      <div className="hidden lg:block">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="border-y border-[#edf0ec] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#969e96]">
            <th className="whitespace-nowrap px-4 py-3 font-semibold">Order</th>
            <th className="whitespace-nowrap px-4 py-3 font-semibold">Shop</th>
            <th className="w-[38%] px-4 py-3 font-semibold">Products</th>
            <th className="whitespace-nowrap px-4 py-3 font-semibold">Total amount</th>
            {showActions && <th className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {displayOrders.map((order) => {
            const shop = getShop(shops, order.shopId);
            const totals = getOrderTotals(order);
            return (
              <tr key={order.id} className="border-b border-[#f0f2ef] last:border-0 hover:bg-[#fbfcfa]">
                <td className="px-4 py-3.5">
                  <p className="whitespace-nowrap text-[11px] font-semibold text-[#334036]">{order.id}</p>
                  <p className="mt-1 whitespace-nowrap text-[10px] text-[#959d95]">{formatDate(order.date)}</p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="max-w-[190px] text-[11px] font-semibold text-[#39443b]">{shop?.name || "Shop removed"}</p>
                  <p className="mt-1 text-[10px] text-[#989f98]">{order.createdBy}</p>
                </td>
                <td className="px-4 py-3.5">
                  <div className={compact ? "space-y-1 pr-1" : "max-h-[110px] space-y-1 overflow-y-auto overscroll-contain pr-1"}>
                    {order.items.map((item) => {
                      const { quantityLabel, packageQuantityLabel } = getOrderItemDetails(item, products);
                      return (
                        <p key={item.id} className="max-w-[360px] whitespace-normal break-words text-[11px] leading-5 text-[#667067]">
                          <span className="font-semibold text-[#39443b]">{item.productName} · {item.variantLabel}</span>
                          <span className="text-[#929a93]"> — {quantityLabel}{packageQuantityLabel}{Number(item.totalAmountPaise) > 0 ? ` · ${formatRupees(item.totalAmountPaise)}` : ""}</span>
                        </p>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-[10px] text-[#9aa19a]">{order.items.length} product{order.items.length === 1 ? "" : "s"}</p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="text-[11px] font-semibold text-[#39443b]">{totals.amountPaise === null ? "—" : formatRupees(totals.amountPaise)}</p>
                  <p className="mt-1 text-[10px] text-[#989f98]">{totals.weight.toFixed(1)} kg · {totals.quantity} packs / bags</p>
                </td>
                {showActions && (
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1">
                      {canEdit && onEdit && (
                        <button title="Edit order" onClick={() => onEdit(order)} className="rounded-lg p-1.5 text-[#758075] hover:bg-[#f1f3f1]">
                          <Edit3 size={14} />
                        </button>
                      )}
                      {!compact && isAdmin && onDelete && (
                        <button title="Delete order" onClick={() => onDelete(order)} className="rounded-lg p-1.5 text-[#aa7474] hover:bg-[#f9eeee]">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <div className="space-y-3 p-3 lg:hidden">
        {displayOrders.map((order) => {
          const shop = getShop(shops, order.shopId);
          const totals = getOrderTotals(order);
          return (
            <article key={order.id} className="overflow-hidden rounded-[18px] border border-[#eadfce] bg-white shadow-[0_5px_18px_rgba(76,54,27,0.06)]">
              <div className="bg-[linear-gradient(120deg,#fffaf1_0%,#fffdf9_100%)] px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#a17d4d]">Order</p>
                  <p className="mt-0.5 text-[15px] font-bold tracking-[-0.02em] text-[#303b32]">{order.id}</p>
                  <p className="mt-0.5 text-[11px] text-[#899087]">{formatDate(order.date)} <span className="px-1 text-[#c2b7a6]">·</span> {order.createdBy}</p>
                </div>
              </div>
              <div className="px-4 pb-4 pt-3">
                <p className="text-[13px] font-semibold text-[#3c493e]">{shop?.name || "Shop removed"}</p>
                <div className="mt-3 border-t border-[#f0ebe3] pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#929a93]">Products</p>
                    <span className="rounded-full bg-[#f6f3ed] px-2 py-0.5 text-[9px] font-semibold text-[#7e8279]">{order.items.length} item{order.items.length === 1 ? "" : "s"}</span>
                  </div>
                  <div className={compact ? "space-y-2" : "max-h-[220px] space-y-2 overflow-y-auto overscroll-contain pr-1"}>
                    {order.items.map((item) => {
                      const { quantityLabel, packageQuantityLabel } = getOrderItemDetails(item, products);
                      return (
                        <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl bg-[#fbfaf7] px-3 py-2.5">
                          <div className="min-w-0">
                            <p className="break-words text-[11px] font-semibold leading-4 text-[#39443b]">{item.productName} · {item.variantLabel}</p>
                            <p className="mt-1 text-[10px] leading-4 text-[#788176]">{quantityLabel}{packageQuantityLabel}</p>
                          </div>
                          {Number(item.totalAmountPaise) > 0 && <p className="shrink-0 text-[11px] font-semibold text-[#4b6b4e]">{formatRupees(item.totalAmountPaise)}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3 rounded-xl border border-[#dfe9dc] bg-[linear-gradient(120deg,#f5f9f2_0%,#edf5ea_100%)] px-3.5 py-3">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#798a76]">Bill total</p>
                    <p className="mt-0.5 text-[17px] font-bold tracking-[-0.03em] text-[#304c34]">{totals.amountPaise === null ? "—" : formatRupees(totals.amountPaise)}</p>
                  </div>
                  <p className="text-right text-[10px] leading-4 text-[#7f8b7b]">{totals.weight.toFixed(1)} kg<br />{totals.quantity} packs / bags</p>
                </div>
                {showActions && (
                  <div className="mt-3 flex justify-end gap-2">
                    {canEdit && onEdit && <button type="button" onClick={() => onEdit(order)} className="button-secondary h-9 px-3 text-[11px]"><Edit3 size={13} />Edit order</button>}
                    {!compact && isAdmin && onDelete && <button type="button" onClick={() => onDelete(order)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#efdede] px-3 text-[11px] font-semibold text-[#a16c6c] hover:bg-[#fff5f4]"><Trash2 size={13} />Delete</button>}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {displayOrders.length === 0 && (
        <div className="px-4 py-14 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#f1f5f0] text-[#728173]"><Package size={18} /></span>
          <p className="mt-3 text-sm font-semibold text-[#566158]">No orders found</p>
          <p className="mt-1 text-xs text-[#929a93]">Try changing your search or filters.</p>
        </div>
      )}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <p className="premium-eyebrow text-[10px] font-bold uppercase tracking-[0.14em] text-[#43805c]">{eyebrow}</p>}
        <h1 className="mt-1.5 text-[26px] font-bold tracking-[-0.045em] text-[#35271a] sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 text-[13px] leading-5 text-[#78847a]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ children, className = "" }) {
  return <section className={classNames("premium-panel min-w-0 rounded-[18px] border border-[#efe3d1] bg-white", className)}>{children}</section>;
}
