import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useIncidentStore } from '@/shared/stores/incident.store';
import PageLoader from '@/shared/components/PageLoader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { ExternalLink, Download } from 'lucide-react'; // Added Download icon
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { IncidentStatus } from '@/shared/types';
import { useCameraStore } from '@/shared/stores/camera.store'; // To get camera list for filtering

const IncidentsPage = () => {
  const { incidents, loading, error, fetchIncidents, pagination } = useIncidentStore();
  const { cameras, fetchCameras } = useCameraStore();

  const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');
  const [cameraIdFilter, setCameraIdFilter] = useState<string>('');
  const [minDangerLevelFilter, setMinDangerLevelFilter] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<string>('timestamp');
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');

  useEffect(() => {
    fetchIncidents({
      status: statusFilter || undefined,
      camera_id: cameraIdFilter || undefined,
      min_danger_level: minDangerLevelFilter || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
    });
  }, [statusFilter, cameraIdFilter, minDangerLevelFilter, sortBy, sortOrder, fetchIncidents]);

  useEffect(() => {
    // Fetch cameras for filter options
    fetchCameras();
  }, [fetchCameras]);

  const handleLoadMore = () => {
    fetchIncidents(
      {
        status: statusFilter || undefined,
        camera_id: cameraIdFilter || undefined,
        min_danger_level: minDangerLevelFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      },
      true,
    ); // Pass current filters and true to append
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setCameraIdFilter('');
    setMinDangerLevelFilter('');
    setSortBy('timestamp');
    setSortOrder('DESC');
  };

  const handleExportCsv = () => {
    if (!incidents || incidents.length === 0) {
      alert('No incidents to export.');
      return;
    }

    const headers = [
      'ID',
      'Incident ID',
      'Camera ID',
      'Timestamp',
      'End Time',
      'Duration',
      'Objects Detected',
      'Danger Level',
      'Video Path',
      'Screenshots',
      'Status',
      'AI Analysis',
      'Camera Name',
      'Location',
      'Camera URL',
    ];

    const rows = incidents.map((inc) => [
      inc.id,
      inc.incident_id,
      inc.camera_id,
      new Date(inc.timestamp).toLocaleString(),
      inc.end_time ? new Date(inc.end_time).toLocaleString() : '',
      inc.duration || '',
      inc.objects_detected.map((obj) => obj.class_name).join('; '),
      inc.danger_level,
      inc.video_path || '',
      inc.screenshot_paths.join('; '),
      inc.status,
      inc.gemini_analysis || '',
      inc.camera_name || '',
      inc.location || '',
      inc.camera_url || '',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'incidents.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading && incidents.length === 0) {
    // Only show full loader if no incidents are loaded yet
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load incidents: {error}</p>
        <Button onClick={() => fetchIncidents()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'destructive';
      case 'resolved':
        return 'default'; // Mapped to default as 'success' is not a variant
      case 'false_alarm':
        return 'outline';
      case 'investigating':
        return 'secondary'; // Mapped to secondary
      default:
        return 'default';
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Incidents</h1>
        <Button onClick={handleExportCsv} variant="outline">
          <Download className="mr-2 h-4 w-4" /> Export to CSV
        </Button>
      </div>

      {/* Filter and Sort Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 p-4 border rounded-md">
        <div>
          <Label htmlFor="status-filter">Status</Label>
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value as IncidentStatus)}>
            <SelectTrigger id="status-filter">
              <SelectValue placeholder="Filter by Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="false_alarm">False Alarm</SelectItem>
              <SelectItem value="investigating">Investigating</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="camera-filter">Camera</Label>
          <Select value={cameraIdFilter} onValueChange={(value) => setCameraIdFilter(value === 'all' ? '' : value)}>
            <SelectTrigger id="camera-filter">
              <SelectValue placeholder="Filter by Camera" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cameras</SelectItem>
              {cameras.map((cam) => (
                <SelectItem key={cam.id} value={cam.id}>
                  {cam.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="min-danger-level-filter">Min. Danger Level</Label>
          <Input
            id="min-danger-level-filter"
            type="number"
            min="1"
            max="10"
            value={minDangerLevelFilter}
            onChange={(e) => setMinDangerLevelFilter(e.target.value === '' ? '' : parseInt(e.target.value))}
            placeholder="Min 1-10"
          />
        </div>

        <div>
          <Label htmlFor="sort-by">Sort By</Label>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger id="sort-by">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="timestamp">Timestamp</SelectItem>
              <SelectItem value="danger_level">Danger Level</SelectItem>
              {/* Add other sortable fields */}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="sort-order">Sort Order</Label>
          <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as 'ASC' | 'DESC')}>
            <SelectTrigger id="sort-order">
              <SelectValue placeholder="Sort Order" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DESC">Descending</SelectItem>
              <SelectItem value="ASC">Ascending</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          <Button onClick={handleClearFilters} variant="secondary" className="w-full">
            Clear Filters
          </Button>
        </div>
      </div>

      {incidents.length === 0 ? (
        <div className="text-center p-10 border-2 border-dashed border-gray-300 rounded-lg">
          <p className="text-lg text-muted-foreground">No incidents found matching criteria.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Try adjusting your filters or <span className="underline cursor-pointer" onClick={handleClearFilters}>clearing them</span>.
          </p>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Camera ID</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Danger Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidents.map((incident) => (
                <TableRow key={incident.id}>
                  <TableCell className="font-medium">{incident.incident_id?.substring(0, 8)}...</TableCell>
                  <TableCell>{incident.camera_id}</TableCell>
                  <TableCell>{new Date(incident.timestamp).toLocaleString()}</TableCell>
                  <TableCell>{incident.objects_detected?.[0]?.class_name || 'N/A'}</TableCell>
                  <TableCell>{incident.danger_level}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(incident.status)}>{incident.status.replace('_', ' ')}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to={`/incidents/${incident.id}`}>
                      <Button variant="ghost" size="icon">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {pagination.hasMore && (
        <div className="text-center mt-4">
          <Button
            onClick={handleLoadMore}
            disabled={loading}
          >
            {loading ? 'Loading More...' : 'Load More'}
          </Button>
        </div>
      )}
    </div>
  );
};

export default IncidentsPage;
