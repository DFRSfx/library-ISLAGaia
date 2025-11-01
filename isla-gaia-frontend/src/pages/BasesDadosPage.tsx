import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { DatabasesPage } from '../components/DatabasesPage';

interface BasesDadosContext {
  user: any;
  announce: (message: string) => void;
}

export const BasesDadosPage: React.FC = () => {
  const { announce } = useOutletContext<BasesDadosContext>();

  return <DatabasesPage announce={announce} />;
};
