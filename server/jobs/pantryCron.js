import cron from 'node-cron';
import PantryItem from '../models/PantryItem.js';
import { getStatusTier } from '../utils/pantryCalculator.js';

const DAY_MS = 86400000;

export function startPantryCron() {
  const task = cron.schedule('0 0 * * *', async () => {
    try {
      const items = await PantryItem.find({}).lean();
      let critical = 0;
      for (const item of items) {
        const days = Math.max(
          0,
          Math.ceil((new Date(item.predictedRunOutDate).getTime() - Date.now()) / DAY_MS)
        );
        if (getStatusTier(days) === 'critical') critical += 1;
      }
      console.log(
        `[PantryCron] Midnight depletion refresh completed (${items.length} tracked, ${critical} critical).`
      );
    } catch (err) {
      console.error('[PantryCron] Refresh failed:', err.message);
    }
  });

  return task;
}
