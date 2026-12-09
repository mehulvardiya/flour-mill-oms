import "./globals.css";

export const metadata = {
  title: "Purvik Gold | Order Management",
  description:
    "Manage Purvik Gold shops, products, daily orders, and quantity reports.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
