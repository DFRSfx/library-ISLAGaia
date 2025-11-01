import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { HelpPage } from '../components/HelpPage';

interface AjudaContext {
  user: any;
  announce: (message: string) => void;
}

export const AjudaPage: React.FC = () => {
  const { announce } = useOutletContext<AjudaContext>();

  return <HelpPage announce={announce} />;
};
