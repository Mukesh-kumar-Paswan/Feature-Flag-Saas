const redisClient = require('./redisService');
const FeatureFlag = require('../models/FeatureFlag');

/**
 * Starts a background worker that polls Redis analytics counters
 * and flushes them to MongoDB using a Write-Behind pattern.
 */
function startAnalyticsWorker() {
  setInterval(async () => {
    try {
      // Retrieve all analytics keys matching the pattern
      const keys = await redisClient.keys('analytics:flag:*');
      if (!keys || keys.length === 0) {
        return;
      }

      // Fetch all counter values in one multi-get command
      const values = await redisClient.mGet(keys);

      const bulkOps = [];
      let totalSyncCount = 0;

      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const value = values[i];
        if (!value) continue;

        const count = parseInt(value, 10);
        if (isNaN(count) || count <= 0) continue;

        // Extract the flag ID from key (analytics:flag:<flagId>)
        const parts = key.split(':');
        const flagId = parts[2];

        if (flagId) {
          bulkOps.push({
            updateOne: {
              filter: { _id: flagId },
              update: { $inc: { evaluationCount: count } }
            }
          });
          totalSyncCount += count;
        }
      }

      if (bulkOps.length > 0) {
        // Perform bulk update in MongoDB
        await FeatureFlag.bulkWrite(bulkOps);

        // Delete the processed keys in Redis
        await redisClient.del(keys);

        console.log(`[Analytics Worker] Synced ${totalSyncCount} evaluations to MongoDB.`);
      }
    } catch (error) {
      console.error('Error running Analytics Worker sync:', error);
    }
  }, 10000);
}

module.exports = {
  startAnalyticsWorker
};
