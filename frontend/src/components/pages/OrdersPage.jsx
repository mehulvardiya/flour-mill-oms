import { useState } from "react";
import { ClipboardList, Truck } from "lucide-react";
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
  const [statusFilter, setStatusFilter] = useState("all");
  const [shopFilter, setShopFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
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
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const matchesShop = shopFilter === "all" || order.shopId === shopFilter;
      const matchesProduct =
        productFilter === "all" ||
        order.items.some((item) => item.productId === productFilter);
      const matchesDate =
        (!dateFrom || order.date >= dateFrom) &&
        (!dateTo || order.date <= dateTo);
      return (
        matchesSearch &&
        matchesStatus &&
        matchesShop &&
        matchesProduct &&
        matchesDate
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const hasFilters =
    search ||
    statusFilter !== "all" ||
    shopFilter !== "all" ||
    productFilter !== "all" ||
    dateFrom ||
    dateTo;

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setShopFilter("all");
    setProductFilter("all");
    setDateFrom("");
    setDateTo("");
  }

  return (
    <>
      <SectionHeading
        eyebrow="Daily order management"
        title="Orders"
        description={!isAuthenticated
          ? "View shop orders and their current status."
          : "Review and manage shop orders in one place."}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <StatCard title="Total orders" value={orders.length} note="Across all dates" icon={ClipboardList} />
        <StatCard
          title="Awaiting fulfillment"
          value={orders.filter((order) => order.status === "Pending" || order.status === "Confirmed").length}
          note="Pending and confirmed orders"
          icon={Truck}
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
            <label className="filter-control h-12">
              <select aria-label="Filter by order status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="filter-control-input">
                <option value="all">All statuses</option>
                <option>Pending</option>
                <option>Confirmed</option>
                <option>Fulfilled</option>
                <option>Cancelled</option>
              </select>
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by shop" value={shopFilter} onChange={(event) => setShopFilter(event.target.value)} className="filter-control-input">
                <option value="all">All shops</option>
                {shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
              </select>
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by product" value={productFilter} onChange={(event) => setProductFilter(event.target.value)} className="filter-control-input">
                <option value="all">All products</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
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
