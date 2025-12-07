import { useParams, Link } from 'react-router-dom';
import { useApiQuery } from '@/shared/hooks/useApi';
import { cameraService } from '@/shared/services/camera.service';
import PageLoader from '@/shared/components/PageLoader';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { CalendarDays, MapPin, Power, Film } from 'lucide-react';
import { Camera } from '@/shared/types';

const CameraDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const { data: camera, isLoading, error, refetch } = useApiQuery<Camera, Error>(
    ['camera', id],
    () => cameraService.getCamera(id!),
    { enabled: !!id }
  );

  if (isLoading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load camera details: {error.message}</p>
        <Button onClick={() => refetch()} className="mt-4">Retry</Button>
      </div>
    );
  }

  if (!camera) {
    return (
      <div className="p-6 text-muted-foreground">
        <h1 className="text-2xl font-bold mb-4">Camera Not Found</h1>
        <p>No camera details available for ID: {id}</p>
        <Link to="/cameras">
          <Button className="mt-4">Back to Cameras</Button>
        </Link>
      </div>
    );
  }

  const statusColorClass = camera.status === 'online' ? 'bg-green-500' :
                           camera.status === 'offline' ? 'bg-red-500' :
                           'bg-yellow-500';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{camera.name}</h1>
        <div className="flex items-center space-x-2">
          {/* TODO: Add Edit Camera Button */}
          <Link to="/cameras">
            <Button variant="outline">Back to Cameras</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Film className="h-5 w-5" /> Camera Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm"><strong>ID:</strong> {camera.id}</p>
            <p className="text-sm"><strong>Type:</strong> {camera.type.toUpperCase()}</p>
            <p className="text-sm"><strong>URL:</strong> {camera.url}</p>
            {camera.http_url && <p className="text-sm"><strong>HTTP URL:</strong> {camera.http_url}</p>}
            <p className="text-sm flex items-center gap-1">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <strong>Location:</strong> {camera.location || 'N/A'}
            </p>
            <p className="text-sm flex items-center gap-1">
              <Power className="h-4 w-4 text-muted-foreground" />
              <strong>Status:</strong> <Badge className={statusColorClass}>{camera.status.toUpperCase()}</Badge>
            </p>
            <p className="text-sm"><strong>Priority:</strong> {camera.priority}</p>
            <p className="text-sm"><strong>Enabled:</strong> {camera.enabled ? 'Yes' : 'No'}</p>
            {camera.last_ping && (
              <p className="text-sm flex items-center gap-1">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                <strong>Last Ping:</strong> {new Date(camera.last_ping).toLocaleString()}
              </p>
            )}
            <p className="text-sm flex items-center gap-1">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <strong>Created At:</strong> {new Date(camera.created_at).toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Live Stream</CardTitle>
          </CardHeader>
          <CardContent>
            {camera.url ? (
              <video
                src={camera.url}
                controls
                autoPlay
                muted
                className="w-full h-80 bg-black rounded-md object-contain"
                onError={(e) => console.error('Video error:', e.currentTarget.error)}
              >
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="w-full h-80 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center text-muted-foreground">
                <p>No stream URL available for this camera.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Incidents (Placeholder)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-full h-40 bg-gray-100 dark:bg-gray-800 rounded-md flex items-center justify-center text-muted-foreground">
            <p>List of recent incidents for this camera will appear here.</p>
            {/* TODO: Fetch and display recent incidents */}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CameraDetailPage;
