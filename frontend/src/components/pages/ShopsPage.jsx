import { useState } from "react";
import { ArrowRight, ShoppingBag, Store, Users } from "lucide-react";
import { dateOffset, getOrderTotals } from "@/lib/demo-data";
import {
  Panel,
  SectionHeading,
  StatCard,
  StatusPill,
} from "@/components/oms/shared";

export default function ShopsPage({ shops, orders, isAdmin, onAdd, onToggle, onNavigate }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const query = search.trim().toLowerCase();
  const filteredShops = shops.filter((shop) => {
    const matchesSearch =
      !query ||
      [shop.name, shop.owner, shop.phone, shop.whatsapp, shop.address]
        .some((value) => value?.toLowerCase().includes(query));
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" ? shop.active : !shop.active);
    return matchesSearch && matchesStatus;
  });

  return (
    <>
      <SectionHeading
        eyebrow="Customer directory"
        title="Shops"
        description="Keep shop details organized and review their order activity."
        action={isAdmin && <button className="button-primary" onClick={onAdd}>+ Add shop</button>}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard title="All shops" value={shops.length} note="Registered in your directory" icon={Store} />
        <StatCard title="Active shops" value={shops.filter((shop) => shop.active).length} note="Can place new orders" icon={Users} tone="blue" />
        <StatCard
          title="Orders this month"
          value={orders.filter((order) => order.date.startsWith(dateOffset(0).slice(0, 7))).length}
          note="Across all shop accounts"
          icon={ShoppingBag}
          tone="amber"
        />
      </div>
      <Panel className="mt-4 p-4">
        <div className="grid min-w-0 gap-2 lg:grid-cols-[minmax(18rem,1fr)_14rem_auto]">
          <label className="filter-control h-12 w-full min-w-0">
            <input
              aria-label="Search shops"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search shops, owners, phone, address..."
              className="filter-control-input"
            />
          </label>
          <label className="filter-control h-12 w-full min-w-0">
            <select aria-label="Filter shops by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="filter-control-input">
              <option value="all">All shop statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          {(search || statusFilter !== "all") && (
            <button onClick={() => { setSearch(""); setStatusFilter("all"); }} className="button-secondary h-12 px-4 text-xs">
              Clear filters
            </button>
          )}
        </div>
        <p className="mt-3 text-[11px] text-[#929a93]">{filteredShops.length} of {shops.length} shops</p>
      </Panel>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filteredShops.map((shop, index) => {
          const shopOrders = orders.filter((order) => order.shopId === shop.id);
          const shopWeight = shopOrders.reduce((sum, order) => sum + getOrderTotals(order).weight, 0);
          const initials = shop.name.split(" ").slice(0, 2).map((word) => word[0]).join("");
          const colors = [
            "bg-[#fff0d3] text-[#ad4d16]",
            "bg-[#fff4df] text-[#b65b18]",
            "bg-[#fce6c5] text-[#a94816]",
            "bg-[#f7ead5] text-[#82542b]",
          ];
          return (
            <Panel key={shop.id} className="p-4">
              <div className="flex items-start justify-between">
                <span className={`flex size-10 items-center justify-center rounded-[12px] text-xs font-bold ${colors[index % colors.length]}`}>
                  {initials}
                </span>
                <div className="flex items-center gap-2">
                  <StatusPill status={shop.active ? "Active" : "Inactive"} />
                  {isAdmin && (
                    <button
                      onClick={() => onToggle(shop.id)}
                      className="rounded-lg px-2 py-1 text-[10px] font-semibold text-[#778178] hover:bg-[#f2f4f1]"
                      title={shop.active ? "Deactivate shop" : "Activate shop"}
                    >
                      {shop.active ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </div>
              </div>
              <h2 className="mt-3 truncate text-[13px] font-bold text-[#354037]">{shop.name}</h2>
              <p className="mt-1 text-[10px] text-[#8b948b]">Owner · {shop.owner}</p>
              <div className="mt-3 space-y-2 border-t border-[#edf0ec] pt-3 text-[10px] text-[#788178]">
                <p className="flex items-center gap-2"><Users size={13} className="text-[#9ba29a]" />{shop.phone}</p>
                <p className="flex items-start gap-2"><Store size={13} className="mt-0.5 shrink-0 text-[#9ba29a]" /><span className="line-clamp-1">{shop.address}</span></p>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-[10px] bg-[#f7f8f6] px-3 py-2">
                <span className="text-[10px] text-[#838c83]">{shopOrders.length} total orders</span>
                <span className="text-[10px] font-semibold text-[#465248]">{shopWeight.toFixed(1)} kg ordered</span>
              </div>
              <button onClick={() => onNavigate("orders")} className="mt-3 flex items-center gap-1 text-[10px] font-semibold text-[#397955] hover:underline">
                View orders <ArrowRight size={12} />
              </button>
            </Panel>
          );
        })}
      </div>
      {filteredShops.length === 0 && (
        <Panel className="mt-4 px-4 py-12 text-center">
          <p className="text-sm font-semibold text-[#566158]">No shops match these filters</p>
          <p className="mt-1 text-xs text-[#929a93]">Try a different search or status.</p>
        </Panel>
      )}
    </>
  );
}
