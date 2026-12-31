import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AcervoAccessGate } from './components/AcervoAccessGate';
import './index.css';

createRoot(document.getElementById('root')!).render(<AcervoAccessGate><App /></AcervoAccessGate>);
