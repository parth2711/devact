const mongoose = require('mongoose');

const upsolveItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemKey: {
      type: String,
      required: true,
      trim: true,
    },
    platform: {
      type: String,
      enum: ['codeforces', 'leetcode', 'custom'],
      default: 'custom',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    link: {
      type: String,
      trim: true,
      default: '',
    },
    editorialLink: {
      type: String,
      trim: true,
      default: '',
    },
    rating: {
      type: Number,
      default: null,
    },
    verdict: {
      type: String,
      trim: true,
      default: '',
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['queued', 'reviewing', 'upsolved', 'dismissed'],
      default: 'queued',
    },
    notes: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    mistakes: {
      type: [String],
      default: [],
    },
    reviewStage: {
      type: Number,
      default: 0,
    },
    nextReviewAt: {
      type: Date,
      default: null,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    upsolvedAt: {
      type: Date,
      default: null,
    },
    hints: {
      level1: { type: String, default: '' },
      level2: { type: String, default: '' },
      level3: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

upsolveItemSchema.index({ userId: 1, problemKey: 1 }, { unique: true });
upsolveItemSchema.index({ userId: 1, status: 1, nextReviewAt: 1 });

module.exports = mongoose.model('UpsolveItem', upsolveItemSchema);
