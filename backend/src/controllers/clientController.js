const FeatureFlag = require('../models/FeatureFlag');
const redisClient = require('../services/redisService');
const hashEvaluator = require('../utils/hashEvaluator');

const getFlags = async (req, res) => {
  try {
    const { projectId } = req;
    const { environment, userId } = req.query;

    if (!environment) {
      return res.status(400).json({ error: 'Environment query parameter is required' });
    }

    const cacheKey = `flags:${projectId}:${environment}`;

    // Check Redis cache first
    let cachedFlags;
    try {
      cachedFlags = await redisClient.get(cacheKey);
    } catch (redisErr) {
      console.error('Redis error during cache retrieval:', redisErr);
    }

    let flags;
    if (cachedFlags) {
      console.log('Serving flags from Redis cache');
      flags = JSON.parse(cachedFlags);
    } else {
      console.log('Serving flags from MongoDB database');
      // Fetch from MongoDB if cache miss
      flags = await FeatureFlag.find({ projectId, environment });

      // Save to Redis with 60s TTL
      try {
        await redisClient.set(cacheKey, JSON.stringify(flags), { EX: 60 });
      } catch (redisErr) {
        console.error('Redis error during cache set:', redisErr);
      }
    }

    // Dynamically evaluate flags based on userId and rolloutPercentage.
    // Dynamic user hash evaluation must run on every single request,
    // regardless of whether flags were served from Redis cache or MongoDB.
    const evaluatedFlags = flags.map(flag => {
      const flagObj = typeof flag.toObject === 'function' ? flag.toObject() : { ...flag };
      
      if (flagObj.isActive) {
        const rolloutPercentage = flagObj.rolloutPercentage ?? 100;
        if (rolloutPercentage < 100) {
          if (!userId) {
            flagObj.isActive = false;
          } else {
            const hashValue = hashEvaluator(userId, flagObj.key);
            if (hashValue > rolloutPercentage) {
              flagObj.isActive = false;
            }
          }
        }
      }
      return flagObj;
    });

    res.status(200).json(evaluatedFlags);

    // Asynchronously update Redis evaluation counters
    for (const flag of evaluatedFlags) {
      if (flag._id) {
        redisClient.incr(`analytics:flag:${flag._id}`).catch((err) => {
          console.error(`Error incrementing evaluation count for flag ${flag._id}:`, err);
        });
      }
    }
  } catch (error) {
    console.error('Error fetching feature flags:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = {
  getFlags
};
