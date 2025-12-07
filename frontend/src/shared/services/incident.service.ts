import { apiService } from './api.service';
import {
  CreateAlertPayload,
  GetIncidentsQuery,
  Incident,
  IncidentSearchBody,
  IncidentStatsAPIResponse,
  Pagination,
  UpdateIncidentStatusPayload,
} from '@/shared/types';

/**
 * Service for managing incident-related API calls.
 */
export const incidentService = {
  /**
   * Fetches a paginated and filterable list of incidents.
   * @param query The query parameters for filtering and pagination.
   * @returns A promise that resolves to an object containing incidents and pagination info.
   */
  getIncidents: (
    query: GetIncidentsQuery,
  ): Promise<{ incidents: Incident[]; pagination: Pagination }> => {
    return apiService.getIncidents(query);
  },

  /**
   * Fetches full details for a single incident, including associated detections and alerts.
   * @param id The ID of the incident to fetch.
   * @returns A promise that resolves to an Incident object.
   */
  getIncident: (id: number): Promise<Incident> => {
    return apiService.getIncidentById(id);
  },

  /**
   * Creates a new incident and an associated alert based on detection data.
   * This is typically triggered by the detection system, but included for completeness.
   * @param payload The data for creating the alert/incident.
   * @returns A promise that resolves to a success message and incident details.
   */
  createAlert: (
    payload: CreateAlertPayload,
  ): Promise<{
    success: boolean;
    message: string;
    incident_id: number;
    generated_incident_id: string;
    timestamp: string;
  }> => {
    return apiService.createAlert(payload);
  },

  /**
   * Updates the status of an existing incident.
   * @param id The ID of the incident to update.
   * @param payload The status and optional notes.
   * @returns A promise that resolves to the updated Incident object.
   */
  updateIncidentStatus: async (
    id: number,
    payload: UpdateIncidentStatusPayload,
  ): Promise<Incident> => {
    await apiService.updateIncidentStatus(id, payload);
    return apiService.getIncidentById(id); // Fetch the updated incident
  },

  /**
   * Performs an advanced search on incidents with multiple filter criteria.
   * @param payload The search criteria.
   * @returns A promise that resolves to an object containing incidents and pagination info.
   */
  searchIncidents: (
    payload: IncidentSearchBody,
  ): Promise<{ incidents: Incident[]; pagination: Pagination }> => {
    return apiService.searchIncidents(payload);
  },

  /**
   * Retrieves various incident statistics.
   * @param query The query parameters for statistics period and camera.
   * @returns A promise that resolves to an IncidentStatsAPIResponse object.
   */
  getIncidentStats: (
    query: { period?: string; camera_id?: string },
  ): Promise<IncidentStatsAPIResponse> => {
    return apiService.getIncidentStats(query);
  },
};
