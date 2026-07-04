/**
 * Mongoose model for UserFlashcardState collection (MongoDB).
 * src/models/UserFlashcardState.ts
 *
 * Tracks SM-2 spaced repetition state per user per flashcard.
 * See: DATABASE_SCHEMA.md §4.3 Collection `user_flashcard_state`
 */

import mongoose, { Document, Schema, Types, Model } from 'mongoose';

// ─── Types ───────────────────────────────────────────────────────────────────

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewHistoryEntry {
  reviewed_at: Date;
  rating: SrsRating;
  interval_before: number;
  ease_before: number;
}

export interface IUserFlashcardState extends Document {
  user_id: string;           // PostgreSQL UUID
  flashcard_id: Types.ObjectId;
  interval_days: number;
  ease_factor: number;
  next_review_at: Date;
  repetitions: number;
  learning_step: number;     // 0=new, 1=10min, 2=graduated
  review_history: ReviewHistoryEntry[];
  added_at: Date;
  updated_at: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const ReviewHistorySchema = new Schema<ReviewHistoryEntry>(
  {
    reviewed_at: { type: Date, required: true },
    rating: { type: String, enum: ['again', 'hard', 'good', 'easy'], required: true },
    interval_before: { type: Number, required: true },
    ease_before: { type: Number, required: true },
  },
  { _id: false }
);

const UserFlashcardStateSchema = new Schema<IUserFlashcardState>(
  {
    user_id: { type: String, required: true },         // PostgreSQL UUID
    flashcard_id: { type: Schema.Types.ObjectId, ref: 'Flashcard', required: true },
    interval_days: { type: Number, required: true, default: 0 },
    ease_factor: { type: Number, required: true, default: 2.5, min: 1.3 },
    next_review_at: { type: Date, required: true },
    repetitions: { type: Number, required: true, default: 0 },
    learning_step: { type: Number, required: true, default: 0 },
    review_history: { type: [ReviewHistorySchema], default: [] },
    added_at: { type: Date, required: true, default: Date.now },
  },
  {
    timestamps: { createdAt: false, updatedAt: 'updated_at' },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

UserFlashcardStateSchema.index({ user_id: 1, flashcard_id: 1 }, { unique: true });
UserFlashcardStateSchema.index({ user_id: 1, next_review_at: 1 });
// Partial index for SRS queue fetch (cards due today)
UserFlashcardStateSchema.index(
  { user_id: 1, next_review_at: 1 },
  { partialFilterExpression: { next_review_at: { $lte: new Date() } } }
);

// ─── Model ───────────────────────────────────────────────────────────────────

const UserFlashcardState: Model<IUserFlashcardState> =
  mongoose.models.UserFlashcardState ??
  mongoose.model<IUserFlashcardState>('UserFlashcardState', UserFlashcardStateSchema);

export default UserFlashcardState;
