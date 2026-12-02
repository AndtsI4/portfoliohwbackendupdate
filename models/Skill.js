const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      trim: true
    },
    title: {
      type: String,
      required: [true, 'უნარის სათაური სავალდებულოა'],
      trim: true
    },
    level: {
      type: String,
      required: [true, 'ცოდნის დონე სავალდებულოა'],
      trim: true
    },
    tags: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true,
    collection: 'Skills'
  }
);

const Skill = mongoose.model('Skill', skillSchema, 'Skills');

module.exports = Skill;
