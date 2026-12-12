import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/bundle.css';
import './styles/app.css';
import { App } from './app/App';
import { pendingRepositories } from './data/pending';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root');

createRoot(root).render(<App repositories={pendingRepositories} />);
