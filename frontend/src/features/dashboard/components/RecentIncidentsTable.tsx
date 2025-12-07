import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { Badge } from '@/shared/components/ui/badge';
import { motion } from 'framer-motion';
import { Incident } from '@/shared/types';

interface RecentIncidentsTableProps {
  incidents: Incident[];
  isLoading?: boolean;
}

const getStatusBadgeVariant = (status: string) => {
  switch (status.toLowerCase()) {
    case 'active':
      return 'destructive';
    case 'resolved':
      return 'secondary';
    case 'investigating':
      return 'default';
    default:
      return 'outline';
  }
};

const getDangerLevelColor = (level: number) => {
  if (level >= 8) return 'destructive';
  if (level >= 5) return 'default';
  return 'secondary';
};

const RecentIncidentsTable: React.FC<RecentIncidentsTableProps> = ({ incidents, isLoading = false }) => {
  // Simple date formatter since we can't use dayjs types
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Incidents Récents</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-pulse-airport h-4 w-32 rounded bg-muted"></div>
            </div>
          ) : incidents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="rounded-full bg-primary-100 p-3 dark:bg-primary-900/50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="mt-4 font-medium text-primary-900 dark:text-primary-100">Aucun incident récent</h3>
              <p className="mt-1 text-sm text-muted-foreground">Aucun incident n'a été détecté dans les dernières 24 heures.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Caméra</TableHead>
                  <TableHead>Objets Détectés</TableHead>
                  <TableHead>Niveau de Danger</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Horodatage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.map((incident, index) => (
                  <motion.tr
                    key={incident.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="hover:bg-primary-50 dark:hover:bg-primary-900/50"
                  >
                    <TableCell className="font-medium">
                      <span className="font-mono text-sm">{incident.incident_id?.substring(0, 8) || 'N/A'}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <div className="mr-2 h-2 w-2 rounded-full bg-primary-500"></div>
                        <span>{incident.camera_id}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {incident.objects_detected?.slice(0, 2).map((obj, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {obj.class_name}
                          </Badge>
                        ))}
                        {incident.objects_detected && incident.objects_detected.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{incident.objects_detected.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getDangerLevelColor(incident.danger_level) as any}>
                        Niveau {incident.danger_level}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(incident.status) as any}>
                        {incident.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatDate(incident.timestamp)}
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default RecentIncidentsTable;