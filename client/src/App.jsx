import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { SessionProvider } from './context/SessionContext';
import AppRouter from './router/AppRouter';

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <AppRouter />
        <Toaster
          position="top-right"
          theme="dark"
          duration={2200}
          toastOptions={{
            style: {
              background: '#171724',
              border: '1px solid #2A2A40',
              color: '#F5F2EA',
            },
          }}
        />
      </SessionProvider>
    </BrowserRouter>
  );
}
