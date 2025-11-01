import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { ResetPasswordPage } from '../components/ResetPasswordPage';

interface RecuperarSenhaContext {
  user: any;
  announce: (message: string) => void;
}

export const RecuperarSenhaPage: React.FC = () => {
  const { announce } = useOutletContext<RecuperarSenhaContext>();

  return <ResetPasswordPage announce={announce} />;
};
