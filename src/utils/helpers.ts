import { Vehicle } from '../types';

/**
 * Validates a vehicle card/code (Ficha)
 * Must contain 2 alphanumeric characters, optionally a hyphen or space, followed by a sequence of digits.
 * Examples: SD-051, CM102, CT-223
 */
export function validateVehicleCode(code: string): boolean {
  const regex = /^[A-Z0-9]{2}-?\d+$/i;
  return regex.test(code.trim());
}

/**
 * Auto-generates a code suggestions based on type category
 * @param type VehicleType
 * @param existingVehicles current vehicle list to avoid duplicates
 */
export function generateSuggestedCode(type: string, existingVehicles: Vehicle[]): string {
  let prefix = 'VH';
  switch (type) {
    case 'Sedán': prefix = 'SD'; break;
    case 'Camión': prefix = 'CM'; break;
    case 'Camioneta': prefix = 'CT'; break;
    case 'Autobús': prefix = 'AB'; break;
    case 'Motocicleta': prefix = 'MC'; break;
    default: prefix = 'OT'; break;
  }

  // Find a number that is not used
  let num = 1;
  let code = `${prefix}-${String(num).padStart(3, '0')}`;
  
  while (existingVehicles.some(v => v.code.toUpperCase() === code)) {
    num++;
    code = `${prefix}-${String(num).padStart(3, '0')}`;
  }
  
  return code;
}

/**
 * Standard utility to format currencies
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

/**
 * Standard utility to retrieve a human-readable date
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}
