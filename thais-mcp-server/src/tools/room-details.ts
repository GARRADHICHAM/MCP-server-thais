// Tool: Détails d'une chambre spécifique

import { z } from 'zod';
import { thaisClient } from '../api/client.js';
import { logger } from '../utils/logger.js';
import type { RoomType } from '../types/thais.js';

export const GetRoomDetailsSchema = z.object({
  roomTypeId: z.number().int().positive().describe('ID du type de chambre'),
});

export type GetRoomDetailsInput = z.infer<typeof GetRoomDetailsSchema>;

// formate room details
function formatRoomDetails(roomType: RoomType): string {
  let result = `# ${roomType.label}\n\n`;

  result += `**ID**: ${roomType.id}\n\n`;

  result += `## Capacité\n`;
  result += `- Minimum: ${roomType.nb_persons_min} personne(s)\n`;
  result += `- Maximum: ${roomType.nb_persons_max} personne(s)\n\n`;

  if (roomType.description) {
    result += `## Description\n`;
    // Nettoyer le HTML
    const cleanDesc = roomType.description
      .replace(/<p>/g, '\n')
      .replace(/<\/p>/g, '\n')
      .replace(/<br\s*\/?>/g, '\n')
      .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
      .replace(/<b>(.*?)<\/b>/g, '**$1**')
      .replace(/<em>(.*?)<\/em>/g, '*$1*')
      .replace(/<i>(.*?)<\/i>/g, '*$1*')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&eacute;/g, 'é')
      .replace(/&egrave;/g, 'è')
      .replace(/&ecirc;/g, 'ê')
      .replace(/&agrave;/g, 'à')
      .replace(/&acirc;/g, 'â')
      .replace(/&ccedil;/g, 'ç')
      .replace(/&ocirc;/g, 'ô')
      .replace(/&ucirc;/g, 'û')
      .replace(/&rsquo;/g, "'")
      .replace(/&lsquo;/g, "'")
      .replace(/&rdquo;/g, '"')
      .replace(/&ldquo;/g, '"')
      .replace(/&amp;/g, '&')
      .trim();
    
    result += cleanDesc + '\n\n';
  }

  if (roomType.pictures && roomType.pictures.length > 0) {
    result += `## Photos (${roomType.pictures.length})\n`;
    roomType.pictures.slice(0, 5).forEach((pic, idx) => {
      result += `${idx + 1}. ${pic}\n`;
    });
    if (roomType.pictures.length > 5) {
      result += `... et ${roomType.pictures.length - 5} autre(s)\n`;
    }
    result += '\n';
  }

  if (roomType.color) {
    result += `**Couleur thématique**: ${roomType.color}\n`;
  }

  if (roomType.subject_to_pricing !== undefined) {
    result += `**Soumis à tarification**: ${roomType.subject_to_pricing ? 'Oui' : 'Non'}\n`;
  }

  if (roomType.public !== undefined) {
    result += `**Visible publiquement**: ${roomType.public ? 'Oui' : 'Non'}\n`;
  }

  return result;
}

// get room details by ID
export async function getRoomDetails(params: GetRoomDetailsInput): Promise<string> {
  try {
    logger.info(`Fetching details for room type ${params.roomTypeId}...`);

    const roomType = await thaisClient.getRoomTypeById(params.roomTypeId);

    if (!roomType) {
      // Lister les IDs disponibles
      const allRoomTypes = await thaisClient.getRoomTypes();
      const availableIds = allRoomTypes.map(rt => rt.id).join(', ');
      
      return `Type de chambre avec l'ID ${params.roomTypeId} introuvable.`;
    }

    return formatRoomDetails(roomType);

  } catch (error) {
    logger.error('Error fetching room details:', error);
    throw error;
  }
}