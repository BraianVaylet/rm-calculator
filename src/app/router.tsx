import type { RouteObject } from 'react-router';
import { NotFound } from '../pages/NotFound';
import {
  AppPlaceholder,
  LoginPlaceholder,
  RecoverPlaceholder,
  RegisterPlaceholder,
} from '../pages/placeholders';
import { AppLayout } from './AppLayout';
import { RequireAuth, RequireGuest } from './guards';

// Mapa de pantallas de specs/000-fundaciones/spec.md. Las páginas provisorias
// se reemplazan en FE-1..FE-6.
export const routes: RouteObject[] = [
  {
    element: <RequireGuest />,
    children: [
      { path: '/login', element: <LoginPlaceholder /> },
      { path: '/register', element: <RegisterPlaceholder /> },
      { path: '/recover', element: <RecoverPlaceholder /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <AppPlaceholder title="Tus ejercicios" task="FE-2" /> },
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
