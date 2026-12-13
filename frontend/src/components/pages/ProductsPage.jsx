import { Fragment, useState } from "react";
import { Boxes, CircleHelp, PackagePlus, ShoppingBag } from "lucide-react";
import { getOrderTotals } from "@/lib/demo-data";
import {
  Panel,
  PRODUCT_COLORS,
  SectionHeading,
  StatCard,
  StatusPill,
} from "@/components/oms/shared";

function MasterBagCapacityCell({ product }) {
  return <span className="text-[11px] font-semibold text-[#39443b]">{(Number(product.masterBagWeightGrams) || 30_000) / 1000} kg</span>;
}

export default function ProductsPage({ products, orders, isAdmin, onAdd, onToggle }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const query = search.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      (product.category || "").toLowerCase().includes(query) ||
      (product.variety || "").toLowerCase().includes(query) ||
      (product.company || "").toLowerCase().includes(query) ||
      product.variants.some((variant) => variant.label.toLowerCase().includes(query));
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" ? product.active : !product.active);
    return matchesSearch && matchesStatus;
  });
  const productGroups = filteredProducts.reduce((groups, product) => {
    const category = product.category?.trim() || product.name.split(" · ")[0] || "Other";
    const group = groups.find((entry) => entry.category.toLowerCase() === category.toLowerCase());
    if (group) group.products.push(product);
    else groups.push({ category, products: [product] });
    return groups;
  }, []);

  return (
    <>
      <SectionHeading
        eyebrow="Catalog management"
        title="Products"
        description={isAdmin
          ? "Manage product packaging options and availability."
          : "Review product packaging options and availability."}
        action={isAdmin && <button className="button-primary" onClick={onAdd}>+ Add product</button>}
      />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <StatCard title="Products" value={products.length} note="In your catalog" icon={Boxes} />
        <StatCard
          title="Active packaging"
          value={products.reduce((sum, product) => sum + product.variants.filter((variant) => variant.active !== false).length, 0)}
          note="Available for order entry"
          icon={PackagePlus}
          tone="amber"
        />
        <StatCard
          title="Units ordered"
          value={orders.reduce((sum, order) => sum + getOrderTotals(order).quantity, 0)}
          note="From saved orders"
          icon={ShoppingBag}
          tone="blue"
        />
      </div>
      <Panel className="mt-4 overflow-hidden">
        <div className="flex flex-col gap-3 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-[13px] font-bold text-[#303b32]">Product catalog</h2>
            <p className="mt-1 text-[11px] text-[#929a93]">{filteredProducts.length} of {products.length} products · Packaging and order activity</p>
          </div>
          <div className="grid min-w-0 gap-2 lg:grid-cols-[minmax(18rem,1fr)_14rem_auto]">
            <label className="filter-control h-12 w-full min-w-0">
              <input
                aria-label="Search products"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products or packaging..."
                className="filter-control-input"
              />
            </label>
            <label className="filter-control h-12 w-full min-w-0">
              <select aria-label="Filter products by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="filter-control-input">
                <option value="all">All product statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            {(search || statusFilter !== "all") && (
              <button onClick={() => { setSearch(""); setStatusFilter("all"); }} className="button-secondary h-12 px-4 text-xs">
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="max-h-[640px] overflow-auto overscroll-contain">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-y border-[#edf0ec] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#969e96]">
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Packaging options</th>
                <th className="px-4 py-3">Master bag max</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Status</th>
                {isAdmin && <th className="px-4 py-3">Action</th>}
              </tr>
            </thead>
            <tbody>
              {productGroups.map((group) => (
                <Fragment key={group.category}>
                  <tr className="border-b border-[#f0e5d6] bg-[#fff9ef]">
                    <th colSpan={isAdmin ? 6 : 5} className="px-5 py-2 text-left">
                      <span className="text-[11px] font-bold text-[#a64b16]">{group.category}</span>
                      <span className="ml-2 text-[9px] font-normal text-[#929a93]">Main category · {group.products.length} {group.products.length === 1 ? "product" : "products"}</span>
                    </th>
                  </tr>
                  {group.products.map((product, index) => {
                const categoryPrefix = `${product.category || group.category} · `;
                const productDetails = [product.variety, product.company].filter((value) =>
                  value?.trim() &&
                  value.trim().toLowerCase() !== group.category.toLowerCase() &&
                  !["local / unbranded", "unbranded"].includes(value.trim().toLowerCase()),
                ).join(" · ");
                const detailName = productDetails || (product.name.toLowerCase().startsWith(categoryPrefix.toLowerCase()) ? product.name.slice(categoryPrefix.length) : product.name);
                const quantity = orders.reduce(
                  (sum, order) =>
                    sum +
                    order.items
                      .filter((item) => item.productId === product.id)
                      .reduce((itemSum, item) => itemSum + Number(item.quantity), 0),
                  0,
                );
                return (
                  <tr key={product.id} className="border-b border-[#f0f2ef] last:border-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex size-9 items-center justify-center rounded-[11px] text-[11px] font-bold text-white"
                          style={{ backgroundColor: PRODUCT_COLORS[index % PRODUCT_COLORS.length] }}
                        >
                          {(product.variety || group.category).slice(0, 1)}
                        </span>
                        <div>
                          <p className="text-[11px] font-semibold text-[#39443b]">{detailName}</p>
                          <p className="mt-1 text-[9px] text-[#98a098]">Product · {product.variants.length} options</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex max-w-[220px] flex-wrap gap-1">
                        {product.variants.map((variant) => (
                          <span key={variant.id} className="rounded-md bg-[#f4f6f3] px-2 py-1 text-[9px] font-medium text-[#667067]">
                            {variant.label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <MasterBagCapacityCell product={product} />
                    </td>
                    <td className="px-4 py-4 text-[11px] text-[#657067]">{quantity} units</td>
                    <td className="px-4 py-4"><StatusPill status={product.active ? "Active" : "Inactive"} /></td>
                    {isAdmin && (
                      <td className="px-4 py-4">
                        <button onClick={() => onToggle(product.id)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-[#657067] hover:bg-[#f1f3f1]">
                          {product.active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    )}
                  </tr>
                );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
          {filteredProducts.length === 0 && (
            <p className="py-10 text-center text-xs text-[#929a93]">No products match these filters.</p>
          )}
        </div>
      </Panel>
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#e7eee6] bg-[#f4f8f3] px-4 py-3 text-[10px] leading-5 text-[#758076]">
        <CircleHelp size={14} className="mt-0.5 shrink-0 text-[#4c8059]" />
        Set a product&apos;s maximum master bag weight here. New orders use it to calculate package counts; saved orders keep their original quantities.
      </div>
    </>
  );
}
