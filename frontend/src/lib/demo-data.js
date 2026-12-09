export function dateOffset(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createDemoData() {
  const shops = [
    {
      id: "shop-1",
      name: "Shree Ram General Store",
      owner: "Ramesh Patel",
      phone: "9876543210",
      whatsapp: "919876543210",
      address: "12, Main Bazaar, Ahmedabad",
      active: true,
    },
    {
      id: "shop-2",
      name: "Krishna Provision Store",
      owner: "Kiran Shah",
      phone: "9876501234",
      whatsapp: "919876501234",
      address: "Shop 4, Station Road, Ahmedabad",
      active: true,
    },
    {
      id: "shop-3",
      name: "Patel Brothers",
      owner: "Mahesh Patel",
      phone: "9825012345",
      whatsapp: "919825012345",
      address: "Near Sardar Chowk, Gandhinagar",
      active: true,
    },
    {
      id: "shop-4",
      name: "Fresh Mart",
      owner: "Neha Joshi",
      phone: "9898012345",
      whatsapp: "919898012345",
      address: "Block B, Green Avenue, Ahmedabad",
      active: true,
    },
    {
      id: "shop-5",
      name: "Mahalaxmi Stores",
      owner: "Jignesh Desai",
      phone: "9724012345",
      whatsapp: "919724012345",
      address: "8, Mill Road, Kalol",
      active: true,
    },
    {
      id: "shop-6",
      name: "Om Sai Kirana",
      owner: "Pooja Mehta",
      phone: "9909012345",
      whatsapp: "919909012345",
      address: "Near City Garden, Ahmedabad",
      active: false,
    },
  ];

  const products = [
    {
      id: "product-aata",
      name: "Aata",
      color: "green",
      active: true,
      variants: [
        { id: "aata-5", label: "5 KG", weight: 5, unit: "Bag" },
        { id: "aata-30", label: "30 KG", weight: 30, unit: "Bag" },
      ],
    },
    {
      id: "product-daal",
      name: "Daal",
      color: "amber",
      active: true,
      variants: [
        {
          id: "daal-toor",
          label: "Toor Daal · 1 KG",
          weight: 1,
          unit: "Packet",
        },
        {
          id: "daal-moong",
          label: "Moong Daal · 1 KG",
          weight: 1,
          unit: "Packet",
        },
        {
          id: "daal-chana",
          label: "Chana Daal · 1 KG",
          weight: 1,
          unit: "Packet",
        },
      ],
    },
    {
      id: "product-daliya",
      name: "Daliya",
      color: "blue",
      active: true,
      variants: [
        { id: "daliya-400", label: "400 GM", weight: 0.4, unit: "Packet" },
        { id: "daliya-500", label: "500 GM", weight: 0.5, unit: "Packet" },
        { id: "daliya-1kg", label: "1 KG", weight: 1, unit: "Packet" },
      ],
    },
    {
      id: "product-pooha",
      name: "Pooha",
      color: "purple",
      active: true,
      variants: [
        { id: "pooha-500", label: "500 GM", weight: 0.5, unit: "Packet" },
        { id: "pooha-1kg", label: "1 KG", weight: 1, unit: "Packet" },
      ],
    },
  ];

  const findVariant = (variantId) =>
    products.flatMap((product) => product.variants).find((variant) => variant.id === variantId);

  const makeItem = (variantId, quantity) => {
    const product = products.find((entry) =>
      entry.variants.some((variant) => variant.id === variantId),
    );
    const variant = findVariant(variantId);
    return {
      id: `${variantId}-${quantity}`,
      productId: product.id,
      productName: product.name,
      variantId,
      variantLabel: variant.label,
      unit: variant.unit,
      weight: variant.weight,
      quantity,
    };
  };

  const orders = [
    {
      id: "ORD-2401",
      shopId: "shop-1",
      date: dateOffset(0),
      status: "Confirmed",
      whatsappStatus: "Delivered",
      createdBy: "Aarav Patel",
      notes: "Please deliver before 2 PM",
      items: [makeItem("aata-5", 10), makeItem("daliya-500", 20), makeItem("pooha-500", 10)],
    },
    {
      id: "ORD-2400",
      shopId: "shop-2",
      date: dateOffset(0),
      status: "Pending",
      whatsappStatus: "Not sent",
      createdBy: "Aarav Patel",
      notes: "",
      items: [makeItem("aata-30", 5), makeItem("daal-toor", 12)],
    },
    {
      id: "ORD-2399",
      shopId: "shop-3",
      date: dateOffset(-1),
      status: "Fulfilled",
      whatsappStatus: "Read",
      createdBy: "Nisha Shah",
      notes: "",
      items: [makeItem("aata-5", 18), makeItem("daliya-1kg", 16)],
    },
    {
      id: "ORD-2398",
      shopId: "shop-4",
      date: dateOffset(-1),
      status: "Confirmed",
      whatsappStatus: "Delivered",
      createdBy: "Aarav Patel",
      notes: "Regular weekly order",
      items: [makeItem("aata-30", 3), makeItem("pooha-1kg", 12), makeItem("daal-moong", 8)],
    },
    {
      id: "ORD-2397",
      shopId: "shop-1",
      date: dateOffset(-2),
      status: "Fulfilled",
      whatsappStatus: "Delivered",
      createdBy: "Nisha Shah",
      notes: "",
      items: [makeItem("aata-5", 8), makeItem("daal-chana", 20)],
    },
    {
      id: "ORD-2396",
      shopId: "shop-5",
      date: dateOffset(-3),
      status: "Confirmed",
      whatsappStatus: "Pending",
      createdBy: "Aarav Patel",
      notes: "Call on arrival",
      items: [makeItem("aata-30", 4), makeItem("daliya-400", 24), makeItem("pooha-500", 18)],
    },
    {
      id: "ORD-2395",
      shopId: "shop-2",
      date: dateOffset(-5),
      status: "Fulfilled",
      whatsappStatus: "Read",
      createdBy: "Nisha Shah",
      notes: "",
      items: [makeItem("aata-5", 14), makeItem("daal-toor", 10), makeItem("daliya-500", 12)],
    },
    {
      id: "ORD-2394",
      shopId: "shop-3",
      date: dateOffset(-8),
      status: "Cancelled",
      whatsappStatus: "Not sent",
      createdBy: "Aarav Patel",
      notes: "Shop requested cancellation",
      items: [makeItem("aata-30", 2)],
    },
  ];

  return { shops, products, orders };
}

export function getOrderTotals(order) {
  const quantity = order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const weight = order.items.reduce(
    (sum, item) => sum + Number(item.weight || 0) * Number(item.quantity || 0),
    0,
  );
  return { quantity, weight };
}

export function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}
