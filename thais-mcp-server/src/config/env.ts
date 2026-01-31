
export interface EnvConfig {
  thais: {
    baseUrl: string;
    username: string;
    password: string;
    token?: string;
  };
  mcp: {
    name: string;
    version: string;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
  };
}

export function loadConfig(): EnvConfig {
  return {
    thais: {
      baseUrl: process.env.THAIS_API_BASE_URL || 'https://demo.thais-hotel.com/hub',
      username: process.env.THAIS_USERNAME || 'thaisAPI',
      password: process.env.THAIS_PASSWORD || 'thaisAPI2024',
      token: process.env.THAIS_TOKEN,
    },
    mcp: {
      name: process.env.MCP_SERVER_NAME || 'thais-mcp-server',
      version: process.env.MCP_SERVER_VERSION || '2.0.0',
    },
    logging: {
      level: (process.env.LOG_LEVEL as 'debug' | 'info' | 'warn' | 'error') || 'info',
    },
  };
}

export const config = loadConfig();