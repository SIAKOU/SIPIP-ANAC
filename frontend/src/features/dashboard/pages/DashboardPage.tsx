import { useEffect } from 'react';
import { useApiQuery } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';

import { 
  Camera, 
  AlertTriangle, 
  Activity, 
  Clock, 
  Wifi,
  Video,
  ShieldAlert
} from 'lucide-react';
import { webSocketService } from '@/shared/services/websocket.service';
import { useNotificationStore } from '@/shared/stores/notification.store';
import { motion } from 'framer-motion';
import StatCard from '../components/StatCard';
import RecentIncidentsTable from '../components/RecentIncidentsTable';
import { Incident, Camera as CameraType } from '@/shared/types';

const DashboardPage = () => {
  const { addNotification } = useNotificationStore();

  const { data: cameras, isLoading: isLoadingCameras, error: _errorCameras, refetch: refetchCameras } = useApiQuery<CameraType[], Error>(
    ['cameras'],
    apiService.getCameras
  );

  const { data: incidentsData, isLoading: isLoadingIncidents, error: _errorIncidents, refetch: refetchIncidents } = useApiQuery<
    { incidents: Incident[]; pagination: { total: number; limit: number; offset: number; hasMore?: boolean } },
    Error
  >(
    ['incidents', { limit: 5, sort_by: 'timestamp', sort_order: 'DESC' }],
    () => apiService.getIncidents({ limit: 5, sort_by: 'timestamp', sort_order: 'DESC' })
  );

  useEffect(() => {
    const onNewIncident = (incident: Incident) => {
      addNotification({
        type: 'warning',
        message: 'Nouvel Incident Détecté!',
        description: `Incident ${incident.incident_id?.substring(0, 8)}... - ${incident.objects_detected?.[0]?.class_name || 'Unknown'} à la Caméra ${incident.camera_id}`,
        duration: 10000,
      });
      refetchIncidents();
    };

    const onCameraUpdated = (data: { id: string; action: 'created' | 'updated' | 'deleted' }) => {
      addNotification({
        type: 'info',
        message: `Caméra ${data.action.charAt(0).toUpperCase() + data.action.slice(1)}`,
        description: `La caméra ${data.id} a été ${data.action}.`,
        duration: 5000,
      });
      refetchCameras();
    };

    webSocketService.on('new_incident', onNewIncident);
    webSocketService.on('camera_updated', onCameraUpdated);

    return () => {
      webSocketService.off('new_incident', onNewIncident);
      webSocketService.off('camera_updated', onCameraUpdated);
    };
  }, [addNotification, refetchIncidents, refetchCameras]);

  const totalCameras = cameras?.length || 0;
  const activeCameras = cameras?.filter(cam => cam.status === 'online').length || 0;
  const recentIncidents = incidentsData?.incidents || [];
  const totalIncidents = incidentsData?.pagination.total || 0;

  // Calculate online percentage
  const onlinePercentage = totalCameras > 0 ? Math.round((activeCameras / totalCameras) * 100) : 0;

  return (
    <div className="space-y-6 p-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h1 className="text-3xl font-bold text-primary-900 dark:text-primary-100">Tableau de Bord</h1>
        <p className="text-muted-foreground mt-2">Aperçu en temps réel de votre système de sécurité aéroportuaire</p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Caméras Totales"
          value={isLoadingCameras ? '--' : totalCameras.toString()}
          description="Nombre de caméras connectées"
          icon={<Camera className="h-5 w-5" />}
          color="primary"
        />
        <StatCard
          title="Caméras Actives"
          value={isLoadingCameras ? '--' : `${activeCameras}/${totalCameras}`}
          description={`${onlinePercentage}% en ligne`}
          icon={<Video className="h-5 w-5" />}
          trend={onlinePercentage >= 90 ? 'up' : onlinePercentage >= 70 ? 'neutral' : 'down'}
          trendValue={`${onlinePercentage}%`}
          color="success"
        />
        <StatCard
          title="Incidents Récents"
          value={isLoadingIncidents ? '--' : recentIncidents.length.toString()}
          description="Derniers 5 incidents enregistrés"
          icon={<AlertTriangle className="h-5 w-5" />}
          color="warning"
        />
        <StatCard
          title="Total Incidents"
          value={isLoadingIncidents ? '--' : totalIncidents.toString()}
          description="Nombre total d'incidents"
          icon={<ShieldAlert className="h-5 w-5" />}
          color="danger"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div 
          className="lg:col-span-2"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <RecentIncidentsTable incidents={recentIncidents} isLoading={isLoadingIncidents} />
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>État du Système</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20">
                <div className="flex items-center">
                  <Wifi className="h-5 w-5 text-primary-500 mr-3" />
                  <span className="font-medium">Connectivité</span>
                </div>
                <Badge variant="success">En ligne</Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20">
                <div className="flex items-center">
                  <Activity className="h-5 w-5 text-primary-500 mr-3" />
                  <span className="font-medium">Performances</span>
                </div>
                <Badge variant="success">Optimal</Badge>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20">
                <div className="flex items-center">
                  <Clock className="h-5 w-5 text-primary-500 mr-3" />
                  <span className="font-medium">Dernière mise à jour</span>
                </div>
                <span className="text-sm text-muted-foreground">À l'instant</span>
              </div>
              
              <div className="pt-4 border-t border-border">
                <h3 className="font-medium mb-3">Caméras par Statut</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">En ligne</span>
                    <span className="font-medium">{activeCameras} caméras</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Hors ligne</span>
                    <span className="font-medium">{totalCameras - activeCameras} caméras</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Désactivées</span>
                    <span className="font-medium">
                      {cameras?.filter(cam => !cam.enabled).length || 0} caméras
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Activité Récente</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="h-2 w-2 rounded-full bg-success-500"></div>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium">Système démarré</p>
                    <p className="text-xs text-muted-foreground">Aujourd'hui à 08:30</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="h-2 w-2 rounded-full bg-primary-500"></div>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium">Nouvelle caméra ajoutée</p>
                    <p className="text-xs text-muted-foreground">Hier à 14:22</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <div className="flex-shrink-0 mt-1">
                    <div className="h-2 w-2 rounded-full bg-warning-500"></div>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium">Maintenance programmée</p>
                    <p className="text-xs text-muted-foreground">12 déc 2025</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardPage;