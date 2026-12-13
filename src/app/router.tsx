import type { RouteObject } from 'react-router';
import { ExerciseDetailPage } from '../pages/ExerciseDetail';
import { Home } from '../pages/Home';
import { Login } from '../pages/Login';
import { NewExercise } from '../pages/NewExercise';
import { NotFound } from '../pages/NotFound';
import { AppPlaceholder } from '../pages/placeholders';
import { Recover } from '../pages/Recover';
import { Register } from '../pages/Register';
import { AppLayout } from './AppLayout';
import { RequireAuth, RequireGuest } from './guards';

// Mapa de pantallas de specs/000-fundaciones/spec.md. Las páginas provisorias
// se reemplazan en FE-5 y FE-6.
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
          { path: '/exercises/new', element: <NewExercise /> },
          { path: '/exercises/:id', element: <ExerciseDetailPage /> },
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
