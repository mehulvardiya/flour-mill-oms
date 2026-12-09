"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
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
  Wheat,
  X,
} from "lucide-react";
import {
  dateOffset,
  formatDate,
  getOrderTotals,
} from "@/lib/demo-data";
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

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Orders", icon: ClipboardList, badge: true },
  { id: "shops", label: "Shops", icon: Store },
  { id: "products", label: "Products", icon: Boxes },
  { id: "reports", label: "Reports", icon: BarChart3 },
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
    date.getUTCDate() === day
  );
}

function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1 text-[11px] font-medium text-[#ad3e45]">{children}</p>;
}

function getOrderMessage(order, shop) {
  const lines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.productName} ${item.variantLabel} - ${item.quantity} ${item.unit}${item.quantity > 1 ? "s" : ""}`,
  );
  const total = getOrderTotals(order);
  return [
    `Hello ${shop?.name || "there"},`,
    "",
    `Your order details for ${formatDate(order.date)}:`,
    "",
    ...lines,
    "",
    `Total: ${total.quantity} items · ${total.weight.toFixed(1)} kg`,
    "",
    "Thank you!",
  ].join("\n");
}

function openWhatsApp(order, shop) {
  const number = (shop?.whatsapp || shop?.phone || "").replace(/\D/g, "");
  const url = `https://wa.me/${number}?text=${encodeURIComponent(getOrderMessage(order, shop))}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function Sidebar({ activePage, onNavigate, mobileOpen, setMobileOpen }) {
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
            {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => (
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
        <button
          onClick={onNewOrder}
          className="app-order-button inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-[13px] font-semibold text-white transition"
        >
          <Plus size={15} strokeWidth={2.2} />
          <span className="hidden md:inline">New order</span>
          <span className="md:hidden">Order</span>
        </button>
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
              Admin login
            </h2>
            <p className="mt-1 text-sm text-[#796957]">Sign in to manage the system.</p>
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
          Sign in with your administrator username and password.
        </p>
      </section>
    </div>
  );
}

