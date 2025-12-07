import React from 'react';
import { motion } from 'framer-motion';
import Header from './Header';
import Sidebar from './Sidebar';
import MobileNavigation from './MobileNavigation';
import { useUIStore } from '@/shared/stores/ui.store';
import { cn } from '@/shared/utils';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

interface RootLayoutProps {
  children: React.ReactNode;
}

const RootLayout: React.FC<RootLayoutProps> = ({ children }) => {
  const { isSidebarOpen } = useUIStore();
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar />
      <motion.div
        className={cn(
          'flex flex-1 flex-col transition-all duration-300 ease-in-out',
          isMobile ? 'pb-16' : '' // Add padding for mobile navigation
        )}
        initial={false}
        animate={{
          marginLeft: isMobile 
            ? 0 
            : isSidebarOpen 
              ? 256 
              : 64
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <Header />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </motion.div>
      {isMobile && <MobileNavigation />}
    </div>
  );
};

export default RootLayout;