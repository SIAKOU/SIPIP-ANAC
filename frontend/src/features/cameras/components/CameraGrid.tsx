import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Camera, Wifi, WifiOff, Play, Pause } from 'lucide-react';

interface Camera {
  id: string;
  name: string;
  type: string;
  url: string;
  location: string;
  status: 'online' | 'offline' | 'recording' | 'paused';
  priority: number;
  enabled: boolean;
  last_ping?: string;
}

interface CameraGridProps {
  cameras: Camera[];
  onCameraClick?: (camera: Camera) => void;
  isLoading?: boolean;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'online':
      return <Wifi className="h-4 w-4 text-success-500" />;
    case 'offline':
      return <WifiOff className="h-4 w-4 text-danger-500" />;
    case 'recording':
      return <Play className="h-4 w-4 text-success-500" />;
    case 'paused':
      return <Pause className="h-4 w-4 text-warning-500" />;
    default:
      return <WifiOff className="h-4 w-4 text-muted-foreground" />;
  }
};

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'online':
      return 'success';
    case 'offline':
      return 'destructive';
    case 'recording':
      return 'success';
    case 'paused':
      return 'warning';
    default:
      return 'secondary';
  }
};

const CameraGrid: React.FC<CameraGridProps> = ({ cameras, onCameraClick, isLoading = false }) => {
  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, index) => (
          <Card key={index} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 rounded bg-muted"></div>
              <div className="h-4 w-4 rounded-full bg-muted"></div>
            </CardHeader>
            <CardContent>
              <div className="h-6 w-32 rounded bg-muted mt-2"></div>
              <div className="h-4 w-20 rounded bg-muted mt-4"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (cameras.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-primary-100 p-3 dark:bg-primary-900/50">
          <Camera className="h-6 w-6 text-primary-500" />
        </div>
        <h3 className="mt-4 font-medium text-primary-900 dark:text-primary-100">Aucune caméra configurée</h3>
        <p className="mt-1 text-sm text-muted-foreground">Commencez par ajouter votre première caméra.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {cameras.map((camera, index) => (
        <motion.div
          key={camera.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.1 }}
          whileHover={{ y: -5 }}
        >
          <Card 
            className="cursor-pointer transition-all duration-300 hover:shadow-lg"
            onClick={() => onCameraClick && onCameraClick(camera)}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-base font-medium truncate">{camera.name}</CardTitle>
              <div className="flex items-center space-x-2">
                {getStatusIcon(camera.status)}
                {!camera.enabled && (
                  <Badge variant="outline" className="text-xs">
                    Désactivée
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground mt-2">
                <span className="truncate">{camera.location || 'Emplacement non défini'}</span>
              </div>
              <div className="flex items-center justify-between mt-4">
                <Badge variant={getStatusBadgeVariant(camera.status) as any}>
                  {camera.status.charAt(0).toUpperCase() + camera.status.slice(1)}
                </Badge>
                <div className="flex items-center text-xs text-muted-foreground">
                  <span>Priorité: {camera.priority}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
};

export default CameraGrid;