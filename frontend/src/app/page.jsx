"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  Boxes,
  Check,
  CheckCheck,
  CircleAlert,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  Users,
  Wheat,
  X,
} from "lucide-react";
import { dateOffset, formatRupees } from "@/lib/demo-data";
import {
  getDemoServerSnapshot,
  getDemoSnapshot,
  loadDatabaseData,
  subscribeToDemo,
  updateDemo,
} from "@/lib/demo-store";
import {
  mapOrder,
  mapProduct,
  mapShop,
  omsRequest,
  orderPayload,
} from "@/lib/oms-api";
import { normalizeIndianMobileNumber } from "@purvik-gold/shared/phone";
import { classNames } from "@/components/oms/shared";
import OverviewPage from "@/components/pages/OverviewPage";
import OrdersPage from "@/components/pages/OrdersPage";
import ShopsPage from "@/components/pages/ShopsPage";
import ProductsPage from "@/components/pages/ProductsPage";
import ReportsPage from "@/components/pages/ReportsPage";
import UsersPage from "@/components/pages/UsersPage";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ClipboardList, badge: true },
  { id: "shops", label: "Shops", icon: Store },
  { id: "products", label: "Products", icon: Boxes },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "users", label: "Users", icon: Users, adminOnly: true },
];

function isValidDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    value <= dateOffset(0)
  );
}

function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1 text-[11px] font-medium text-[#ad3e45]">{children}</p>;
}

