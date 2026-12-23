import type { RouteObject } from 'react-router';
import { AccessAdminPage } from '../pages/AccessAdmin';
import { AccountPage } from '../pages/Account';
import { EditExercisePage } from '../pages/EditExercise';
import { ExerciseDetailPage } from '../pages/ExerciseDetail';
import { Home } from '../pages/Home';
import { Login } from '../pages/Login';
import { NewExercise } from '../pages/NewExercise';
import { NotFound } from '../pages/NotFound';
import { Recover } from '../pages/Recover';
import { Register } from '../pages/Register';
import { StatsPage } from '../pages/Stats';
import { AppLayout } from './AppLayout';
import { RequireAccess, RequireAuth, RequireGuest } from './guards';

// Mapa de pantallas de specs/000-fundaciones/spec.md.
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
        element: <RequireAccess />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/', element: <Home /> },
              { path: '/exercises/new', element: <NewExercise /> },
              { path: '/exercises/:id', element: <ExerciseDetailPage /> },
              { path: '/exercises/:id/edit', element: <EditExercisePage /> },
              { path: '/cuenta', element: <AccountPage /> },
              { path: '/cuenta/codigo', element: <AccessAdminPage /> },
              { path: '/estadisticas', element: <StatsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
];
