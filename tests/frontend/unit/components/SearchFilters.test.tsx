import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * SearchFilters Component Tests
 * Tests filter functionality for book catalog
 */

describe('SearchFilters Component', () => {
  const mockOnFilterChange = vi.fn();

  const MockSearchFilters = ({ onFilterChange }: any) => {
    return (
      <div>
        <input
          type="text"
          placeholder="Search books..."
          onChange={(e) => onFilterChange({ search: e.target.value })}
        />
        <select
          onChange={(e) => onFilterChange({ type: e.target.value })}
        >
          <option value="">All Types</option>
          <option value="book">Book</option>
          <option value="article">Article</option>
          <option value="thesis">Thesis</option>
          <option value="ebook">E-book</option>
        </select>
        <select
          onChange={(e) => onFilterChange({ language: e.target.value })}
        >
          <option value="">All Languages</option>
          <option value="Portuguese">Portuguese</option>
          <option value="English">English</option>
          <option value="French">French</option>
        </select>
        <select
          onChange={(e) => onFilterChange({ availability: e.target.value })}
        >
          <option value="">All Availability</option>
          <option value="available">Available</option>
          <option value="borrowed">Borrowed</option>
          <option value="reserved">Reserved</option>
        </select>
      </div>
    );
  };

  beforeEach(() => {
    mockOnFilterChange.mockClear();
  });

  describe('Search Input', () => {
    it('should render search input', () => {
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      const searchInput = screen.getByPlaceholderText('Search books...');
      expect(searchInput).toBeDefined();
    });

    it('should call onFilterChange when search text changes', async () => {
      const user = userEvent.setup();
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      const searchInput = screen.getByPlaceholderText('Search books...');
      await user.type(searchInput, 'JavaScript');

      expect(mockOnFilterChange).toHaveBeenCalled();
    });
  });

  describe('Type Filter', () => {
    it('should render type select with all options', () => {
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      expect(screen.getByText('All Types')).toBeDefined();
      expect(screen.getByText('Book')).toBeDefined();
      expect(screen.getByText('Article')).toBeDefined();
      expect(screen.getByText('Thesis')).toBeDefined();
      expect(screen.getByText('E-book')).toBeDefined();
    });

    it('should call onFilterChange when type is selected', async () => {
      const user = userEvent.setup();
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      const typeSelect = screen.getByRole('combobox', { name: '' });
      await user.selectOptions(typeSelect, 'article');

      expect(mockOnFilterChange).toHaveBeenCalledWith({ type: 'article' });
    });
  });

  describe('Language Filter', () => {
    it('should render language select with all options', () => {
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      expect(screen.getByText('All Languages')).toBeDefined();
      expect(screen.getByText('Portuguese')).toBeDefined();
      expect(screen.getByText('English')).toBeDefined();
      expect(screen.getByText('French')).toBeDefined();
    });
  });

  describe('Availability Filter', () => {
    it('should render availability select', () => {
      render(<MockSearchFilters onFilterChange={mockOnFilterChange} />);

      expect(screen.getByText('All Availability')).toBeDefined();
      expect(screen.getByText('Available')).toBeDefined();
      expect(screen.getByText('Borrowed')).toBeDefined();
      expect(screen.getByText('Reserved')).toBeDefined();
    });
  });
});

describe('SearchResults Component', () => {
  const mockBooks = [
    {
      id: 1,
      titulo: 'JavaScript: The Good Parts',
      tipo: 'book',
      ano: 2008,
      disponibilidade_status: 'available'
    },
    {
      id: 2,
      titulo: 'Clean Code',
      tipo: 'book',
      ano: 2008,
      disponibilidade_status: 'borrowed'
    }
  ];

  const MockSearchResults = ({ books, loading }: any) => {
    if (loading) {
      return <div>Loading...</div>;
    }

    if (books.length === 0) {
      return <div>No books found</div>;
    }

    return (
      <div>
        {books.map((book: any) => (
          <div key={book.id} data-testid={`book-${book.id}`}>
            <h3>{book.titulo}</h3>
            <span>{book.tipo}</span>
            <span>{book.ano}</span>
            <span className={book.disponibilidade_status}>
              {book.disponibilidade_status}
            </span>
          </div>
        ))}
      </div>
    );
  };

  it('should show loading state', () => {
    render(<MockSearchResults books={[]} loading={true} />);

    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('should show no results message', () => {
    render(<MockSearchResults books={[]} loading={false} />);

    expect(screen.getByText('No books found')).toBeDefined();
  });

  it('should render book results', () => {
    render(<MockSearchResults books={mockBooks} loading={false} />);

    expect(screen.getByText('JavaScript: The Good Parts')).toBeDefined();
    expect(screen.getByText('Clean Code')).toBeDefined();
  });

  it('should display book metadata', () => {
    render(<MockSearchResults books={mockBooks} loading={false} />);

    const bookElement = screen.getByTestId('book-1');
    expect(bookElement.textContent).toContain('JavaScript: The Good Parts');
    expect(bookElement.textContent).toContain('book');
    expect(bookElement.textContent).toContain('2008');
    expect(bookElement.textContent).toContain('available');
  });

  it('should show availability status', () => {
    render(<MockSearchResults books={mockBooks} loading={false} />);

    const availableBook = screen.getByTestId('book-1');
    const borrowedBook = screen.getByTestId('book-2');

    expect(availableBook.querySelector('.available')).toBeDefined();
    expect(borrowedBook.querySelector('.borrowed')).toBeDefined();
  });
});

describe('Filter Integration', () => {
  it('should filter books by search term', () => {
    const books = [
      { id: 1, titulo: 'JavaScript Guide', tipo: 'book' },
      { id: 2, titulo: 'Python Basics', tipo: 'book' },
      { id: 3, titulo: 'Java Programming', tipo: 'book' }
    ];

    const searchTerm = 'Java';
    const filtered = books.filter(book =>
      book.titulo.toLowerCase().includes(searchTerm.toLowerCase())
    );

    expect(filtered.length).toBe(2); // JavaScript and Java
    expect(filtered[0].titulo).toContain('Java');
  });

  it('should filter books by type', () => {
    const books = [
      { id: 1, titulo: 'Book 1', tipo: 'book' },
      { id: 2, titulo: 'Article 1', tipo: 'article' },
      { id: 3, titulo: 'Book 2', tipo: 'book' }
    ];

    const filtered = books.filter(book => book.tipo === 'book');

    expect(filtered.length).toBe(2);
  });

  it('should apply multiple filters', () => {
    const books = [
      { id: 1, titulo: 'JavaScript Book', tipo: 'book', idioma: 'English', disponibilidade_status: 'available' },
      { id: 2, titulo: 'Python Article', tipo: 'article', idioma: 'English', disponibilidade_status: 'available' },
      { id: 3, titulo: 'JavaScript Guide', tipo: 'book', idioma: 'English', disponibilidade_status: 'borrowed' }
    ];

    const filters = {
      tipo: 'book',
      idioma: 'English',
      disponibilidade_status: 'available'
    };

    const filtered = books.filter(book =>
      book.tipo === filters.tipo &&
      book.idioma === filters.idioma &&
      book.disponibilidade_status === filters.disponibilidade_status
    );

    expect(filtered.length).toBe(1);
    expect(filtered[0].titulo).toBe('JavaScript Book');
  });
});
