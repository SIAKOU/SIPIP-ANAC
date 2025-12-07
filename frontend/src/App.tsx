import { Suspense, useEffect } from 'react';
import { useRoutes } from 'react-router-dom';
import { mainRoutes } from './app/router';
import RootLayout from './shared/components/layout/RootLayout';
import { ErrorBoundary } from 'react-error-boundary';
import { webSocketService } from './shared/services/websocket.service';
import { I18nextProvider, useTranslation } from 'react-i18next';
import i18n from './shared/i18n/i18n';

function AppContent() {
  const { t } = useTranslation();
  const routes = useRoutes(mainRoutes);

  useEffect(() => {
    webSocketService.connect();

    return () => {
      webSocketService.disconnect();
    };
  }, []);

  // Fallback for Suspense and ErrorBoundary
  const fallback = (
    <RootLayout>
      <div className="flex h-full items-center justify-center p-4 text-primary-500">
        {t('common.loading')}
      </div>
    </RootLayout>
  );

  const errorFallback = ({ error, resetErrorBoundary }: { error: Error; resetErrorBoundary: () => void }) => (
    <RootLayout>
      <div className="flex flex-col items-center justify-center h-full p-4 text-danger-500">
        <h1 className="text-2xl font-bold mb-4">{t('errors.unexpectedError')}</h1>
        <pre className="text-sm bg-gray-100 dark:bg-gray-800 p-4 rounded-md mb-4 whitespace-pre-wrap break-all">
          {error.message}
        </pre>
        <button
          className="px-4 py-2 bg-primary-500 text-white rounded-md hover:bg-primary-600 transition-colors"
          onClick={resetErrorBoundary}
        >
          {t('common.retry')}
        </button>
      </div>
    </RootLayout>
  );

  return (
    <ErrorBoundary FallbackComponent={errorFallback} onReset={() => {
      // Logic to reset the app state
      window.location.reload();
    }}>
      <Suspense fallback={fallback}>
        {routes}
      </Suspense>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <AppContent />
    </I18nextProvider>
  );
}

export default App;