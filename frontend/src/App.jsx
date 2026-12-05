import { StrictMode } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary'; // Notice: NO curly braces!
import { router } from './routes';

export default function App() {
  return (
    <StrictMode>
      <ErrorBoundary>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
