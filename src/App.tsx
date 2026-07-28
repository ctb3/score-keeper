import { Navigate, RouterProvider, createHashRouter } from 'react-router-dom';

import { EntryScreen } from './screens/EntryScreen';
import { GameScreen } from './screens/GameScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { SetupScreen } from './screens/SetupScreen';

/**
 * Hash routing so the app runs from any static host — and from the file system
 * inside an installed PWA — with no server rewrite rules.
 */
const router = createHashRouter([
  { path: '/', element: <HomeScreen /> },
  { path: '/new', element: <SetupScreen /> },
  { path: '/g/:gameId', element: <GameScreen /> },
  { path: '/g/:gameId/enter', element: <EntryScreen /> },
  { path: '/g/:gameId/history', element: <HistoryScreen /> },
  { path: '/g/:gameId/results', element: <ResultsScreen /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
