const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  key: {
    type: String,
    required: true,
    index: true,
  },
  description: {
    type: String,
    trim: true,
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  environment: {
    type: String,
    required: true,
  },
  isActive: {
    type: Boolean,
    default: false,
  },
  rolloutPercentage: {
    type: Number,
    default: 100,
    min: 0,
    max: 100,
  },
  evaluationStrategy: {
    type: Object,
    default: {},
  },
  evaluationCount: {
    type: Number,
    default: 0,
  }
}, { timestamps: true });

module.exports = mongoose.model('FeatureFlag', featureFlagSchema);
