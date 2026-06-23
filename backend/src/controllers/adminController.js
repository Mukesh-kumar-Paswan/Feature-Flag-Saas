const crypto = require('crypto');
const Project = require('../models/Project');
const FeatureFlag = require('../models/FeatureFlag');
const redisClient = require('../services/redisService');

// Create a new Project
const createProject = async (req, res) => {
  try {
    const { name, environments } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    // Generate random crypto string for apiKey
    const apiKey = crypto.randomBytes(32).toString('hex');

    const project = new Project({
      name,
      environments: environments || ['production', 'staging'],
      apiKey
    });

    await project.save();
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Create a new FeatureFlag
const createFlag = async (req, res) => {
  try {
    const { name, key, description, projectId, environment, isActive, evaluationStrategy, rolloutPercentage } = req.body;
    if (!name || !key || !projectId || !environment) {
      return res.status(400).json({ error: 'Name, key, projectId, and environment are required' });
    }

    const flag = new FeatureFlag({
      name,
      key,
      description,
      projectId,
      environment,
      isActive: isActive ?? false,
      evaluationStrategy: evaluationStrategy || {},
      rolloutPercentage: rolloutPercentage !== undefined ? rolloutPercentage : 100
    });

    await flag.save();

    // Invalidate the cache for this environment
    const cacheKey = `flags:${projectId}:${environment}`;
    await redisClient.del(cacheKey);

    res.status(201).json(flag);
  } catch (error) {
    console.error('Error creating feature flag:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Toggle FeatureFlag status and invalidate cache
const toggleFlag = async (req, res) => {
  try {
    const { id } = req.params;
    const { rolloutPercentage, isActive } = req.body || {};
    const flag = await FeatureFlag.findById(id);
    if (!flag) {
      return res.status(404).json({ error: 'Feature flag not found' });
    }

    if (isActive !== undefined) {
      flag.isActive = isActive;
    } else {
      flag.isActive = !flag.isActive;
    }

    if (rolloutPercentage !== undefined) {
      flag.rolloutPercentage = rolloutPercentage;
    }
    
    await flag.save();

    // CRITICAL: Clear cache associated with the project's environment
    const cacheKey = `flags:${flag.projectId}:${flag.environment}`;
    await redisClient.del(cacheKey);

    // Retrieve the io instance and emit real-time event to project room
    const io = req.app.get('io');
    const roomId = flag.projectId.toString();
    const payload = { 
      flagKey: flag.key, 
      isActive: flag.isActive, 
      environment: flag.environment,
      rolloutPercentage: flag.rolloutPercentage 
    };
    console.log(`Broadcasting flag_updated to Room: ${roomId} with Payload:`, payload);
    io.to(roomId).emit('flag_updated', payload);

    res.status(200).json(flag);
  } catch (error) {
    console.error('Error toggling feature flag:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Get all FeatureFlags
const getFlags = async (req, res) => {
  try {
    const flags = await FeatureFlag.find({});
    res.status(200).json(flags);
  } catch (error) {
    console.error('Error fetching feature flags:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

// Get all Projects
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({});
    res.status(200).json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = {
  createProject,
  createFlag,
  toggleFlag,
  getFlags,
  getProjects
};
