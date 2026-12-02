const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'სახელი სავალდებულოა'],
      trim: true
    },
    nameEn: {
      type: String,
      trim: true
    },
    handle: {
      type: String,
      trim: true
    },
    age: {
      type: Number,
      min: [0, 'ასაკი არ შეიძლება იყოს უარყოფითი რიცხვი']
    },
    position: {
      type: String,
      required: [true, 'პოზიცია სავალდებულოა'],
      trim: true
    },
    status: {
      type: String,
      trim: true
    },
    location: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    github: {
      type: String,
      trim: true
    },
    academy: {
      type: String,
      trim: true
    },
    systemSpecs: {
      os: { type: String, trim: true },
      wm: { type: String, trim: true },
      shell: { type: String, trim: true },
      editor: { type: String, trim: true },
      compilers: { type: String, trim: true }
    },
    bio: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true,
    collection: 'Users'
  }
);

const User = mongoose.model('User', userSchema, 'Users');

module.exports = User;
