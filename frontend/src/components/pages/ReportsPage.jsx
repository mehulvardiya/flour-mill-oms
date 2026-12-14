import { useId, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Boxes, ClipboardList, Download, FileSpreadsheet, Package, Scale } from "lucide-react";
import { dateOffset, formatDate } from "@/lib/demo-data";
import {
  getShop,
  Panel,
  PRODUCT_COLORS,
  SectionHeading,
  StatCard,
} from "@/components/oms/shared";

const DAILY_COLORS = ["#f4b942", "#f28c28", "#e85d24", "#d9485f", "#7856d8", "#18a999", "#e9a323"];

function SearchableReportFilter({ value, groups, onChange, placeholder, label }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const listId = useId();
  const selectedOption = groups.flatMap((group) => group.options).find((option) => option.value === value);
  const visibleGroups = groups
    .map((group) => ({
      ...group,
        options: group.options.filter((option) =>
          option.label.toLowerCase().includes(search.trim().toLowerCase()) ||
          (group.searchGroup !== false && group.label.toLowerCase().includes(search.trim().toLowerCase())),
        ),
    }))
    .filter((group) => group.options.length > 0);

  return (
    <div className="relative">
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listId}
        autoComplete="off"
        value={isOpen ? search : selectedOption?.label || ""}
        placeholder={placeholder}
        onFocus={() => { setSearch(""); setIsOpen(true); }}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 120)}
        onChange={(event) => { setSearch(event.target.value); setIsOpen(true); onChange(""); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") { setIsOpen(false); setSearch(""); }
          if (event.key === "Enter" && visibleGroups[0]?.options[0]) {
            event.preventDefault();
            onChange(visibleGroups[0].options[0].value);
            setSearch("");
            setIsOpen(false);
          }
        }}
      />
      {isOpen && (
        <div id={listId} role="listbox" className="absolute left-0 right-0 top-[calc(100%+5px)] z-40 max-h-64 overflow-y-auto rounded-xl border border-[#eadbc5] bg-white p-1.5 shadow-[0_14px_32px_rgba(45,39,28,0.18)]">
          {visibleGroups.length ? visibleGroups.map((group) => (
            <div key={group.label}>
              <p className="sticky top-0 z-[1] bg-[#fff9ef] px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#a6531c]">{group.label}</p>
              {group.options.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => { onChange(option.value); setSearch(""); setIsOpen(false); }}
                  className={`block w-full rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-[#fff3df] ${option.value === value ? "bg-[#fff3df] font-semibold text-[#9d4b16]" : "text-[#39443b]"}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )) : <p className="px-3 py-4 text-center text-xs text-[#929a93]">No matches found.</p>}
        </div>
      )}
    </div>
  );
}

function sumItems(items) {
  return items.reduce(
    (total, item) => ({
      quantity: total.quantity + Number(item.quantity),
      weight: total.weight + Number(item.weight) * Number(item.quantity),
    }),
    { quantity: 0, weight: 0 },
  );
}

export default function ReportsPage({ orders, shops, products, isAdmin }) {
  const [month, setMonth] = useState(dateOffset(0).slice(0, 7));
  const [shopFilter, setShopFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [search, setSearch] = useState("");
  const shopFilterGroups = [{
    label: "Shops",
    searchGroup: false,
    options: [
      { value: "all", label: "All shops" },
      ...shops.map((shop) => ({ value: shop.id, label: shop.name })),
    ],
  }];
  const productGroups = products.reduce((groups, product) => {
    const category = product.category?.trim() || product.name.split(" · ")[0] || "Other";
    let group = groups.find((entry) => entry.label.toLowerCase() === category.toLowerCase());
    if (!group) {
      group = { label: category, options: [] };
      groups.push(group);
    }
    const prefix = `${category} · `;
    const optionName = product.name.toLowerCase().startsWith(prefix.toLowerCase())
      ? product.name.slice(prefix.length)
      : product.name;
    group.options.push({ value: product.id, label: optionName });
    return groups;
  }, [{ label: "Filter", options: [{ value: "all", label: "All products" }] }]);

  const reportOrders = orders.filter((order) => {
    if (!order.date.startsWith(month)) return false;
    if (shopFilter !== "all" && order.shopId !== shopFilter) return false;
    if (productFilter !== "all" && !order.items.some((item) => item.productId === productFilter)) return false;
    const query = search.trim().toLowerCase();
    const shopName = getShop(shops, order.shopId)?.name || "";
    return (
      !query ||
      order.id.toLowerCase().includes(query) ||
      shopName.toLowerCase().includes(query) ||
      order.items.some((item) => item.productName.toLowerCase().includes(query))
    );
  });
  const hasAdditionalFilters =
    search || shopFilter !== "all" || productFilter !== "all";

  function resetFilters() {
    setShopFilter("all");
    setProductFilter("all");
    setSearch("");
  }

  const totals = reportOrders.reduce((sum, order) => {
    const items = order.items.filter(
      (item) => productFilter === "all" || item.productId === productFilter,
    );
    const orderTotals = sumItems(items);
    return {
      orders: sum.orders + 1,
      weight: sum.weight + orderTotals.weight,
      quantity: sum.quantity + orderTotals.quantity,
    };
  }, { orders: 0, weight: 0, quantity: 0 });

  const productRows = products
    .map((product, index) => {
      const items = productFilter !== "all" && product.id !== productFilter
        ? []
        : reportOrders.flatMap((order) =>
            order.items.filter((item) => item.productId === product.id),
          );
      return {
        name: product.name,
        ...sumItems(items),
        color: PRODUCT_COLORS[index % PRODUCT_COLORS.length],
      };
    })
    .filter((product) => product.quantity > 0);

  function exportReport() {
    const rows = [
      ["Order ID", "Date", "Shop", "Products", "Quantity", "Weight (kg)"],
      ...reportOrders.map((order) => {
        const items = order.items.filter(
          (item) => productFilter === "all" || item.productId === productFilter,
        );
        const orderTotals = sumItems(items);
        return [
          order.id,
          order.date,
          getShop(shops, order.shopId)?.name || "Unknown",
          items.map((item) => `${item.productName} ${item.variantLabel} x ${item.quantity}`).join("; "),
          orderTotals.quantity,
          orderTotals.weight.toFixed(2),
        ];
      }),
      [],
      ["Monthly totals", "", "", `${totals.orders} orders`, totals.quantity, totals.weight.toFixed(2)],
    ];
    const csv = rows
      .map((row) => row.map((field) => `"${String(field ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `purvik-gold-report-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const daysInMonth = (() => {
    const [year, selectedMonth] = month.split("-").map(Number);
    return new Date(year, selectedMonth, 0).getDate();
  })();
  const dailyData = Array.from({ length: daysInMonth }, (_, index) => {
    const day = `${month}-${String(index + 1).padStart(2, "0")}`;
    const dayOrders = reportOrders.filter((order) => order.date === day);
    const dayItems = dayOrders.flatMap((order) =>
      order.items.filter(
        (item) => productFilter === "all" || item.productId === productFilter,
      ),
    );
    return {
      day: dayOrders.length ? `${index + 1}` : "",
      weight: sumItems(dayItems).weight,
      fill: dayOrders.length ? DAILY_COLORS[index % DAILY_COLORS.length] : "#f5e8d2",
    };
  });

  return (
    <>
      <SectionHeading
        eyebrow="Order and quantity reports"
        title="Reports"
        description="Review order totals by month, shop, and product."
        action={isAdmin && <button className="button-secondary" onClick={exportReport}><Download size={14} />Export CSV</button>}
      />
      <Panel className="mt-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="filter-field">
            <span>Month</span>
            <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
          </label>
          <div className="filter-field">
            <span>Shop</span>
            <SearchableReportFilter value={shopFilter} groups={shopFilterGroups} onChange={setShopFilter} placeholder="Search shops..." label="Search report shops" />
          </div>
          <div className="filter-field">
            <span>Product</span>
            <SearchableReportFilter value={productFilter} groups={productGroups} onChange={setProductFilter} placeholder="Search products..." label="Search report products" />
          </div>
        </div>
        <div className="mt-3 grid min-w-0 gap-2 lg:grid-cols-[minmax(18rem,1fr)_auto]">
          <label className="filter-control h-12 w-full min-w-0">
            <input
              aria-label="Search report orders"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order ID, shop, or product..."
              className="filter-control-input"
            />
          </label>
          {hasAdditionalFilters && (
            <button onClick={resetFilters} className="button-secondary h-12 px-4 text-xs">
              Clear filters
            </button>
          )}
        </div>
      </Panel>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Orders" value={totals.orders} note="In selected period" icon={ClipboardList} />
        <StatCard title="Total weight" value={`${totals.weight.toFixed(1)} kg`} note="In the selected period" icon={Scale} tone="amber" />
        <StatCard title="Packs and bags" value={totals.quantity} note="Total ordered units" icon={Package} tone="purple" />
        <StatCard title="Products sold" value={productRows.length} note="Different product types" icon={Boxes} tone="blue" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel className="p-4 sm:p-5">
          <h2 className="text-[13px] font-bold text-[#303b32]">Daily quantity</h2>
          <p className="mt-1 text-[10px] text-[#929a93]">Order weight by date</p>
          <div className="mt-3 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#eef1ed" strokeDasharray="3 3" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#8d7863", fontSize: 13 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#8d7863", fontSize: 13 }} tickFormatter={(value) => `${value}kg`} />
                <Tooltip formatter={(value) => [`${Number(value).toFixed(1)} kg`, "Weight"]} contentStyle={{ borderRadius: 12, border: "1px solid #f0dfc7", fontSize: 13 }} />
                <Bar dataKey="weight" radius={[3, 3, 0, 0]} maxBarSize={18}>
                  {dailyData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel className="p-4 sm:p-5">
          <h2 className="text-[13px] font-bold text-[#303b32]">Product-wise quantity</h2>
          <p className="mt-1 text-[10px] text-[#929a93]">Breakdown for selected filters</p>
          {productRows.length > 0 ? (
            <div className="mt-2 flex flex-col items-center gap-2 min-[420px]:flex-row min-[420px]:gap-1">
              <div className="h-[190px] w-full min-[420px]:w-[48%]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={productRows} dataKey="weight" nameKey="name" innerRadius={45} outerRadius={72} paddingAngle={3}>
                      {productRows.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(value) => `${Number(value).toFixed(1)} kg`} contentStyle={{ borderRadius: 12, border: "1px solid #f0dfc7", fontSize: 13 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-3">
                {productRows.map((product) => (
                  <div key={product.name} className="flex items-start gap-2">
                    <span className="mt-1 size-2 rounded-full" style={{ backgroundColor: product.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold text-[#4b564d]">{product.name}</p>
                      <p className="mt-0.5 text-[9px] text-[#969e96]">{product.quantity} units · {product.weight.toFixed(1)} kg</p>
                    </div>
                    <p className="text-[10px] font-semibold text-[#465147]">{product.weight.toFixed(1)} kg</p>
                  </div>
                ))}
              </div>
            </div>
          ) : <div className="flex h-[190px] items-center justify-center text-xs text-[#929a93]">No orders for this selection.</div>}
        </Panel>
      </div>

      <Panel className="mt-4">
        <div className="flex items-center justify-between px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-[13px] font-bold text-[#303b32]">Orders in report</h2>
            <p className="mt-1 text-[10px] text-[#929a93]">{reportOrders.length} matching orders</p>
          </div>
          {isAdmin && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f3f6f2] px-2.5 py-1.5 text-[10px] text-[#6d786e]">
              <FileSpreadsheet size={13} />CSV ready
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-y border-[#edf0ec] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#969e96]">
                <th className="px-5 py-3">Date</th>
                <th className="px-4 py-3">Shop</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total weight</th>
              </tr>
            </thead>
            <tbody>
              {reportOrders.map((order) => {
                const items = order.items.filter(
                  (item) => productFilter === "all" || item.productId === productFilter,
                );
                const orderTotals = sumItems(items);
                return (
                  <tr key={order.id} className="border-b border-[#f0f2ef] last:border-0">
                    <td className="px-5 py-3.5">
                      <p className="text-[11px] font-semibold text-[#465147]">{formatDate(order.date)}</p>
                      <p className="mt-0.5 text-[9px] text-[#929a93]">{order.id}</p>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-[#566158]">{getShop(shops, order.shopId)?.name}</td>
                    <td className="px-4 py-3.5 text-[11px] text-[#566158]">{items.length}</td>
                    <td className="px-4 py-3.5 text-[11px] text-[#566158]">{orderTotals.weight.toFixed(1)} kg</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {reportOrders.length === 0 && <p className="py-10 text-center text-xs text-[#929a93]">No orders found for this report.</p>}
        </div>
      </Panel>
    </>
  );
}
