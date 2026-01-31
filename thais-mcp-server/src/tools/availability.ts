
import { z } from 'zod';
import { thaisClient } from '../api/client.js';
import { logger } from '../utils/logger.js';
import { parseDateRange, isValidDateFormat } from '../utils/date-parser.js';
import type { Availability, RoomType } from '../types/thais.js';

// Schema de validation avec support du français naturel
export const CheckAvailabilitySchema = z.object({
  checkIn: z.string().describe('Date d\'arrivée (YYYY-MM-DD ou français naturel comme "10 mars 2025", "début février")'),
  checkOut: z.string().describe('Date de départ (YYYY-MM-DD ou français naturel comme "15 mars 2025", "fin février")'),
  adults: z.number().int().min(1).describe('Nombre d\'adultes (minimum 1)'),
  children: z.number().int().min(0).default(0).describe('Nombre d\'enfants (optionnel, défaut 0)'),
});

export type CheckAvailabilityInput = z.infer<typeof CheckAvailabilitySchema>;


function formatAvailabilities(
  availabilities: Availability[],
  roomTypes: RoomType[],
  checkIn: string,
  checkOut: string,
  adults: number,
  children: number
): string {
  // group by room type
  const byRoomType = new Map<number, Availability[]>();
  
  for (const avail of availabilities) {
    if (!byRoomType.has(avail.room_type_id)) {
      byRoomType.set(avail.room_type_id, []);
    }
    byRoomType.get(avail.room_type_id)!.push(avail);
  }

  let result = `Disponibilités du ${checkIn} au ${checkOut}\n`;
  result += `Pour ${adults} adulte(s)`;
  if (children > 0) {
    result += ` et ${children} enfant(s)`;
  }
  result += `\n\n`;

  // forn each room type
  for (const [roomTypeId, roomAvails] of byRoomType) {
    const roomType = roomTypes.find(rt => rt.id === roomTypeId);
    const roomTypeName = roomType?.label || `Type ${roomTypeId}`;
    
    // calculate min availability
    const minAvailability = Math.min(...roomAvails.map(a => a.availability));
    
    result += `\n **${roomTypeName}**\n`;
    
    if (roomType) {
      result += `   Capacité: ${roomType.nb_persons_min}-${roomType.nb_persons_max} personne(s)\n`;
    }
    
    if (minAvailability > 0) {
      result += `  disponible: ${minAvailability} chambre sur toute la période\n`;
    } else {
      result += `  non disponible sur toute la période\n`;
    }
    
    // detailed per day
    if (roomAvails.length <= 10) {
      result += `   détail:\n`;
      for (const avail of roomAvails.sort((a, b) => a.date.localeCompare(b.date))) {
        const status = avail.availability > 0 
          ? `${avail.availability} dispo` 
          : 'Complet';
        result += `   - ${avail.date}: ${status}\n`;
      }
    }
  }

  return result;
}

// check availability 
export async function checkAvailability(params: CheckAvailabilityInput): Promise<string> {
  try {
    logger.info('Checking availability...', params);

    let checkIn = params.checkIn;
    let checkOut = params.checkOut;

    // parse date if not valid format
    if (!isValidDateFormat(checkIn) || !isValidDateFormat(checkOut)) {
      logger.debug('Parsing natural language dates...');
      
      // Essayer de parser comme une plage
      const parsed = parseDateRange(`${checkIn} au ${checkOut}`);
      
      if (!parsed) {
        return `Impossible de comprendre les dates "${checkIn}" et "${checkOut}". 
        Veuillez utiliser le format YYYY-MM-DD ou une expression en français naturel comme "10 mars 2025" ou "début février".`;
      }

      checkIn = parsed.checkIn;
      checkOut = parsed.checkOut;
      logger.info(`Dates parsed: ${checkIn} -> ${checkOut}`);
    }

    // get availabilities from API
    const availabilities = await thaisClient.getAvailabilities({
      from: checkIn,
      to: checkOut,
    });

    // get room types
    const roomTypes = await thaisClient.getRoomTypes();

    // filter room types by capacity
    const totalPersons = params.adults + params.children;
    const suitableRoomTypes = roomTypes.filter(
      rt => rt.nb_persons_min <= totalPersons && rt.nb_persons_max >= totalPersons
    );

    if (suitableRoomTypes.length === 0) {
      return `Aucun type de chambre ne peut accueillir ${totalPersons} personne(s).
      
    Les capacités disponibles sont:
    ${roomTypes.map(rt => `- ${rt.label}: ${rt.nb_persons_min}-${rt.nb_persons_max} personnes`).join('\n')}`;
    }

    // filter availabilities by suitable room types
    const suitableRoomTypeIds = new Set(suitableRoomTypes.map(rt => rt.id));
    const filteredAvailabilities = availabilities.filter(
      a => suitableRoomTypeIds.has(a.room_type_id)
    );

    if (filteredAvailabilities.length === 0) {
      return `Aucune disponibilité trouvée du ${checkIn} au ${checkOut} pour ${totalPersons} personne(s).`;
    }

    return formatAvailabilities(
      filteredAvailabilities,
      suitableRoomTypes,
      checkIn,
      checkOut,
      params.adults,
      params.children
    );

  } catch (error) {
    logger.error('Error checking availability:', error);
    throw error;
  }
}