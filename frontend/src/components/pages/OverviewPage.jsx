import { useState } from "react";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  Plus,
  Package,
  Store,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  dateOffset,
  getOrderTotals,
} from "@/lib/demo-data";
import {
  OrderTable,
  Panel,
  PRODUCT_COLORS,
  SectionHeading,
  StatCard,
} from "@/components/oms/shared";

const DAY_COLORS = ["#f4b942", "#f28c28", "#e85d24", "#d9485f", "#7856d8", "#18a999", "#e9a323"];

export default function OverviewPage({
  shops,
  products,
  orders,
  isAdmin,
  onNavigate,
  onNewOrder,
  onEdit,
  onDelete,
}) {
  const today = dateOffset(0);
  const [dateFrom, setDateFrom] = useState(dateOffset(-6));
  const [dateTo, setDateTo] = useState(today);
  const rangeIsValid = !dateFrom || !dateTo || dateFrom <= dateTo;
  const selectedOrders = rangeIsValid
    ? orders.filter(
        (order) =>
          order.status !== "Cancelled" &&
          (!dateFrom || order.date >= dateFrom) &&
          (!dateTo || order.date <= dateTo),
      )
    : [];
  const selectedWeight = selectedOrders.reduce(
    (sum, order) => sum + getOrderTotals(order).weight,
    0,
  );

  const rangeStart = dateFrom || orders.reduce(
    (earliest, order) => order.date < earliest ? order.date : earliest,
    today,
  );
  const rangeEnd = dateTo || today;
  const startDate = new Date(`${rangeStart}T00:00:00`);
  const endDate = new Date(`${rangeEnd}T00:00:00`);
  const rangeDays = Math.round((endDate - startDate) / 86400000) + 1;
  const chartData = [];

  if (rangeIsValid && rangeDays > 0) {
    if (rangeDays <= 31) {
      for (let index = 0; index < rangeDays; index += 1) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + index);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        const dayOrders = selectedOrders.filter((order) => order.date === key);
        chartData.push({
          period: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date),
          weight: dayOrders.reduce((sum, order) => sum + getOrderTotals(order).weight, 0),
        });
      }
    } else {
      const monthDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
      while (monthDate <= endDate) {
        const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
        const monthOrders = selectedOrders.filter((order) => order.date.startsWith(key));
        chartData.push({
          period: new Intl.DateTimeFormat("en", { month: "short", year: "2-digit" }).format(monthDate),
          weight: monthOrders.reduce((sum, order) => sum + getOrderTotals(order).weight, 0),
        });
        monthDate.setMonth(monthDate.getMonth() + 1);
      }
    }
  }

  const productQuantities = products
    .map((product, index) => ({
      name: product.name,
      packs: selectedOrders.reduce(
        (sum, order) =>
          sum +
          order.items
            .filter((item) => item.productId === product.id)
            .reduce((itemSum, item) => itemSum + Number(item.quantity), 0),
        0,
      ),
      fill: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
    }))
    .sort((a, b) => b.packs - a.packs);

  const topShops = shops
    .map((shop) => ({
      ...shop,
      orderCount: selectedOrders.filter((order) => order.shopId === shop.id).length,
      weight: selectedOrders
        .filter((order) => order.shopId === shop.id)
        .reduce((sum, order) => sum + getOrderTotals(order).weight, 0),
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4);

  return (
    <>
      <SectionHeading
        eyebrow={`${new Intl.DateTimeFormat("en", { weekday: "long" }).format(new Date())}, your operations at a glance`}
        title="Good morning, Aarav"
        description="Here’s what’s happening across your flour mill today."
        action={
          <button className="button-primary" onClick={onNewOrder}>
            <Plus size={15} />
            Create order
          </button>
        }
      />
      <Panel className="mt-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="filter-field filter-date-control">
            <input aria-label="From date" type="date" value={dateFrom} max={dateTo || undefined} className={dateFrom ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => setDateFrom(event.target.value)} />
            {!dateFrom && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
          </label>
          <label className="filter-field filter-date-control">
            <input aria-label="To date" type="date" value={dateTo} min={dateFrom || undefined} className={dateTo ? "" : "filter-date-empty"} onClick={(event) => event.currentTarget.showPicker?.()} onChange={(event) => setDateTo(event.target.value)} />
            {!dateTo && <span aria-hidden="true" className="filter-date-placeholder">DD-MM-YYYY</span>}
          </label>
        </div>
        {!rangeIsValid && <p className="mt-2 text-xs text-[#a65353]">Start date must be on or before the end date.</p>}
      </Panel>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total shops"
          value={shops.filter((shop) => shop.active).length}
          note={`${shops.length} shops in your directory`}
          icon={Store}
          trend="+2 this month"
        />
        <StatCard
          title="Active products"
          value={products.filter((product) => product.active).length}
          note={`${products.reduce((sum, product) => sum + product.variants.length, 0)} packaging options`}
          icon={Boxes}
          tone="amber"
        />
        <StatCard
          title="Orders in range"
          value={selectedOrders.length}
          note="Within the selected dates"
          icon={ClipboardList}
          tone="blue"
          trend={`${selectedWeight.toFixed(0)} kg`}
        />
        <StatCard
          title="Quantity in range"
          value={`${selectedWeight.toFixed(1)} kg`}
          note="Total weight in selected dates"
          icon={Package}
          tone="purple"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel className="p-4 sm:p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-[#303b32]">Order quantity</h2>
              <p className="mt-1 text-[10px] text-[#929a93]">Total weight in the selected date range</p>
            </div>
            <span className="rounded-lg border border-[#f0dfc7] bg-[#fff9ef] px-2.5 py-1.5 text-[10px] font-semibold text-[#876341]">
              {chartData.length > 0 ? `${chartData[0].period} – ${chartData[chartData.length - 1].period}` : "No date range"}
            </span>
          </div>
          <div className="mt-4 h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 2, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#eef1ed" strokeDasharray="3 3" />
                <XAxis dataKey="period" tickLine={false} axisLine={false} tick={{ fill: "#8d7863", fontSize: 13 }} dy={8} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#8d7863", fontSize: 13 }} tickFormatter={(value) => `${value}kg`} />
                <Tooltip
                  cursor={{ fill: "#f6f8f5" }}
                  formatter={(value) => [`${Number(value).toFixed(1)} kg`, "Quantity"]}
                  contentStyle={{ borderRadius: 12, border: "1px solid #f0dfc7", fontSize: 13 }}
                />
                <Bar dataKey="weight" radius={[5, 5, 0, 0]} maxBarSize={34}>
                  {chartData.map((entry, index) => (
                    <Cell key={entry.period} fill={DAY_COLORS[index % DAY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="p-4 sm:p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-[#303b32]">Product movement</h2>
              <p className="mt-1 text-[10px] text-[#929a93]">Units ordered in selected dates</p>
            </div>
            <button onClick={() => onNavigate("products")} className="text-[10px] font-semibold text-[#3d7956] hover:underline">
              View catalog
            </button>
          </div>
          <div className="mt-3 h-[198px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productQuantities} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="#eef1ed" />
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={68} tickLine={false} axisLine={false} tick={{ fill: "#796957", fontSize: 13 }} />
                <Tooltip cursor={{ fill: "#fff8ec" }} formatter={(value) => [`${value} packs`, "Ordered"]} contentStyle={{ borderRadius: 12, border: "1px solid #f0dfc7", fontSize: 13 }} />
                <Bar dataKey="packs" radius={[0, 5, 5, 0]} maxBarSize={19}>
                  {productQuantities.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel>
          <div className="flex items-center justify-between px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-[13px] font-bold text-[#303b32]">Recent orders</h2>
              <p className="mt-1 text-[10px] text-[#929a93]">Latest shop orders and their status</p>
            </div>
            <button onClick={() => onNavigate("orders")} className="flex items-center gap-1 text-[10px] font-semibold text-[#3d7956] hover:underline">
              All orders <ArrowRight size={12} />
            </button>
          </div>
          <OrderTable
            orders={[...selectedOrders].sort((a, b) => b.date.localeCompare(a.date))}
            shops={shops}
            onEdit={onEdit}
            onDelete={onDelete}
            canEdit
            compact
          />
        </Panel>

        <Panel className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[13px] font-bold text-[#303b32]">Top ordering shops</h2>
              <p className="mt-1 text-[10px] text-[#929a93]">By quantity in selected dates</p>
            </div>
            <Users size={16} className="text-[#929a93]" />
          </div>
          <div className="mt-4 space-y-3.5">
            {topShops.map((shop, index) => (
              <div key={shop.id} className="flex items-center gap-2.5">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-[10px] text-[10px] font-bold ${index === 0 ? "bg-[#edf5ef] text-[#34734e]" : "bg-[#f3f4f2] text-[#798279]"}`}>
                  {shop.name.split(" ").slice(0, 2).map((word) => word[0]).join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-[#3d473e]">{shop.name}</p>
                  <p className="mt-0.5 text-[9px] text-[#9aa19a]">{shop.orderCount} orders</p>
                </div>
                <p className="text-[11px] font-semibold text-[#39443b]">{shop.weight.toFixed(1)} kg</p>
              </div>
            ))}
            {topShops.length === 0 && <p className="py-8 text-center text-xs text-[#929a93]">No shop orders this month.</p>}
          </div>
          <div className="mt-4 border-t border-[#edf0ec] pt-3">
            <button onClick={() => onNavigate("shops")} className="flex w-full items-center justify-center gap-1 text-[10px] font-semibold text-[#3d7956] hover:underline">
              {isAdmin ? "Manage shops" : "View shops"} <ArrowRight size={12} />
            </button>
          </div>
        </Panel>
      </div>
    </>
  );
}
