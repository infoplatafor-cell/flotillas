import { Vehicle, MaintenanceService, FuelAssignment } from '../types';

export interface MaintenancePrediction {
  vehicleId: string;
  vehicleCode: string;
  vehicleName: string;
  vehicleType: string;
  currentMileage: number;
  status: 'Crítico' | 'Próximo' | 'Al Día';
  
  // Forecast output
  nextServiceMileage: number;
  nextServiceDate: string; // YYYY-MM-DD
  daysRemaining: number;
  milesRemaining: number;
  
  // History benchmarks
  lastServiceDate?: string;
  averageDaysBetweenServices?: number;
  servicesCount: number;
  
  // Usage indicators
  fuelConsumedSinceLastService: number;
  estimatedMPG: number;
  milesAccumulatedSinceLastService: number;
  usageIntensity: 'Alta' | 'Normal' | 'Baja';
  logicUsed: string;
}

/**
 * Gets standard MPG (Miles Per Gallon) equivalent based on vehicle type
 */
function getEstimatedMPG(type: string): number {
  switch (type) {
    case 'Camión': return 8;
    case 'Autobús': return 10;
    case 'Camioneta': return 16;
    case 'Sedán': return 26;
    case 'Motocicleta': return 50;
    default: return 15;
  }
}

/**
 * Automatically calculates the next recommended maintenance date and mileage 
 * based on usage (including fuel consumption logs) and previous completed services.
 */
