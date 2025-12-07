import React from 'react';
import { motion } from 'framer-motion';
import Header from './Header'; // Exported as default now
import Sidebar from './Sidebar'; // Exported as default now
import { useUIStore } from '@/shared/stores/ui.store';
import { cn } from '@/shared/utils';

interface RootLayoutProps {
  children: React.ReactNode;
}

const RootLayout: React.FC<RootLayoutProps> = ({ children }) => {
  const { isSidebarOpen } = useUIStore();

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar />
      <motion.div
        className={cn(
          'flex flex-1 flex-col transition-all duration-300 ease-in-out',
          isSidebarOpen ? 'ml-64 md:ml-64' : 'ml-0 md:ml-16', // Adjust margin based on sidebar state
        )}
        initial={false} // Prevent initial animation on mount
        animate={{
          marginLeft: isSidebarOpen ? (window.innerWidth >= 768 ? 256 : 0) : (window.innerWidth >= 768 ? 64 : 0),
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <Header />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </motion.div>
    </div>
  );
};

export default RootLayout;