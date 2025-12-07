import React, { useState } from 'react';
import { Menu, Bell, Search, User, ChevronDown, X } from 'lucide-react';
import { useUIStore } from '@/shared/stores/ui.store';
import { Button } from '../ui/button';
import { cn } from '@/shared/utils';
import ThemeToggle from '../ThemeToggle';
import Logo from '../Logo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';

// Placeholder for Breadcrumbs
const Breadcrumbs = () => (
  <div className="hidden md:flex items-center text-sm text-primary-600 dark:text-primary-400 font-medium">
    <span className="text-primary-800 dark:text-primary-200">Dashboard</span>
    <ChevronDown className="mx-2 h-4 w-4 text-muted-foreground" />
    <span className="text-muted-foreground">Overview</span>
  </div>
);

const Header: React.FC = () => {
  const { isSidebarOpen, toggleSidebar } = useUIStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className={cn(
      "sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-card px-4 shadow-sm md:px-6 transition-all duration-300 ease-in-out",
      isSidebarOpen ? "md:pl-[272px]" : "md:pl-[80px]"
    )}>
      <div className="flex items-center gap-4">
        {/* Toggle button for mobile or when sidebar is collapsed */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="lg:hidden"
        >
          <Menu className="h-6 w-6 text-primary-600 dark:text-primary-400" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
        
        {/* Logo - hidden on mobile when sidebar is open */}
        <div className="flex items-center md:hidden">
          <Logo size="sm" />
        </div>
        
        <Breadcrumbs />
      </div>

      <div className="ml-auto flex items-center gap-4">
        {/* Desktop search */}
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            placeholder="Rechercher..."
            className="w-64 rounded-lg bg-muted pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-background transition-all"
          />
        </div>
        
        {/* Mobile search button */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-9 w-9 md:hidden"
          onClick={() => setSearchOpen(!searchOpen)}
        >
          {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5 text-primary-600 dark:text-primary-400" />}
          <span className="sr-only">Search</span>
        </Button>
        
        {/* Mobile search input - shown when searchOpen is true */}
        {searchOpen && (
          <div className="absolute inset-x-4 top-16 md:hidden z-10">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                placeholder="Rechercher..."
                className="w-full rounded-lg bg-background border pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                autoFocus
              />
            </div>
          </div>
        )}
        
        <ThemeToggle />
        
        <DropdownMenu open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 relative">
              <Bell className="h-5 w-5 text-primary-600 dark:text-primary-400" />
              <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-danger-500"></span>
              <span className="sr-only">Notifications</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="flex flex-col items-start p-4">
              <div className="flex items-center">
                <div className="mr-3 h-2 w-2 rounded-full bg-danger-500"></div>
                <span className="font-medium">Nouvel incident détecté</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Caméra 3 - Zone de taxiway - Objet suspect détecté
              </p>
              <span className="mt-2 text-xs text-muted-foreground">Il y a 2 minutes</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex flex-col items-start p-4">
              <div className="flex items-center">
                <div className="mr-3 h-2 w-2 rounded-full bg-warning-500"></div>
                <span className="font-medium">Maintenance requise</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Caméra 1 - Connexion instable
              </p>
              <span className="mt-2 text-xs text-muted-foreground">Il y a 15 minutes</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 px-2">
              <User className="h-5 w-5 text-primary-600 dark:text-primary-400" />
              <span className="ml-2 hidden md:inline text-sm font-medium">Administrateur</span>
              <ChevronDown className="ml-1 h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Mon compte</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              Profil
            </DropdownMenuItem>
            <DropdownMenuItem>
              Paramètres
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              Déconnexion
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default Header;