import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  AlertTriangle,
  BarChart2,
  Bot,
  Settings,
  Users,
  ClipboardList,
  Menu,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useUIStore } from '@/shared/stores/ui.store';
import { cn } from '@/shared/utils';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Button } from '../ui/button';
import Logo from '../Logo';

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
        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-primary-800 transition-all hover:bg-primary-100 hover:text-primary-900 dark:text-primary-200 dark:hover:bg-primary-900 dark:hover:text-primary-50',
        'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900',
        isActive && 'bg-primary-100 text-primary-900 dark:bg-primary-800 dark:text-primary-50 font-medium',
        !isSidebarOpen && 'justify-center',
        'group'
      )
    }
    title={!isSidebarOpen ? text : undefined}
  >
    <Icon className="h-5 w-5 group-hover:scale-110 transition-transform" />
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
  const isMobile = useMediaQuery('(max-width: 768px)');

  React.useEffect(() => {
    if (isMobile && isSidebarOpen) {
      setTimeout(() => toggleSidebar(), 0);
    }
  }, [isMobile]);

  const sidebarVariants = {
    open: { width: isMobile ? '100%' : 256 },
    closed: { width: isMobile ? 0 : 64 },
  };

  if (isMobile && !isSidebarOpen) {
    return null;
  }

  return (
    <>
      {/* Overlay for mobile */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={toggleSidebar}
        />
      )}

      <motion.aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r bg-card shadow-lg dark:bg-gray-800',
          isMobile ? 'w-full' : ''
        )}
        initial={false}
        animate={isSidebarOpen ? 'open' : 'closed'}
        variants={sidebarVariants}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <Logo size="sm" showText={isSidebarOpen} />
          </NavLink>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="h-9 w-9"
          >
            {isMobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="grid items-start gap-1 px-3 text-sm font-medium">
            {navLinks.map((link) => (
              <NavItem key={link.to} {...link} isSidebarOpen={isSidebarOpen} />
            ))}
          </nav>
        </div>
        <div className="border-t p-4">
          <div className="text-xs text-muted-foreground text-center">
            SIPIP Pro v2.0
          </div>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;