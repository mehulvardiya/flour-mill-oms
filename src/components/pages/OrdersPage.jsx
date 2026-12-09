import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  Truck,
} from "lucide-react";
import { Panel, SectionHeading, StatCard, OrderTable } from "@/components/oms/shared";

const PAGE_SIZE = 8;

export default function OrdersPage({
  orders,
  shops,
  products,
  isAdmin,
  onEdit,
  onDelete,
  onWhatsApp,
  search,
  setSearch,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [shopFilter, setShopFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [whatsappFilter, setWhatsappFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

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
      const matchesWhatsApp =
        whatsappFilter === "all" ||
        (order.whatsappStatus || "Not sent") === whatsappFilter;
      const matchesDate =
        (!dateFrom || order.date >= dateFrom) &&
        (!dateTo || order.date <= dateTo);
      return (
        matchesSearch &&
        matchesStatus &&
        matchesShop &&
        matchesProduct &&
        matchesWhatsApp &&
        matchesDate
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleOrders = filteredOrders.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const firstResult = filteredOrders.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const lastResult = Math.min(currentPage * PAGE_SIZE, filteredOrders.length);
  const hasFilters =
    search ||
    statusFilter !== "all" ||
    shopFilter !== "all" ||
    productFilter !== "all" ||
    whatsappFilter !== "all" ||
    dateFrom ||
    dateTo;

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setShopFilter("all");
    setProductFilter("all");
    setWhatsappFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  return (
    <>
      <SectionHeading
        eyebrow="Daily order management"
        title="Orders"
        description={isAdmin
          ? "Create, track, and manage shop orders in one place."
          : "Review, edit, and track shop orders in one place."}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard title="Total orders" value={orders.length} note="Across all dates" icon={ClipboardList} />
        <StatCard
          title="Awaiting fulfillment"
          value={orders.filter((order) => order.status === "Pending" || order.status === "Confirmed").length}
          note="Pending and confirmed orders"
          icon={Truck}
          tone="amber"
        />
        <StatCard
          title="WhatsApp delivered"
          value={orders.filter((order) => order.whatsappStatus === "Delivered" || order.whatsappStatus === "Read").length}
          note="Message status in this workspace"
          icon={MessageCircle}
          tone="blue"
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
                  setPage(1);
                }}
                placeholder="Search order, shop, product..."
                aria-label="Search orders"
                className="filter-control-input"
              />
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by order status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="filter-control-input">
                <option value="all">All statuses</option>
                <option>Pending</option>
                <option>Confirmed</option>
                <option>Fulfilled</option>
                <option>Cancelled</option>
              </select>
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by shop" value={shopFilter} onChange={(event) => { setShopFilter(event.target.value); setPage(1); }} className="filter-control-input">
                <option value="all">All shops</option>
                {shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
              </select>
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by product" value={productFilter} onChange={(event) => { setProductFilter(event.target.value); setPage(1); }} className="filter-control-input">
                <option value="all">All products</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            <label className="filter-control h-12">
              <select aria-label="Filter by WhatsApp status" value={whatsappFilter} onChange={(event) => { setWhatsappFilter(event.target.value); setPage(1); }} className="filter-control-input">
                <option value="all">All WhatsApp statuses</option>
                <option>Not sent</option>
                <option>Opened</option>
                <option>Delivered</option>
                <option>Read</option>
              </select>
            </label>
            <label className="filter-field filter-date-control">
              <input aria-label="From date" type="date" value={dateFrom} max={dateTo || undefined} className={dateFrom ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} />
              {!dateFrom && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
            </label>
            <label className="filter-field filter-date-control">
              <input aria-label="To date" type="date" value={dateTo} min={dateFrom || undefined} className={dateTo ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} />
              {!dateTo && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
            </label>
          </div>
        </div>
        <OrderTable
          orders={visibleOrders}
          shops={shops}
          onEdit={onEdit}
          onDelete={onDelete}
          onWhatsApp={onWhatsApp}
          isAdmin={isAdmin}
          canEdit
        />
        <div className="flex flex-col gap-2 border-t border-[#edf0ec] px-4 py-3 text-[11px] text-[#929a93] sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <span>Showing {firstResult}–{lastResult} of {filteredOrders.length} matching orders</span>
          <span className="flex items-center justify-end gap-1">
            <button
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-md p-1.5 hover:bg-[#f4f6f3] disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="px-2 font-semibold text-[#465248]">Page {currentPage} of {pageCount}</span>
            <button
              aria-label="Next page"
              disabled={currentPage === pageCount}
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              className="rounded-md p-1.5 hover:bg-[#f4f6f3] disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </span>
        </div>
      </Panel>
    </>
  );
}
