const API_URL = '/api/books';

const bookForm = document.getElementById('book-form');
const booksList = document.getElementById('books-list');
const searchInput = document.getElementById('search-input');
const statusMsg = document.getElementById('status-msg');

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showMessage(msg, isError = false) {
  statusMsg.textContent = msg;
  statusMsg.style.color = isError ? '#dc2626' : '#059669';
  setTimeout(() => (statusMsg.textContent = ''), 4000);
}

async function fetchBooks(search = '') {
  try {
    const res = await fetch(`${API_URL}?search=${encodeURIComponent(search)}`);
    const books = await res.json();
    renderBooks(books);
    updateStats(books);
  } catch (err) {
    showMessage('Error loading books from server.', true);
  }
}

function updateStats(books) {
  const totalTitles = books.length;
  const available = books.reduce((sum, b) => sum + b.availableCopies, 0);
  const issued = books.reduce((sum, b) => sum + (b.totalCopies - b.availableCopies), 0);

  document.getElementById('stat-titles').textContent = totalTitles;
  document.getElementById('stat-available').textContent = available;
  document.getElementById('stat-issued').textContent = issued;
}

function renderBooks(books) {
  if (!books.length) {
    booksList.innerHTML = '<p style="color:#6b7280;">No books found.</p>';
    return;
  }

  booksList.innerHTML = books
    .map((book) => {
      const isAvailable = book.availableCopies > 0;
      const borrowersHtml = book.issuedTo.length
        ? `<div class="borrowers">
            <strong>Currently Issued To:</strong>
            ${book.issuedTo
              .map(
                (rec) => `
              <div class="borrower-row">
                <span>${escapeHtml(rec.borrowerName)} (${new Date(rec.issuedAt).toLocaleDateString()})</span>
                <button class="btn-return" onclick="returnBook('${book._id}', '${rec._id}')">Return</button>
              </div>`
              )
              .join('')}
           </div>`
        : '';

      return `
        <div class="book-item">
          <div>
            <h3>${escapeHtml(book.title)}</h3>
            <div class="book-meta">
              <div><strong>Author:</strong> ${escapeHtml(book.author)}</div>
              <div><strong>ISBN:</strong> ${escapeHtml(book.isbn)} | <strong>Genre:</strong> ${escapeHtml(book.genre)}</div>
              <div style="margin-top:6px;">
                <span class="badge ${isAvailable ? 'badge-ok' : 'badge-out'}">
                  ${book.availableCopies} / ${book.totalCopies} Available
                </span>
              </div>
            </div>
          </div>
          ${borrowersHtml}
          <div class="actions">
            <button class="btn-issue" ${!isAvailable ? 'disabled' : ''} onclick="issueBook('${book._id}')">
              Issue Book
            </button>
            <button class="btn-delete" onclick="deleteBook('${book._id}')">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');
}

bookForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('title').value,
    author: document.getElementById('author').value,
    isbn: document.getElementById('isbn').value,
    genre: document.getElementById('genre').value,
    totalCopies: document.getElementById('totalCopies').value
  };

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) return showMessage(data.message || 'Could not add book.', true);

  bookForm.reset();
  document.getElementById('totalCopies').value = 1;
  showMessage('Book added successfully!');
  fetchBooks(searchInput.value);
});

async function issueBook(bookId) {
  const borrowerName = prompt('Enter borrower name:');
  if (!borrowerName || !borrowerName.trim()) return;

  const res = await fetch(`${API_URL}/${bookId}/issue`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ borrowerName })
  });

  const data = await res.json();
  if (!res.ok) return showMessage(data.message, true);
  showMessage(`Issued to ${borrowerName}`);
  fetchBooks(searchInput.value);
}

async function returnBook(bookId, recordId) {
  const res = await fetch(`${API_URL}/${bookId}/return`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recordId })
  });

  const data = await res.json();
  if (!res.ok) return showMessage(data.message, true);
  showMessage('Book returned!');
  fetchBooks(searchInput.value);
}

async function deleteBook(bookId) {
  if (!confirm('Are you sure you want to delete this book?')) return;

  const res = await fetch(`${API_URL}/${bookId}`, { method: 'DELETE' });
  const data = await res.json();
  if (!res.ok) return showMessage(data.message, true);
  showMessage('Book deleted.');
  fetchBooks(searchInput.value);
}

searchInput.addEventListener('input', (e) => fetchBooks(e.target.value));

// Initial load
fetchBooks();
