import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import App from './App';
import MainPage from './pages/MainPage';
import PluginPage from './pages/PluginPage';
import NotFoundPage from './pages/NotFoundPage';
import { IndexProvider } from './data/IndexContext';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IndexProvider>
      <HashRouter>
        <Routes>
          <Route element={<App />}>
            <Route index element={<MainPage />} />
            <Route path="plugin/:name" element={<PluginPage />} />
            <Route path="plugin/:name/:section" element={<PluginPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </IndexProvider>
  </StrictMode>,
);
