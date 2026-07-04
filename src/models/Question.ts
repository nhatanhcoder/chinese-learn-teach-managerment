/**
 * Mongoose model for Questions collection (MongoDB).
 * src/models/Question.ts
 *
 * See: DATABASE_SCHEMA.md §4.1 Collection `questions`
 */

import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Types ───────────────────────────────────────────────────────────────────

export type QuestionType = 'mcq' | 'listening' | 'reading' | 'writing';
export type QuestionSkill = 'listening' | 'reading' | 'writing';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface QuestionOption {
  key: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export interface QuestionContent {
  stem: string;
  audio_url?: string;
  image_url?: string;
  options?: QuestionOption[];
  correct_answer?: 'A' | 'B' | 'C' | 'D';
  hint?: string;
}

export interface IQuestion extends Document {
  type: QuestionType;
  skill: QuestionSkill;
  hsk_level: number;
  difficulty: QuestionDifficulty;
  content: QuestionContent;
  tags: string[];
  requires_manual_grading: boolean;
  created_by: string; // PostgreSQL user UUID
  is_deleted: boolean;
  created_at: Date;
  updated_at: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const QuestionOptionSchema = new Schema<QuestionOption>(
  {
    key: { type: String, enum: ['A', 'B', 'C', 'D'], required: true },
    text: { type: String, required: true },
  },
  { _id: false }
);

const QuestionContentSchema = new Schema<QuestionContent>(
  {
    stem: { type: String, required: true, maxlength: 5000 },
    audio_url: String,
    image_url: String,
    options: [QuestionOptionSchema],
    correct_answer: { type: String, enum: ['A', 'B', 'C', 'D'] },
    hint: String,
  },
  { _id: false }
);

const QuestionSchema = new Schema<IQuestion>(
  {
    type: {
      type: String,
      enum: ['mcq', 'listening', 'reading', 'writing'],
      required: true,
    },
    skill: {
      type: String,
      enum: ['listening', 'reading', 'writing'],
      required: true,
    },
    hsk_level: { type: Number, required: true, min: 1, max: 9 },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    content: { type: QuestionContentSchema, required: true },
    tags: [{ type: String }],
    requires_manual_grading: { type: Boolean, required: true, default: false },
    created_by: { type: String, required: true }, // PostgreSQL UUID
    is_deleted: { type: Boolean, required: true, default: false },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

QuestionSchema.index({ hsk_level: 1, skill: 1, difficulty: 1 });
QuestionSchema.index({ created_by: 1, is_deleted: 1 });
QuestionSchema.index({ tags: 1 });
QuestionSchema.index(
  { 'content.stem': 'text' },
  { default_language: 'none', language_override: 'none' }
);

// ─── Model ───────────────────────────────────────────────────────────────────

const Question: Model<IQuestion> =
  mongoose.models.Question ?? mongoose.model<IQuestion>('Question', QuestionSchema);

export default Question;
