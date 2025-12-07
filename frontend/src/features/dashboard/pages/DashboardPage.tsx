import React, { useEffect } from 'react';
import { useApiQuery } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Incident, Camera as CameraType } from '@/shared/types'; // Renamed Camera to CameraType to avoid conflict with lucide-react
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';

import { Camera, AlertTriangle } from 'lucide-react';
import { webSocketService } from '@/shared/services/websocket.service';
import { useNotificationStore } from '@/shared/stores/notification.store';

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, description, icon }) => {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </CardContent>
    </Card>
  );
};

interface RecentIncidentsTableProps {
  incidents: Incident[];
}

const RecentIncidentsTable: React.FC<RecentIncidentsTableProps> = ({ incidents }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Incidents</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Camera</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No recent incidents.
                </TableCell>
              </TableRow>
            ) : (
              incidents.map((incident) => (
                <TableRow key={incident.id}>
                  <TableCell className="font-medium">{incident.id}</TableCell>
                  <TableCell>{incident.camera_id}</TableCell> {/* Assuming camera_id exists */}
                  <TableCell>{incident.objects_detected?.[0]?.class_name || 'N/A'}</TableCell>
                  <TableCell>{incident.status}</TableCell>
                  <TableCell className="text-right">{new Date(incident.timestamp).toLocaleString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};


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
    ['incidents', { limit: 5, sort_by: 'timestamp', sort_order: 'DESC' }], // Fetch 5 most recent incidents
    () => apiService.getIncidents({ limit: 5, sort_by: 'timestamp', sort_order: 'DESC' })
  );

  useEffect(() => {
    const onNewIncident = (incident: Incident) => {
      addNotification({
        type: 'warning',
        message: 'New Incident Detected!',
        description: `Incident ${incident.incident_id?.substring(0, 8)}... - ${incident.objects_detected?.[0]?.class_name || 'Unknown'} at Camera ${incident.camera_id}`,
        duration: 10000,
      });
      refetchIncidents(); // Refresh recent incidents
    };

    const onCameraUpdated = (data: { id: string; action: 'created' | 'updated' | 'deleted' }) => {
      addNotification({
        type: 'info',
        message: `Camera ${data.action.charAt(0).toUpperCase() + data.action.slice(1)}`,
        description: `Camera ${data.id} has been ${data.action}.`,
        duration: 5000,
      });
      refetchCameras(); // Refresh camera list
    };

    webSocketService.on('new_incident', onNewIncident);
    webSocketService.on('camera_updated', onCameraUpdated);

    return () => {
      webSocketService.off('new_incident', onNewIncident);
      webSocketService.off('camera_updated', onCameraUpdated);
    };
  }, [addNotification, refetchIncidents, refetchCameras]);

  const totalCameras = cameras?.length || 0;
  const recentIncidents = incidentsData?.incidents || [];

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Dashboard Overview</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Cameras"
          value={isLoadingCameras ? 'Loading...' : totalCameras}
          description="Number of connected cameras"
          icon={<Camera className="h-4 w-4 text-muted-foreground" />}
        />
        <StatCard
          title="Recent Incidents"
          value={isLoadingIncidents ? 'Loading...' : recentIncidents.length}
          description="Last 5 incidents recorded"
          icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />}
        />
        {/* Add more StatCards as needed, e.g., total incidents, open incidents */}
      </div>

      <RecentIncidentsTable incidents={recentIncidents} />
    </div>
  );
};

export default DashboardPage;