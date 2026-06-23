const crypto = require('crypto');

/**
 * Evaluates whether a user falls within the rollout percentage for a given feature flag.
 * @param {string} userId - The unique identifier of the user.
 * @param {string} flagKey - The key of the feature flag.
 * @returns {number} An integer between 1 and 100.
 */
function evaluateHash(userId, flagKey) {
  // Concatenate flagKey + userId
  const input = flagKey + userId;
  
  // Create an MD5 hash of this string
  const hash = crypto.createHash('md5').update(input).digest('hex');
  
  // Convert the first 8 characters of the hex hash to an integer
  const hexSubstring = hash.substring(0, 8);
  const intValue = parseInt(hexSubstring, 16);
  
  // Use modulo 100 (% 100) plus 1 to return a number between 1 and 100
  return (intValue % 100) + 1;
}

module.exports = evaluateHash;
