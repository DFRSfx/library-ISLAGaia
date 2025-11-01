import React from 'react';
import { useOutletContext, Navigate } from 'react-router-dom';
import { UserProfile } from '../components/UserProfile';

interface PerfilContext {
  user: any;
  announce: (message: string) => void;
}

export const PerfilPage: React.FC = () => {
  const { user, announce } = useOutletContext<PerfilContext>();

  // Redirect to home if not logged in
  if (!user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <UserProfile user={user} announce={announce} />
    </div>
  );
};
