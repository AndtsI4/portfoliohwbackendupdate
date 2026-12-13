const mongoose = require('mongoose');

const authSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'იმეილი სავალდებულოა'],
      unique: true,
      trim: true,
      lowercase: true
    },
    password: {
      type: String,
      required: [true, 'პაროლი სავალდებულოა'],
      minlength: [6, 'პაროლი უნდა შედგებოდეს მინიმუმ 6 სიმბოლოსგან']
    },
    role: {
      type: String,
      default: 'user',
      trim: true
    }
  },
  {
    timestamps: true,
    collection: 'Auth'
  }
);

const Auth = mongoose.model('Auth', authSchema, 'Auth');

module.exports = Auth;
