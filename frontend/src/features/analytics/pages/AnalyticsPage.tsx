import { useApiQuery } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service';
import PageLoader from '@/shared/components/PageLoader';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { LineChart, BarChart, Camera, Power, AlertTriangle, Lightbulb, Film, Clock } from 'lucide-react'; // Placeholder icons for charts
import { SystemStatusResponse, IncidentStatsAPIResponse } from '@/shared/types';
// import { LineChart, BarChart, PieChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'; // For actual charts

const StatCard: React.FC<{ title: string; value: string | number; description?: string; icon?: React.ReactNode }> = ({
  title,
  value,
  description,
  icon,
}) => {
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

const AnalyticsPage = () => {
  const {
    data: systemStats,
    isLoading: isLoadingSystemStats,
    error: errorSystemStats,
    refetch: refetchSystemStats,
  } = useApiQuery<SystemStatusResponse, Error>(['systemStats'], apiService.getSystemInfo);

  const {
    data: incidentStats,
    isLoading: isLoadingIncidentStats,
    error: errorIncidentStats,
    refetch: refetchIncidentStats,
  } = useApiQuery<IncidentStatsAPIResponse, Error>(['incidentStats', { period: 'last_30_days' }], () =>
    apiService.getIncidentStats({ period: 'last_30_days' }),
  );

  if (isLoadingSystemStats || isLoadingIncidentStats) {
    return <PageLoader />;
  }

  if (errorSystemStats || errorIncidentStats) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>
          Failed to load analytics data:{' '}
          {errorSystemStats?.message || errorIncidentStats?.message || 'An unknown error occurred.'}
        </p>
        <Button onClick={() => { refetchSystemStats(); refetchIncidentStats(); }} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  const { system, statistics } = systemStats || { system: undefined, statistics: undefined };
  const { total_stats, hourly_distribution: _hourly_distribution, class_distribution: _class_distribution } = incidentStats || {};

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Analytics Overview</h1>

      <section>
        <h2 className="text-2xl font-semibold mb-4">Key Metrics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatCard
            title="Total Cameras"
            value={statistics?.cameras.total_cameras || 0}
            description="Number of registered cameras"
            icon={<Camera className="h-4 w-4 text-muted-foreground" />}
          />
          <StatCard
            title="Online Cameras"
            value={statistics?.cameras.online_cameras || 0}
            description="Currently active cameras"
            icon={<Power className="h-4 w-4 text-green-500" />}
          />
          <StatCard
            title="Total Incidents (30 days)"
            value={total_stats?.total || 0}
            description="Incidents recorded in the last 30 days"
            icon={<AlertTriangle className="h-4 w-4 text-red-500" />}
          />
          <StatCard
            title="Avg Danger Level (30 days)"
            value={total_stats?.avg_danger?.toFixed(1) || 0}
            description="Average severity of recent incidents"
            icon={<Lightbulb className="h-4 w-4 text-yellow-500" />}
          />
          <StatCard
            title="WebSocket Clients"
            value={statistics?.websocket_clients || 0}
            description="Active WebSocket connections"
            icon={<Film className="h-4 w-4 text-blue-500" />}
          />
          <StatCard
            title="System Uptime"
            value={`${system && system.uptime !== undefined ? (system.uptime / 3600).toFixed(1) : 0} hours`}
            description="Backend server uptime"
            icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          />
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-4">Incident Trends</h2>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LineChart className="h-5 w-5" /> Incidents by Hour (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-md">
                <p className="text-muted-foreground">Chart placeholder for hourly incident distribution.</p>
                {/* <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourly_distribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="#8884d8" activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer> */}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart className="h-5 w-5" /> Incidents by Object Class
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-md">
                <p className="text-muted-foreground">Chart placeholder for incident object class distribution.</p>
                {/* <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={class_distribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="class_name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer> */}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Add more sections for detailed reports or other analytics */}
    </div>
  );
};

export default AnalyticsPage;
