import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  AlertTriangle,
  BarChart2,
  Bot,
  Settings,
  Plane,
  Users, // For UsersPage
  ClipboardList, // For LogsPage
  Menu, // For toggle button
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useUIStore } from '@/shared/stores/ui.store';
import { cn } from '@/shared/utils';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Button } from '../ui/button'; // Assuming Button component is ready

const navLinks = [
  { to: '/', text: 'Dashboard', icon: LayoutDashboard },
  { to: '/cameras', text: 'Caméras', icon: Video },
  { to: '/incidents', text: 'Incidents', icon: AlertTriangle },
  { to: '/analytics', text: 'Analytiques', icon: BarChart2 },
  { to: '/chat', text: 'Chat AI', icon: Bot },
  { to: '/users', text: 'Utilisateurs', icon: Users },
  { to: '/logs', text: 'Logs', icon: ClipboardList },
  { to: '/settings', text: 'Paramètres', icon: Settings },
];

interface NavItemProps {
  to: string;
  text: string;
  icon: React.ElementType;
  isSidebarOpen: boolean;
}

const NavItem: React.FC<NavItemProps> = ({ to, text, icon: Icon, isSidebarOpen }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-primary-800 transition-all hover:bg-primary-100 hover:text-primary-900 dark:text-primary-200 dark:hover:bg-primary-900 dark:hover:text-primary-50',
        isActive && 'bg-primary-100 text-primary-900 dark:bg-primary-800 dark:text-primary-50',
        !isSidebarOpen && 'justify-center', // Center icon when sidebar is collapsed
      )
    }
    title={!isSidebarOpen ? text : undefined} // Tooltip for collapsed sidebar
  >
    <Icon className="h-5 w-5" />
    <motion.span
      className={cn('whitespace-nowrap overflow-hidden', !isSidebarOpen && 'hidden')}
      initial={false}
      animate={{ width: isSidebarOpen ? 'auto' : 0, opacity: isSidebarOpen ? 1 : 0 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
    >
      {text}
    </motion.span>
  </NavLink>
);

const Sidebar: React.FC = () => {
  const { isSidebarOpen, toggleSidebar } = useUIStore();
  const isMobile = useMediaQuery('(max-width: 768px)'); // Define mobile breakpoint

  // Automatically close sidebar on mobile if it was open
  React.useEffect(() => {
    if (isMobile && isSidebarOpen) {
      // delay toggle to avoid hydration mismatch
      setTimeout(() => toggleSidebar(), 0);
    }
  }, [isMobile]);

  const sidebarVariants = {
    open: { width: isMobile ? '100%' : 256 },
    closed: { width: isMobile ? 0 : 64 },
  };

  if (isMobile && !isSidebarOpen) {
    return null; // Don't render sidebar on mobile if closed
  }

  return (
    <motion.aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-card shadow-lg dark:bg-gray-800',
        isMobile && 'w-full', // Full width on mobile when open
      )}
      initial={false}
      animate={isSidebarOpen ? 'open' : 'closed'}
      variants={sidebarVariants}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      <div className="flex h-16 items-center justify-between border-b px-6">
        <NavLink to="/" className="flex items-center gap-2 font-semibold">
          <Plane className="h-6 w-6 text-primary-500" />
          {isSidebarOpen && (
            <motion.span
              className="whitespace-nowrap overflow-hidden"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              transition={{ delay: 0.1, duration: 0.2 }}
            >
              SIPIP Pro
            </motion.span>
          )}
        </NavLink>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="md:hidden lg:inline-flex" // Show only on mobile or larger screens for toggle
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        <nav className="grid items-start gap-1 px-4 text-sm font-medium">
          {navLinks.map((link) => (
            <NavItem key={link.to} {...link} isSidebarOpen={isSidebarOpen} />
          ))}
        </nav>
      </div>
    </motion.aside>
  );
};

export default Sidebar;