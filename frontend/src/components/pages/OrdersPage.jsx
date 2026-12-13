import { useState } from "react";
import { ClipboardList, Scale } from "lucide-react";
import { formatRupees, getOrderTotals } from "@/lib/demo-data";
import { Panel, SectionHeading, StatCard, OrderTable } from "@/components/oms/shared";

export default function OrdersPage({
  orders,
  shops,
  products,
  isAdmin,
  isAuthenticated,
  onEdit,
  onDelete,
  search,
  setSearch,
}) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const filteredOrders = orders
    .filter((order) => {
      const shop = shops.find((entry) => entry.id === order.shopId);
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        shop?.name.toLowerCase().includes(query) ||
        order.createdBy?.toLowerCase().includes(query) ||
        order.items.some((item) => item.productName.toLowerCase().includes(query));
      const matchesDate =
        (!dateFrom || order.date >= dateFrom) &&
        (!dateTo || order.date <= dateTo);
      return (
        matchesSearch &&
        matchesDate
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const hasFilters =
    search ||
    dateFrom ||
    dateTo;
  const filteredBillPaise = filteredOrders.reduce(
    (sum, order) => sum + (getOrderTotals(order).amountPaise || 0),
    0,
  );
  const hasOrdersWithoutPrices = filteredOrders.some((order) => getOrderTotals(order).amountPaise === null);

  function resetFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
  }

  return (
    <>
      <SectionHeading
        eyebrow="Daily order management"
        title="Orders"
        description={!isAuthenticated
          ? "View shop orders, quantities and bill totals."
          : "Review orders, quantities and bill totals in one place."}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <StatCard title="Total orders" value={orders.length} note="Across all dates" icon={ClipboardList} />
        <StatCard
          title="Total order weight"
          value={`${orders.reduce((sum, order) => sum + getOrderTotals(order).weight, 0).toFixed(1)} kg`}
          note="Across all orders"
          icon={Scale}
          tone="amber"
        />
      </div>
      <Panel className="mt-4">
        <div className="space-y-4 px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-[#303b32]">Order history</h2>
              <p className="mt-1 text-[10px] text-[#929a93]">{filteredOrders.length} matching orders</p>
            </div>
            {hasFilters && (
              <button onClick={resetFilters} className="button-secondary h-10 px-4 text-xs">
                Clear filters
              </button>
            )}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="filter-control h-12 min-w-0 lg:col-span-2">
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                }}
                placeholder="Search order, shop, product..."
                aria-label="Search orders"
                className="filter-control-input"
              />
            </label>
            <label className="filter-field filter-date-control">
              <input aria-label="From date" type="date" value={dateFrom} max={dateTo || undefined} className={dateFrom ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => setDateFrom(event.target.value)} />
              {!dateFrom && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
            </label>
            <label className="filter-field filter-date-control">
              <input aria-label="To date" type="date" value={dateTo} min={dateFrom || undefined} className={dateTo ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => setDateTo(event.target.value)} />
              {!dateTo && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
            </label>
          </div>
          {hasFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dfe9dc] bg-[linear-gradient(110deg,#f6faf3_0%,#edf5e9_100%)] px-3.5 py-2.5">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#758775]">Matched orders bill total</p>
                <p className="mt-0.5 text-[10px] text-[#899487]">{filteredOrders.length} matching order{filteredOrders.length === 1 ? "" : "s"}</p>
              </div>
              <p className="text-[17px] font-bold tracking-[-0.03em] text-[#315438]">
                {hasOrdersWithoutPrices ? "—" : formatRupees(filteredBillPaise)}
              </p>
            </div>
          )}
        </div>
        <OrderTable
          orders={filteredOrders}
          shops={shops}
          products={products}
          onEdit={onEdit}
          onDelete={onDelete}
          isAdmin={isAdmin}
          canEdit={isAdmin}
        />
        <div className="border-t border-[#edf0ec] px-4 py-3 text-[11px] text-[#929a93] sm:px-5">
          Showing {filteredOrders.length} matching orders · Scroll the list to see more
        </div>
      </Panel>
    </>
  );
}
