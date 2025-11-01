import React from 'react';
import { useOutletContext, Navigate } from 'react-router-dom';
import { AdminPanel } from '../components/AdminPanel';

interface AdminContext {
  user: any;
  announce: (message: string) => void;
}

export const AdminPage: React.FC = () => {
  const { user, announce } = useOutletContext<AdminContext>();

  // Redirect to home if not admin
  if (!user || user.accountType !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <AdminPanel user={user} announce={announce} />
    </div>
  );
};
