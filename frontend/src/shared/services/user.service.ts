import { apiService } from './api.service';
import { User, CreateUserPayload, UpdateUserPayload } from '@/shared/types';

/**
 * Service for managing user-related API calls.
 */
export const userService = {
  /**
   * Fetches all users from the API.
   * @returns A promise that resolves to an array of User objects.
   */
  getAllUsers: (): Promise<User[]> => {
    return apiService.getUsers();
  },

  /**
   * Fetches a single user by their ID.
   * @param id The ID of the user to fetch.
   * @returns A promise that resolves to a User object.
   */
  getUser: (id: string): Promise<User> => {
    return apiService.getUserById(id);
  },

  /**
   * Creates a new user.
   * @param payload The data for the new user.
   * @returns A promise that resolves to the created User object.
   */
  createUser: async (payload: CreateUserPayload): Promise<User> => {
    const response = await apiService.createUser(payload);
    return response.user;
  },

  /**
   * Updates an existing user.
   * @param id The ID of the user to update.
   * @param payload The partial data to update the user with.
   * @returns A promise that resolves to the updated User object.
   */
  updateUser: async (id: string, payload: UpdateUserPayload): Promise<User> => {
    const response = await apiService.updateUser(id, payload);
    return response.user;
  },

  /**
   * Deletes a user by their ID.
   * @param id The ID of the user to delete.
   * @returns A promise that resolves to void.
   */
  deleteUser: async (id: string): Promise<void> => {
    await apiService.deleteUser(id);
    return;
  },
};