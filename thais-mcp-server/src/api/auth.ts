
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';
import type { AuthResponse } from '../types/thais.js';

class AuthManager {
  private token: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor() {
    // use token if available
    if (config.thais.token) {
      this.token = config.thais.token;
      logger.info('Using token from environment variable');
    }
  }

  // verify if token is still valid
  private isTokenValid(): boolean {
    if (!this.token || !this.tokenExpiry) {
      return false;
    }

    // Vérifier si le token expire dans moins de 1 minute
    const now = new Date();
    const expiryBuffer = new Date(this.tokenExpiry.getTime() - 60000); 

    return now < expiryBuffer;
  }

  // extract expiry date of the token
  private decodeTokenExpiry(token: string): Date | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return null;
      }

      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64').toString('utf-8')
      );

      if (payload.exp) {
        return new Date(payload.exp * 1000);
      }

      return null;
    } catch (error) {
      logger.error('Error decoding token expiry:', error);
      return null;
    }
  }

  // get new token from API
  private async fetchNewToken(): Promise<string> {
    const url = `${config.thais.baseUrl}/api/partner/login`;
    
    logger.info('Requesting new authentication token...');

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: config.thais.username,
        password: config.thais.password,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Authentication failed: HTTP ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    
    if (!data.token) {
      throw new Error('No token received');
    }

    logger.info('New token obtained successfully');

    // decode and store token expiry
    this.token = data.token;
    this.tokenExpiry = this.decodeTokenExpiry(data.token);

    if (this.tokenExpiry) {
      logger.debug('Token expires at:', this.tokenExpiry.toISOString());
    }

    return data.token;
  }

  // get valid token
  async getValidToken(): Promise<string> {
    if (this.isTokenValid()) {
      logger.debug('Using cached token');
      return this.token!;
    }

    logger.info('Token expired or missing, fetching new token...');
    return await this.fetchNewToken();
  }

  // refresh token 
  async refreshToken(): Promise<string> {
    logger.info('force refreshing token');
    return await this.fetchNewToken();
  }
}

export const authManager = new AuthManager();