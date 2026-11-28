import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { Providers } from './app/config/providers';
import { router } from './app/config/router';
import { SsrContentRemover } from './modules/cms/utils/remove-ssr-content';
import './index.css';

SsrContentRemover.remove();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
