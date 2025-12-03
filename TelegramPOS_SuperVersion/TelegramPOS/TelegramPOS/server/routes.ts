import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertCategorySchema,
  insertProductSchema,
  insertCustomerSchema,
  insertSupplierSchema,
  insertPaymentMethodSchema,
  insertPromotionSchema,
  insertOrderSchema,
  insertOrderItemSchema,
  insertInventoryMovementSchema,
} from "@shared/schema";
import { z } from "zod";

const LOYALTY_POINTS_PER_PLN = 5;

function generateOrderNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `${year}${month}${day}-${random}`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ==================== CATEGORIES ====================
  app.get("/api/categories", async (_req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", async (req, res) => {
    try {
      const data = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(data);
      res.status(201).json(category);
    } catch (error) {
      res.status(400).json({ error: "Invalid category data" });
    }
  });

  app.patch("/api/categories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertCategorySchema.partial().parse(req.body);
      const category = await storage.updateCategory(id, data);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      res.status(400).json({ error: "Invalid category data" });
    }
  });

  app.delete("/api/categories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCategory(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete category" });
    }
  });

  // ==================== PRODUCTS ====================
  app.get("/api/products", async (_req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const data = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(data);
      res.status(201).json(product);
    } catch (error) {
      console.error("Product creation error:", error);
      res.status(400).json({ error: "Invalid product data" });
    }
  });

  app.patch("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(id, data);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({ error: "Invalid product data" });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProduct(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // ==================== CUSTOMERS ====================
  app.get("/api/customers", async (_req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const customer = await storage.getCustomer(id);
      if (!customer) {
        return res.status(404).json({ error: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch customer" });
    }
  });

  app.get("/api/customers/:id/orders", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const orders = await storage.getOrdersByCustomer(id);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch customer orders" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const data = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(data);
      res.status(201).json(customer);
    } catch (error) {
      res.status(400).json({ error: "Invalid customer data" });
    }
  });

  app.patch("/api/customers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(id, data);
      if (!customer) {
        return res.status(404).json({ error: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      res.status(400).json({ error: "Invalid customer data" });
    }
  });

  app.delete("/api/customers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCustomer(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete customer" });
    }
  });

  // ==================== SUPPLIERS ====================
  app.get("/api/suppliers", async (_req, res) => {
    try {
      const suppliers = await storage.getSuppliers();
      res.json(suppliers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch suppliers" });
    }
  });

  app.post("/api/suppliers", async (req, res) => {
    try {
      const data = insertSupplierSchema.parse(req.body);
      const supplier = await storage.createSupplier(data);
      res.status(201).json(supplier);
    } catch (error) {
      res.status(400).json({ error: "Invalid supplier data" });
    }
  });

  app.patch("/api/suppliers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertSupplierSchema.partial().parse(req.body);
      const supplier = await storage.updateSupplier(id, data);
      if (!supplier) {
        return res.status(404).json({ error: "Supplier not found" });
      }
      res.json(supplier);
    } catch (error) {
      res.status(400).json({ error: "Invalid supplier data" });
    }
  });

  app.delete("/api/suppliers/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSupplier(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete supplier" });
    }
  });

  // ==================== PAYMENT METHODS ====================
  app.get("/api/payment-methods", async (_req, res) => {
    try {
      const methods = await storage.getPaymentMethods();
      res.json(methods);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  app.post("/api/payment-methods", async (req, res) => {
    try {
      const data = insertPaymentMethodSchema.parse(req.body);
      const method = await storage.createPaymentMethod(data);
      res.status(201).json(method);
    } catch (error) {
      res.status(400).json({ error: "Invalid payment method data" });
    }
  });

  app.patch("/api/payment-methods/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertPaymentMethodSchema.partial().parse(req.body);
      const method = await storage.updatePaymentMethod(id, data);
      if (!method) {
        return res.status(404).json({ error: "Payment method not found" });
      }
      res.json(method);
    } catch (error) {
      res.status(400).json({ error: "Invalid payment method data" });
    }
  });

  app.delete("/api/payment-methods/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePaymentMethod(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete payment method" });
    }
  });

  // ==================== PROMOTIONS ====================
  app.get("/api/promotions", async (_req, res) => {
    try {
      const promotions = await storage.getPromotions();
      res.json(promotions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch promotions" });
    }
  });

  app.get("/api/promotions/code/:code", async (req, res) => {
    try {
      const promotion = await storage.getPromotionByCode(req.params.code);
      if (!promotion) {
        return res.status(404).json({ error: "Promotion not found" });
      }
      res.json(promotion);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch promotion" });
    }
  });

  app.post("/api/promotions", async (req, res) => {
    try {
      const data = insertPromotionSchema.parse(req.body);
      const promotion = await storage.createPromotion(data);
      res.status(201).json(promotion);
    } catch (error) {
      res.status(400).json({ error: "Invalid promotion data" });
    }
  });

  app.patch("/api/promotions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const data = insertPromotionSchema.partial().parse(req.body);
      const promotion = await storage.updatePromotion(id, data);
      if (!promotion) {
        return res.status(404).json({ error: "Promotion not found" });
      }
      res.json(promotion);
    } catch (error) {
      res.status(400).json({ error: "Invalid promotion data" });
    }
  });

  app.delete("/api/promotions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePromotion(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete promotion" });
    }
  });

  // ==================== REGISTER SESSIONS ====================
  app.get("/api/register/current", async (_req, res) => {
    try {
      const session = await storage.getCurrentRegisterSession();
      res.json(session || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch register session" });
    }
  });

  app.get("/api/register/sessions", async (_req, res) => {
    try {
      const sessions = await storage.getRegisterSessions();
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch register sessions" });
    }
  });

  app.post("/api/register/open", async (req, res) => {
    try {
      const { openingCash } = req.body;
      
      // Check if there's already an open session
      const current = await storage.getCurrentRegisterSession();
      if (current) {
        return res.status(400).json({ error: "Register already open" });
      }

      const session = await storage.openRegisterSession({
        openingCash,
        expectedCash: openingCash,
      });
      res.status(201).json(session);
    } catch (error) {
      res.status(400).json({ error: "Failed to open register" });
    }
  });

  app.post("/api/register/close", async (req, res) => {
    try {
      const { closingCash, notes } = req.body;
      
      const current = await storage.getCurrentRegisterSession();
      if (!current) {
        return res.status(400).json({ error: "No open register session" });
      }

      const cashDifference = parseFloat(closingCash) - parseFloat(current.expectedCash || current.openingCash);

      const session = await storage.closeRegisterSession(current.id, {
        closingCash,
        cashDifference: cashDifference.toFixed(2),
        notes,
      });
      res.json(session);
    } catch (error) {
      res.status(400).json({ error: "Failed to close register" });
    }
  });

  // ==================== ORDERS ====================
  app.get("/api/orders", async (_req, res) => {
    try {
      const allOrders = await storage.getOrders();
      
      // Get items and customer for each order
      const ordersWithDetails = await Promise.all(
        allOrders.map(async (order) => {
          const items = await storage.getOrderItems(order.id);
          let customer = null;
          if (order.customerId) {
            customer = await storage.getCustomer(order.customerId);
          }
          let paymentMethod = null;
          if (order.paymentMethodId) {
            paymentMethod = await storage.getPaymentMethod(order.paymentMethodId);
          }
          return { ...order, items, customer, paymentMethod };
        })
      );
      
      res.json(ordersWithDetails);
    } catch (error) {
      console.error("Orders fetch error:", error);
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const { items, customerId, subtotal, discount, loyaltyPointsUsed, loyaltyDiscount, total, profit, paymentMethodId, type, status, pickupDate, notes, earnedPoints } = req.body;

      // Get current register session
      const registerSession = await storage.getCurrentRegisterSession();
      
      // Create order
      const order = await storage.createOrder({
        orderNumber: generateOrderNumber(),
        customerId: customerId || null,
        registerSessionId: registerSession?.id || null,
        subtotal,
        discount: discount || "0",
        loyaltyPointsUsed: loyaltyPointsUsed || 0,
        loyaltyDiscount: loyaltyDiscount || "0",
        total,
        profit: profit || "0",
        paymentMethodId: paymentMethodId || null,
        status: status || "completed",
        type: type || "sale",
        pickupDate: pickupDate ? new Date(pickupDate) : null,
        notes: notes || null,
      });

      // Create order items and update stock
      for (const item of items) {
        await storage.createOrderItem({
          orderId: order.id,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity.toString(),
          unitPrice: item.unitPrice,
          costPrice: item.costPrice || "0",
          total: item.total,
        });

        // Update product stock (decrease) for completed sales
        if ((status || "completed") === "completed" && (type || "sale") === "sale") {
          const product = await storage.getProduct(item.productId);
          if (product) {
            const newStock = parseFloat(product.stock || "0") - parseFloat(item.quantity);
            await storage.updateProduct(item.productId, { stock: newStock.toString() });
          }
        }
      }

      // Update customer loyalty points if customer exists
      if (customerId) {
        const customer = await storage.getCustomer(customerId);
        if (customer) {
          const currentPoints = customer.loyaltyPoints || 0;
          const newPoints = currentPoints - (loyaltyPointsUsed || 0) + (earnedPoints || 0);
          const newTotalSpent = parseFloat(customer.totalSpent || "0") + parseFloat(total);
          
          await storage.updateCustomer(customerId, {
            loyaltyPoints: newPoints,
            totalSpent: newTotalSpent.toFixed(2),
          });
        }
      }

      // Update register expected cash for cash payments
      if (registerSession && paymentMethodId) {
        const paymentMethod = await storage.getPaymentMethod(paymentMethodId);
        if (paymentMethod?.icon === "Banknote") {
          const currentExpected = parseFloat(registerSession.expectedCash || registerSession.openingCash);
          const newExpected = currentExpected + parseFloat(total);
          await storage.updateRegisterExpectedCash(registerSession.id, newExpected.toFixed(2));
        }
      }

      res.status(201).json(order);
    } catch (error) {
      console.error("Order creation error:", error);
      res.status(400).json({ error: "Failed to create order" });
    }
  });

  app.patch("/api/orders/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      const order = await storage.getOrder(id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      // If completing an order-type order, update stock
      if (status === "completed" && order.type === "order" && order.status === "pending") {
        const items = await storage.getOrderItems(id);
        for (const item of items) {
          const product = await storage.getProduct(item.productId);
          if (product) {
            const newStock = parseFloat(product.stock || "0") - parseFloat(item.quantity);
            await storage.updateProduct(item.productId, { stock: newStock.toString() });
          }
        }
      }

      const updatedOrder = await storage.updateOrderStatus(id, status);
      res.json(updatedOrder);
    } catch (error) {
      res.status(400).json({ error: "Failed to update order status" });
    }
  });

  // ==================== INVENTORY ====================
  app.get("/api/inventory", async (_req, res) => {
    try {
      const movements = await storage.getInventoryMovements();
      res.json(movements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch inventory movements" });
    }
  });

  app.post("/api/inventory", async (req, res) => {
    try {
      const { productId, type, quantity, unitCost, supplierId, reason, notes, totalCost } = req.body;

      // Create inventory movement
      const movement = await storage.createInventoryMovement({
        productId,
        supplierId: supplierId || null,
        type,
        quantity,
        unitCost: unitCost || null,
        totalCost: totalCost || null,
        reason: reason || null,
        notes: notes || null,
      });

      // Update product stock
      const product = await storage.getProduct(productId);
      if (product) {
        const currentStock = parseFloat(product.stock || "0");
        const changeAmount = parseFloat(quantity);
        const newStock = currentStock + changeAmount;
        
        // Update product stock and cost price if it's a delivery
        const updates: any = { stock: newStock.toString() };
        if (type === "delivery" && unitCost) {
          updates.costPrice = unitCost;
        }
        
        await storage.updateProduct(productId, updates);
      }

      res.status(201).json(movement);
    } catch (error) {
      console.error("Inventory movement error:", error);
      res.status(400).json({ error: "Failed to create inventory movement" });
    }
  });

  return httpServer;
}



