
import { thaisClient } from '../api/client.js';
import { logger } from '../utils/logger.js';
import type { RoomType } from '../types/thais.js';

// formate room types list
function formatRoomTypes(roomTypes: RoomType[]): string {
  let result = `🏨 **Types de chambres disponibles** (${roomTypes.length})\n\n`;

  for (const roomType of roomTypes) {
    result += `### ${roomType.label}\n`;
    result += `- **ID**: ${roomType.id}\n`;
    result += `- **Capacité**: ${roomType.nb_persons_min} à ${roomType.nb_persons_max} personne(s)\n`;
    
    if (roomType.description) {
      // clean html
      const cleanDesc = roomType.description
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&eacute;/g, 'é')
        .replace(/&egrave;/g, 'è')
        .replace(/&agrave;/g, 'à')
        .replace(/&ccedil;/g, 'ç')
        .trim();
      
      if (cleanDesc) {
        result += `- **Description**: ${cleanDesc.substring(0, 200)}${cleanDesc.length > 200 ? '...' : ''}\n`;
      }
    }

    if (roomType.pictures && roomType.pictures.length > 0) {
      result += `- **Photos**: ${roomType.pictures.length} disponible(s)\n`;
    }

    result += `\n`;
  }

  return result;
}

// list room types
export async function listRoomTypes(): Promise<string> {
  try {
    logger.info('Fetching room types...');

    const roomTypes = await thaisClient.getRoomTypes();

    if (roomTypes.length === 0) {
      return 'Aucun type de chambre trouvé.';
    }

    return formatRoomTypes(roomTypes);

  } catch (error) {
    logger.error('Error fetching room types:', error);
    throw error;
  }
}