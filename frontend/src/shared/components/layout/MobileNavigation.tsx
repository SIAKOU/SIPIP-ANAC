import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard,
  Video,
  AlertTriangle,
  BarChart2,
  Settings,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/shared/utils';

const navLinks = [
  { to: '/', text: 'Dashboard', icon: LayoutDashboard },
  { to: '/cameras', text: 'Caméras', icon: Video },
  { to: '/incidents', text: 'Incidents', icon: AlertTriangle },
  { to: '/analytics', text: 'Analytiques', icon: BarChart2 },
];

const MobileNavigation: React.FC = () => {
  return (
    <motion.nav 
      className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card md:hidden"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="grid grid-cols-4 gap-1 p-2">
        {navLinks.map((link) => {
          const Icon = link.icon;
          
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center rounded-lg p-2 transition-colors',
                  isActive 
                    ? 'bg-primary-100 text-primary-600 dark:bg-primary-900 dark:text-primary-100' 
                    : 'text-muted-foreground hover:bg-muted'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-xs">{link.text}</span>
            </NavLink>
          );
        })}
        
        {/* More menu for additional items */}
        <div className="flex flex-col items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-muted cursor-pointer">
          <Settings className="h-5 w-5" />
          <span className="mt-1 text-xs">Plus</span>
        </div>
      </div>
    </motion.nav>
  );
};

export default MobileNavigation;