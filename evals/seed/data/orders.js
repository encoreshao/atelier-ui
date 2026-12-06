// Deterministic sample data: 2,000 orders. Exposes window.ORDERS.
(() => {
  const customers = ["Brasserie Nord", "Café Lune", "The Fig Tree", "Osteria Due", "Harbour Kitchen", "Le Petit Four", "Smokehouse 9", "Green Bowl", "Maison Blanche", "Noodle Bar Ueno"];
  const statuses = ["pending", "confirmed", "shipped", "delivered", "late", "short"];
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  window.ORDERS = Array.from({ length: 2000 }, (_, i) => ({
    id: `LD-${String(10000 + i)}`,
    customer: customers[Math.floor(rand() * customers.length)],
    status: statuses[Math.floor(rand() * statuses.length)],
    items: 1 + Math.floor(rand() * 40),
    total: Math.round(rand() * 480000) / 100,
    created: new Date(Date.UTC(2026, 10, 1) + Math.floor(rand() * 35 * 864e5)).toISOString().slice(0, 10),
  }));
})();
