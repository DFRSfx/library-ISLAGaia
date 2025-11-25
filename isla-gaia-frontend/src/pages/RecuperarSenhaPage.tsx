import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ResetPasswordPage } from '../components/ResetPasswordPage';

export const RecuperarSenhaPage: React.FC = () => {
  const navigate = useNavigate();

  return <ResetPasswordPage onClose={() => navigate('/')} />;
};
