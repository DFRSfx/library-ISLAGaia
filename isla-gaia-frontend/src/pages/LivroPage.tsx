import React from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { BookDetailPage } from '../components/BookDetailPage';

interface LivroContext {
  user: any;
  announce: (message: string) => void;
}

export const LivroPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { announce } = useOutletContext<LivroContext>();

  if (!id) {
    navigate('/');
    return null;
  }

  const handleBack = () => {
    navigate('/');
  };

  return (
    <BookDetailPage
      bookId={id}
      onBack={handleBack}
      announce={announce}
    />
  );
};
