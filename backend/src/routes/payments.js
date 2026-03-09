import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getDb } from "../lib/db.js";
import {
  getUserCredits,
  getCreditHistory,
} from "../services/credits.js";

const router = Router();

const DODO_API_BASE = process.env.DODO_ENVIRONMENT === "live_mode"
  ? "https://live.dodopayments.com"
  : "https://test.dodopayments.com";

// Cache for products (refresh every 5 minutes)
let productsCache = null;
let productsCacheTime = 0;
const CACHE_TTL = 1 * 60 * 1000; // 5 minutes

/**
 * Fetch products from Dodo Payments API
 */
async function fetchDodoProducts() {
  // Return cached if valid
  // if (productsCache && Date.now() - productsCacheTime < CACHE_TTL) {
  //   return productsCache;
  // }

  try {
    const response = await fetch(`${DODO_API_BASE}/products`, {
      headers: {
        "Authorization": `Bearer ${process.env.DODO_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error("Failed to fetch Dodo products:", response.status);
      return productsCache || []; // Return stale cache if available
    }

    const data = await response.json();

    // Debug: log raw response
    console.log("Dodo products raw response:", JSON.stringify(data, null, 2));

    // Transform Dodo products to our format
    // Dodo returns { items: [...] } with price as direct integer
    const products = (data.items || data || [])
      .filter(p => !p.is_archived && !p.is_recurring) // Only active one-time products
      .map(p => ({
        id: p.product_id,
        name: p.name,
        description: p.description,
        // Get credits from metadata (you set this in Dodo dashboard)
        credits: extractCredits(p),
        price: p.price || 0,
        currency: p.currency || "USD",
        priceDisplay: formatPrice(p.price, p.currency),
        popular: p.name?.toLowerCase().includes("popular") || false,
        image: p.image,
      }));

    productsCache = products;
    productsCacheTime = Date.now();

    return products;
  } catch (error) {
    console.error("Error fetching Dodo products:", error);
    return productsCache || [];
  }
}

/**
 * Extract credits number from product metadata or name
 */
function extractCredits(product) {
  // First check metadata.credits (set in Dodo dashboard)
  if (product.metadata?.credits) {
    const credits = parseInt(product.metadata.credits, 10);
    if (!isNaN(credits)) return credits;
  }

  // Try to extract from name (e.g., "50 Credits", "100 Credit Pack")
  const nameMatch = product.name?.match(/(\d+)\s*credits?/i);
  if (nameMatch) {
    return parseInt(nameMatch[1], 10);
  }

  // Try to extract from description
  const descMatch = product.description?.match(/(\d+)\s*credits?/i);
  if (descMatch) {
    return parseInt(descMatch[1], 10);
  }

  // Default based on price (fallback) - price is in smallest currency unit
  const price = product.price || 0;
  if (price <= 10000) return 10;   // Up to $100 / ₹100
  if (price <= 50000) return 50;   // Up to $500 / ₹500
  if (price <= 100000) return 100; // Up to $1000 / ₹1000
  return 150;
}

/**
 * Format price for display
 */
function formatPrice(amount, currency = "USD") {
  if (amount === null || amount === undefined) return "Free";
  if (amount === 0) return "Free";

  try {
    const formatter = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

    // Dodo uses smallest currency unit (cents/paisa)
    return formatter.format(amount / 100);
  } catch (e) {
    // Fallback for unsupported currencies
    return `${currency || "$"}${(amount / 100).toFixed(2)}`;
  }
}

/**
 * GET /api/payments/packages
 * List available credit packages from Dodo
 */
router.get("/packages", async (req, res) => {
  try {
    const packages = await fetchDodoProducts();
    res.json({ packages });
  } catch (error) {
    console.error("Error getting packages:", error);
    res.status(500).json({ error: "Failed to fetch packages" });
  }
});

/**
 * GET /api/payments/credits
 * Get user's credit balance and transaction history
 */
router.get("/credits", requireAuth, (req, res) => {
  const userId = req.user.id;
  const credits = getUserCredits(userId);
  const history = getCreditHistory(userId);

  res.json({ credits, history });
});

/**
 * POST /api/payments/checkout
 * Create a Dodo Payments checkout session
 * Body: { productId: "pdt_xxx" } - Dodo product ID
 */
router.post("/checkout", requireAuth, async (req, res) => {
  const { productId } = req.body;
  const userId = req.user.id;

  if (!productId) {
    return res.status(400).json({ error: "productId is required" });
  }

  // Fetch products to get credits info
  const packages = await fetchDodoProducts();
  const pkg = packages.find(p => p.id === productId);

  if (!pkg) {
    return res.status(400).json({ error: "Invalid product" });
  }

  // Get user details for checkout
  const db = getDb();
  const user = db.prepare("SELECT email, name FROM users WHERE id = ?").get(userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const frontendUrl = process.env.CORS_ORIGIN?.split(",")[0] || "http://localhost:3000";

  try {
    // Create Dodo checkout session
    const response = await fetch(`${DODO_API_BASE}/checkouts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.DODO_API_KEY}`,
      },
      body: JSON.stringify({
        product_cart: [{
          product_id: productId,
          quantity: 1,
        }],
        customer: {
          email: user.email,
          name: user.name || user.email.split("@")[0],
        },
        payment_link: false,
        return_url: `${frontendUrl}/dashboard/credits?success=true`,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      console.error("Dodo checkout error:", errorData);
      return res.status(response.status).json({
        error: "Failed to create checkout session",
        details: errorData,
      });
    }

    const data = await response.json();

    // Debug: log Dodo checkout response
    console.log("Dodo checkout response:", JSON.stringify(data, null, 2));

    // Store pending checkout to map session -> user + product info
    // Dodo might return checkout_session_id or session_id
    const sessionId = data.checkout_session_id || data.session_id || data.id;

    if (sessionId) {
      db.prepare(`
        INSERT OR REPLACE INTO pending_checkouts (checkout_session_id, user_id, package_id, credits)
        VALUES (?, ?, ?, ?)
      `).run(sessionId, userId, productId, pkg.credits);
      console.log("Saved pending checkout:", sessionId, "for user:", userId, "credits:", pkg.credits);
    } else {
      console.warn("No checkout session ID in Dodo response!");
    }

    res.json({
      checkoutUrl: data.checkout_url || data.url,
      sessionId: sessionId,
    });
  } catch (error) {
    console.error("Checkout error:", error);
    res.status(500).json({ error: "Failed to create checkout session" });
  }
});

/**
 * GET /api/payments/verify
 * Verify a payment was successful (fallback if webhook fails)
 * Query: { paymentId: "pay_xxx" }
 */
router.get("/verify", requireAuth, async (req, res) => {
  const { paymentId } = req.query;

  if (!paymentId) {
    return res.status(400).json({ error: "paymentId is required" });
  }

  try {
    const response = await fetch(`${DODO_API_BASE}/payments/${paymentId}`, {
      headers: {
        "Authorization": `Bearer ${process.env.DODO_API_KEY}`,
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: "Payment not found" });
    }

    const payment = await response.json();

    res.json({
      status: payment.status,
      metadata: payment.metadata,
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({ error: "Failed to verify payment" });
  }
});

export default router;
