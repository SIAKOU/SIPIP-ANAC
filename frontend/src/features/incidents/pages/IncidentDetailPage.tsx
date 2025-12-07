import { useParams, Link } from 'react-router-dom';
import { useApiQuery, useApiMutation } from '@/shared/hooks/useApi';
import { incidentService } from '@/shared/services/incident.service';
import { Incident, IncidentStatus } from '@/shared/types';
import PageLoader from '@/shared/components/PageLoader';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Clock, AlertTriangle, Lightbulb } from 'lucide-react';
import { useNotificationStore } from '@/shared/stores/notification.store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';

const IncidentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const incidentId = id ? parseInt(id) : undefined;
  const { addNotification } = useNotificationStore();

  const { data: incident, isLoading, error, refetch } = useApiQuery<Incident, Error>(
    ['incident', incidentId],
    () => incidentService.getIncident(incidentId!),
    { enabled: !!incidentId }
  );

  const updateStatusMutation = useApiMutation<Incident, Error, { id: number; status: IncidentStatus }>(
    ({ id: incId, status }) => incidentService.updateIncidentStatus(incId, { status }),
    {
      onSuccess: (updatedIncident) => {
        addNotification({
          type: 'success',
          message: 'Incident Status Updated',
          description: `Incident ${updatedIncident.incident_id?.substring(0, 8)}... status changed to ${updatedIncident.status}.`,
        });
        refetch(); // Refetch incident details to get the latest data
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Update Incident Status',
          description: err.message || 'An unexpected error occurred.',
        });
      },
    }
  );

  const handleStatusUpdate = (newStatus: IncidentStatus) => {
    if (incidentId) {
      updateStatusMutation.mutate({ id: incidentId, status: newStatus });
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load incident details: {error.message}</p>
        <Button onClick={() => refetch()} className="mt-4">Retry</Button>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="p-6 text-muted-foreground">
        <h1 className="text-2xl font-bold mb-4">Incident Not Found</h1>
        <p>No incident details available for ID: {id}</p>
        <Link to="/incidents">
          <Button className="mt-4">Back to Incidents</Button>
        </Link>
      </div>
    );
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'destructive';
      case 'resolved':
        return 'default';
      case 'false_alarm':
        return 'outline';
      case 'investigating':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const statusOptions: IncidentStatus[] = ['active', 'resolved', 'false_alarm', 'investigating'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Incident: {incident.incident_id?.substring(0, 8)}...</h1>
        <div className="flex items-center space-x-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                Update Status ({incident.status.replace('_', ' ')})
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {statusOptions.map((status) => (
                <DropdownMenuItem
                  key={status}
                  onClick={() => handleStatusUpdate(status)}
                  disabled={updateStatusMutation.isPending || incident.status === status}
                >
                  {status.replace('_', ' ')}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Link to="/incidents">
            <Button variant="outline">Back to Incidents</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Incident Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>Incident ID:</strong> {incident.incident_id}</p>
            <p><strong>Camera ID:</strong> {incident.camera_id}</p>
            <p className="flex items-center gap-1">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <strong>Timestamp:</strong> {new Date(incident.timestamp).toLocaleString()}
            </p>
            {incident.end_time && (
              <p className="flex items-center gap-1">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <strong>End Time:</strong> {new Date(incident.end_time).toLocaleString()}
              </p>
            )}
            {incident.duration && <p><strong>Duration:</strong> {incident.duration} seconds</p>}
            <p><strong>Danger Level:</strong> {incident.danger_level}</p>
            <p className="flex items-center gap-1">
              <Lightbulb className="h-4 w-4 text-muted-foreground" />
              <strong>Status:</strong>{' '}
              <Badge variant={getStatusBadgeVariant(incident.status)}>{incident.status.replace('_', ' ')}</Badge>
            </p>
            {incident.gemini_analysis && (
              <p><strong>AI Analysis:</strong> {incident.gemini_analysis}</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Detected Objects</CardTitle>
          </CardHeader>
          <CardContent>
            {incident.objects_detected && incident.objects_detected.length > 0 ? (
              <ul className="list-disc pl-5 space-y-1">
                {incident.objects_detected.map((obj, index) => (
                  <li key={index}>
                    {obj.class_name} (Confidence: {(obj.confidence * 100).toFixed(2)}%)
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No objects detected.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Screenshots</CardTitle>
        </CardHeader>
        <CardContent>
          {incident.screenshot_paths && incident.screenshot_paths.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {incident.screenshot_paths.map((path, index) => (
                <a key={index} href={path} target="_blank" rel="noopener noreferrer">
                  <img src={path} alt={`Incident screenshot ${index + 1}`} className="rounded-md object-cover w-full h-auto" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No screenshots available.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Video (Placeholder)</CardTitle>
        </CardHeader>
        <CardContent>
          {incident.video_path ? (
            <div className="w-full h-80 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center text-muted-foreground">
              <p>Video player for {incident.video_path} will appear here.</p>
              {/* TODO: Integrate actual video player */}
            </div>
          ) : (
            <p className="text-muted-foreground">No video available.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default IncidentDetailPage;
