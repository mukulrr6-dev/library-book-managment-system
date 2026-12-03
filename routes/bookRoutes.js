const express = require('express');
const router = express.Router();
const Book = require('../models/Book');

// GET /api/books - Fetch all books (with optional search query)
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query = {
        $or: [{ title: regex }, { author: regex }, { isbn: regex }, { genre: regex }]
      };
    }

    const books = await Book.find(query).sort({ createdAt: -1 });
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch books', error: error.message });
  }
});

// POST /api/books - Add a new book
router.post('/', async (req, res) => {
  try {
    const { title, author, isbn, genre, totalCopies } = req.body;
    const copies = Number(totalCopies) || 1;

    const book = await Book.create({
      title,
      author,
      isbn,
      genre: genre || 'General',
      totalCopies: copies,
      availableCopies: copies
    });

    res.status(201).json(book);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A book with this ISBN already exists.' });
    }
    res.status(400).json({ message: error.message });
  }
});

// PUT /api/books/:id/issue - Issue a copy to a borrower
router.put('/:id/issue', async (req, res) => {
  try {
    const { borrowerName } = req.body;
    if (!borrowerName || borrowerName.trim() === '') {
      return res.status(400).json({ message: 'Borrower name is required.' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: 'No copies available to issue.' });
    }

    book.availableCopies -= 1;
    book.issuedTo.push({ borrowerName: borrowerName.trim() });
    await book.save();

    res.json(book);
  } catch (error) {
    res.status(500).json({ message: 'Failed to issue book', error: error.message });
  }
});

// PUT /api/books/:id/return - Return a copy from a specific borrower record
router.put('/:id/return', async (req, res) => {
  try{
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json({ message: 'Book deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete book', error: error.message });
  }
});

module.exports = router;
