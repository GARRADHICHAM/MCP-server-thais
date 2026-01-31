// Parser de dates intelligent pour supporter le français naturel
import * as chrono from 'chrono-node';

export interface ParsedDateRange {
  checkIn: string;
  checkOut: string;
}

/**
 * Parse une chaîne de date en français naturel et retourne les dates au format YYYY-MM-DD
 * 
 * Exemples supportés :
 * - "10 au 15 mars 2025"
 * - "du 6 au 12 février"
 * - "début février"
 * - "2025-03-10 au 2025-03-15"
 * - "10/03/2025 au 15/03/2025"
 */
export function parseDateRange(input: string): ParsedDateRange | null {
  try {
    // if iput dates is correct
    const isoRegex = /(\d{4}-\d{2}-\d{2})/g;
    const isoMatches = input.match(isoRegex);
    
    if (isoMatches && isoMatches.length >= 2) {
      return {
        checkIn: isoMatches[0],
        checkOut: isoMatches[1],
      };
    }

    // parse french natural date range
    const customFr = chrono.fr.casual.clone();
    const results = customFr.parse(input, new Date(), { forwardDate: true });

    if (results.length >= 2) {
      const checkIn = formatDate(results[0].start.date());
      const checkOut = formatDate(results[1].start.date());
      return { checkIn, checkOut };
    } else if (results.length === 1) {
      // if onley one date is found
      const checkIn = formatDate(results[0].start.date());
      
      // see if duration is mentioned
      const durationMatch = input.match(/(\d+)\s*(nuits?|jours?)/i);
      if (durationMatch) {
        const duration = parseInt(durationMatch[1]);
        const checkOutDate = new Date(results[0].start.date());
        checkOutDate.setDate(checkOutDate.getDate() + duration);
        const checkOut = formatDate(checkOutDate);
        return { checkIn, checkOut };
      }

      // default to one night
      const checkOutDate = new Date(results[0].start.date());
      checkOutDate.setDate(checkOutDate.getDate() + 1);
      const checkOut = formatDate(checkOutDate);
      return { checkIn, checkOut };
    }

    return null;
  } catch (error) {
    console.error('Error parsing date range:', error);
    return null;
  }
}

// parse single date
export function parseDate(input: string): string | null {
  try {
    // iso format
    if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
      return input;
    }

    const customFr = chrono.fr.casual.clone();
    const results = customFr.parse(input, new Date(), { forwardDate: true });

    if (results.length > 0) {
      return formatDate(results[0].start.date());
    }

    return null;
  } catch (error) {
    console.error('Error parsing date:', error);
    return null;
  }
}

// format date to YYYY-MM-DD
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// validate date format YYYY-MM-DD
export function isValidDateFormat(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

// calculate number of nights between two dates
export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}