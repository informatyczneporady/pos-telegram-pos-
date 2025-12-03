/**
 * Cloudflare Worker API for TelegramPOS (D1-backed)
 * This is a minimal implementation providing the essential endpoints:
 * - POST /api/auth/login      {username, password}
 * - POST /api/customers/:id/points/adjust  {points, type}
 * - POST /api/inventory/movements  {productId, type, quantity, supplierId?, note?}
 * - POST /api/promotions/validate  { cart, code }
 * - POST /api/orders  { customerId, items, total, paymentMethod }
 * - GET  /api/products
 *
 * Bindings required in wrangler.toml: d1 database named "TELEGRAMPOS_DB"
 *
 * NOTE: For simplicity and speed this example stores passwords in plain text.
 * For production, use proper hashing and secrets.
 */

export interface Env {
  TELEGRAMPOS_DB: D1Database;
  // Add KV or other bindings if needed
}

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export default {
  async fetch(request: Request, env: Env) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      const method = request.method.toUpperCase();

      // Route handling
      if (method === "POST" && path === "/api/auth/login") {
        const body = await request.json();
        const { username, password } = body || {};
        if (!username || !password) return jsonResponse({ error: "username & password required" }, 400);
        const row = await env.TELEGRAMPOS_DB.prepare("SELECT id, username, password FROM users WHERE username = ?").bind(username).first();
        if (!row) return jsonResponse({ error: "Invalid credentials" }, 401);
        if (row.password !== password) return jsonResponse({ error: "Invalid credentials" }, 401);
        // simple token (for demo only)
        const token = btoa(JSON.stringify({ sub: row.id, username: row.username }));
        return jsonResponse({ token, username: row.username });
      }

      if (method === "POST" && path.match(/^\/api\/customers\/\d+\/points\/adjust$/)) {
        const id = Number(path.split("/")[3]);
        const body = await request.json();
        const { points, type, note } = body || {};
        if (!Number.isFinite(points) || !["earn","redeem"].includes(type)) return jsonResponse({ error: "Invalid payload" }, 400);
        const cust = await env.TELEGRAMPOS_DB.prepare("SELECT id, loyalty_points FROM customers WHERE id = ?").bind(id).first();
        if (!cust) return jsonResponse({ error: "Customer not found" }, 404);
        const delta = type === "earn" ? Math.abs(points) : -Math.abs(points);
        const newPoints = Math.max(0, (cust.loyalty_points || 0) + delta);
        await env.TELEGRAMPOS_DB.prepare("UPDATE customers SET loyalty_points = ? WHERE id = ?").bind(newPoints, id).run();
        await env.TELEGRAMPOS_DB.prepare("INSERT INTO loyalty_transactions (customer_id, points, type, note) VALUES (?, ?, ?, ?)").bind(id, delta, type, note || null).run();
        return jsonResponse({ customerId: id, newPoints });
      }

      if (method === "POST" && path === "/api/inventory/movements") {
        const body = await request.json();
        const { productId, type, quantity, supplierId, note } = body || {};
        if (!productId || !type || !quantity) return jsonResponse({ error: "Missing fields" }, 400);
        await env.TELEGRAMPOS_DB.prepare("INSERT INTO inventory_movements (product_id, supplier_id, type, quantity, note) VALUES (?, ?, ?, ?, ?)").bind(productId, supplierId || null, type, quantity, note || null).run();
        // update stock (simple approach: sum of in - out - loss)
        // For simplicity, we recompute stock from inventory_movements
        const res = await env.TELEGRAMPOS_DB.prepare("SELECT COALESCE(SUM(CASE WHEN type IN ('in') THEN quantity WHEN type IN ('out','loss') THEN -quantity ELSE 0 END),0) as stock FROM inventory_movements WHERE product_id = ?").bind(productId).first();
        await env.TELEGRAMPOS_DB.prepare("UPDATE products SET stock = ? WHERE id = ?").bind(res.stock || 0, productId).run();
        return jsonResponse({ ok: true, stock: res.stock || 0 }, 201);
      }

      if (method === "POST" && path === "/api/promotions/validate") {
        const body = await request.json();
        const { cart, code } = body || {};
        if (!cart) return jsonResponse({ error: "Cart required" }, 400);
        if (!code) return jsonResponse({ valid: false, discountAmount: 0, reason: "No code" });
        const promo = await env.TELEGRAMPOS_DB.prepare("SELECT * FROM promotions WHERE code = ? AND is_active = 1").bind(code).first();
        if (!promo) return jsonResponse({ valid: false, discountAmount: 0, reason: "Invalid code" });
        let discount = 0;
        if (promo.type === "percent") discount = (cart.total || 0) * (promo.value / 100);
        else if (promo.type === "fixed") discount = promo.value;
        return jsonResponse({ valid: discount > 0, discountAmount: Number(discount.toFixed(2)) });
      }

      if (method === "POST" && path === "/api/orders") {
        const body = await request.json();
        const { customerId, items, total, paymentMethod } = body || {};
        // create order
        const r = await env.TELEGRAMPOS_DB.prepare("INSERT INTO orders (customer_id, total, payment_method, status, created_at) VALUES (?, ?, ?, 'paid', CURRENT_TIMESTAMP)").bind(customerId || null, total || 0, paymentMethod || 'unknown').run();
        const orderId = r.lastInsertRowId || null;
        if (items && Array.isArray(items)) {
          for (const it of items) {
            await env.TELEGRAMPOS_DB.prepare("INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?)")
              .bind(orderId, it.productId, it.productName || "", it.quantity, it.unitPrice, (it.quantity * it.unitPrice)).run();
            // decrement stock
            await env.TELEGRAMPOS_DB.prepare("INSERT INTO inventory_movements (product_id, type, quantity, note) VALUES (?, 'out', ?, ?)").bind(it.productId, it.quantity, `Sale order ${orderId}`).run();
          }
        }
        return jsonResponse({ ok: true, orderId }, 201);
      }

      if (method === "GET" && path === "/api/products") {
        const rows = await env.TELEGRAMPOS_DB.prepare("SELECT id, name, price, stock FROM products ORDER BY id").all();
        return jsonResponse({ products: rows.results || [] });
      }

      // fallback - serve simple message
      return new Response("TelegramPOS Worker: send requests to /api/*", { status: 200 });
    } catch (e) {
      return jsonResponse({ error: String(e) }, 500);
    }
  }
};
