const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true
    },
    category: {
      type: String,
      required: [true, 'კატეგორია სავალდებულოა'],
      trim: true,
      lowercase: true
    },
    title: {
      type: String,
      required: [true, 'პროექტის სათაური სავალდებულოა'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'პროექტის აღწერა სავალდებულოა'],
      trim: true
    },
    technologies: {
      type: [String],
      default: []
    },
    githubUrl: {
      type: String,
      trim: true
    },
    highlights: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true,
    collection: 'Projects'
  }
);

const Project = mongoose.model('Project', projectSchema, 'Projects');

module.exports = Project;
