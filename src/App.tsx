import React from 'react';
import { Configurator } from './components/configurator/Configurator';

export const App: React.FC = () => {
  const isEmbedded =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('embed') === 'true' ||
      window.location.pathname === '/embed');

  return <Configurator isEmbedded={isEmbedded} />;
};

export default App;