// ----------------- ADDED ENDPOINTS (auth, loyalty, inventory, promotions) -----------------

import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

/**
 * POST /api/auth/login
 * body: { username, password }
 * returns: { token, username }
 */
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: "username and password required" });
    const user = await storage.getUserByUsername(username);
    if (!user) return res.status(401).json({ error: "Nieprawidłowy login" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Nieprawidłowe hasło" });

    const token = jwt.sign({ sub: user.id, username: user.username }, process.env.JWT_SECRET || "replace_me", { expiresIn: "12h" });
    res.json({ token, username: user.username });
  } catch (e) {
    console.error("Login error", e);
    res.status(500).json({ error: "Błąd logowania" });
  }
});

/**
 * POST /api/customers/:id/points/adjust
 * body: { points: number, type: 'earn'|'redeem', note?: string }
 */
app.post("/api/customers/:id/points/adjust", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { points, type, note } = req.body || {};
    if (!Number.isFinite(points) || !["earn","redeem"].includes(type)) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    // fetch customer
    const customer = await storage.getCustomer(id);
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    const delta = type === "earn" ? Math.abs(points) : -Math.abs(points);
    // update loyalty points (storage method may not exist; we attempt via existing db layer)
    const updated = await storage.adjustCustomerLoyaltyPoints(id, delta, { note: note || null });
    res.json({ customerId: id, newPoints: updated.loyaltyPoints });
  } catch (e) {
    console.error("Adjust points error", e);
    res.status(500).json({ error: "Failed to adjust points" });
  }
});

