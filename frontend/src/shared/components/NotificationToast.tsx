import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Info, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { useNotificationStore, Notification } from '@/shared/stores/notification.store';
import { cn } from '@/shared/utils';

// Tailwind classes for toast types
const toastTypeClasses = {
  info: 'bg-blue-500',
  success: 'bg-green-500',
  warning: 'bg-yellow-500',
  error: 'bg-danger-500', // Using danger-500 from theme
};

const toastIconComponents = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
};

const NotificationToast: React.FC = () => {
  const { notifications, removeNotification } = useNotificationStore();

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-3">
      <AnimatePresence>
        {notifications.map((notification) => (
          <ToastItem key={notification.id} notification={notification} onDismiss={removeNotification} />
        ))}
      </AnimatePresence>
    </div>
  );
};

interface ToastItemProps {
  notification: Notification;
  onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ notification, onDismiss }) => {
  const { id, type, message, description, duration } = notification;
  const IconComponent = toastIconComponents[type];

  useEffect(() => {
    if (duration && duration > 0) {
      const timer = setTimeout(() => {
        onDismiss(id);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onDismiss]);

  const handleDismiss = () => {
    onDismiss(id);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 50, scale: 0.3 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.5 }}
      className={cn(
        'relative flex w-full max-w-sm items-center space-x-4 rounded-md p-4 text-white shadow-lg',
        toastTypeClasses[type]
      )}
    >
      {IconComponent && <IconComponent className="h-6 w-6 flex-shrink-0" />}
      <div className="flex-1">
        <h3 className="text-lg font-semibold">{message}</h3>
        {description && <p className="text-sm opacity-90">{description}</p>}
      </div>
      <button onClick={handleDismiss} className="flex-shrink-0 text-white opacity-80 hover:opacity-100">
        <X className="h-5 w-5" />
      </button>
    </motion.div>
  );
};

export default NotificationToast;
