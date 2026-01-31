
import { config } from '../config/env.js';
import { authManager } from './auth.js';
import { logger } from '../utils/logger.js';
import type {
  Availability,
  RoomType,
  Room,
  Rate,
  ThaisConfig,
  Civility,
  Language,
  Customer,
  Reservation,
} from '../types/thais.js';

class ThaisApiClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${config.thais.baseUrl}/api/partner`;
  }

  // request method to API
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {

    const token = await authManager.getValidToken();
    const url = `${this.baseUrl}${endpoint}`;

    logger.debug(`request: ${options.method || 'GET'} ${url}`);

    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`API Error: HTTP ${response.status}`, errorText);
      throw new Error(`HTTP ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    logger.debug('response received');

    return data as T;
  }

  // get hotel config
  async getConfig(lang: string = 'fr'): Promise<ThaisConfig> {
    return this.request<ThaisConfig>(`/config?lang=${lang}`);
  }

  // get room availabilities between two dates
  async getAvailabilities(params: {
    from: string;
    to: string;
    roomTypeIds?: number[];
  }): Promise<Availability[]> {

    let endpoint = `/hotel/apr/availabilities/currents?from=${params.from}&to=${params.to}`;

    // add room type if exists
    if (params.roomTypeIds && params.roomTypeIds.length > 0) {

      params.roomTypeIds.forEach(id => {
        endpoint += `&room_type_id[]=${id}`;
      });
    }

    return this.request<Availability[]>(endpoint);
  }

  // get room types list
  async getRoomTypes(): Promise<RoomType[]> {
    return this.request<RoomType[]>('/hotel/room-types');
  }

 // get room type by id
  async getRoomTypeById(id: number): Promise<RoomType | null> {
    const roomTypes = await this.getRoomTypes();
    return roomTypes.find(rt => rt.id === id) || null;
  }

  // get physical rooms  list
  async getRooms(): Promise<Room[]> {
    return this.request<Room[]>('/hotel/rooms');
  }

 // get tariffs list
  async getRates(): Promise<Rate[]> {
    const config = await this.getConfig();
    return (config as any).hotel?.rates || [];
  }

  // get rate by id
  async getRateById(id: number): Promise<Rate | null> {
    const rates = await this.getRates();
    return rates.find(r => r.id === id) || null;
  }

  // get civilities list
  async getCivilities(): Promise<Civility[]> {
    return this.request<Civility[]>('/resort/civilities');
  }

    // get languages list
  async getLanguages(): Promise<Language[]> {
    return this.request<Language[]>('/resort/languages');
  }

  // create a new customer
  async createCustomer(customer: Customer): Promise<Customer> {
    return this.request<Customer>('/resort/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    });
  }

  // get client by mail
  async searchCustomer(email: string): Promise<Customer[]> {
    return this.request<Customer[]>(`/resort/customers?q=${encodeURIComponent(email)}`);
  }

    // create reservation
  async createReservation(reservation: Partial<Reservation>): Promise<Reservation> {
 
    return this.request<Reservation>('/hotel/reservations', {
      method: 'POST',
      body: JSON.stringify(reservation),
    });
  }
}

export const thaisClient = new ThaisApiClient();