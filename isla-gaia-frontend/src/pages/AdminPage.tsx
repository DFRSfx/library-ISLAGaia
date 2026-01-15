import React from 'react';
import { useOutletContext, Navigate } from 'react-router-dom';
import { AdminPanel } from '../components/admin/AdminPanel';

interface AdminContext {
  user: any;
  announce: (message: string) => void;
}

export const AdminPage: React.FC = () => {
  const { user, announce } = useOutletContext<AdminContext>();

  // Redirect to home if not admin or librarian
  const isAdminOrLibrarian = user && (
    user.accountType?.toUpperCase() === 'ADMIN' ||
    user.accountType?.toUpperCase() === 'LIBRARIAN'
  );

  if (!isAdminOrLibrarian) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <AdminPanel user={user} announce={announce} />
    </div>
  );
};

export default AdminPage;
