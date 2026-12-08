import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/variables.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/forms.css';
import './styles/auth.css';
import './styles/data.css';
import './styles/pages.css';
import './styles/admin.css';
import './styles/dashboard.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import ToastProvider from './context/ToastProvider.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);