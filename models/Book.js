const mongoose = require('mongoose');

const borrowerSchema = new mongoose.Schema({
  borrowerName: {
    type: String,
    required: true,
    trim: true
  },
  issuedAt: {
    type: Date,
    default: Date.now
  }
});

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true
    },
    isbn: {
      type: String,
      required: [true, 'ISBN is required'],
      unique: true,
      trim: true
    },
    genre: {
      type: String,
      default: 'General',
      trim: true
    },
    totalCopies: {
      type: Number,
      required: true,
      min: [1, 'Total copies must be at least 1']
    },
    availableCopies: {
      type: Number,
      required: true,
      min: 0
    },
    issuedTo: [borrowerSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Book', bookSchema);
