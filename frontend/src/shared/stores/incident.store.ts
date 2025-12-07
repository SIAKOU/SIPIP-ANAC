import { create } from 'zustand';
import { Incident, GetIncidentsQuery } from '@/shared/types';
import { incidentService } from '@/shared/services/incident.service';

interface IncidentFilter {
  status?: Incident['status'];
  camera_id?: string;
  start_date?: string;
  end_date?: string;
  min_danger_level?: number;
}

interface IncidentState {
  incidents: Incident[];
  totalIncidents: number;
  loading: boolean;
  error: string | null;
  filters: IncidentFilter;
  pagination: {
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  fetchIncidents: (query?: GetIncidentsQuery, append?: boolean) => Promise<void>;
  updateIncidentStatus: (id: number, status: Incident['status'], notes?: string) => Promise<void>;
  addIncident: (incident: Incident) => void;
  setFilters: (filters: IncidentFilter) => void;
  setPagination: (pagination: Partial<IncidentState['pagination']>) => void;
  resetPagination: () => void;
}

const DEFAULT_LIMIT = 50;

export const useIncidentStore = create<IncidentState>((set, get) => ({
  incidents: [],
  totalIncidents: 0,
  loading: false,
  error: null,
  filters: {},
  pagination: {
    limit: DEFAULT_LIMIT,
    offset: 0,
    hasMore: true,
  },
  fetchIncidents: async (query = {}, append = false) => {
    set({ loading: true, error: null });
    const { filters, pagination } = get();

    const currentQuery: GetIncidentsQuery = {
      ...filters,
      ...query,
      limit: query.limit || pagination.limit,
      offset: append ? pagination.offset + pagination.limit : (query.offset || 0),
    };

    try {
      const { incidents, pagination: apiPagination } = await incidentService.getIncidents(currentQuery);

      set((state) => ({
        incidents: append ? [...state.incidents, ...incidents] : incidents,
        totalIncidents: apiPagination.total,
        pagination: {
          ...state.pagination,
          offset: currentQuery.offset as number,
          hasMore: apiPagination.hasMore || false,
        },
        loading: false,
      }));
    } catch (error: any) {
      console.error('Failed to fetch incidents:', error);
      set({ error: error.message || 'Failed to fetch incidents', loading: false });
    }
  },
  updateIncidentStatus: async (id, status, notes) => {
    try {
      await incidentService.updateIncidentStatus(id, { status, notes });
      set((state) => ({
        incidents: state.incidents.map((inc) =>
          inc.id === id ? { ...inc, status, updated_at: new Date().toISOString() } : inc
        ),
      }));
    } catch (error: any) {
      console.error(`Failed to update incident ${id} status:`, error);
      throw error; // Re-throw to allow component to handle
    }
  },
  addIncident: (incident) => {
    set((state) => ({
      incidents: [incident, ...state.incidents].slice(0, state.pagination.limit), // Keep list size
      totalIncidents: state.totalIncidents + 1,
    }));
  },
  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
      pagination: { ...state.pagination, offset: 0 }, // Reset pagination on filter change
      incidents: [], // Clear incidents on filter change, will be refetched
    }));
    get().fetchIncidents(); // Trigger refetch with new filters
  },
  setPagination: (newPagination) => {
    set((state) => ({
      pagination: { ...state.pagination, ...newPagination },
    }));
  },
  resetPagination: () => {
    set((state) => ({
      pagination: { ...state.pagination, offset: 0, hasMore: true },
    }));
  },
}));
