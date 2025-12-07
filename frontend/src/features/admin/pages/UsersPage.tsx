import { useState } from 'react';
import { useApiQuery, useApiMutation } from '@/shared/hooks/useApi';
import { userService } from '@/shared/services/user.service';
import PageLoader from '@/shared/components/PageLoader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { Button } from '@/shared/components/ui/button';
import { PlusCircle, Edit, Trash, MoreVertical } from 'lucide-react';
import { User, CreateUserPayload, UpdateUserPayload } from '@/shared/types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/components/ui/dialog';
import UserForm from '../components/UserForm';
import { useNotificationStore } from '@/shared/stores/notification.store';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';
import { Badge } from '@/shared/components/ui/badge';

const UserCard: React.FC<{ user: User; onEdit: (user: User) => void; onDelete: (id: string) => void }> = ({
  user,
  onEdit,
  onDelete,
}) => {
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'inactive':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <TableRow key={user.id}>
      <TableCell className="font-medium">{user.username}</TableCell>
      <TableCell>{user.email}</TableCell>
      <TableCell>{user.role}</TableCell>
      <TableCell>
        <Badge variant={getStatusBadgeVariant(user.status)}>{user.status}</Badge>
      </TableCell>
      <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(user)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(user.id)}>
              <Trash className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
};

const UsersPage: React.FC = () => {
  const { addNotification } = useNotificationStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const {
    data: users,
    isLoading,
    error,
    refetch,
  } = useApiQuery<User[], Error>(['users'], userService.getAllUsers);

  const createUserMutation = useApiMutation<User, Error, CreateUserPayload>(
    userService.createUser,
    {
      onSuccess: (newUser) => {
        addNotification({
          type: 'success',
          message: 'User Added',
          description: `User "${newUser.username}" has been successfully added.`,
        });
        setIsAddModalOpen(false);
        refetch(); // Refetch users to update the list
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Add User',
          description: err.message || 'An unexpected error occurred.',
        });
      },
    },
  );

  const updateUserMutation = useApiMutation<User, Error, { id: string; data: UpdateUserPayload }>(
    ({ id, data }) => userService.updateUser(id, data),
    {
      onSuccess: (updatedUser) => {
        addNotification({
          type: 'success',
          message: 'User Updated',
          description: `User "${updatedUser.username}" has been successfully updated.`,
        });
        setIsEditModalOpen(false);
        setEditingUser(null);
        refetch(); // Refetch users to update the list
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Update User',
          description: err.message || 'An unexpected error occurred.',
        });
      },
    },
  );

  const deleteUserMutation = useApiMutation<void, Error, string>(userService.deleteUser, {
    onSuccess: (_, userId) => {
      addNotification({
        type: 'success',
        message: 'User Deleted',
        description: `User "${userId}" has been successfully deleted.`,
      });
      refetch(); // Refetch users to update the list
    },
    onError: (err) => {
      addNotification({
        type: 'error',
        message: 'Failed to Delete User',
        description: err.message || 'An unexpected error occurred.',
      });
    },
  });

  const handleAddUser = (userData: CreateUserPayload) => {
    createUserMutation.mutate(userData);
  };

  const handleEditUser = (userData: UpdateUserPayload & { id: string }) => {
    const { id, ...data } = userData;
    updateUserMutation.mutate({ id, data });
  };

  const handleDeleteUser = (userId: string) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      deleteUserMutation.mutate(userId);
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load users: {error.message}</p>
        <Button onClick={() => refetch()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">User Management</h1>
        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" /> Add User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
            </DialogHeader>
            <UserForm
              onAddSubmit={handleAddUser}
              onCancel={() => setIsAddModalOpen(false)}
              isSubmitting={createUserMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {users && users.length === 0 ? (
        <div className="text-center p-10 border-2 border-dashed border-gray-300 rounded-lg">
          <p className="text-lg text-muted-foreground">No users found.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Click "Add User" to create a new user account.
          </p>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map((user) => (
                <UserCard
                  key={user.id}
                  user={user}
                  onEdit={(userToEdit) => {
                    setEditingUser(userToEdit);
                    setIsEditModalOpen(true);
                  }}
                  onDelete={handleDeleteUser}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit User Dialog */}
      {editingUser && (
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit User: {editingUser.username}</DialogTitle>
            </DialogHeader>
            <UserForm
              initialData={editingUser}
              onEditSubmit={handleEditUser}
              onCancel={() => {
                setIsEditModalOpen(false);
                setEditingUser(null);
              }}
              isSubmitting={updateUserMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default UsersPage;
