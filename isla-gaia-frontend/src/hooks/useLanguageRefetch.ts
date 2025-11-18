import { useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

/**
 * Custom hook to automatically refetch data when language changes
 *
 * Usage example:
 *
 * ```typescript
 * function BookList() {
 *   const [books, setBooks] = useState([]);
 *
 *   const fetchBooks = async () => {
 *     const response = await fetch('/api/books');
 *     const data = await response.json();
 *     setBooks(data);
 *   };
 *
 *   // Automatically refetch books when language changes
 *   useLanguageRefetch(fetchBooks);
 *
 *   useEffect(() => {
 *     fetchBooks();
 *   }, []);
 *
 *   return <div>{books.map(book => <BookCard book={book} />)}</div>;
 * }
 * ```
 *
 * @param refetchCallback - Function to call when language changes
 */
export function useLanguageRefetch(refetchCallback: () => void | Promise<void>) {
  const { onLanguageChange, offLanguageChange } = useLanguage();
  const callbackRef = useRef(refetchCallback);

  // Keep callback ref up to date
  useEffect(() => {
    callbackRef.current = refetchCallback;
  }, [refetchCallback]);

  useEffect(() => {
    const handler = () => {
      const result = callbackRef.current();
      if (result instanceof Promise) {
        result.catch(error => {
          console.error('❌ [USE LANGUAGE REFETCH] Error refetching data on language change:', error);
        });
      }
    };

    onLanguageChange(handler);

    return () => {
      offLanguageChange(handler);
    };
  }, [onLanguageChange, offLanguageChange]);
}