function SearchableSelect({ value, groups, onChange, placeholder, ariaLabel, invalid = false, className = "" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const listId = useId();
  const selectedOption = groups.flatMap((group) => group.options).find((option) => option.value === value);
  const visibleGroups = groups
    .map((group) => ({
      ...group,
      options: group.options.filter((option) =>
        `${group.label} ${option.label}`.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    }))
    .filter((group) => group.options.length > 0);

  return (
    <div className={`relative min-w-0 ${className}`}>
      <input
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-invalid={invalid}
        value={isOpen ? search : selectedOption?.label || ""}
        placeholder={placeholder}
        autoComplete="off"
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
        className={`form-control min-w-0 w-full ${invalid ? "border-[#d56b6b] ring-2 ring-[#f8e1e1]" : ""}`}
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

function Sidebar({ activePage, onNavigate, mobileOpen, setMobileOpen, isAdmin }) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-[#17241c]/35 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={classNames(
          "app-sidebar fixed inset-y-0 left-0 z-40 flex w-[252px] flex-col border-r border-[#e5ebe4] bg-white px-5 py-5 transition-transform duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate("overview")}
            className="flex items-center gap-3 text-left"
          >
            <span className="brand-mark flex size-11 items-center justify-center rounded-[14px] text-white">
              <Wheat size={21} strokeWidth={1.8} />
            </span>
            <span>
              <span className="block text-[15px] font-bold tracking-[-0.03em] text-[#202923]">
                Purvik Gold
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-[#929a93]">
                ORDER MANAGEMENT
              </span>
            </span>
          </button>
          <button
            aria-label="Close navigation"
            className="ml-auto rounded-lg p-2 text-[#89928b] lg:hidden"
            onClick={(event) => {
              event.stopPropagation();
              setMobileOpen(false);
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-9">
          <nav className="space-y-1">
            {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map(({ id, label, icon: Icon, badge }) => (
              <button
                key={id}
                onClick={() => {
                  onNavigate(id);
                  setMobileOpen(false);
                }}
                aria-current={activePage === id ? "page" : undefined}
                className={classNames(
                  "flex w-full items-center gap-3 rounded-[10px] px-3 py-[10px] text-[13px] font-medium transition",
                  activePage === id
                    ? "bg-[#edf5ef] text-[#286747]"
                    : "text-[#657067] hover:bg-[#f7f8f6] hover:text-[#25332a]",
                )}
              >
                <Icon size={17} strokeWidth={1.9} />
                <span>{label}</span>
                {badge && (
                  <span className="ml-auto rounded-full bg-[#f0f3ef] px-2 py-0.5 text-[10px] font-semibold text-[#788178]">
                    Live
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

      </aside>
    </>
  );
}

function Topbar({
  activePage,
  role,
  isAuthenticated,
  adminMenuOpen,
  onLogin,
  onToggleAdminMenu,
  onLogout,
  onNewOrder,
  onMenu,
}) {
  const title = NAV_ITEMS.find((item) => item.id === activePage)?.label || "Overview";
  return (
    <header className="app-topbar sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-[#e5ebe4] bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-9">
      <button
        aria-label="Open navigation"
        onClick={onMenu}
        className="rounded-lg p-2 text-[#68736a] hover:bg-[#f4f6f3] lg:hidden"
      >
        <Menu size={19} />
      </button>
      <div className="hidden items-center gap-2 whitespace-nowrap text-[12px] text-[#939b93] md:flex">
        <span>Purvik Gold</span>
        <span>/</span>
        <span className="font-semibold text-[#38433a]">{title}</span>
      </div>
      <div className="ml-auto flex items-center gap-2.5">
        {isAuthenticated && (
          <button
            onClick={onNewOrder}
            className="app-order-button inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-[13px] font-semibold text-white transition"
          >
            <Plus size={15} strokeWidth={2.2} />
            <span className="hidden md:inline">New order</span>
            <span className="md:hidden">Order</span>
          </button>
        )}
        {isAuthenticated ? (
          <div className="relative shrink-0">
            <button
              aria-expanded={adminMenuOpen}
              aria-haspopup="menu"
              onClick={onToggleAdminMenu}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#f0dfc7] bg-[#fff8ec] px-3 text-[13px] font-bold text-[#9f4d18] transition hover:bg-[#fff1d7]"
            >
              <ShieldCheck size={16} />
              {role}
            </button>
            {adminMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+8px)] z-30 min-w-36 rounded-xl border border-[#f0dfc7] bg-white p-1.5 shadow-xl"
              >
                <button
                  role="menuitem"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#765b42] transition hover:bg-[#fff4df]"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <button onClick={onLogin} className="button-primary">
            <LogIn size={16} />
            Login
          </button>
        )}
      </div>
    </header>
  );
}

function LoginDialog({ onSignIn, onClose }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await onSignIn({ email, password });
    } catch (signInError) {
      setError(signInError.message || "Could not sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#34271c]/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        className="w-full max-w-[440px] rounded-t-[22px] border border-[#f0dfc7] bg-white p-5 shadow-2xl sm:rounded-[22px] sm:p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="premium-eyebrow text-[10px] font-bold uppercase tracking-[0.14em] text-[#ad4d16]">
              Purvik Gold
            </p>
            <h2 id="login-title" className="mt-2 text-xl font-bold text-[#38291c]">
              Sign in
            </h2>
            <p className="mt-1 text-sm text-[#796957]">Sign in to continue to your account.</p>
          </div>
          <button
            type="button"
            aria-label="Close sign in"
            onClick={onClose}
            className="rounded-lg p-2 text-[#8b6a49] hover:bg-[#fff5e5]"
          >
            <X size={18} />
          </button>
        </div>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="form-field">
            <span>Username</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-[#ad3e45]">{error}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="button-primary w-full disabled:opacity-60"
          >
            <LogIn size={16} />
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-xs leading-5 text-[#8b7864]">
          User and admin accounts can sign in here.
        </p>
      </section>
    </div>
  );
}

function formatWeightInput(value) {
  return Number(value).toFixed(3).replace(/\.?0+$/, "");
}

function packageQuantityForWeight(weightKg, packageWeightKg) {
  const totalGrams = Math.round(Number(weightKg) * 1000);
  const packageGrams = Math.round(Number(packageWeightKg) * 1000);
  if (!Number.isFinite(totalGrams) || packageGrams < 1 || totalGrams < packageGrams || totalGrams % packageGrams !== 0) {
    return null;
  }
  return totalGrams / packageGrams;
}

function roundKgItemUpToWholePackages(item, variant) {
  if (item.inputMode !== "kg") return item;
  const requestedGrams = Math.round(Number(item.inputValue) * 1000);
  const packageGrams = Math.round(Number(variant?.weight || 0) * 1000);
  if (!Number.isFinite(requestedGrams) || requestedGrams < 1 || packageGrams < 1) return item;
  const packageCount = Math.max(1, Math.ceil(requestedGrams / packageGrams));
  return { ...item, inputValue: formatWeightInput(packageCount * packageGrams / 1000) };
}

function pluralPackageUnit(unit, quantity) {
  const units = { Bag: ["bag", "bags"], Packet: ["packet", "packets"], Box: ["box", "boxes"] };
  const labels = units[unit] || [String(unit || "unit").toLowerCase(), `${String(unit || "unit").toLowerCase()}s`];
  return labels[quantity === 1 ? 0 : 1];
}

function masterBagCapacityGrams(masterBagWeightGrams) {
  const value = Number(masterBagWeightGrams);
  return Number.isSafeInteger(value) && value > 0 ? value : 30_000;
}

function describeMasterBags(totalGrams, capacityGrams) {
  if (!Number.isFinite(totalGrams) || totalGrams < 1 || capacityGrams < 1) return "";
  const fullBags = Math.floor(totalGrams / capacityGrams);
  const remainderGrams = totalGrams % capacityGrams;
  const parts = [];
  if (fullBags > 0) parts.push(`${fullBags} full bag${fullBags === 1 ? "" : "s"}`);
  if (remainderGrams === capacityGrams / 2) parts.push("half bag");
  else if (remainderGrams > 0) parts.push(`${formatWeightInput(remainderGrams / 1000)} kg partial bag`);
  return parts.join(" + ");
}

function orderItemWeightKg(item, variant) {
  const value = Number(item.inputValue);
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (item.inputMode === "bag") return value * masterBagCapacityGrams(variant?.masterBagWeightGrams) / 1000;
  return value;
}

function OrderDialog({ order, shops, products, initialDate, onClose, onSave }) {
  const [shopId, setShopId] = useState(order?.shopId || shops.find((shop) => shop.active)?.id || "");
  const [orderDate, setOrderDate] = useState(order?.date || initialDate || dateOffset(0));
  const [notes, setNotes] = useState(order?.notes || "");
  const [isSaving, setIsSaving] = useState(false);
  const [items, setItems] = useState(
    order?.items?.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
      pricePerKg: Number(item.pricePerKgPaise) > 0
        ? formatWeightInput(Number(item.pricePerKgPaise) / 100)
        : "",
      inputMode: "kg",
      inputValue: Number(item.weight) > 0
        ? formatWeightInput(Number(item.weight) * Number(item.quantity))
        : "",
    })) || [
      { variantId: "", quantity: 1, pricePerKg: "", inputMode: "bag", inputValue: "" },
    ],
  );
  const [errors, setErrors] = useState({});

  const availableProducts = order ? products : products.filter((product) => product.active);
  const variants = availableProducts.flatMap((product) =>
    product.variants
      .filter((variant) => order || variant.active !== false)
      .map((variant) => ({
        ...variant,
        productName: product.name,
        productCategory: product.category?.trim() || product.name.split(" · ")[0],
        productOptionName: product.name.toLowerCase().startsWith(`${product.category?.trim() || product.name.split(" · ")[0]} · `.toLowerCase())
          ? product.name.slice((product.category?.trim() || product.name.split(" · ")[0]).length + 3)
          : product.name,
        masterBagWeightGrams: product.masterBagWeightGrams,
      })),
  );
  const variantGroups = variants.reduce((groups, variant) => {
    const category = variant.productCategory || "Other";
    const group = groups.find((entry) => entry.category.toLowerCase() === category.toLowerCase());
    if (group) group.variants.push(variant);
    else groups.push({ category, variants: [variant] });
    return groups;
  }, []);
  const shopOptions = [{
    label: "Shops",
    options: shops
      .filter((shop) => shop.active || shop.id === shopId)
      .map((shop) => ({ value: shop.id, label: shop.name })),
  }];
  const productOptions = variantGroups.map((group) => ({
    label: group.category,
    options: group.variants.map((variant) => ({
      value: variant.id,
      label: `${variant.productOptionName} · ${variant.label}`,
    })),
  }));
  const billTotalPaise = items.reduce((sum, item) => {
    const variant = variants.find((entry) => entry.id === item.variantId);
    const normalizedItem = roundKgItemUpToWholePackages(item, variant);
    const itemWeightGrams = Math.round(orderItemWeightKg(normalizedItem, variant) * 1000);
    const pricePerKgPaise = Math.round(Number(item.pricePerKg) * 100);
    return sum + (itemWeightGrams > 0 && pricePerKgPaise > 0
      ? Math.round(itemWeightGrams * pricePerKgPaise / 1000)
      : 0);
  }, 0);

  function updateItem(index, field, value) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    );
    setErrors((current) => ({ ...current, items: "" }));
  }

  function roundKgInput(index) {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const variant = variants.find((entry) => entry.id === item.variantId);
      return roundKgItemUpToWholePackages(item, variant);
    }));
  }

  function updateVariant(index, variantId) {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      return {
        ...item,
        variantId,
        pricePerKg: "",
        inputMode: "bag",
        inputValue: "",
      };
    }));
    setErrors((current) => ({ ...current, items: "" }));
  }

  function setBagInput(index, bagCount) {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index
      ? { ...item, inputMode: "bag", inputValue: String(bagCount) }
      : item));
    setErrors((current) => ({ ...current, items: "" }));
  }

  function updateInputMode(index, inputMode) {
    setItems((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const variant = variants.find((entry) => entry.id === item.variantId);
      const weightKg = orderItemWeightKg(item, variant);
      let inputValue = "";
      if (inputMode === "kg") {
        inputValue = weightKg > 0 ? formatWeightInput(weightKg) : "";
      } else if (inputMode === "bag") {
        const bagQuantity = weightKg * 1000 / masterBagCapacityGrams(variant?.masterBagWeightGrams);
        inputValue = Number.isInteger(bagQuantity * 2) ? formatWeightInput(bagQuantity) : "";
      }
      return { ...item, inputMode, inputValue };
    }));
    setErrors((current) => ({ ...current, items: "" }));
  }

  async function submit(event) {
    event.preventDefault();
    const orderItems = items.map((item) => {
      const variant = variants.find((entry) => entry.id === item.variantId);
      return roundKgItemUpToWholePackages(item, variant);
    });
    setItems(orderItems);
    const nextErrors = {};
    const selectedShop = shops.find((shop) => shop.id === shopId);
    if (!selectedShop || (!selectedShop.active && selectedShop.id !== order?.shopId)) {
      nextErrors.shopId = "Choose an active shop.";
    }
    if (!isValidDate(orderDate)) {
      nextErrors.orderDate = "Order date cannot be after today.";
    }
    const itemErrors = [];
    if (orderItems.length === 0) {
      itemErrors.push("Add at least one product.");
    }
    orderItems.forEach((item, index) => {
      const variant = variants.find((entry) => entry.id === item.variantId);
      if (!variant) {
        itemErrors.push(`Choose a valid product and package for item ${index + 1}.`);
      } else {
        const value = Number(item.inputValue);
        const weightKg = orderItemWeightKg(item, variant);
        const packageCount = packageQuantityForWeight(weightKg, variant.weight);
        const pricePerKg = Number(item.pricePerKg);
        if (
          !Number.isFinite(pricePerKg) ||
          pricePerKg <= 0 ||
          pricePerKg > 10_000_000 ||
          Math.abs(pricePerKg * 100 - Math.round(pricePerKg * 100)) > 1e-7
        ) {
          itemErrors.push(`Enter a valid price per kg for item ${index + 1} (up to 2 decimal places).`);
        }
        if (item.inputMode === "kg" && packageCount === null) {
          itemErrors.push(`Weight for item ${index + 1} must make whole ${pluralPackageUnit(variant.unit, 2)}.`);
        } else if (item.inputMode === "bag" && (!Number.isInteger(value * 2) || value < 0.5 || packageCount === null)) {
          itemErrors.push(`Bag quantity for item ${index + 1} must be a full or half bag that fits whole ${pluralPackageUnit(variant.unit, 2)}.`);
        }
      }
    });
    if (itemErrors.length) {
      nextErrors.items = itemErrors.join(" ");
    }
    if (notes.trim().length > 500) {
      nextErrors.notes = "Notes must be 500 characters or fewer.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    setIsSaving(true);
    try {
      await onSave({
        id: order?.id,
        databaseId: order?.databaseId,
        shopId,
        date: orderDate,
        notes: notes.trim(),
        items: orderItems.map((item) => {
          const variant = variants.find((entry) => entry.id === item.variantId);
          const product = products.find((entry) =>
            entry.variants.some((option) => option.id === item.variantId),
          );
          return {
            id:
              order?.items.find((existing) => existing.variantId === item.variantId)?.id ||
              `${item.variantId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: product?.id,
            productName: variant.productName,
            variantId: variant.id,
            variantLabel: variant.label,
            unit: variant.unit,
            weight: Number(variant.weight || 0),
            quantity: Number(variant.weight) > 0
              ? packageQuantityForWeight(orderItemWeightKg(item, variant), variant.weight)
              : Number(item.inputValue),
            pricePerKg: Number(item.pricePerKg),
            pricePerKgPaise: Math.round(Number(item.pricePerKg) * 100),
          };
        }),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#16231b]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[94dvh] w-full max-w-[650px] overflow-y-auto rounded-t-[20px] bg-white shadow-2xl sm:max-h-[94vh] sm:rounded-[20px]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#edf0ec] bg-white px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#42805b]">
              {order ? "Update order" : "Order entry"}
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[#263129]">
              {order ? `Edit ${order.id}` : "Create new order"}
            </h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-[#7b857c] hover:bg-[#f4f6f3]"><X size={18} /></button>
        </div>
        <form noValidate onSubmit={submit} className="space-y-5 px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="form-field">
              <span>Shop <span className="text-[#b3462d]">*</span></span>
              <SearchableSelect
                value={shopId}
                groups={shopOptions}
                placeholder="Search or select a shop"
                ariaLabel="Search shops"
                invalid={Boolean(errors.shopId)}
                onChange={(value) => { setShopId(value); setErrors((current) => ({ ...current, shopId: "" })); }}
              />
              <FieldError id="order-shop-error">{errors.shopId}</FieldError>
            </label>
            <label className="form-field">
              <span>Order date <span className="text-[#b3462d]">*</span></span>
              <input aria-invalid={Boolean(errors.orderDate)} aria-describedby={errors.orderDate ? "order-date-error" : undefined} type="date" max={dateOffset(0)} value={orderDate} onChange={(event) => { setOrderDate(event.target.value); setErrors((current) => ({ ...current, orderDate: "" })); }} required />
              <FieldError id="order-date-error">{errors.orderDate}</FieldError>
            </label>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-bold tracking-[-0.02em] text-[#303b32]">Products and quantities</p>
              <button type="button" onClick={() => setItems((current) => [...current, { variantId: "", quantity: 1, pricePerKg: "", inputMode: "bag", inputValue: "" }])} className="inline-flex items-center gap-1.5 rounded-full border border-[#efd9ba] bg-[#fff8ed] px-3 py-1.5 text-[11px] font-semibold text-[#a6531c] shadow-[0_2px_7px_rgba(117,73,28,0.06)] transition hover:border-[#e5c99f] hover:bg-[#fff2dc]">
                <Plus size={13} strokeWidth={2.2} />Add product
              </button>
            </div>
            <div className="mb-1 hidden grid-cols-[minmax(0,1fr)_72px_88px_34px] gap-2 text-[10px] font-medium text-[#69756b] sm:grid sm:grid-cols-[minmax(0,1fr)_72px_88px_34px]">
              <span>Product / package <span className="text-[#b3462d]">*</span></span>
              <span>Mode <span className="text-[#b3462d]">*</span></span>
              <span>Value <span className="text-[#b3462d]">*</span></span>
            </div>
            <div className="space-y-2.5">
              {items.map((item, index) => {
                const selectedVariant = variants.find((variant) => variant.id === item.variantId);
                const itemWeightKg = orderItemWeightKg(item, selectedVariant);
                const packageCount = selectedVariant?.weight
                  ? packageQuantityForWeight(itemWeightKg, selectedVariant.weight)
                  : null;
                const totalGrams = Math.round(itemWeightKg * 1000);
                const packageGrams = Math.round(Number(selectedVariant?.weight || 0) * 1000);
                const masterBagGrams = masterBagCapacityGrams(selectedVariant?.masterBagWeightGrams);
                const masterBagWeightKg = masterBagGrams / 1000;
                const canFillFullBag = packageGrams > 0 && masterBagGrams % packageGrams === 0;
                const canFillHalfBag = packageGrams > 0 && (masterBagGrams / 2) % packageGrams === 0;
                const pricePerKgPaise = Math.round(Number(item.pricePerKg) * 100);
                const itemAmountPaise = pricePerKgPaise > 0
                  ? Math.round(totalGrams * pricePerKgPaise / 1000)
                  : null;
                return (
                  <div key={`${index}-${item.variantId}`} className="rounded-[18px] border border-[#eadbc5] bg-[linear-gradient(145deg,#fffefa_0%,#fffaf1_58%,#fff7e9_100%)] p-3 shadow-[0_8px_24px_rgba(91,61,27,0.07)] transition hover:border-[#ddc49f]">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="rounded-full border border-[#ead9bd] bg-white/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#927450]">
                        Item {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[9px] font-medium text-[#a49a8b]">Rate and quantity</span>
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_32px] gap-2 sm:grid-cols-[minmax(0,1fr)_72px_88px_34px]">
                      <SearchableSelect
                        value={item.variantId}
                        groups={productOptions}
                        placeholder="Search product / package"
                        ariaLabel={`Search product and package ${index + 1}`}
                        invalid={Boolean(errors.items)}
                        className="col-span-3 sm:col-span-1"
                        onChange={(value) => updateVariant(index, value)}
                      />
                      <select
                        aria-label={`Entry mode for item ${index + 1}`}
                        value={item.inputMode}
                        onChange={(event) => updateInputMode(index, event.target.value)}
                        required
                        className="form-control border-[#efdcc3] bg-[#fffaf2] px-1 font-semibold text-[#81552d] focus:border-[#db9145] focus:ring-2 focus:ring-[#f7e6cf]"
                      >
                        <option value="kg">Kg</option>
                        <option value="bag">Bag</option>
                      </select>
                      <input
                        aria-label={`${item.inputMode === "kg" ? "Weight in kilograms" : "Full or half bag count"} for item ${index + 1}`}
                        aria-invalid={Boolean(errors.items)}
                        type="text"
                        inputMode="decimal"
                        value={item.inputValue}
                        onChange={(event) => updateItem(index, "inputValue", event.target.value)}
                        onBlur={() => {
                          if (item.inputMode === "kg") roundKgInput(index);
                        }}
                        required
                        className="form-control no-number-spinner"
                        placeholder={item.inputMode}
                      />
                      <button
                        type="button"
                        aria-label="Remove product"
                        disabled={items.length === 1}
                        onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        title="Remove product"
                        className="flex size-8 items-center justify-center rounded-full border border-[#f0e3dc] bg-white text-[#a17878] shadow-sm transition hover:border-[#e8c9c2] hover:bg-[#fbefef] disabled:opacity-30"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    {Number(selectedVariant?.weight) > 0 && (
                      <p className="mt-1.5 pl-1 text-[10px] text-[#728076]">
                        {packageCount !== null
                          ? `${packageGrams / 1000} kg × ${packageCount} ${pluralPackageUnit(selectedVariant.unit, packageCount)} = ${(totalGrams / 1000).toFixed(3).replace(/\.?0+$/, "")} kg`
                          : item.inputMode === "kg"
                            ? `Weight rounds up to the next whole ${pluralPackageUnit(selectedVariant.unit, 1)} when you leave this field.`
                            : `Enter a multiple of ${packageGrams / 1000} kg for whole ${pluralPackageUnit(selectedVariant.unit, 2)}.`}
                      </p>
                    )}
                    {Number(selectedVariant?.weight) > 0 && (
                      <>
                        <div className="mt-2 grid grid-cols-1 gap-1.5 pl-1 min-[360px]:grid-cols-3">
                          <div className="min-w-0 rounded-[10px] border border-[#f1dfc5] bg-[#fff6e7] px-2 py-1.5">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#9a7b59]">Qty</p>
                            <p className="mt-0.5 break-words text-[10px] font-bold leading-3 text-[#503a25]">
                              {packageCount ?? "—"}{packageCount !== null ? ` ${pluralPackageUnit(selectedVariant.unit, packageCount)}` : ""}
                            </p>
                          </div>
                          <div className="min-w-0 rounded-[10px] border border-[#e1ebdf] bg-[#f3f8f1] px-2 py-1.5">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#718170]">Weight</p>
                            <p className="mt-0.5 break-words text-[10px] font-bold leading-3 text-[#304532]">
                              {totalGrams > 0 ? `${formatWeightInput(totalGrams / 1000)} kg` : "—"}
                            </p>
                          </div>
                          <div className="min-w-0 rounded-[10px] border border-[#f1dfc5] bg-[#fff2dd] px-2 py-1.5">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#9a7b59]">Master bag</p>
                            <p className="mt-0.5 break-words text-[10px] font-bold leading-3 text-[#503a25]">
                              {describeMasterBags(totalGrams, masterBagGrams) || "—"}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2.5 pl-1">
                          <label className="form-field min-w-0">
                            <span className="flex items-center justify-between gap-2">
                              <span>Price per kg <span className="text-[#b3462d]">*</span></span>
                              <span className="rounded-full bg-[#f5eee3] px-2 py-0.5 text-[9px] font-semibold text-[#927450]">RATE</span>
                            </span>
                            <div className="rate-input-shell">
                              <span className="text-[17px] font-bold text-[#b76b20]">₹</span>
                              <input
                                aria-label={`Price per kg in rupees for item ${index + 1}`}
                                aria-invalid={Boolean(errors.items)}
                                type="text"
                                inputMode="decimal"
                                value={item.pricePerKg || ""}
                                onChange={(event) => updateItem(index, "pricePerKg", event.target.value)}
                                required
                                placeholder="Enter rate"
                              />
                              <span className="shrink-0 text-[10px] font-medium text-[#929a93]">/ kg</span>
                            </div>
                            <span className="text-[10px] leading-4 text-[#929a93]">Applied to the final order weight</span>
                          </label>
                          <div className="flex min-w-0 flex-col justify-center rounded-[14px] border border-[#dce9d9] bg-[linear-gradient(135deg,#f4f9f1_0%,#eaf4e8_100%)] px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                            <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#718170]">Item total</p>
                            <p className="mt-1 break-words text-[18px] font-bold tracking-[-0.03em] text-[#304532]">
                              {itemAmountPaise === null ? "Add rate" : formatRupees(itemAmountPaise)}
                            </p>
                            <p className="mt-0.5 truncate text-[9px] text-[#819080]">
                              {itemAmountPaise === null
                                ? "Enter price per kg to calculate"
                                : `${formatWeightInput(totalGrams / 1000)} kg × ${formatRupees(pricePerKgPaise)} / kg`}
                            </p>
                          </div>
                        </div>
                        <div className="mt-1 flex gap-2 pl-1">
                          <button
                            type="button"
                            disabled={!canFillHalfBag}
                            onClick={() => setBagInput(index, 0.5)}
                            className="rounded-full border border-[#e9d7bb] bg-white px-3 py-1 text-[10px] font-semibold text-[#95602c] shadow-sm transition hover:border-[#d8b98d] hover:bg-[#fff8ed] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
                          >
                            Half bag ({masterBagWeightKg / 2} kg)
                          </button>
                          <button
                            type="button"
                            disabled={!canFillFullBag}
                            onClick={() => setBagInput(index, 1)}
                            className="rounded-full border border-[#e9d7bb] bg-white px-3 py-1 text-[10px] font-semibold text-[#95602c] shadow-sm transition hover:border-[#d8b98d] hover:bg-[#fff8ed] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
                          >
                            Full bag ({masterBagWeightKg} kg)
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-[16px] border border-[#d7e7d4] bg-[linear-gradient(120deg,#f4f9f1_0%,#eaf4e7_100%)] px-4 py-3 shadow-[0_5px_16px_rgba(57,104,61,0.06)]">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#718170]">Bill total</p>
                <p className="mt-0.5 text-[9px] text-[#879486]">Sum of all item amounts</p>
              </div>
              <span className="text-[20px] font-bold tracking-[-0.04em] text-[#2e5135]">{formatRupees(billTotalPaise)}</span>
            </div>
            <FieldError>{errors.items}</FieldError>
          </div>

          <label className="form-field">
            <span>Notes (optional)</span>
            <textarea aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? "order-notes-error" : undefined} maxLength={500} rows={2} value={notes} onChange={(event) => { setNotes(event.target.value); setErrors((current) => ({ ...current, notes: "" })); }} placeholder="Delivery instructions or notes" />
            <FieldError id="order-notes-error">{errors.notes}</FieldError>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
            <button type="button" className="button-secondary" onClick={onClose} disabled={isSaving}>Cancel</button>
            <button type="submit" className="button-primary" disabled={isSaving}>
              <Check size={15} />{isSaving ? "Saving…" : order ? "Save changes" : "Save order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SimpleDialog({ type, shops, products, onClose, onSave }) {
  const isShop = type === "shop";
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState(
    isShop
      ? { name: "", owner: "", phone: "", address: "" }
      : { category: "", variety: "", company: "", masterBagWeightKg: "30", variants: [{ weight: "", weightUnit: "KG", unit: "Packet" }] },
  );
  const [errors, setErrors] = useState({});

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (!isShop && ["category", "variety"].includes(field) && /suji|semolina/i.test(`${field === "category" ? value : current.category} ${field === "variety" ? value : current.variety}`) && current.masterBagWeightKg === "30") {
        next.masterBagWeightKg = "20";
      }
      return next;
    });
    setErrors((current) => ({ ...current, [field]: "" }));
  }

  function updateVariant(index, field, value) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant,
      ),
    }));
    setErrors((current) => ({ ...current, variants: "" }));
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (isShop) {
      const name = form.name.trim();
      const owner = form.owner.trim();
      const phoneDigits = normalizeIndianMobileNumber(form.phone);
      const address = form.address.trim();
      if (name.length < 2 || name.length > 80) {
        nextErrors.name = "Shop name must be between 2 and 80 characters.";
      } else if (shops.some((shop) => shop.name.trim().toLowerCase() === name.toLowerCase())) {
        nextErrors.name = "A shop with this name already exists.";
      }
      if (owner.length < 2 || owner.length > 80) {
        nextErrors.owner = "Owner name must be between 2 and 80 characters.";
      }
      if (!phoneDigits) {
        nextErrors.phone = "Use 10 digits starting with 6-9; +91 or a leading 0 is also accepted.";
      }
      if (address.length < 5 || address.length > 200) {
        nextErrors.address = "Address must be between 5 and 200 characters.";
      }
    } else {
      for (const field of ["category", "variety", "company"]) {
        const value = form[field].trim();
        const minimumLength = field === "category" ? 2 : 0;
        if (value.length < minimumLength || value.length > 36) {
          nextErrors[field] = `${field === "category" ? "Main category" : field === "variety" ? "Variety" : "Company / brand"} ${field === "category" ? "is required and " : ""}must be no more than 36 characters.`;
        }
      }
      const name = [form.category, form.variety, form.company].map((value) => value.trim()).filter(Boolean).join(" · ");
      if (!Object.keys(nextErrors).some((field) => ["category", "variety", "company"].includes(field)) && products.some((product) => product.name.trim().toLowerCase() === name.toLowerCase())) {
        nextErrors.company = "This category, variety, and company already exist in the catalog.";
      }
      const masterBagWeightKg = Number(form.masterBagWeightKg);
      if (
        !Number.isFinite(masterBagWeightKg) ||
        masterBagWeightKg < 0.01 ||
        masterBagWeightKg > 1000 ||
        Math.abs(masterBagWeightKg * 100 - Math.round(masterBagWeightKg * 100)) > 1e-8
      ) {
        nextErrors.masterBagWeightKg = "Enter a master bag capacity from 0.01 to 1000 kg, up to 2 decimal places.";
      }
      if (form.variants.length === 0) {
        nextErrors.variants = "Add at least one packaging option.";
      } else {
        const weights = [];
        form.variants.forEach((variant, index) => {
          const value = Number(variant.weight);
          const weightKg = variant.weightUnit === "GM" ? value / 1000 : value;
          if (
            !Number.isFinite(value) ||
            value <= 0 ||
            !["KG", "GM"].includes(variant.weightUnit) ||
            weightKg > 1000 ||
            (variant.weightUnit === "GM" && !Number.isInteger(value)) ||
            (variant.weightUnit === "KG" &&
              Math.abs(value * 100 - Math.round(value * 100)) > 1e-8)
          ) {
            nextErrors.variants = `Enter a valid weight for packaging option ${index + 1}. Use whole grams or up to 2 decimal places in kilograms (maximum 1000 kg).`;
          } else if (!["Packet", "Bag", "Box"].includes(variant.unit)) {
            nextErrors.variants = `Choose a valid unit for packaging option ${index + 1}.`;
          }
          weights.push(weightKg);
        });
        if (
          !nextErrors.variants &&
          new Set(weights.map((weight) => weight.toFixed(6))).size !== weights.length
        ) {
          nextErrors.variants = "Each packaging option must have a different weight.";
        }
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    setIsSaving(true);
    try {
      await onSave(form);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#16231b]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form noValidate onSubmit={submit} className="flex max-h-[92dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[20px] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-[20px]">
        <div className="flex shrink-0 items-start justify-between border-b border-[#f0e7db] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#42805b]">Add to Purvik Gold</p>
            <h2 className="mt-1 text-lg font-bold text-[#263129]">{isShop ? "Add a shop" : "Add a product"}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#7b857c] hover:bg-[#f4f6f3]"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4 [scrollbar-color:#d8c6ae_transparent] [scrollbar-width:thin] sm:px-6">
          {isShop ? (
            <>
                <label className="form-field"><span>Shop name <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "shop-name-error" : undefined} value={form.name} onChange={(event) => update("name", event.target.value)} minLength={2} maxLength={80} required placeholder="e.g. Shree Ram Stores" /><FieldError id="shop-name-error">{errors.name}</FieldError></label>
                <label className="form-field"><span>Owner name <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.owner)} aria-describedby={errors.owner ? "shop-owner-error" : undefined} value={form.owner} onChange={(event) => update("owner", event.target.value)} minLength={2} maxLength={80} required placeholder="Owner's full name" /><FieldError id="shop-owner-error">{errors.owner}</FieldError></label>
              <label className="form-field"><span>Mobile number <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "shop-phone-error" : undefined} type="tel" inputMode="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} maxLength={20} required placeholder="98765 43210" /><FieldError id="shop-phone-error">{errors.phone}</FieldError></label>
                <label className="form-field"><span>Address <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "shop-address-error" : undefined} value={form.address} onChange={(event) => update("address", event.target.value)} minLength={5} maxLength={200} required placeholder="Shop address" /><FieldError id="shop-address-error">{errors.address}</FieldError></label>
            </>
          ) : (
            <>
                <label className="form-field"><span>Main category <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? "product-category-error" : undefined} value={form.category} onChange={(event) => update("category", event.target.value)} minLength={2} maxLength={36} required placeholder="e.g. Daal" /><FieldError id="product-category-error">{errors.category}</FieldError></label>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
                  <label className="form-field"><span>Variety <span className="text-[#7b857c]">(optional)</span></span><input aria-invalid={Boolean(errors.variety)} aria-describedby={errors.variety ? "product-variety-error" : undefined} value={form.variety} onChange={(event) => update("variety", event.target.value)} maxLength={36} placeholder="e.g. Toor" /><FieldError id="product-variety-error">{errors.variety}</FieldError></label>
                  <label className="form-field"><span>Company / brand <span className="text-[#7b857c]">(optional)</span></span><input aria-invalid={Boolean(errors.company)} aria-describedby={errors.company ? "product-company-error" : undefined} value={form.company} onChange={(event) => update("company", event.target.value)} maxLength={36} placeholder="e.g. Tata / Local" /><FieldError id="product-company-error">{errors.company}</FieldError></label>
                </div>
                <p className="-mt-1 text-[10px] leading-4 text-[#89928a]">Example: Daal → Toor → Company name. Add each company’s variety as a separate catalog item.</p>
              <label className="form-field">
                <span>Master bag max weight (kg) <span className="text-[#b3462d]">*</span></span>
                <input
                  aria-invalid={Boolean(errors.masterBagWeightKg)}
                  aria-describedby={errors.masterBagWeightKg ? "product-master-bag-error" : undefined}
                  type="text"
                  inputMode="decimal"
                  value={form.masterBagWeightKg}
                  onChange={(event) => update("masterBagWeightKg", event.target.value)}
                  required
                  placeholder="e.g. 30"
                />
                <FieldError id="product-master-bag-error">{errors.masterBagWeightKg}</FieldError>
                <p className="text-[10px] leading-4 text-[#89928a]">Example: 30 kg bag with a 5 kg pack gives 6 packs per bag.</p>
              </label>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#39443b]">Packaging options <span className="text-[#b3462d]">*</span></span>
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({
                      ...current,
                      variants: [...current.variants, { weight: "", weightUnit: "KG", unit: "Packet" }],
                    }))}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#32744d] hover:bg-[#f2f7f2] hover:text-[#20583b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99a54]"
                  >
                    <Plus size={13} />Add option
                  </button>
                </div>
                {form.variants.map((variant, index) => (
                  <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-2">
                    <label className="form-field min-w-0">
                      <span>Pack weight <span className="text-[#b3462d]">*</span></span>
                      <input
                        aria-label={`Weight for packaging option ${index + 1}`}
                        aria-invalid={Boolean(errors.variants)}
                        type="text"
                        inputMode="decimal"
                        value={variant.weight}
                        onChange={(event) => updateVariant(index, "weight", event.target.value)}
                        required
                        placeholder={variant.weightUnit === "GM" ? "e.g. 500" : "e.g. 5"}
                      />
                    </label>
                    <label className="form-field">
                      <span>Weight unit <span className="text-[#b3462d]">*</span></span>
                      <select
                        aria-label={`Weight unit for packaging option ${index + 1}`}
                        aria-invalid={Boolean(errors.variants)}
                        value={variant.weightUnit}
                        onChange={(event) => updateVariant(index, "weightUnit", event.target.value)}
                        required
                      >
                        <option value="KG">KG</option>
                        <option value="GM">GM</option>
                      </select>
                    </label>
                    <div className="form-field">
                      <span>Unit <span className="text-[#b3462d]">*</span></span>
                      <div className="flex items-center gap-1">
                        <select
                          aria-label={`Package unit for option ${index + 1}`}
                          aria-invalid={Boolean(errors.variants)}
                          value={variant.unit}
                          onChange={(event) => updateVariant(index, "unit", event.target.value)}
                          required
                        >
                          <option>Packet</option>
                          <option>Bag</option>
                          <option>Box</option>
                        </select>
                        <button
                          type="button"
                          aria-label={`Remove packaging option ${index + 1}`}
                          disabled={form.variants.length === 1}
                          onClick={() => setForm((current) => ({
                            ...current,
                            variants: current.variants.filter((_, variantIndex) => variantIndex !== index),
                          }))}
                          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#a17878] hover:bg-[#fbefef] disabled:opacity-30"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                <FieldError>{errors.variants}</FieldError>
              </div>
              <p className="text-[10px] leading-4 text-[#89928a]">Add multiple package sizes here. Enter the weight once and choose KG or GM.</p>
            </>
          )}
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-[#edf0ec] bg-white px-5 py-4 sm:px-6">
          <button type="button" className="button-secondary" onClick={onClose} disabled={isSaving}>Cancel</button>
          <button type="submit" className="button-primary" disabled={isSaving}>
            <Plus size={15} />{isSaving ? "Saving…" : `Add ${isShop ? "shop" : "product"}`}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Home() {
  const demo = useSyncExternalStore(
    subscribeToDemo,
    getDemoSnapshot,
    getDemoServerSnapshot,
  );
  const [activePage, setActivePage] = useState("overview");
  const [role, setRole] = useState("User");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [orderDialog, setOrderDialog] = useState(null);
  const [simpleDialog, setSimpleDialog] = useState(null);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");

  function showToast(message, type = "success") {
    setToast({ message, type });
  }

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const user = await omsRequest("auth/session");
        if (active && user) {
          setRole(user.role === "ADMIN" ? "Admin" : "User");
          setIsAuthenticated(true);
        }
      } catch (error) {
        if (active) showToast(`Could not restore sign-in: ${error.message}`, "error");
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void restoreSession();
    void loadDatabaseData();
    return () => {
      active = false;
    };
  }, []);

  async function saveOrder(order) {
    const existing = Boolean(order.databaseId);
    try {
      const saved = await omsRequest(
        existing ? `orders/${encodeURIComponent(order.databaseId)}` : "orders",
        { method: existing ? "PATCH" : "POST", body: orderPayload(order) },
      );
      const savedOrder = mapOrder(saved);
      updateDemo((current) => ({
        ...current,
        orders: existing
          ? current.orders.map((entry) =>
              entry.databaseId === savedOrder.databaseId ? savedOrder : entry,
            )
          : [savedOrder, ...current.orders],
      }));
      setOrderDialog(null);
      showToast(existing ? "Order updated successfully" : "New order saved successfully");
    } catch (error) {
      showToast(`Could not save order: ${error.message}`, "error");
    }
  }

  async function deleteOrder(order) {
    if (!window.confirm(`Delete ${order.id}? This cannot be undone.`)) return;
    try {
      await omsRequest(`orders/${encodeURIComponent(order.databaseId)}`, { method: "DELETE" });
      updateDemo((current) => ({
        ...current,
        orders: current.orders.filter((entry) => entry.databaseId !== order.databaseId),
      }));
      showToast(`${order.id} deleted`);
    } catch (error) {
      showToast(`Could not delete order: ${error.message}`, "error");
    }
  }

  async function addShop(form) {
    try {
      const saved = await omsRequest("shops", {
        method: "POST",
        body: {
          name: form.name.trim(),
          ownerName: form.owner.trim(),
          mobileNumber: normalizeIndianMobileNumber(form.phone),
          address: form.address.trim(),
          registrationDate: dateOffset(0),
          isActive: true,
        },
      });
      const shop = mapShop(saved);
      updateDemo((current) => ({ ...current, shops: [shop, ...current.shops] }));
      setSimpleDialog(null);
      showToast("Shop added to your directory");
    } catch (error) {
      showToast(`Could not add shop: ${error.message}`, "error");
    }
  }

  async function addProduct(form) {
    try {
      const saved = await omsRequest("products", {
        method: "POST",
        body: {
          name: [form.category.trim(), form.variety.trim(), form.company.trim()].filter(Boolean).join(" · "),
          category: form.category.trim(),
          variety: form.variety.trim(),
          company: form.company.trim(),
          isActive: true,
          masterBagWeightGrams: Math.round(Number(form.masterBagWeightKg) * 1000),
          variants: form.variants.map((variant) => {
            const enteredWeight = Number(variant.weight);
            const weightGrams = Math.round(
              (variant.weightUnit === "GM" ? enteredWeight : enteredWeight * 1000),
            );
            return {
              label: `${enteredWeight} ${variant.weightUnit}`,
              weightGrams,
              unit: variant.unit.toUpperCase(),
              isActive: true,
            };
          }),
        },
      });
      const product = mapProduct(saved);
      updateDemo((current) => ({ ...current, products: [product, ...current.products] }));
      setSimpleDialog(null);
      showToast("Product added to your catalog");
    } catch (error) {
      showToast(`Could not add product: ${error.message}`, "error");
    }
  }

  async function toggleShop(id) {
    const shop = demo.shops.find((entry) => entry.id === id);
    if (!shop) return;
    try {
      const saved = await omsRequest(`shops/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { isActive: !shop.active },
      });
      const updatedShop = mapShop(saved);
      updateDemo((current) => ({
        ...current,
        shops: current.shops.map((entry) => entry.id === id ? updatedShop : entry),
      }));
      showToast("Shop status updated");
    } catch (error) {
      showToast(`Could not update shop status: ${error.message}`, "error");
    }
  }

  async function toggleProduct(id) {
    const product = demo.products.find((entry) => entry.id === id);
    if (!product) return;
    try {
      const saved = await omsRequest(`products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { isActive: !product.active },
      });
      const updatedProduct = mapProduct(saved);
      updateDemo((current) => ({
        ...current,
        products: current.products.map((entry) => entry.id === id ? updatedProduct : entry),
      }));
      showToast("Product status updated");
    } catch (error) {
      showToast(`Could not update product status: ${error.message}`, "error");
    }
  }

  const pageTitle = NAV_ITEMS.find((item) => item.id === activePage)?.label || "Overview";

  async function signIn(credentials) {
    const user = await omsRequest("auth/login", {
      method: "POST",
      body: credentials,
    });
    setRole(user.role === "ADMIN" ? "Admin" : "User");
    setIsAuthenticated(true);
    setActivePage("overview");
    setLoginOpen(false);
    setAdminMenuOpen(false);
    setOrderDialog(null);
    setSimpleDialog(null);
    setMobileOpen(false);
  }

  async function signOut() {
    try {
      await omsRequest("auth/logout", { method: "POST" });
    } catch (error) {
      showToast(`Could not sign out: ${error.message}`, "error");
      return;
    }
    window.location.reload();
  }

  function openOrderEntry() {
    if (!isAuthenticated) {
      setLoginOpen(true);
      showToast("Sign in to place an order.", "error");
      return;
    }
    setOrderDialog({ mode: "create", defaultDate: dateOffset(0), openedAt: Date.now() });
  }

  const isAdmin = isAuthenticated && role === "Admin";

  if (demo.connection === "loading" || !authReady) {
    return (
      <main className="app-shell flex min-h-screen items-center justify-center bg-[#f7f8f6] px-4 py-8 text-[#263129]">
        <section
          role="status"
          aria-live="polite"
          className="w-full max-w-[400px] rounded-[24px] border border-[#eee5d8] bg-white px-7 py-9 text-center shadow-[0_20px_60px_-32px_rgba(74,54,30,0.28)] sm:px-9"
        >
          <div className="mx-auto flex size-16 items-center justify-center rounded-[20px] bg-[#fff3dc] text-[#c45a16]">
            <Wheat size={30} strokeWidth={1.8} />
          </div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#bf5a18]">
            Purvik Gold
          </p>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-[#263129]">
            Loading your workspace
          </h1>
          <div
            role="progressbar"
            aria-label="Loading workspace"
            className="mt-6 h-1.5 overflow-hidden rounded-full bg-[#f3eee6]"
          >
            <div className="loading-progress h-full rounded-full bg-gradient-to-r from-[#f2a422] to-[#cb5816]" />
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell min-h-screen bg-[#f7f8f6] text-[#263129]">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        isAdmin={isAdmin}
      />
      <div className="min-h-screen lg:pl-[252px]">
        <Topbar
          activePage={activePage}
          role={role}
          isAuthenticated={isAuthenticated}
          adminMenuOpen={adminMenuOpen}
          onLogin={() => setLoginOpen(true)}
          onToggleAdminMenu={() => setAdminMenuOpen((open) => !open)}
          onLogout={signOut}
          onNewOrder={openOrderEntry}
          onMenu={() => setMobileOpen(true)}
        />
        <div className="mx-auto min-w-0 max-w-[1440px] px-3 py-5 sm:px-7 sm:py-7 lg:px-9">
          {demo.connection === "error" && (
            <div role="alert" className="mb-4 flex flex-col gap-3 rounded-xl border border-[#efcaca] bg-[#fff4f3] px-4 py-3 text-xs text-[#8f3535] sm:flex-row sm:items-center sm:justify-between">
              <span>Database connection failed: {demo.connectionError}</span>
              <button onClick={() => void loadDatabaseData()} className="button-secondary h-9 px-3 text-xs">Retry</button>
            </div>
          )}
          {activePage === "overview" && (
            <OverviewPage
              shops={demo.shops}
              products={demo.products}
              orders={demo.orders}
              isAdmin={isAdmin}
              isAuthenticated={isAuthenticated}
              onNavigate={setActivePage}
              onNewOrder={openOrderEntry}
              onEdit={(order) => setOrderDialog(order)}
              onDelete={deleteOrder}
            />
          )}
          {activePage === "orders" && (
            <OrdersPage
              orders={demo.orders}
              shops={demo.shops}
              products={demo.products}
              isAdmin={isAdmin}
              isAuthenticated={isAuthenticated}
              onEdit={(order) => setOrderDialog(order)}
              onDelete={deleteOrder}
              search={search}
              setSearch={setSearch}
            />
          )}
          {activePage === "shops" && (
            <ShopsPage
              shops={demo.shops}
              orders={demo.orders}
              isAdmin={isAdmin}
              onAdd={() => setSimpleDialog("shop")}
              onToggle={toggleShop}
              onNavigate={setActivePage}
            />
          )}
          {activePage === "products" && (
            <ProductsPage
              products={demo.products}
              orders={demo.orders}
              isAdmin={isAdmin}
              onAdd={() => setSimpleDialog("product")}
              onToggle={toggleProduct}
            />
          )}
          {activePage === "reports" && (
            <ReportsPage
              orders={demo.orders}
              shops={demo.shops}
              products={demo.products}
              isAdmin={isAdmin}
            />
          )}
          {activePage === "users" && isAdmin && <UsersPage />}
          <footer className="mt-8 flex flex-col gap-1 border-t border-[#e8ece7] pt-4 text-[9px] text-[#9aa19a] sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Purvik Gold Order Management</span>
            <span>{pageTitle} · {demo.connection === "connected" ? "Connected to local PostgreSQL" : "Local PostgreSQL data"}</span>
          </footer>
        </div>
      </div>
      {loginOpen && (
        <LoginDialog
          onSignIn={signIn}
          onClose={() => setLoginOpen(false)}
        />
      )}
      {orderDialog && (
        <OrderDialog
          key={orderDialog.mode === "create" ? orderDialog.openedAt : orderDialog.databaseId || orderDialog.id}
          order={orderDialog.mode === "create" ? null : orderDialog}
          initialDate={orderDialog.mode === "create" ? orderDialog.defaultDate : undefined}
          shops={demo.shops}
          products={demo.products}
          onClose={() => setOrderDialog(null)}
          onSave={saveOrder}
        />
      )}
      {simpleDialog && (
        <SimpleDialog
          type={simpleDialog}
          shops={demo.shops}
          products={demo.products}
          onClose={() => setSimpleDialog(null)}
          onSave={simpleDialog === "shop" ? addShop : addProduct}
        />
      )}
      {toast && (
        <div className={`fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-3 text-[11px] font-medium text-white shadow-xl ${toast.type === "error" ? "bg-[#8f3535]" : "bg-[#26372c]"}`}>
          {toast.type === "error"
            ? <CircleAlert size={15} className="shrink-0 text-[#ffd1cc]" />
            : <CheckCheck size={15} className="shrink-0 text-[#95d2a4]" />}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-1 shrink-0 text-white/60 hover:text-white"><X size={13} /></button>
        </div>
      )}
    </main>
  );
}
