// Tool: Création d'une e-réservation

import { z } from 'zod';
import { thaisClient } from '../api/client.js';
import { logger } from '../utils/logger.js';
import { parseDateRange, isValidDateFormat } from '../utils/date-parser.js';
import type { Customer, Reservation } from '../types/thais.js';

export const CreateReservationSchema = z.object({
  checkIn: z.string().describe('Date d\'arrivée (YYYY-MM-DD ou français naturel)'),
  checkOut: z.string().describe('Date de départ (YYYY-MM-DD ou français naturel)'),
  adults: z.number().int().min(1).describe('Nombre d\'adultes'),
  children: z.number().int().min(0).default(0).describe('Nombre d\'enfants (défaut 0)'),
  roomTypeId: z.number().int().positive().describe('ID du type de chambre à réserver'),
  rateId: z.number().int().positive().optional().describe('ID du tarif (optionnel)'),
  customer: z.object({
    civility: z.enum(['M.', 'Mme.', 'Melle.', 'Sté']).describe('Civilité du client'),
    lastname: z.string().min(1).describe('Nom de famille'),
    firstname: z.string().min(1).describe('Prénom'),
    email: z.string().email().describe('Email'),
    phone: z.string().optional().describe('Téléphone (optionnel)'),
    country: z.string().default('FR').describe('Code pays ISO2 (défaut: FR)'),
  }),
  comments: z.string().optional().describe('Commentaires sur la réservation (optionnel)'),
});

export type CreateReservationInput = z.infer<typeof CreateReservationSchema>;

// map civility label to ID
async function getCivilityId(civilityLabel: string): Promise<number> {
  const civilities = await thaisClient.getCivilities();
  const civility = civilities.find(c => c.label === civilityLabel);
  
  if (!civility) {
    throw new Error(`Civilité "${civilityLabel}" introuvable. Options: ${civilities.map(c => c.label).join(', ')}`);
  }

  return civility.id;
}

// map country code to ID or return code
async function getCountryId(countryCode: string): Promise<number | string> {

  return countryCode.toUpperCase();
}

// create or get existing customer
async function getOrCreateCustomer(customerData: CreateReservationInput['customer']): Promise<number> {
  try {
    // check if customer exists
    const existingCustomers = await thaisClient.searchCustomer(customerData.email);
    
    if (existingCustomers.length > 0) {
      logger.info(`Client existant trouvé: ${existingCustomers[0].id}`);
      return existingCustomers[0].id!;
    }

    // create new custumer
    logger.info('Création d\'un nouveau client...');

    const civilityId = await getCivilityId(customerData.civility);
    const countryId = await getCountryId(customerData.country);

    const newCustomer: Customer = {
      civility_id: civilityId,
      lastname: customerData.lastname,
      firstname: customerData.firstname,
      email: customerData.email,
      phone: customerData.phone || '',
      country_id: countryId,
      nationality_id: countryId,
      auto_email: true,
    };

    const created = await thaisClient.createCustomer(newCustomer);
    logger.info(`Nouveau client créé: ${created.id}`);

    return created.id!;

  } catch (error) {
    logger.error('Error managing customer:', error);
    throw error;
  }
}

// create reservation
export async function createReservation(params: CreateReservationInput): Promise<string> {
  try {
    logger.info('Creating reservation...', params);

    let checkIn = params.checkIn;
    let checkOut = params.checkOut;

    // Parse dates if not in valid format
    if (!isValidDateFormat(checkIn) || !isValidDateFormat(checkOut)) {
      const parsed = parseDateRange(`${checkIn} au ${checkOut}`);
      
      if (!parsed) {
        return `Impossible de comprendre les dates "${checkIn}" et "${checkOut}".`;
      }

      checkIn = parsed.checkIn;
      checkOut = parsed.checkOut;
    }

    // verify room type exists
    const roomType = await thaisClient.getRoomTypeById(params.roomTypeId);
    if (!roomType) {
      return `Type de chambre avec l'ID ${params.roomTypeId} introuvable.`;
    }

    // Vérifier la capacité
    const totalPersons = params.adults + params.children;
    if (totalPersons < roomType.nb_persons_min || totalPersons > roomType.nb_persons_max) {
      return `Le type de chambre "${roomType.label}" accepte entre ${roomType.nb_persons_min} et ${roomType.nb_persons_max} personne(s).
        Vous avez demandé ${totalPersons} personne(s).`;
    }

    // verify availability
    const availabilities = await thaisClient.getAvailabilities({
      from: checkIn,
      to: checkOut,
      roomTypeIds: [params.roomTypeId],
    });

    const minAvailability = Math.min(...availabilities.map(a => a.availability));
    if (minAvailability <= 0) {
      return `Le type de chambre "${roomType.label}" n'est pas disponible du ${checkIn} au ${checkOut}.`;
    }

    // manage customer
    const customerId = await getOrCreateCustomer(params.customer);

    // create reservation
    logger.info('Creating reservation...');

    const reservation: Partial<Reservation> = {
      arrival_date: checkIn,
      departure_date: checkOut,
      nb_adults: params.adults,
      nb_children: params.children || 0,
      room_type_id: params.roomTypeId,
      rate_id: params.rateId,
      comments: params.comments,
      channel_origin: 'API MCP',
      customer: {
        id: customerId,
      } as Customer,
    };

    // Note: L'endpoint exact peut varier selon votre version de l'API
    const created = await thaisClient.createReservation(reservation);

    let result = ` **Réservation créée avec succès !**\n\n`;
    result += `**Détails de la réservation:**\n`;
    result += `- ID: ${created.id || 'N/A'}\n`;
    result += `- Chambre: ${roomType.label}\n`;
    result += `- Dates: ${checkIn} au ${checkOut}\n`;
    result += `- Client: ${params.customer.firstname} ${params.customer.lastname}\n`;
    result += `- Email: ${params.customer.email}\n`;
    result += `- Personnes: ${params.adults} adulte(s)`;
    if (params.children > 0) {
      result += ` + ${params.children} enfant(s)`;
    }
    result += `\n\n`;
    result += `Un email de confirmation sera envoyé au client.\n`;

    return result;

  } catch (error) {
    logger.error('Error creating reservation:', error);
    
    if (error instanceof Error) {
      return `Erreur lors de la création de la réservation:\n${error.message}`;
    }
    
    throw error;
  }
}