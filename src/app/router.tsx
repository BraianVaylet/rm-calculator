import type { RouteObject } from 'react-router';
import { Home } from '../pages/Home';
import { Login } from '../pages/Login';
import { NotFound } from '../pages/NotFound';
import { AppPlaceholder } from '../pages/placeholders';
import { Recover } from '../pages/Recover';
import { Register } from '../pages/Register';
import { AppLayout } from './AppLayout';
import { RequireAuth, RequireGuest } from './guards';

// Mapa de pantallas de specs/000-fundaciones/spec.md. Las páginas provisorias
// se reemplazan en FE-3..FE-6.
export const routes: RouteObject[] = [
  {
    element: <RequireGuest />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/recover', element: <Recover /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Home /> },
          {
            path: '/exercises/new',
            element: <AppPlaceholder title="Nuevo ejercicio" task="FE-3" />,
          },
          { path: '/exercises/:id', element: <AppPlaceholder title="Ejercicio" task="FE-4" /> },
          {
            path: '/exercises/:id/edit',
            element: <AppPlaceholder title="Editar ejercicio" task="FE-5" />,
          },
          { path: '/cuenta', element: <AppPlaceholder title="Tu cuenta" task="FE-6" /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
];
