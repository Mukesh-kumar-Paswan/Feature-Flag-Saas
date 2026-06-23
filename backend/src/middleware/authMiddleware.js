const Project = require('../models/Project');

const verifyApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (!apiKey) {
      return res.status(401).json({ error: 'Unauthorized: Missing API Key' });
    }

    const project = await Project.findOne({ apiKey });
    if (!project) {
      return res.status(401).json({ error: 'Unauthorized: Invalid API Key' });
    }

    req.projectId = project._id;
    next();
  } catch (error) {
    console.error('Error verifying API Key:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = {
  verifyApiKey
};
