import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import PantryItem from '../models/PantryItem.js';
import { calculateUpdatedBurnRate } from '../utils/pantryCalculator.js';

const DAY_MS = 86400000;
const VALID_SOURCES = new Set(['ai_meal_planner', 'pantry_restock', 'manual']);
const VALID_SLOTS = ['Express 30 mins', 'Morning 7-9 AM', 'Evening 6-8 PM'];

export async function placeOrder(req, res, next) {
  try {
    const {
      items,
      deliverySlot = 'Express 30 mins',
      orderSource = 'manual',
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }

    const normalizedLines = [];
    for (const line of items) {
      const productId = String(line?.productId || line?._id || '').trim();
      const qty = Number(line?.qty ?? line?.quantity);
      if (!productId || !mongoose.Types.ObjectId.isValid(productId) || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          error: 'Each item requires a valid productId and integer qty >= 1.',
        });
      }
      normalizedLines.push({ productId, qty });
    }

    // Aggregate quantities per productId & validate all products exist
    const aggregatedQty = new Map();
    for (const line of normalizedLines) {
      aggregatedQty.set(line.productId, (aggregatedQty.get(line.productId) || 0) + line.qty);
    }

    const uniqueIds = Array.from(aggregatedQty.keys());
    const foundProducts = await Product.find({ _id: { $in: uniqueIds } }).lean();
    const productMap = new Map(foundProducts.map((p) => [String(p._id), p]));

    for (const productId of uniqueIds) {
      if (!productMap.has(productId)) {
        return res.status(400).json({ error: `Product not found: ${productId}` });
      }
    }

    // Atomic stock deduction with Rollback Guard
    const decremented = [];
    for (const [productId, requiredQty] of aggregatedQty.entries()) {
      const updatedProd = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: requiredQty } },
        { $inc: { stock: -requiredQty } },
        { returnDocument: 'after' }
      );

      if (!updatedProd) {
        if (decremented.length > 0) {
          await Promise.all(
            decremented.map((d) =>
              Product.updateOne({ _id: d.productId }, { $inc: { stock: d.qty } })
            )
          );
        }
        const target = productMap.get(productId);
        return res.status(400).json({
          error: `Insufficient stock for ${target?.name || productId}: requested ${requiredQty}, available ${target?.stock ?? 0}.`,
        });
      }

      decremented.push({ productId, qty: requiredQty });
    }

    const orderItems = normalizedLines.map(({ productId, qty }) => {
      const product = productMap.get(productId);
      return {
        productId: product._id,
        name: product.name,
        qty,
        priceAtPurchase: product.price,
        proteinAtPurchase: product.nutritionPerUnit?.proteinGrams || 0,
      };
    });

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.priceAtPurchase * item.qty,
      0
    );
    const totalProteinGrams = orderItems.reduce(
      (sum, item) => sum + item.proteinAtPurchase * item.qty,
      0
    );

    const now = new Date();
    const createdOrder = await Order.create({
      userId: req.user._id,
      items: orderItems,
      totalAmount,
      totalProteinGrams,
      orderSource: VALID_SOURCES.has(orderSource) ? orderSource : 'manual',
      deliverySlot: VALID_SLOTS.includes(deliverySlot) ? deliverySlot : 'Express 30 mins',
      status: 'Order Placed',
    });

    // Upsert PantryItem burn-rate tracking for each purchased product
    for (const [productId, qty] of aggregatedQty.entries()) {
      const product = productMap.get(productId);
      const defaultBurn = product?.avgDailyConsumptionUnits || 0.1;

      const existing = await PantryItem.findOne({
        userId: req.user._id,
        productId,
      });

      if (existing) {
        const smoothedRate = calculateUpdatedBurnRate({
          previousRate: existing.calculatedDailyBurnRate || defaultBurn,
          lastQuantityBought: existing.lastQuantityBought || 1,
          lastPurchasedDate: existing.lastPurchasedDate,
          newPurchaseDate: now,
          defaultRate: defaultBurn,
        });
        const daysSupply = Math.max(1, Math.round(qty / Math.max(0.01, smoothedRate)));

        existing.lastPurchasedDate = now;
        existing.lastQuantityBought = qty;
        existing.purchaseHistory.push({ date: now, qty });
        existing.calculatedDailyBurnRate = smoothedRate;
        existing.predictedRunOutDate = new Date(now.getTime() + daysSupply * DAY_MS);
        existing.isSnoozedUntil = null;
        await existing.save();
      } else {
        const daysSupply = Math.max(1, Math.round(qty / Math.max(0.01, defaultBurn)));
        await PantryItem.create({
          userId: req.user._id,
          productId,
          lastPurchasedDate: now,
          lastQuantityBought: qty,
          purchaseHistory: [{ date: now, qty }],
          calculatedDailyBurnRate: defaultBurn,
          predictedRunOutDate: new Date(now.getTime() + daysSupply * DAY_MS),
          isSnoozedUntil: null,
        });
      }
    }

    return res.status(201).json({ order: createdOrder.toObject() });
  } catch (err) {
    return next(err);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ count: orders.length, orders });
  } catch (err) {
    return next(err);
  }
}
