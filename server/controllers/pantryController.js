import mongoose from 'mongoose';
import PantryItem from '../models/PantryItem.js';
import { enrichPantryItem } from '../utils/pantryCalculator.js';

const DAY_MS = 86400000;

function formatEnrichedPantryDoc(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const populatedProduct =
    plain.productId && typeof plain.productId === 'object' ? plain.productId : null;
  if (!populatedProduct) return null;

  return enrichPantryItem(
    {
      ...plain,
      productId: String(populatedProduct._id),
    },
    populatedProduct
  );
}

export async function getPantry(req, res, next) {
  try {
    const records = await PantryItem.find({ userId: req.user._id })
      .populate('productId')
      .lean();

    const items = records
      .map(formatEnrichedPantryDoc)
      .filter(Boolean)
      .sort((a, b) => a.estimatedDaysRemaining - b.estimatedDaysRemaining);

    const criticalItems = items.filter((i) => i.statusTier === 'critical');
    const lowItems = items.filter((i) => i.statusTier === 'low');
    const estimatedCriticalRestockCost = criticalItems.reduce(
      (sum, i) => sum + (i.product?.price || 0),
      0
    );

    const summary = {
      criticalCount: criticalItems.length,
      lowCount: lowItems.length,
      estimatedCriticalRestockCost,
    };

    return res.json({
      items,
      summary,
      ...summary,
    });
  } catch (err) {
    return next(err);
  }
}

export async function snoozePantryItem(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }

    const existing = await PantryItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }
    if (String(existing.userId) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: cannot modify another user pantry item.' });
    }

    const baseMs = Math.max(
      Date.now(),
      new Date(existing.predictedRunOutDate).getTime(),
      existing.isSnoozedUntil ? new Date(existing.isSnoozedUntil).getTime() : 0
    );
    const snoozedDate = new Date(baseMs + 4 * DAY_MS);

    existing.predictedRunOutDate = snoozedDate;
    existing.isSnoozedUntil = snoozedDate;
    await existing.save();
    await existing.populate('productId');

    return res.json(formatEnrichedPantryDoc(existing));
  } catch (err) {
    return next(err);
  }
}

export async function markPantryDepleted(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }

    const existing = await PantryItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Pantry item not found.' });
    }
    if (String(existing.userId) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: cannot modify another user pantry item.' });
    }

    const boostedBurnRate = Number(
      ((Number(existing.calculatedDailyBurnRate) || 0.1) * 1.2).toFixed(4)
    );

    existing.predictedRunOutDate = new Date();
    existing.isSnoozedUntil = null;
    existing.calculatedDailyBurnRate = boostedBurnRate;
    await existing.save();
    await existing.populate('productId');

    return res.json(formatEnrichedPantryDoc(existing));
  } catch (err) {
    return next(err);
  }
}
