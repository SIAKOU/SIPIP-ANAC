import { useState, useEffect } from 'react';
import { Camera } from '@/shared/types';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Button } from '@/shared/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select';
import { Checkbox } from '@/shared/components/ui/checkbox';

interface CameraFormProps {
  initialData?: Camera; // For editing an existing camera
  onSubmit: (camera: Omit<Camera, 'id' | 'created_at' | 'updated_at' | 'status' | 'last_ping'> & { id?: string }) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const CameraForm: React.FC<CameraFormProps> = ({ initialData, onSubmit, onCancel, isSubmitting }) => {
  const [formData, setFormData] = useState<Omit<Camera, 'id' | 'created_at' | 'updated_at' | 'status' | 'last_ping'> & { id?: string }>(
    initialData
      ? { ...initialData }
      : {
          name: '',
          type: 'rtsp',
          url: '',
          http_url: null,
          location: '',
          priority: 1,
          enabled: true,
          danger_zones: [],
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData({ ...initialData });
    }
  }, [initialData]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Camera name is required.';
    if (!formData.type) newErrors.type = 'Camera type is required.';
    if (!formData.url.trim()) newErrors.url = 'Camera URL is required.';
    // Add more validation rules as needed

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value, type, checked } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [id]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSelectChange = (value: string, id: string) => {
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handlePriorityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    setFormData((prev) => ({
      ...prev,
      priority: isNaN(value) ? 1 : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4">
      <div>
        <Label htmlFor="name">Camera Name</Label>
        <Input id="name" value={formData.name} onChange={handleChange} />
        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
      </div>

      <div>
        <Label htmlFor="type">Camera Type</Label>
        <Select value={formData.type} onValueChange={(value) => handleSelectChange(value, 'type')}>
          <SelectTrigger>
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rtsp">RTSP</SelectItem>
            <SelectItem value="http">HTTP</SelectItem>
          </SelectContent>
        </Select>
        {errors.type && <p className="text-red-500 text-sm mt-1">{errors.type}</p>}
      </div>

      <div>
        <Label htmlFor="url">Stream URL</Label>
        <Input id="url" value={formData.url} onChange={handleChange} />
        {errors.url && <p className="text-red-500 text-sm mt-1">{errors.url}</p>}
      </div>
      
      <div>
        <Label htmlFor="http_url">HTTP Snapshot URL (Optional)</Label>
        <Input id="http_url" value={formData.http_url || ''} onChange={handleChange} placeholder="e.g., for snapshots" />
      </div>

      <div>
        <Label htmlFor="location">Location (Optional)</Label>
        <Input id="location" value={formData.location || ''} onChange={handleChange} />
      </div>

      <div>
        <Label htmlFor="priority">Priority</Label>
        <Input id="priority" type="number" value={formData.priority} onChange={handlePriorityChange} />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox id="enabled" checked={formData.enabled} onCheckedChange={(checked) => handleSelectChange(checked.toString(), 'enabled')} />
        <Label htmlFor="enabled">Enabled</Label>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : initialData ? 'Save Changes' : 'Add Camera'}
        </Button>
      </div>
    </form>
  );
};

export default CameraForm;