export function calculateNextMaintenance(
  vehicle: Vehicle,
  services: MaintenanceService[],
  fuelAssignments: FuelAssignment[],
  currentDateStr: string = '2026-05-26'
): MaintenancePrediction {
  const today = new Date(currentDateStr + 'T00:00:00');
  
  // Base intervals by type (in days and mileage)
  let baseIntervals: Record<string, { days: number; mileage: number }> = {
    'Camión': { days: 90, mileage: 4100 },
    'Autobús': { days: 95, mileage: 4600 },
    'Camioneta': { days: 120, mileage: 5100 },
    'Sedán': { days: 180, mileage: 5100 },
    'Motocicleta': { days: 90, mileage: 2100 },
    'Otro': { days: 120, mileage: 4150 }
  };

  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('fleet_custom_intervals') : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      baseIntervals = { ...baseIntervals, ...parsed };
    }
  } catch (e) {
    console.warn('Failed to parse custom intervals:', e);
  }

  const base = baseIntervals[vehicle.type] || { days: 120, mileage: 4000 };
  const estimatedMPG = getEstimatedMPG(vehicle.type);

  // 1. Get all completed maintenance services for this vehicle
  const completedServices = services
    .filter(s => s.vehicleId === vehicle.id && s.status === 'Completado')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const servicesCount = completedServices.length;
  const lastService = completedServices[completedServices.length - 1];
  const lastServiceDate = lastService?.date;

  // 2. Determine base days interval with history averaging
  let daysInterval = base.days;
  let hasAveragedHistory = false;

  if (servicesCount >= 2) {
    let totalDaysBetween = 0;
    for (let i = 1; i < completedServices.length; i++) {
      const d1 = new Date(completedServices[i - 1].date);
      const d2 = new Date(completedServices[i].date);
      totalDaysBetween += Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
    }
    const avgDays = Math.round(totalDaysBetween / (completedServices.length - 1));
    daysInterval = Math.max(30, Math.min(365, avgDays)); // Keep within realistic boundaries [30 days, 1 year]
    hasAveragedHistory = true;
  }

  // 3. Collect fuel logs to measure usage intensity
  // Compute fuel consumed either after the last service date, or within general logs
  const limitDateStr = lastServiceDate || '';
  const matchedAssignments = fuelAssignments.filter(fa => fa.vehicleId === vehicle.id);
  
  let fuelConsumedSinceLastService = 0;
  let totalFuelAllTime = 0;

  matchedAssignments.forEach(fa => {
    fa.logs.forEach(log => {
      totalFuelAllTime += log.gallons;
      if (!limitDateStr || log.date >= limitDateStr) {
        fuelConsumedSinceLastService += log.gallons;
      }
    });
  });

  // Calculate usage intensity
  // Standard weekly quota check or overall consumption
  let usageIntensity: 'Alta' | 'Normal' | 'Baja' = 'Normal';
  const averageWeeklyGallons = matchedAssignments.length > 0 
    ? totalFuelAllTime / matchedAssignments.length 
    : 0;

  if (averageWeeklyGallons > 35 || fuelConsumedSinceLastService > 100) {
    usageIntensity = 'Alta';
  } else if (averageWeeklyGallons < 15 && matchedAssignments.length > 0) {
    usageIntensity = 'Baja';
  }

  // Speed up or slow down intervals depending on usage intensity
  let intervalModifier = 1.0;
  if (usageIntensity === 'Alta') {
    intervalModifier = 0.75; // 25% sooner
  } else if (usageIntensity === 'Baja') {
    intervalModifier = 1.20; // 20% delay allowed safely
  }

  const adjustedDaysInterval = Math.round(daysInterval * intervalModifier);
  const adjustedMileageInterval = Math.round(base.mileage * intervalModifier);

  // 4. Calculate actual mileage wear since last maintenance service
  let milesAccumulatedSinceLastService = Math.round(fuelConsumedSinceLastService * estimatedMPG);
  
  // If there's no completed service, use current odometer as proxy for accumulated mileage
  // so remaining mileage = adjustedMileageInterval - (vehicle.currentMileage % adjustedMileageInterval)
  let milesRemaining = 0;
  let nextServiceMileage = 0;
  let daysRemaining = 0;
  let logicUsed = '';

  if (lastServiceDate) {
    // There is active history
    milesRemaining = Math.max(0, adjustedMileageInterval - milesAccumulatedSinceLastService);
    nextServiceMileage = Math.max(vehicle.currentMileage, vehicle.currentMileage + milesRemaining);
    
    // Day math
    const lastServiceDay = new Date(lastServiceDate + 'T00:00:00');
    const computedDueDate = new Date(lastServiceDay.getTime());
    computedDueDate.setDate(computedDueDate.getDate() + adjustedDaysInterval);
    
    const diffTime = computedDueDate.getTime() - today.getTime();
    daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Construct descriptions
    if (hasAveragedHistory) {
      logicUsed = usageIntensity === 'Alta'
        ? 'Historial de frecuencia + Ajuste del -25% por alto consumo de combustible detectado.'
        : usageIntensity === 'Baja'
          ? 'Historial de frecuencia + Ajuste del +20% por bajo desgaste en ruta.'
          : 'Promedio histórico calculado a partir de completados anteriores.';
    } else {
      logicUsed = usageIntensity === 'Alta'
        ? 'Intervalo estándar acortado (-25%) por alto consumo de galones.'
        : usageIntensity === 'Baja'
          ? 'Intervalo estándar extendido (+20%) por bajo consumo de combustible.'
          : 'Intervalo estándar de tipo de cabina.';
    }
  } else {
    // No completed service database history. Use current odometer position in the standard cycle.
    const milesInCurrentCycle = vehicle.currentMileage % adjustedMileageInterval;
    milesRemaining = Math.max(100, adjustedMileageInterval - milesInCurrentCycle);
    nextServiceMileage = vehicle.currentMileage + milesRemaining;
    
    // Estimate days remaining proportionally to remaining miles
    daysRemaining = Math.max(5, Math.ceil(adjustedDaysInterval * (milesRemaining / adjustedMileageInterval)));
    
    // If vehicle has high current mileage or is old, prompt earlier
    if (vehicle.currentMileage > 100000) {
      daysRemaining = Math.max(4, Math.round(daysRemaining * 0.8));
      logicUsed = 'Vehículo de alto kilometraje (&gt;100k mi). Desgaste acelerado sugerido.';
    } else {
      logicUsed = 'Odómetro en ciclo de kilometraje actual + Intervalo estándar.';
    }
  }

  // Calculate Predicted Next Maintenance Date
  const predictedDate = new Date(today.getTime());
  predictedDate.setDate(predictedDate.getDate() + daysRemaining);
  const nextServiceDate = predictedDate.toISOString().split('T')[0];

  // Derive alert status
  let status: 'Crítico' | 'Próximo' | 'Al Día' = 'Al Día';
  if (daysRemaining <= 10 || milesRemaining <= 300) {
    status = 'Crítico';
  } else if (daysRemaining <= 30 || milesRemaining <= 1000) {
    status = 'Próximo';
  }

  // Return full forecast
  return {
    vehicleId: vehicle.id,
    vehicleCode: vehicle.code,
    vehicleName: `${vehicle.brand} ${vehicle.model}`,
    vehicleType: vehicle.type,
    currentMileage: vehicle.currentMileage,
    status,
    nextServiceMileage,
    nextServiceDate,
    daysRemaining,
    milesRemaining,
    lastServiceDate,
    averageDaysBetweenServices: hasAveragedHistory ? daysInterval : undefined,
    servicesCount,
    fuelConsumedSinceLastService,
    estimatedMPG,
    milesAccumulatedSinceLastService,
    usageIntensity,
    logicUsed
  };
}
