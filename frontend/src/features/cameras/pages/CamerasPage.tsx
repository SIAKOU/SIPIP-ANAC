import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCameraStore } from '@/shared/stores/camera.store';
import { CreateCameraPayload, Camera, UpdateCameraPayload } from '@/shared/types';
import PageLoader from '@/shared/components/PageLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { PlusCircle, Video, MapPin, Wifi, MoreVertical, Edit, Trash } from 'lucide-react';
import { cn } from '@/shared/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/shared/components/ui/dialog';
import CameraForm from '../components/CameraForm';
import { useApiMutation } from '@/shared/hooks/useApi';
import { cameraService } from '@/shared/services/camera.service';
import { useNotificationStore } from '@/shared/stores/notification.store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';


const CameraCard: React.FC<{ camera: Camera; onEdit: (camera: Camera) => void; onDelete: (id: string) => void }> = ({ camera, onEdit, onDelete }) => {
  const statusColorClass = camera.status === 'online' ? 'text-green-500' :
                           camera.status === 'offline' ? 'text-red-500' :
                           'text-yellow-500';

  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <Link to={`/cameras/${camera.id}`} className="block p-4 pb-0"> {/* Adjusted padding for dropdown */}
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg font-medium">{camera.name}</CardTitle>
          <Video className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">
            <span className={cn('flex items-center gap-2', statusColorClass)}>
              <Wifi className="h-4 w-4" />
              {camera.status.toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {camera.location || 'N/A'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Type: {camera.type.toUpperCase()}
          </p>
        </CardContent>
      </Link>
      <div className="flex justify-end p-2 border-t">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(camera)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(camera.id)}>
              <Trash className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Card>
  );
};

const CamerasPage = () => {
  const { cameras, loading, error, fetchCameras, addCamera, updateCamera, removeCamera } = useCameraStore();
  const { addNotification } = useNotificationStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);

  useEffect(() => {
    fetchCameras();
  }, [fetchCameras]);

  const createCameraMutation = useApiMutation<Camera, Error, CreateCameraPayload>(
    cameraService.createCamera,
    {
      onSuccess: (newCamera) => {
        addCamera(newCamera);
        setIsAddModalOpen(false);
        addNotification({
          type: 'success',
          message: 'Camera Added',
          description: `Camera "${newCamera.name}" has been successfully added.`,
          duration: 5000,
        });
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Add Camera',
          description: err.message || 'An unexpected error occurred.',
          duration: 5000,
        });
      },
    }
  );

  const updateCameraMutation = useApiMutation<Camera, Error, { id: string; data: UpdateCameraPayload }>(
    ({ id, data }) => cameraService.updateCamera(id, data),
    {
      onSuccess: (updatedCam) => {
        updateCamera(updatedCam.id, updatedCam);
        setIsEditModalOpen(false);
        setEditingCamera(null);
        addNotification({
          type: 'success',
          message: 'Camera Updated',
          description: `Camera "${updatedCam.name}" has been successfully updated.`,
          duration: 5000,
        });
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Update Camera',
          description: err.message || 'An unexpected error occurred.',
          duration: 5000,
        });
      },
    }
  );

  const deleteCameraMutation = useApiMutation<void, Error, string>(
    cameraService.deleteCamera,
    {
      onSuccess: (_data, cameraId) => {
        removeCamera(cameraId);
        addNotification({
          type: 'success',
          message: 'Camera Deleted',
          description: `Camera "${cameraId}" has been successfully deleted.`, // Using cameraId for description
          duration: 5000,
        });
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Delete Camera',
          description: err.message || 'An unexpected error occurred.',
          duration: 5000,
        });
      },
    }
  );


  const handleAddCamera = (cameraData: Omit<Camera, 'id' | 'created_at' | 'updated_at' | 'status' | 'last_ping'>) => {
    createCameraMutation.mutate(cameraData);
  };

  const handleEditCamera = (cameraData: Omit<Camera, 'id' | 'created_at' | 'updated_at' | 'status' | 'last_ping'> & { id?: string }) => {
    if (cameraData.id) {
      const { id, ...data } = cameraData;
      updateCameraMutation.mutate({ id, data });
    }
  };

  const handleDeleteClick = (cameraId: string) => {
    if (window.confirm('Are you sure you want to delete this camera?')) {
      deleteCameraMutation.mutate(cameraId);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load cameras: {error}</p>
        <Button onClick={fetchCameras} className="mt-4">Retry</Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Cameras</h1>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" /> Add Camera
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Camera</DialogTitle>
              <DialogDescription>
                Fill in the details below to add a new camera.
              </DialogDescription>
            </DialogHeader>
            <CameraForm
              onSubmit={handleAddCamera}
              onCancel={() => setIsAddModalOpen(false)}
              isSubmitting={createCameraMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {cameras.length === 0 ? (
        <div className="text-center p-10 border-2 border-dashed border-gray-300 rounded-lg">
          <p className="text-lg text-muted-foreground">No cameras found.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click "Add Camera" to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cameras.map((camera) => (
            <CameraCard
              key={camera.id}
              camera={camera}
              onEdit={() => {
                setEditingCamera(camera);
                setIsEditModalOpen(true);
              }}
              onDelete={handleDeleteClick}
            />
          ))}
        </div>
      )}

      {/* Edit Camera Dialog */}
      {editingCamera && (
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Camera: {editingCamera.name}</DialogTitle>
              <DialogDescription>
                Update the details for camera: {editingCamera.name}.
              </DialogDescription>
            </DialogHeader>
            <CameraForm
              initialData={editingCamera}
              onSubmit={handleEditCamera}
              onCancel={() => {
                setIsEditModalOpen(false);
                setEditingCamera(null);
              }}
              isSubmitting={updateCameraMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default CamerasPage;
