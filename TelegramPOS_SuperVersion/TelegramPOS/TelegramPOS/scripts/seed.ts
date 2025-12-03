import { db } from "../server/db";
import { paymentMethods, users } from "../shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("Seeding default payment methods...");

  const methods = [
    { name: "Gotowka", icon: "Banknote", isActive: true, sortOrder: 1 },
    { name: "Karta", icon: "CreditCard", isActive: true, sortOrder: 2 },
    { name: "BLIK", icon: "Smartphone", isActive: true, sortOrder: 3 },
  ];

  for (const method of methods) {
    try {
      await db.insert(paymentMethods).values(method).onConflictDoNothing();
    } catch (e) {
      console.log("Method already exists or error:", method.name);
    }
  }

  // --- Seed default cashier user ---
  console.log("Seeding default cashier user...");

  const username = "MARETTI";
  const rawPassword = "1312";
  const saltRounds = 10;
  const hashed = await bcrypt.hash(rawPassword, saltRounds);

  try {
    await db.insert(users).values({
      username,
      password: hashed,
    }).onConflictDoNothing();
    console.log("Default cashier created:", username);
  } catch (e) {
    console.log("User already exists or error:", e);
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed();
