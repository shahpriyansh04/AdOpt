import { Router } from "express";
import { Webhook } from "standardwebhooks";
import { addCredits } from "../services/credits.js";
import { getDb } from "../lib/db.js";

const router = Router();

/**
 * POST /api/webhooks/dodo
 * Handle Dodo Payments webhook events
 */
router.post("/dodo", async (req, res) => {
  const webhookSecret = process.env.DODO_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    console.error("DODO_WEBHOOK_SECRET not configured");
    return res.status(500).json({ error: "Webhook not configured" });
  }
  
  try {
    // Get raw body as string - express.raw() gives us a Buffer
    let rawBody;
    if (Buffer.isBuffer(req.body)) {
      rawBody = req.body.toString("utf8");
    } else if (typeof req.body === "string") {
      rawBody = req.body;
    } else {
      rawBody = JSON.stringify(req.body);
    }
    
    // Log for debugging
    console.log("Webhook received - headers:", {
      "webhook-id": req.headers["webhook-id"],
      "webhook-signature": req.headers["webhook-signature"]?.substring(0, 50) + "...",
      "webhook-timestamp": req.headers["webhook-timestamp"],
    });
    
    // Verify webhook signature
    let verified = false;
    const webhookHeaders = {
      "webhook-id": req.headers["webhook-id"],
      "webhook-signature": req.headers["webhook-signature"],
      "webhook-timestamp": req.headers["webhook-timestamp"],
    };
    
    try {
      const webhook = new Webhook(webhookSecret);
      await webhook.verify(rawBody, webhookHeaders);
      verified = true;
      console.log("Webhook signature verified successfully");
    } catch (verifyError) {
      console.error("Signature verification failed:", verifyError.message);
      
      // For development: allow skipping verification
      if (process.env.SKIP_WEBHOOK_VERIFY === "true") {
        console.warn("⚠️ SKIPPING webhook verification (dev mode)");
        verified = true;
      } else {
        throw verifyError;
      }
    }
    
    if (!verified) {
      return res.status(401).json({ error: "Invalid signature" });
    }
    
    // Parse payload
    const payload = JSON.parse(rawBody);
    console.log("Dodo webhook event:", payload.type);
    
    // Handle different event types
    switch (payload.type) {
      case "payment.succeeded": {
        await handlePaymentSucceeded(payload);
        break;
      }
      case "payment.failed": {
        console.log("Payment failed:", payload.data?.payment_id);
        break;
      }
      default: {
        console.log("Unhandled webhook event:", payload.type);
      }
    }
    
    // Always respond 200 to acknowledge receipt
    res.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    res.status(400).json({ error: "Webhook processing failed" });
  }
});

/**
 * Handle successful payment - add credits to user
 */
async function handlePaymentSucceeded(payload) {
  const data = payload.data;
  const paymentId = data?.payment_id;
  const checkoutSessionId = data?.checkout_session_id;
  const customerEmail = data?.customer?.email;
  
  console.log("Processing payment:", { paymentId, checkoutSessionId, customerEmail });
  
  // Check if this payment was already processed (idempotency)
  const db = getDb();
  const existing = db.prepare(
    "SELECT id FROM credit_transactions WHERE reference_id = ? AND type = 'purchase'"
  ).get(paymentId);
  
  if (existing) {
    console.log("Payment already processed:", paymentId);
    return;
  }
  
  // Try to find user and credits from pending_checkouts table
  let userId = null;
  let creditsToAdd = 0;
  let productId = null;
  
  const pendingCheckout = db.prepare(
    "SELECT user_id, package_id, credits FROM pending_checkouts WHERE checkout_session_id = ?"
  ).get(checkoutSessionId);
  
  if (pendingCheckout) {
    userId = pendingCheckout.user_id;
    productId = pendingCheckout.package_id;
    creditsToAdd = pendingCheckout.credits || 0;
    console.log("Found pending checkout:", { userId, productId, creditsToAdd });
  } else {
    // Fallback: try to find user by email
    if (customerEmail) {
      const user = db.prepare("SELECT id FROM users WHERE email = ?").get(customerEmail);
      if (user) {
        userId = user.id;
        console.log("Found user by email:", userId);
      }
    }
  }
  
  // Also check metadata (in case Dodo passes it)
  const metadata = data?.metadata || {};
  if (!userId && metadata.user_id) {
    userId = parseInt(metadata.user_id, 10);
  }
  if (!creditsToAdd && metadata.credits) {
    creditsToAdd = parseInt(metadata.credits, 10);
  }
  
  // Fallback: Look up credits from product_cart if available
  if (!creditsToAdd && data?.product_cart?.length > 0) {
    const productId = data.product_cart[0]?.product_id;
    if (productId) {
      console.log("Looking up product credits for:", productId);
      try {
        const DODO_API_BASE = process.env.DODO_ENVIRONMENT === "live_mode"
          ? "https://live.dodopayments.com"
          : "https://test.dodopayments.com";
        
        const productRes = await fetch(`${DODO_API_BASE}/products/${productId}`, {
          headers: { "Authorization": `Bearer ${process.env.DODO_API_KEY}` }
        });
        
        if (productRes.ok) {
          const product = await productRes.json();
          if (product.metadata?.credits) {
            creditsToAdd = parseInt(product.metadata.credits, 10);
            console.log("Found credits from product metadata:", creditsToAdd);
          }
        }
      } catch (e) {
        console.error("Failed to fetch product:", e);
      }
    }
  }
  
  if (!userId) {
    console.error("Could not identify user for payment:", paymentId, "email:", customerEmail);
    return;
  }
  
  // If we still don't have credits, log error and return
  // DO NOT use amount as credits - that's a bug waiting to happen
  if (!creditsToAdd) {
    console.error("Could not determine credits for payment:", paymentId);
    console.error("Payment data:", JSON.stringify({ 
      checkoutSessionId, 
      metadata,
      product_cart: data?.product_cart,
      total_amount: data?.total_amount 
    }));
    return;
  }
  
  // Add credits to user
  const newBalance = addCredits(
    userId,
    creditsToAdd,
    paymentId,
    `Purchased ${creditsToAdd} credits`
  );
  
  console.log(`✅ Added ${creditsToAdd} credits to user ${userId}. New balance: ${newBalance}`);
  
  // Clean up pending checkout
  if (checkoutSessionId) {
    db.prepare("DELETE FROM pending_checkouts WHERE checkout_session_id = ?").run(checkoutSessionId);
  }
}

export default router;
