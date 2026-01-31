// Tool: Récupération des tarifs

import { z } from 'zod';
import { thaisClient } from '../api/client.js';
import { logger } from '../utils/logger.js';
import { parseDateRange, isValidDateFormat, calculateNights } from '../utils/date-parser.js';
import type { Rate } from '../types/thais.js';

export const GetRatesSchema = z.object({
  checkIn: z.string().describe('Date d\'arrivée (YYYY-MM-DD ou français naturel)'),
  checkOut: z.string().describe('Date de départ (YYYY-MM-DD ou français naturel)'),
  adults: z.number().int().min(1).default(2).describe('Nombre d\'adultes (défaut 2)'),
  children: z.number().int().min(0).default(0).describe('Nombre d\'enfants (défaut 0)'),
});

export type GetRatesInput = z.infer<typeof GetRatesSchema>;

// formate rates
function formatRates(
  rates: Rate[],
  checkIn: string,
  checkOut: string,
  adults: number,
  children: number
): string {

  const nights = calculateNights(checkIn, checkOut);
  const totalPersons = adults + children;

  let result = `**Tarifs disponibles**\n\n`;
  result += `Période: ${checkIn} au ${checkOut} (${nights} nuit(s))\n`;
  result += `${adults} adulte(s)`;
  if (children > 0) {
    result += ` + ${children} enfant(s)`;
  }
  result += `\n\n`;

  // filter rates by capacity
  const applicableRates = rates.filter(rate => {
    const matchesAdults = adults >= rate.nb_adults_min && adults <= rate.nb_adults_max;
    const matchesPersons = totalPersons >= rate.nb_persons_min && totalPersons <= rate.nb_persons_max;
    return matchesAdults && matchesPersons;
  });

  if (applicableRates.length === 0) {
    result += `Aucun tarif disponible pour cette configuration.\n\n`;
    result += `**Tous les tarifs disponibles:**\n`;
    for (const rate of rates) {
      result += `\n### ${rate.label}\n`;
      result += `- Personnes: ${rate.nb_persons_min}-${rate.nb_persons_max}\n`;
      result += `- Adultes: ${rate.nb_adults_min}-${rate.nb_adults_max}\n`;
    }
    return result;
  }

  for (const rate of applicableRates) {
    result += `\n## ${rate.label}\n`;
    result += `**ID**: ${rate.id}\n\n`;

    // conditions
    result += `**Capacité**: ${rate.nb_persons_min}-${rate.nb_persons_max} personne(s)\n`;
    result += `**Adultes**: ${rate.nb_adults_min}-${rate.nb_adults_max}\n`;
    
    if (rate.rate_per_person) {
      result += `**Tarif par personne**: Oui\n`;
    }

    // Acompte
    if (rate.deposit_rate_computed) {
      result += `**Acompte requis**: ${rate.deposit_rate_computed}%\n`;
    }

    // special conditions
    if (rate.nb_days_for_earlybooking > 0) {
      result += `**Early Booking**: Réserver ${rate.nb_days_for_earlybooking} jours à l'avance\n`;
    }

    if (rate.nb_days_for_lastminute > 0) {
      result += `**Dernière minute**: Disponible ${rate.nb_days_for_lastminute} jours avant\n`;
    }

    if (rate.nb_days_for_free_cancelation) {
      result += `**Annulation gratuite**: Jusqu'à ${rate.nb_days_for_free_cancelation} jours avant\n`;
    }

    // Description
    if (rate.description) {
      result += `\n**Conditions**:\n`;
      const cleanDesc = rate.description
        .replace(/<p>/g, '\n')
        .replace(/<\/p>/g, '\n')
        .replace(/<br\s*\/?>/g, '\n')
        .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
        .replace(/<b>(.*?)<\/b>/g, '**$1**')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&eacute;/g, 'é')
        .replace(/&egrave;/g, 'è')
        .replace(/&agrave;/g, 'à')
        .replace(/&ccedil;/g, 'ç')
        .replace(/&rsquo;/g, "'")
        .replace(/&amp;/g, '&')
        .trim()
        .substring(0, 300);
      
      result += cleanDesc;
      if (rate.description.length > 300) {
        result += '...';
      }
      result += '\n';
    }

    // incleuded packages
    if (rate.packages && rate.packages.length > 0) {
      result += `\n**Inclus dans ce tarif**:\n`;
      for (const pkg of rate.packages) {
        result += `- Article ID ${pkg.article_id}`;
        if (pkg.per_person) result += ' (par personne)';
        if (pkg.per_day) result += ' (par jour)';
        if (pkg.quantity > 1) result += ` (x${pkg.quantity})`;
        result += '\n';
      }
    }

    result += `\n---\n`;
  }

  return result;
}

// get rates
export async function getRates(params: GetRatesInput): Promise<string> {
  try {
    logger.info('Fetching rates...', params);

    let checkIn = params.checkIn;
    let checkOut = params.checkOut;

    // parse dates if not in valid format
    if (!isValidDateFormat(checkIn) || !isValidDateFormat(checkOut)) {
      const parsed = parseDateRange(`${checkIn} au ${checkOut}`);
      
      if (!parsed) {
        return `Impossible de comprendre les dates "${checkIn}" et "${checkOut}".`;
      }

      checkIn = parsed.checkIn;
      checkOut = parsed.checkOut;
    }

    const rates = await thaisClient.getRates();

    if (rates.length === 0) {
      return 'Aucun tarif configuré dans le système.';
    }

    return formatRates(rates, checkIn, checkOut, params.adults, params.children);

  } catch (error) {
    logger.error('Error fetching rates:', error);
    throw error;
  }
}