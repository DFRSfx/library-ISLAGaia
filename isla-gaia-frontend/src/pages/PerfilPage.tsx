import React from 'react';
import { useOutletContext, Navigate, useNavigate } from 'react-router-dom';
import { UserProfile } from '../components/UserProfile';
import { ROUTES } from '../routes';

interface PerfilContext {
  user: any;
  setUser: (user: any) => void;
  announce: (message: string) => void;
}

export const PerfilPage: React.FC = () => {
  const { user, setUser, announce } = useOutletContext<PerfilContext>();
  const navigate = useNavigate();

  // Redirect to home if not logged in
  if (!user) {
    return <Navigate to="/" replace />;
  }

  const handleNavigateToHelp = () => {
    navigate(ROUTES.AJUDA);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <UserProfile
        user={user}
        setUser={setUser}
        announce={announce}
        onNavigateToHelp={handleNavigateToHelp}
      />
    </div>
  );
};