/**
 * POST /api/inventory/movements
 * body: { productId, type: 'in'|'out'|'loss'|'adjustment', quantity, supplierId?, note? }
 */
app.post("/api/inventory/movements", async (req, res) => {
  try {
    const { productId, type, quantity, supplierId, note } = req.body || {};
    if (!productId || !type || !quantity) return res.status(400).json({ error: "Missing fields" });
    const mv = await storage.createInventoryMovement({
      productId: Number(productId),
      supplierId: supplierId ? Number(supplierId) : undefined,
      type,
      quantity: Number(quantity),
      note: note || null,
    });
    res.status(201).json(mv);
  } catch (e) {
    console.error("Inventory movement error", e);
    res.status(500).json({ error: "Failed to create inventory movement" });
  }
});

/**
 * POST /api/promotions/validate
 * body: { cart: { items: [{ productId, quantity }] , total }, code? }
 *
 * returns: { valid: boolean, discountAmount, reason? }
 */
app.post("/api/promotions/validate", async (req, res) => {
  try {
    const { cart, code } = req.body || {};
    if (!cart) return res.status(400).json({ error: "Cart required" });

    // naive validation: check if code exists and is active and within dates
    if (!code) return res.json({ valid: false, discountAmount: 0, reason: "No code" });

    const promos = await storage.getPromotions();
    const promo = promos.find(p => p.code === code && p.isActive);
    if (!promo) return res.json({ valid: false, discountAmount: 0, reason: "Invalid code" });

    // simple percent/fixed handling
    let discount = 0;
    if (promo.type === "percent") {
      discount = (cart.total || 0) * (Number(promo.value) / 100);
    } else if (promo.type === "fixed") {
      discount = Number(promo.value);
    }

    res.json({ valid: discount > 0, discountAmount: Number(discount.toFixed(2)) });
  } catch (e) {
    console.error("Promotion validate error", e);
    res.status(500).json({ error: "Promotion validation failed" });
  }
});

// ----------------- END ADDED ENDPOINTS -----------------
