import { useApiQuery, useApiMutation } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service'; // For system settings
import { SystemSettings, UserSettings } from '@/shared/types';
import PageLoader from '@/shared/components/PageLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Switch } from '@/shared/components/ui/switch'; // Assuming Switch component exists
import { Textarea } from '@/shared/components/ui/textarea';
import { useNotificationStore } from '@/shared/stores/notification.store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'; // Assuming Tabs component exists

const SettingsPage = () => {
  const { addNotification } = useNotificationStore();

  const {
    data: systemSettings,
    isLoading: isLoadingSystemSettings,
    error: errorSystemSettings,
    refetch: refetchSystemSettings,
  } = useApiQuery<SystemSettings[], Error>(['systemSettings'], apiService.getSystemSettings);

  // Placeholder for user settings (assuming a fixed user ID for now)
  const USER_ID = 'user-123'; // Replace with actual user ID from auth context
  const {
    data: userSettings,
    isLoading: isLoadingUserSettings,
    error: errorUserSettings,
    refetch: refetchUserSettings,
  } = useApiQuery<UserSettings[], Error>(['userSettings', USER_ID], () => apiService.getUserSettings(USER_ID));

  const updateSystemSettingMutation = useApiMutation<SystemSettings, Error, { key: string; value: string }>(
    ({ key, value }) => apiService.updateSystemSettings(key, value).then(res => res.setting), // Assuming API returns { setting: SystemSettings }
    {
      onSuccess: () => {
        addNotification({
          type: 'success',
          message: 'System Setting Updated',
          description: 'System setting has been successfully updated.',
        });
        refetchSystemSettings();
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Update System Setting',
          description: err.message || 'An unexpected error occurred.',
        });
      },
    },
  );

  const updateUserSettingsMutation = useApiMutation<UserSettings, Error, { key: string; value: string }>(
    ({ key, value }) => apiService.updateUserSettings(USER_ID, key, value).then(res => res.setting), // Assuming API returns { setting: UserSettings }
    {
      onSuccess: () => {
        addNotification({
          type: 'success',
          message: 'User Setting Updated',
          description: 'User setting has been successfully updated.',
        });
        refetchUserSettings();
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'Failed to Update User Setting',
          description: err.message || 'An unexpected error occurred.',
        });
      },
    },
  );

  const handleSystemSettingChange = (key: string, value: string | boolean) => {
    updateSystemSettingMutation.mutate({ key, value: String(value) });
  };

  const handleUserSettingChange = (key: string, value: string | boolean) => {
    updateUserSettingsMutation.mutate({ key, value: String(value) });
  };

  if (isLoadingSystemSettings || isLoadingUserSettings) {
    return <PageLoader />;
  }

  if (errorSystemSettings || errorUserSettings) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>
          Failed to load settings:{' '}
          {errorSystemSettings?.message || errorUserSettings?.message || 'An unknown error occurred.'}
        </p>
        <Button onClick={() => { refetchSystemSettings(); refetchUserSettings(); }} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <Tabs defaultValue="system">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="system">System Settings</TabsTrigger>
          <TabsTrigger value="user">User Preferences</TabsTrigger>
        </TabsList>
        <TabsContent value="system">
          <Card>
            <CardHeader>
              <CardTitle>System Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {systemSettings?.map((setting) => (
                <div key={setting.setting_key} className="flex items-center justify-between">
                  <Label htmlFor={`system-${setting.setting_key}`}>
                    {setting.description || setting.setting_key}
                  </Label>
                  {setting.type === 'boolean' ? (
                    <Switch
                      id={`system-${setting.setting_key}`}
                      checked={setting.setting_value === 'true'}
                      onCheckedChange={(checked) => handleSystemSettingChange(setting.setting_key, checked)}
                    />
                  ) : setting.type === 'number' ? (
                    <Input
                      id={`system-${setting.setting_key}`}
                      type="number"
                      value={setting.setting_value}
                      onChange={(e) => handleSystemSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  ) : setting.type === 'string' ? (
                    <Input
                      id={`system-${setting.setting_key}`}
                      type="text"
                      value={setting.setting_value}
                      onChange={(e) => handleSystemSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  ) : (
                    <Textarea // Assuming multi-line input for JSON or long strings
                      id={`system-${setting.setting_key}`}
                      value={setting.setting_value}
                      onChange={(e) => handleSystemSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  )}
                </div>
              ))}
              {(!systemSettings || systemSettings.length === 0) && (
                <p className="text-muted-foreground">No system settings configured.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="user">
          <Card>
            <CardHeader>
              <CardTitle>User-Specific Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {userSettings?.map((setting) => (
                <div key={setting.setting_key} className="flex items-center justify-between">
                  <Label htmlFor={`user-${setting.setting_key}`}>
                    {setting.description || setting.setting_key}
                  </Label>
                  {setting.type === 'boolean' ? (
                    <Switch
                      id={`user-${setting.setting_key}`}
                      checked={setting.setting_value === 'true'}
                      onCheckedChange={(checked) => handleUserSettingChange(setting.setting_key, checked)}
                    />
                  ) : setting.type === 'number' ? (
                    <Input
                      id={`user-${setting.setting_key}`}
                      type="number"
                      value={setting.setting_value}
                      onChange={(e) => handleUserSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  ) : setting.type === 'string' ? (
                    <Input
                      id={`user-${setting.setting_key}`}
                      type="text"
                      value={setting.setting_value}
                      onChange={(e) => handleUserSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  ) : (
                    <Textarea
                      id={`user-${setting.setting_key}`}
                      value={setting.setting_value}
                      onChange={(e) => handleUserSettingChange(setting.setting_key, e.target.value)}
                      className="w-48"
                    />
                  )}
                </div>
              ))}
              {(!userSettings || userSettings.length === 0) && (
                <p className="text-muted-foreground">No user settings configured.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
