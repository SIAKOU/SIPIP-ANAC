import { Menu, Bell, Search, User } from 'lucide-react';
import { useUIStore } from '@/shared/stores/ui.store';
import { Button } from '../ui/button';
import { cn } from '@/shared/utils';
import ThemeToggle from '../ThemeToggle'; // Will create this component next

// Placeholder for Breadcrumbs
const Breadcrumbs = () => <div className="text-sm text-primary-600 dark:text-primary-400">Dashboard /</div>; // Adjusted color for theme

const Header: React.FC = () => {
  const { isSidebarOpen, toggleSidebar } = useUIStore();

  return (
    <header className={cn(
      "sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-card px-4 shadow-sm md:px-6",
      "transition-all duration-300 ease-in-out",
      isSidebarOpen ? "md:pl-[272px]" : "md:pl-[80px]" // Adjust padding based on sidebar width
    )}>
      <div className="flex items-center gap-4">
        {/* Toggle button for mobile or when sidebar is collapsed */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="lg:hidden" // Show only on small screens or when sidebar is collapsed
        >
          <Menu className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
        <Breadcrumbs />
      </div>

      <div className="ml-auto flex items-center gap-4">
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Search className="h-5 w-5 text-primary-600 dark:text-primary-400" />
          <span className="sr-only">Search</span>
        </Button>
        <ThemeToggle /> {/* Dedicated theme toggle component */}
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Bell className="h-5 w-5 text-primary-600 dark:text-primary-400" />
          <span className="sr-only">Notifications</span>
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <User className="h-5 w-5 text-primary-600 dark:text-primary-400" />
          <span className="sr-only">User profile</span>
        </Button>
      </div>
    </header>
  );
};

export default Header;