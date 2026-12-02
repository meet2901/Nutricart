const DAY_MS = 86400000;

export function calculateUpdatedBurnRate({
  previousRate,
  lastQuantityBought,
  lastPurchasedDate,
  newPurchaseDate,
  defaultRate = 0.1,
}) {
  if (!lastPurchasedDate || !previousRate) {
    return Number((Number(defaultRate) || 0.1).toFixed(4));
  }

  const daysElapsed = Math.max(
    1,
    (new Date(newPurchaseDate).getTime() - new Date(lastPurchasedDate).getTime()) / DAY_MS
  );
  const observedRate = (Number(lastQuantityBought) || 1) / daysElapsed;
  return Number((0.7 * observedRate + 0.3 * Number(previousRate)).toFixed(4));
}

export function getStatusTier(estimatedDaysRemaining) {
  if (estimatedDaysRemaining <= 2) return 'critical';
  if (estimatedDaysRemaining <= 5) return 'low';
  return 'good';
}

export function enrichPantryItem(pantryItem, product) {
  const effectiveTarget =
    pantryItem.isSnoozedUntil &&
    new Date(pantryItem.isSnoozedUntil).getTime() >
      new Date(pantryItem.predictedRunOutDate).getTime()
      ? pantryItem.isSnoozedUntil
      : pantryItem.predictedRunOutDate;

  const rawDays = Math.ceil((new Date(effectiveTarget).getTime() - Date.now()) / DAY_MS);
  const estimatedDaysRemaining = rawDays <= 0 ? 0 : rawDays;
  const statusTier = getStatusTier(estimatedDaysRemaining);

  const qtyBought = Number(pantryItem.lastQuantityBought) || 1;
  const burnRate = Math.max(0.01, Number(pantryItem.calculatedDailyBurnRate) || 0.1);
  const avgReorderDays = Math.max(1, Math.round(qtyBought / burnRate));

  return {
    ...pantryItem,
    product: product || null,
    estimatedDaysRemaining,
    statusTier,
    avgReorderDays,
  };
}
