/**
 * Mongoose model for Flashcards collection (MongoDB).
 * src/models/Flashcard.ts
 *
 * See: DATABASE_SCHEMA.md §4.2 Collection `flashcards`
 */

import mongoose, { Document, Schema, Model } from 'mongoose';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ExampleSentence {
  zh: string;
  pinyin: string;
  vi: string;
}

export interface IFlashcard extends Document {
  hanzi: string;
  pinyin: string;
  meaning_vi: string;
  meaning_en: string;
  hsk_level: number;
  stroke_count?: number;
  audio_url?: string;
  example_sentence?: ExampleSentence;
  tags: string[];
  created_at: Date;
  updated_at: Date;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const ExampleSentenceSchema = new Schema<ExampleSentence>(
  {
    zh: { type: String, required: true },
    pinyin: { type: String, required: true },
    vi: { type: String, required: true },
  },
  { _id: false }
);

const FlashcardSchema = new Schema<IFlashcard>(
  {
    hanzi: { type: String, required: true, unique: true },
    pinyin: { type: String, required: true },
    meaning_vi: { type: String, required: true },
    meaning_en: { type: String, required: true },
    hsk_level: { type: Number, required: true, min: 1, max: 9 },
    stroke_count: Number,
    audio_url: String,
    example_sentence: ExampleSentenceSchema,
    tags: [{ type: String }],
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

// ─── Indexes ─────────────────────────────────────────────────────────────────

FlashcardSchema.index({ hsk_level: 1 });
FlashcardSchema.index({ hanzi: 1 }, { unique: true });
FlashcardSchema.index({ tags: 1 });
FlashcardSchema.index({ hanzi: 'text', meaning_vi: 'text' });

// ─── Model ───────────────────────────────────────────────────────────────────

const Flashcard: Model<IFlashcard> =
  mongoose.models.Flashcard ?? mongoose.model<IFlashcard>('Flashcard', FlashcardSchema);

export default Flashcard;
