#!/usr/bin/env node


import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { config } from './config/env.js';
import { logger } from './utils/logger.js';

import { checkAvailability, CheckAvailabilitySchema } from './tools/availability.js';
import { listRoomTypes } from './tools/room-types.js';
import { getRoomDetails, GetRoomDetailsSchema } from './tools/room-details.js';
import { getRates, GetRatesSchema } from './tools/rates.js';
import { createReservation, CreateReservationSchema } from './tools/reservation.js';



// MCP server creation
const server = new Server(
  {
    name: config.mcp.name,
    version: config.mcp.version,
  },
  {
    capabilities: {
      tools: {},
    },
  }
);



// tools available
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'thais_check_availability',
        description: `Vérifie les disponibilités des chambres entre deux dates.

        Ce tool recherche les chambres disponibles dans l'hôtel Thaïs pour une période donnée et un nombre de personnes.

        SUPPORT DU FRANÇAIS NATUREL:
        Les dates peuvent être exprimées de manière naturelle en français:
        - "10 mars 2025" ou "2025-03-10"
        - "début février" → début du mois
        - "du 6 au 12" → dates relatives au mois actuel

        PARAMÈTRES:
        - checkIn (string, requis): Date d'arrivée
        - checkOut (string, requis): Date de départ  
        - adults (number, requis): Nombre d'adultes (min: 1)
        - children (number, optionnel): Nombre d'enfants (défaut: 0)

        RETOUR:
        Liste détaillée des types de chambres disponibles avec leur capacité et disponibilité.

        EXEMPLES:
        "Y a-t-il une chambre disponible du 10 au 15 mars pour 2 personnes ?"
        → checkIn="10 mars 2025", checkOut="15 mars 2025", adults=2

        "Disponibilité début février pour une famille de 4"
        → checkIn="début février", checkOut="fin février", adults=2, children=2`,
        inputSchema: {
          type: 'object',
          properties: {
            checkIn: {
              type: 'string',
              description: 'Date d\'arrivée (YYYY-MM-DD ou français naturel comme "10 mars 2025")',
            },
            checkOut: {
              type: 'string',
              description: 'Date de départ (YYYY-MM-DD ou français naturel comme "15 mars 2025")',
            },
            adults: {
              type: 'number',
              description: 'Nombre d\'adultes (minimum 1)',
            },
            children: {
              type: 'number',
              description: 'Nombre d\'enfants (optionnel, défaut 0)',
              default: 0,
            },
          },
          required: ['checkIn', 'checkOut', 'adults'],
        },
      },
      {
        name: 'thais_list_room_types',
        description: `Liste tous les types de chambres disponibles dans l'hôtel.

        Retourne la liste complète des types de chambres avec leurs caractéristiques:
        - Nom et ID du type
        - Capacité (min/max personnes)
        - Description détaillée
        - Photos disponibles

        Utilisez ce tool pour découvrir quels types de chambres sont proposés avant de vérifier leur disponibilité.

        EXEMPLES:
        "Montre-moi les types de chambres"
        "Quelles chambres avez-vous ?"
        "Liste des chambres disponibles"`,
        inputSchema: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
      {
        name: 'thais_get_room_details',
        description: `Récupère les détails complets d'un type de chambre spécifique.

        Fournit toutes les informations sur un type de chambre:
        - Description détaillée
        - Équipements
        - Capacité exacte
        - Photos
        - Caractéristiques

        PARAMÈTRES:
        - roomTypeId (number, requis): ID du type de chambre

        EXEMPLES:
        "Détails de la chambre Deluxe" → roomTypeId=19
        "Quels sont les équipements de la chambre 1 ?" → roomTypeId=1

        Utilisez d'abord 'thais_list_room_types' pour obtenir les IDs disponibles.`,
        inputSchema: {
          type: 'object',
          properties: {
            roomTypeId: {
              type: 'number',
              description: 'ID du type de chambre',
            },
          },
          required: ['roomTypeId'],
        },
      },
      {
        name: 'thais_get_rates',
        description: `Récupère les tarifs applicables pour une période et un nombre de personnes.

        Retourne tous les tarifs disponibles avec:
            - Conditions d'application
            - Pourcentage d'acompte
            - Conditions d'annulation
            - Packages inclus (petit-déjeuner, etc.)
            - Offres spéciales (early booking, dernière minute)

            Les tarifs sont filtrés automatiquement selon le nombre de personnes.

        PARAMÈTRES:
        - checkIn (string, requis): Date d'arrivée
        - checkOut (string, requis): Date de départ
        - adults (number, optionnel): Nombre d'adultes (défaut: 2)
        - children (number, optionnel): Nombre d'enfants (défaut: 0)

        EXEMPLES:
        "Quels sont les tarifs pour 2 personnes  du 10 au 15 mars ?"
        "Prix d'une chambre début février"`,
        inputSchema: {
          type: 'object',
          properties: {
            checkIn: {
              type: 'string',
              description: 'Date d\'arrivée',
            },
            checkOut: {
              type: 'string',
              description: 'Date de départ',
            },
            adults: {
              type: 'number',
              description: 'Nombre d\'adultes (défaut: 2)',
              default: 2,
            },
            children: {
              type: 'number',
              description: 'Nombre d\'enfants (défaut: 0)',
              default: 0,
            },
          },
          required: ['checkIn', 'checkOut'],
        },
      },
      {
        name: 'thais_create_reservation',
        description: `Crée une e-réservation dans le système Thaïs.

        Ce tool permet de créer une pré-réservation complète:
        1. Vérifie la disponibilité
        2. Crée ou retrouve le client
        3. Enregistre la réservation
        4. Envoie une confirmation par email

        PARAMÈTRES REQUIS:
        - checkIn (string): Date d'arrivée
        - checkOut (string): Date de départ
        - adults (number): Nombre d'adultes
        - children (number): Nombre d'enfants (défaut: 0)
        - roomTypeId (number): ID du type de chambre
        - customer (object):
        - civility (string): "M.", "Mme.", "Melle.", ou "Sté"
        - lastname (string): Nom
        - firstname (string): Prénom
        - email (string): Email
        - phone (string, optionnel): Téléphone
        - country (string, optionnel): Code pays ISO2 (défaut: "FR")

        PARAMÈTRES OPTIONNELS:
        - rateId (number): ID du tarif à appliquer
        - comments (string): Commentaires sur la réservation

        EXEMPLES:
        "Réserve une chambre Deluxe du 10 au 15 mars pour M. Dupont"
        → Tous les paramètres doivent être fournis

        NOTE: Vérifiez toujours la disponibilité avec 'thais_check_availability' avant de réserver.`,
        inputSchema: {
          type: 'object',
          properties: {
            checkIn: {
              type: 'string',
              description: 'Date d\'arrivée',
            },
            checkOut: {
              type: 'string',
              description: 'Date de départ',
            },
            adults: {
              type: 'number',
              description: 'Nombre d\'adultes',
            },
            children: {
              type: 'number',
              description: 'Nombre d\'enfants (défaut: 0)',
              default: 0,
            },
            roomTypeId: {
              type: 'number',
              description: 'ID du type de chambre',
            },
            rateId: {
              type: 'number',
              description: 'ID du tarif (optionnel)',
            },
            customer: {
              type: 'object',
              description: 'Informations du client',
              properties: {
                civility: {
                  type: 'string',
                  enum: ['M.', 'Mme.', 'Melle.', 'Sté'],
                  description: 'Civilité',
                },
                lastname: {
                  type: 'string',
                  description: 'Nom de famille',
                },
                firstname: {
                  type: 'string',
                  description: 'Prénom',
                },
                email: {
                  type: 'string',
                  description: 'Email',
                },
                phone: {
                  type: 'string',
                  description: 'Téléphone (optionnel)',
                },
                country: {
                  type: 'string',
                  description: 'Code pays ISO2 (défaut: FR)',
                  default: 'FR',
                },
              },
              required: ['civility', 'lastname', 'firstname', 'email'],
            },
            comments: {
              type: 'string',
              description: 'Commentaires (optionnel)',
            },
          },
          required: ['checkIn', 'checkOut', 'adults', 'roomTypeId', 'customer'],
        },
      },
    ],
  };
});



// tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    logger.info(`Tool called: ${name}`);

    switch (name) {
      case 'thais_check_availability': {
        const params = CheckAvailabilitySchema.parse(args);
        const result = await checkAvailability(params);
        return {
          content: [{ type: 'text', text: result }],
        };
      }

      case 'thais_list_room_types': {
        const result = await listRoomTypes();
        return {
          content: [{ type: 'text', text: result }],
        };
      }

      case 'thais_get_room_details': {
        const params = GetRoomDetailsSchema.parse(args);
        const result = await getRoomDetails(params);
        return {
          content: [{ type: 'text', text: result }],
        };
      }

      case 'thais_get_rates': {
        const params = GetRatesSchema.parse(args);
        const result = await getRates(params);
        return {
          content: [{ type: 'text', text: result }],
        };
      }

      case 'thais_create_reservation': {
        const params = CreateReservationSchema.parse(args);
        const result = await createReservation(params);
        return {
          content: [{ type: 'text', text: result }],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    logger.error(`Error executing tool ${name}:`, error);

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';

    return {
      content: [
        {
          type: 'text',
          text: `Erreur lors de l'exécution de ${name}:\n${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// running the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  logger.info(`${config.mcp.name} v${config.mcp.version} running`);
  logger.info(`API Thaïs: ${config.thais.baseUrl}`);
}

main().catch((error) => {
  logger.error('Fatal error:', error);
  process.exit(1);
});