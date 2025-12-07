// frontend/src/shared/components/PageLoader.tsx
import React from 'react';

const PageLoader: React.FC = () => {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="flex flex-col items-center">
        {/* Simple spinner */}
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-t-4 border-primary-200 border-t-primary-500"></div>
        <p className="mt-4 text-lg text-primary-600 dark:text-primary-400">Chargement de la page...</p>
      </div>
    </div>
  );
};

export default PageLoader;