function OrderDialog({ order, shops, products, isAdmin, onClose, onSave }) {
  const [shopId, setShopId] = useState(order?.shopId || shops.find((shop) => shop.active)?.id || "");
  const [orderDate, setOrderDate] = useState(order?.date || dateOffset(0));
  const [notes, setNotes] = useState(order?.notes || "");
  const [status, setStatus] = useState(order?.status || "Pending");
  const [isSaving, setIsSaving] = useState(false);
  const [items, setItems] = useState(
    order?.items?.map((item) => ({ variantId: item.variantId, quantity: item.quantity })) || [
      { variantId: "", quantity: 1 },
    ],
  );
  const [errors, setErrors] = useState({});

  const availableProducts = order ? products : products.filter((product) => product.active);
  const variants = availableProducts.flatMap((product) =>
    product.variants
      .filter((variant) => order || variant.active !== false)
      .map((variant) => ({ ...variant, productName: product.name })),
  );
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

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    const selectedShop = shops.find((shop) => shop.id === shopId);
    if (!selectedShop || (!selectedShop.active && selectedShop.id !== order?.shopId)) {
      nextErrors.shopId = "Choose an active shop.";
    }
    if (!isValidDate(orderDate)) {
      nextErrors.orderDate = "Enter a valid order date.";
    }
    const itemErrors = [];
    if (items.length === 0) {
      itemErrors.push("Add at least one product.");
    }
    items.forEach((item, index) => {
      if (!variants.some((variant) => variant.id === item.variantId)) {
        itemErrors.push(`Choose a valid product and package for item ${index + 1}.`);
      }
      if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
        itemErrors.push(`Quantity for item ${index + 1} must be a whole number greater than zero.`);
      }
    });
    if (itemErrors.length) {
      nextErrors.items = itemErrors.join(" ");
    }
    if (notes.trim().length > 500) {
      nextErrors.notes = "Notes must be 500 characters or fewer.";
    }
    if (isAdmin && !["Pending", "Confirmed", "Fulfilled", "Cancelled"].includes(status)) {
      nextErrors.status = "Choose a valid order status.";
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
        status: isAdmin ? status : order?.status || "Pending",
        whatsappStatus: order?.whatsappStatus || "Not sent",
        createdBy: order?.createdBy || "Local OMS",
        items: items.map((item) => {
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
            quantity: Number(item.quantity),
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
      <div className="max-h-[94vh] w-full max-w-[650px] overflow-y-auto rounded-t-[20px] bg-white shadow-2xl sm:rounded-[20px]">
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
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="form-field">
              <span>Shop <span className="text-[#b3462d]">*</span></span>
              <select aria-invalid={Boolean(errors.shopId)} aria-describedby={errors.shopId ? "order-shop-error" : undefined} value={shopId} onChange={(event) => { setShopId(event.target.value); setErrors((current) => ({ ...current, shopId: "" })); }} required>
                <option value="">Select a shop</option>
                {shops.filter((shop) => shop.active || shop.id === shopId).map((shop) => (
                  <option key={shop.id} value={shop.id}>{shop.name}</option>
                ))}
              </select>
              <FieldError id="order-shop-error">{errors.shopId}</FieldError>
            </label>
            <label className="form-field">
              <span>Order date <span className="text-[#b3462d]">*</span></span>
              <input aria-invalid={Boolean(errors.orderDate)} aria-describedby={errors.orderDate ? "order-date-error" : undefined} type="date" value={orderDate} onChange={(event) => { setOrderDate(event.target.value); setErrors((current) => ({ ...current, orderDate: "" })); }} required />
              <FieldError id="order-date-error">{errors.orderDate}</FieldError>
            </label>
            {isAdmin && (
              <label className="form-field">
                <span>Order status</span>
                <select aria-invalid={Boolean(errors.status)} value={status} onChange={(event) => { setStatus(event.target.value); setErrors((current) => ({ ...current, status: "" })); }}>
                  <option>Pending</option>
                  <option>Confirmed</option>
                  <option>Fulfilled</option>
                  <option>Cancelled</option>
                </select>
                <FieldError>{errors.status}</FieldError>
              </label>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#39443b]">Products and quantities</p>
              <button type="button" onClick={() => setItems((current) => [...current, { variantId: "", quantity: 1 }])} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#32744d] hover:text-[#20583b]">
                <Plus size={13} />Add product
              </button>
            </div>
            <div className="mb-1 grid grid-cols-[minmax(0,1fr)_64px_30px] gap-2 text-[10px] font-medium text-[#69756b] sm:grid-cols-[minmax(0,1fr)_80px_34px]">
              <span>Product / package <span className="text-[#b3462d]">*</span></span>
              <span>Qty <span className="text-[#b3462d]">*</span></span>
            </div>
            <div className="space-y-2.5">
              {items.map((item, index) => (
                <div key={`${index}-${item.variantId}`} className="grid grid-cols-[minmax(0,1fr)_64px_30px] gap-2 sm:grid-cols-[minmax(0,1fr)_80px_34px]">
                  <select aria-label={`Product and package ${index + 1}`} aria-invalid={Boolean(errors.items)} value={item.variantId} onChange={(event) => updateItem(index, "variantId", event.target.value)} required className="form-control min-w-0">
                    <option value="">Select product / package</option>
                    {variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.productName} · {variant.label}
                      </option>
                    ))}
                  </select>
                  <input aria-label={`Quantity for item ${index + 1}`} aria-invalid={Boolean(errors.items)} min="1" step="1" type="number" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} required className="form-control" />
                  <button
                    type="button"
                    aria-label="Remove product"
                    disabled={items.length === 1}
                    onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    className="flex items-center justify-center rounded-[9px] text-[#a17878] hover:bg-[#fbefef] disabled:opacity-30"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[#929a93]">Product name and packaging are saved with the order.</p>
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
      ? { name: "", owner: "", phone: "", whatsapp: "", address: "" }
      : { name: "", variants: [{ weight: "", weightUnit: "KG", unit: "Packet" }] },
  );
  const [errors, setErrors] = useState({});

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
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
      const whatsappDigits = normalizeIndianMobileNumber(form.whatsapp);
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
      if (!whatsappDigits) {
        nextErrors.whatsapp = "Use 10 digits starting with 6-9; +91 or a leading 0 is also accepted.";
      }
      if (address.length < 5 || address.length > 200) {
        nextErrors.address = "Address must be between 5 and 200 characters.";
      }
    } else {
      const name = form.name.trim();
      if (name.length < 2 || name.length > 60) {
        nextErrors.name = "Product name must be between 2 and 60 characters.";
      } else if (products.some((product) => product.name.trim().toLowerCase() === name.toLowerCase())) {
        nextErrors.name = "A product with this name already exists.";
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
      <form noValidate onSubmit={submit} className="w-full max-w-[480px] rounded-t-[20px] bg-white p-5 shadow-2xl sm:rounded-[20px] sm:p-6">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#42805b]">Add to Purvik Gold</p>
            <h2 className="mt-1 text-lg font-bold text-[#263129]">{isShop ? "Add a shop" : "Add a product"}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#7b857c] hover:bg-[#f4f6f3]"><X size={18} /></button>
        </div>
        <div className="space-y-3.5">
          {isShop ? (
            <>
                <label className="form-field"><span>Shop name <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "shop-name-error" : undefined} value={form.name} onChange={(event) => update("name", event.target.value)} minLength={2} maxLength={80} required placeholder="e.g. Shree Ram Stores" /><FieldError id="shop-name-error">{errors.name}</FieldError></label>
                <label className="form-field"><span>Owner name <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.owner)} aria-describedby={errors.owner ? "shop-owner-error" : undefined} value={form.owner} onChange={(event) => update("owner", event.target.value)} minLength={2} maxLength={80} required placeholder="Owner's full name" /><FieldError id="shop-owner-error">{errors.owner}</FieldError></label>
              <div className="grid gap-3 sm:grid-cols-2">
                  <label className="form-field"><span>Mobile number <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "shop-phone-error" : undefined} type="tel" inputMode="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} maxLength={20} required placeholder="98765 43210" /><FieldError id="shop-phone-error">{errors.phone}</FieldError></label>
                  <label className="form-field"><span>WhatsApp number <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.whatsapp)} aria-describedby={errors.whatsapp ? "shop-whatsapp-error" : undefined} type="tel" inputMode="tel" value={form.whatsapp} onChange={(event) => update("whatsapp", event.target.value)} maxLength={20} required placeholder="91 98765 43210" /><FieldError id="shop-whatsapp-error">{errors.whatsapp}</FieldError></label>
              </div>
                <label className="form-field"><span>Address <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "shop-address-error" : undefined} value={form.address} onChange={(event) => update("address", event.target.value)} minLength={5} maxLength={200} required placeholder="Shop address" /><FieldError id="shop-address-error">{errors.address}</FieldError></label>
            </>
          ) : (
            <>
                <label className="form-field"><span>Product name <span className="text-[#b3462d]">*</span></span><input aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "product-name-error" : undefined} value={form.name} onChange={(event) => update("name", event.target.value)} minLength={2} maxLength={60} required placeholder="e.g. Besan" /><FieldError id="product-name-error">{errors.name}</FieldError></label>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#39443b]">Packaging options <span className="text-[#b3462d]">*</span></span>
                  <button
                    type="button"
                    onClick={() => setForm((current) => ({
                      ...current,
                      variants: [...current.variants, { weight: "", weightUnit: "KG", unit: "Packet" }],
                    }))}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#32744d] hover:text-[#20583b]"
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
                        type="number"
                        min={variant.weightUnit === "GM" ? "1" : "0.01"}
                        max={variant.weightUnit === "GM" ? "1000000" : "1000"}
                        step={variant.weightUnit === "GM" ? "1" : "0.01"}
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
        <div className="mt-5 flex justify-end gap-2 border-t border-[#edf0ec] pt-4">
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
    async function restoreAdminSession() {
      try {
        const user = await omsRequest("auth/session");
        if (active && user?.role === "ADMIN") {
          setRole("Admin");
          setIsAuthenticated(true);
        }
      } catch (error) {
        if (active) showToast(`Could not restore admin sign-in: ${error.message}`, "error");
      } finally {
        if (active) setAuthReady(true);
      }
    }

    void restoreAdminSession();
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

  async function sendWhatsApp(order, shop) {
    if (!shop || !(shop.whatsapp || shop.phone)) {
      showToast("Add a shop phone number to open WhatsApp", "error");
      return;
    }
    openWhatsApp(order, shop);
    try {
      const saved = await omsRequest(
        `orders/${encodeURIComponent(order.databaseId)}/whatsapp`,
        { method: "PATCH", body: { whatsappStatus: "OPENED" } },
      );
      const savedOrder = mapOrder(saved);
      updateDemo((current) => ({
        ...current,
        orders: current.orders.map((entry) =>
          entry.databaseId === savedOrder.databaseId ? savedOrder : entry,
        ),
      }));
      showToast("WhatsApp opened with the order message — send it from WhatsApp");
    } catch (error) {
      showToast(`WhatsApp opened, but its status could not be saved: ${error.message}`, "error");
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
          whatsappNumber: normalizeIndianMobileNumber(form.whatsapp),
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
          name: form.name.trim(),
          isActive: true,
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
    setOrderDialog({ mode: "create" });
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
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-7 lg:px-9">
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
              onEdit={(order) => setOrderDialog(order)}
              onDelete={deleteOrder}
              onWhatsApp={sendWhatsApp}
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
          order={orderDialog.mode === "create" ? null : orderDialog}
          shops={demo.shops}
          products={demo.products}
          isAdmin={isAdmin}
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
