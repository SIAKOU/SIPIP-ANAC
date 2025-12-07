import { useState, useEffect } from 'react';
import { useApiQuery } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service';
import PageLoader from '@/shared/components/PageLoader';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import { SystemLog } from '@/shared/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select';
import { Input } from '@/shared/components/ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '@/shared/hooks/useDebounce'; // Assuming useDebounce is available

const LogsPage: React.FC = () => {
  const [levelFilter, setLevelFilter] = useState<string>('');
  const [moduleFilter, setModuleFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const [offset, setOffset] = useState(0);
  const limit = 20;

  const {
    data: logsData,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useApiQuery<SystemLog[], Error>(
    ['systemLogs', levelFilter, moduleFilter, debouncedSearchTerm, offset],
    () =>
      apiService.getSystemLogs({
        level: levelFilter || undefined,
        module: moduleFilter || undefined,
        // Assuming search by message or data is integrated into getSystemLogs
        // For now, debouncedSearchTerm is just a query invalidator
        limit,
        offset,
      }),
    {
      placeholderData: (previousData) => previousData, // Keep previous data visible while fetching new
    },
  );

  const logs: SystemLog[] = logsData || [];

  useEffect(() => {
    // Reset offset when filters change
    setOffset(0);
  }, [levelFilter, moduleFilter, debouncedSearchTerm]);

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case 'error':
        return 'destructive';
      case 'warn':
        return 'default';
      case 'info':
        return 'secondary';
      case 'debug':
        return 'outline';
      default:
        return 'default';
    }
  };

  const handleNextPage = () => {
    setOffset((prev) => prev + limit);
  };

  const handlePrevPage = () => {
    setOffset((prev) => Math.max(0, prev - limit));
  };

  if (isLoading && !isFetching) {
    return <PageLoader />;
  }

  if (error) {
    return (
      <div className="p-6 text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error</h1>
        <p>Failed to load system logs: {error.message}</p>
        <Button onClick={() => refetch()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">System Logs</h1>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Select value={levelFilter} onValueChange={(value) => setLevelFilter(value === 'all' ? '' : value)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warn">Warning</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="debug">Debug</SelectItem>
          </SelectContent>
        </Select>

        <Input
          placeholder="Filter by Module"
          className="w-[180px]"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
        />
        <Button onClick={() => { setLevelFilter(''); setModuleFilter(''); setSearchTerm(''); }}>Reset Filters</Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Level</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 && !isFetching ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No logs found.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant={getLevelBadgeVariant(log.level)}>{log.level}</Badge>
                  </TableCell>
                  <TableCell>{log.module}</TableCell>
                  <TableCell>{log.message}</TableCell>
                  <TableCell className="text-sm">
                    {log.data ? JSON.stringify(log.data, null, 2) : '-'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex justify-end space-x-2 mt-4">
        <Button onClick={handlePrevPage} disabled={offset === 0 || isFetching}>
          Previous
        </Button>
        <Button onClick={handleNextPage} disabled={logs.length < limit || isFetching}>
          Next
        </Button>
      </div>
    </div>
  );
};

export default LogsPage;
