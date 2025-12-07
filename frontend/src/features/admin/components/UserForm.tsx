import { useState, useEffect } from 'react';
import { User, CreateUserPayload, UpdateUserPayload } from '@/shared/types';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Button } from '@/shared/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select';
import { Checkbox } from '@/shared/components/ui/checkbox';

interface UserFormProps {
  initialData?: User; // For editing an existing user
  onAddSubmit?: (user: CreateUserPayload) => void;
  onEditSubmit?: (user: UpdateUserPayload & { id: string }) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

const UserForm: React.FC<UserFormProps> = ({ initialData, onAddSubmit, onEditSubmit, onCancel, isSubmitting }) => {
  const [formData, setFormData] = useState<Omit<User, 'id' | 'created_at' | 'updated_at'> & { id?: string; password?: string }>(
    initialData
      ? { ...initialData, password: '' } // Password should not be pre-filled
      : {
          username: '',
          email: '',
          password: '',
          role: 'user', // Default role
          status: 'active', // Default status
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData({ ...initialData, password: '' });
    }
  }, [initialData]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!(formData.username || '').trim()) newErrors.username = 'Username is required.';
    if (!(formData.email || '').trim()) newErrors.email = 'Email is required.';
    if ((formData.email || '').trim() && !/\S+@\S+\.\S+/.test(formData.email || '')) newErrors.email = 'Invalid email format.';
    if (!initialData && !(formData.password || '').trim()) newErrors.password = 'Password is required for new users.';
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      if (initialData && onEditSubmit) {
        onEditSubmit(formData as UpdateUserPayload & { id: string }); // Cast for edit
      } else if (onAddSubmit) {
        onAddSubmit(formData as CreateUserPayload); // Cast for add
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4">
      <div>
        <Label htmlFor="username">Username</Label>
        <Input id="username" value={formData.username || ''} onChange={handleChange} />
        {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" value={formData.email || ''} onChange={handleChange} />
        {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
      </div>

      <div>
        <Label htmlFor="password">{initialData ? 'New Password (Optional)' : 'Password'}</Label>
        <Input id="password" type="password" value={formData.password || ''} onChange={handleChange} />
        {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
      </div>

      <div>
        <Label htmlFor="role">Role</Label>
        <Select value={formData.role || 'user'} onValueChange={(value) => handleSelectChange(value, 'role')}>
          <SelectTrigger>
            <SelectValue placeholder="Select role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="user">User</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectItem value="viewer">Viewer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox id="status" checked={formData.status === 'active'} onCheckedChange={(checked) => handleSelectChange(checked ? 'active' : 'inactive', 'status')} />
        <Label htmlFor="status">Active</Label>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : initialData ? 'Save Changes' : 'Add User'}
        </Button>
      </div>
    </form>
  );
};

export default UserForm;