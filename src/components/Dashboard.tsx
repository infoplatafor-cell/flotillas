import React from 'react';
import { Vehicle, InventoryItem, MaintenanceService, FuelAssignment } from '../types';
import { 
  Car, 
  Wrench, 
  Package, 
  Fuel, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Layers,
  Sparkles,
  CalendarClock,
  Clock,
  Shield,
  Calendar,
  Settings
} from 'lucide-react';
import { formatCurrency } from '../utils/helpers';
import { calculateNextMaintenance } from '../utils/maintenanceCalculator';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

interface DashboardProps {
  vehicles: Vehicle[];
  inventory: InventoryItem[];
  services: MaintenanceService[];
  fuelAssignments: FuelAssignment[];
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ 
  vehicles, 
  inventory, 
  services, 
  fuelAssignments, 
  onNavigate 
}: DashboardProps) {
  const defaultIntervalDefaults: Record<string, { days: number; mileage: number }> = {
    'Camión': { days: 90, mileage: 4100 },
    'Autobús': { days: 95, mileage: 4600 },
    'Camioneta': { days: 120, mileage: 5100 },
    'Sedán': { days: 180, mileage: 5100 },
    'Motocicleta': { days: 90, mileage: 2100 },
    'Otro': { days: 120, mileage: 4150 }
  };

  const [customIntervals, setCustomIntervals] = React.useState<Record<string, { days: number; mileage: number }>>(() => {
    try {
      const saved = localStorage.getItem('fleet_custom_intervals');
      return saved ? JSON.parse(saved) : defaultIntervalDefaults;
    } catch {
      return defaultIntervalDefaults;
    }
  });

  const [editingType, setEditingType] = React.useState<string | null>(null);
  const [valMileage, setValMileage] = React.useState<string>('');
  const [valDays, setValDays] = React.useState<string>('');
  const [successMsg, setSuccessMsg] = React.useState<string>('');

  const startEditing = (type: string) => {
    setEditingType(type);
    const curr = customIntervals[type] || defaultIntervalDefaults[type];
    setValMileage(String(curr.mileage));
    setValDays(String(curr.days));
    setSuccessMsg('');
  };

  const saveInterval = (type: string) => {
    const freshMileage = parseInt(valMileage);
    const freshDays = parseInt(valDays);

    if (isNaN(freshMileage) || freshMileage <= 0) {
      alert('Por favor, introduzca un kilometraje válido mayor a 0 millas.');
      return;
    }
    if (isNaN(freshDays) || freshDays <= 0) {
      alert('Por favor, introduzca un intervalo de tiempo válido en días mayor a 0.');
      return;
    }

    const updated = {
      ...customIntervals,
      [type]: { days: freshDays, mileage: freshMileage }
    };

    setCustomIntervals(updated);
    localStorage.setItem('fleet_custom_intervals', JSON.stringify(updated));
    setEditingType(null);
    setSuccessMsg(`¡Configuración de ${type}s guardada correctamente!`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const resetToDefault = () => {
    if (window.confirm('¿Desea restaurar todos los intervalos estándares de fábrica? Se descartarán las reglas personalizadas actuales.')) {
      setCustomIntervals(defaultIntervalDefaults);
      localStorage.removeItem('fleet_custom_intervals');
      setEditingType(null);
      setSuccessMsg('Intervalos restablecidos a los valores por defecto.');
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  // Forecast Calculations for Upcoming Services based on history and usage
  const upcomingForecast = [...vehicles]
    .map(v => calculateNextMaintenance(v, services, fuelAssignments))
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, 4);

  // Calculations
  const totalVehicles = vehicles.length;
  const inMaintenance = vehicles.filter(v => v.status === 'En Mantenimiento').length;
  const outOfService = vehicles.filter(v => v.status === 'Fuera de Servicio').length;
  const availableVehicles = vehicles.filter(v => v.status === 'Disponible').length;
  
  // Inventory metrics
  const lowStockItems = inventory.filter(item => item.stock <= item.minStock);
  const totalSkuCount = inventory.length;

  // Maintenance metrics
  const activeServices = services.filter(s => s.status === 'En Proceso' || s.status === 'Programado');
  const completedServicesCount = services.filter(s => s.status === 'Completado').length;
  const totalMaintenanceExpense = services
    .filter(s => s.status === 'Completado')
    .reduce((sum, s) => sum + s.totalCost, 0);

  // Fuel metrics
  const totalAllowedFuel = fuelAssignments.reduce((sum, f) => sum + (f.allowedGallons || 0), 0);
  const totalConsumedFuel = fuelAssignments.reduce((sum, f) => sum + (f.consumedGallons || 0), 0);
  const totalFuelCost = fuelAssignments.reduce((sum, f) => 
    sum + f.logs.reduce((logSum, log) => logSum + log.cost, 0), 0
  );

  // Vehicle grouping by type
  const vehicleTypes = ['Sedán', 'Camioneta', 'Camión', 'Autobús', 'Motocicleta', 'Otro'] as const;
  const typeCounts = vehicleTypes.reduce((acc, type) => {
    acc[type] = vehicles.filter(v => v.type === type).length;
    return acc;
  }, {} as Record<string, number>);

  // Find most active vehicles in fuel consumption
  const fuelUsageLeaderboard = [...fuelAssignments]
    .map(fa => {
      const vehicle = vehicles.find(v => v.id === fa.vehicleId);
      return {
        code: vehicle?.code || 'S/N',
        info: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Desconocido',
        consumed: fa.consumedGallons || 0,
        quota: fa.allowedGallons || 0,
        pct: (fa.allowedGallons || 0) > 0 ? Math.round(((fa.consumedGallons || 0) / (fa.allowedGallons || 1)) * 100) : 0
      };
    })
    .sort((a, b) => b.consumed - a.consumed)
    .slice(0, 4);

  // Compliance calculations for insurance and marbete / registration
  const today = new Date('2026-05-26');
  const complianceAlerts = vehicles.reduce((acc, v) => {
    // 1. Insurance Expiry
    if (v.insuranceExpiryDate) {
      const expiry = new Date(v.insuranceExpiryDate);
      const diffTime = expiry.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // If expired or expiring in <= 60 days
      if (diffDays <= 60) {
        acc.push({
          vehicleId: v.id,
          vehicleCode: v.code,
          vehicleName: `${v.brand} ${v.model}`,
          type: 'Seguro' as const,
          policyOrRegistration: v.insuranceType || 'Seguro de Flotilla',
          expiryDate: v.insuranceExpiryDate,
          daysRemaining: diffDays,
          status: diffDays < 0 ? 'Vencido' as const : 'Por Vencer' as const,
        });
      }
    }
    
    // 2. Registration Expiry
    if (v.registrationExpiryDate) {
      const expiry = new Date(v.registrationExpiryDate);
      const diffTime = expiry.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // If expired or expiring in <= 60 days
      if (diffDays <= 60) {
        acc.push({
          vehicleId: v.id,
          vehicleCode: v.code,
          vehicleName: `${v.brand} ${v.model}`,
          type: 'Registro / Marbete' as const,
          policyOrRegistration: `Placa: ${v.plateNumber || 'Pendiente'}`,
          expiryDate: v.registrationExpiryDate,
          daysRemaining: diffDays,
          status: diffDays < 0 ? 'Vencido' as const : 'Por Vencer' as const,
        });
      }
    }
    
    return acc;
  }, [] as Array<{
    vehicleId: string;
    vehicleCode: string;
    vehicleName: string;
    type: 'Seguro' | 'Registro / Marbete';
    policyOrRegistration: string;
    expiryDate: string;
    daysRemaining: number;
    status: 'Vencido' | 'Por Vencer';
  }>);

  complianceAlerts.sort((a, b) => a.daysRemaining - b.daysRemaining);

  // 6-month list for historical chart (actuals completed in May 2026 + realistic base for prior months)
  const last6Months = [
    { key: '2025-12', label: 'Dic 2025', baseMaintenance: 450, baseFuel: 680 },
    { key: '2026-01', label: 'Ene 2026', baseMaintenance: 380, baseFuel: 720 },
    { key: '2026-02', label: 'Feb 2026', baseMaintenance: 520, baseFuel: 610 },
    { key: '2026-03', label: 'Mar 2026', baseMaintenance: 290, baseFuel: 750 },
    { key: '2026-04', label: 'Abr 2026', baseMaintenance: 610, baseFuel: 800 },
    { key: '2026-05', label: 'May 2026', baseMaintenance: 0,   baseFuel: 0   }
  ];

  const chartData = last6Months.map(m => {
    // Calculated live maintenance fees for completed services
    const actualServiceCost = services
      .filter(s => s.status === 'Completado' && s.date.startsWith(m.key))
      .reduce((sum, s) => sum + s.totalCost, 0);

    // Calculated live fuel costs
    const actualFuelCost = fuelAssignments.reduce((sum, fa) => {
      const monthLogsSum = fa.logs
        .filter(log => log.date.startsWith(m.key))
        .reduce((logSum, log) => logSum + log.cost, 0);
      return sum + monthLogsSum;
    }, 0);

    // Dynamic combination of mock baseline and live user input records
    const maintenance = actualServiceCost || m.baseMaintenance;
    const fuel = actualFuelCost || m.baseFuel;

    return {
      month: m.label,
      Mantenimiento: Number(maintenance.toFixed(2)),
      Combustible: Number(fuel.toFixed(2)),
    };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const total = payload.reduce((sum: number, entry: any) => sum + Number(entry.value), 0);
      return (
        <div className="bg-slate-900/95 border border-white/10 backdrop-blur-md p-3 rounded-xl shadow-xl text-xs space-y-1.5 font-sans">
          <p className="font-bold text-white mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 font-bold" style={{ color: entry.fill }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: entry.fill }} />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-slate-100">{formatCurrency(entry.value)}</span>
            </div>
          ))}
          <div className="border-t border-white/5 pt-1.5 mt-1.5 flex items-center justify-between gap-6 text-[10px] text-slate-400">
            <span>Total Mensual:</span>
            <span className="font-mono font-bold text-indigo-350">{formatCurrency(total)}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div id="dashboard-tab" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-white tracking-tight">Centro de Control de Flotilla</h1>
          <p className="text-slate-400 text-sm">Resumen general del estado de vehículos, existencias y costos operativos.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono bg-white/5 text-slate-300 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-md shadow-lg">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50"></span>
          Sistema Activo • UTC 2026
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Fleet */}
        <div 
          onClick={() => onNavigate('vehiculos')}
          className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-indigo-500/5 group cursor-pointer"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Flotilla Total</p>
              <h3 className="text-3xl font-heading font-bold text-white mt-1">{totalVehicles}</h3>
            </div>
            <div className="p-2.5 bg-indigo-500/20 text-indigo-300 rounded-lg group-hover:bg-indigo-500/30 transition-all border border-indigo-500/20 shadow-inner">
              <Car size={20} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="text-slate-300 font-medium">Disp: {availableVehicles}</span>
            <span className="text-amber-400 font-medium">Taller: {inMaintenance}</span>
            <span className="text-rose-400 font-medium">Fuera: {outOfService}</span>
          </div>
        </div>

        {/* KPI 2: Warehouse SKU */}
        <div 
          onClick={() => onNavigate('almacen')}
          className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-indigo-500/5 group cursor-pointer"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Almacén de Piezas</p>
              <h3 className="text-3xl font-heading font-bold text-white mt-1">{totalSkuCount}</h3>
            </div>
            <div className="p-2.5 bg-indigo-500/20 text-indigo-300 rounded-lg group-hover:bg-indigo-500/30 transition-all border border-indigo-500/20 shadow-inner">
              <Package size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Repuestos catalogados</span>
            {lowStockItems.length > 0 ? (
              <span className="flex items-center gap-1 text-amber-300 font-semibold bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded">
                <AlertTriangle size={12} /> {lowStockItems.length} En Crítico
              </span>
            ) : (
              <span className="text-emerald-300 font-semibold bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded">
                Stock Óptimo
              </span>
            )}
          </div>
        </div>

        {/* KPI 3: Maintenance */}
        <div 
          onClick={() => onNavigate('mantenimiento')}
          className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-indigo-500/5 group cursor-pointer"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Servicios Activos</p>
              <h3 className="text-3xl font-heading font-bold text-white mt-1">{activeServices.length}</h3>
            </div>
            <div className="p-2.5 bg-emerald-500/20 text-emerald-300 rounded-lg group-hover:bg-emerald-500/30 transition-all border border-emerald-500/20 shadow-inner">
              <Wrench size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Completados: {completedServicesCount}</span>
            <span className="font-mono text-emerald-300 font-bold">
              {formatCurrency(totalMaintenanceExpense)}
            </span>
          </div>
        </div>

        {/* KPI 4: Fuel Supply */}
        <div 
          onClick={() => onNavigate('combustible')}
          className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5 hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-indigo-500/5 group cursor-pointer"
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Consumo de Combustible</p>
              <h3 className="text-3xl font-heading font-bold text-white mt-1">
                {totalConsumedFuel} <span className="text-xs text-slate-400 font-normal">galones</span>
              </h3>
            </div>
            <div className="p-2.5 bg-sky-500/20 text-sky-300 rounded-lg group-hover:bg-sky-500/30 transition-all border border-sky-500/20 shadow-inner">
              <Fuel size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>Cuota Semanal: {totalAllowedFuel} Gal.</span>
            <span className="font-mono text-sky-300 font-bold">{formatCurrency(totalFuelCost)}</span>
          </div>
        </div>
      </div>

      {/* Mid Level Content: Charts and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column Content: Fleet distribution and warning parts */}
        <div className="lg:col-span-2 space-y-6">

          {/* Historical Double Bar Chart: Mantenimiento vs Combustible (Últimos 6 Meses) */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-5">
              <div>
                <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                  <TrendingUp className="text-indigo-400" size={18} />
                  Comparativa de Gastos Operativos (Últimos 6 Meses)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Gastos mensuales integrando servicios de mantenimiento y cargas de combustible registradas.
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-sans bg-white/3 border border-white/5 px-2.5 py-1.5 rounded-lg shrink-0">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span> Mantenimiento</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span> Combustible</span>
              </div>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis 
                    dataKey="month" 
                    stroke="rgba(255,255,255,0.4)" 
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="rgba(255,255,255,0.4)" 
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}`}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Legend 
                    verticalAlign="top" 
                    height={36} 
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11, color: '#94a3b8', paddingBottom: 10 }}
                  />
                  <Bar 
                    name="Mantenimiento" 
                    dataKey="Mantenimiento" 
                    fill="#818cf8" 
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar 
                    name="Combustible" 
                    dataKey="Combustible" 
                    fill="#38bdf8" 
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap justify-between items-center text-[11px] text-slate-400 gap-2">
              <span>* Valores calculados en base a cargas de combustible y servicios completados.</span>
              <div className="flex gap-4 font-mono font-semibold">
                <span>Total MNT: <strong className="text-indigo-400 font-bold">{formatCurrency(chartData.reduce((s, x) => s + x.Mantenimiento, 0))}</strong></span>
                <span>Total CMB: <strong className="text-sky-400 font-bold">{formatCurrency(chartData.reduce((s, x) => s + x.Combustible, 0))}</strong></span>
              </div>
            </div>
          </div>
          
          {/* Chart block: Fleet distribution list & horizontal percentage bars */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                <Layers className="text-indigo-400" size={18} />
                Flotilla Organizada por Tipo de Vehículo
              </h3>
              <span className="text-xs text-slate-400 font-medium">Vista resumida</span>
            </div>
            
            <div className="space-y-4">
              {Object.entries(typeCounts).map(([type, count]) => {
                const percentage = totalVehicles > 0 ? (count / totalVehicles) * 100 : 0;
                let barColor = 'bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.5)]';
                if (type === 'Camión') barColor = 'bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.5)]';
                if (type === 'Camioneta') barColor = 'bg-teal-500 shadow-[0_0_12px_rgba(20,184,166,0.5)]';
                if (type === 'Autobús') barColor = 'bg-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.5)]';
                if (type === 'Motocicleta') barColor = 'bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)]';

                return (
                  <div key={type} className="group">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-300">{type}s</span>
                      <div className="space-x-2">
                        <span className="text-slate-400 font-mono">{count} {count === 1 ? 'vehículo' : 'vehículos'}</span>
                        <span className="text-slate-400 font-mono">({Math.round(percentage)}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${barColor} transition-all duration-500 rounded-full`} 
                        style={{ width: `${Math.max(percentage, 2)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <p>Los códigos de vehículo se componen de 2 dígitos alfanuméricos según el tipo y secuencia.</p>
              <button 
                onClick={() => onNavigate('vehiculos')} 
                className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                Ver todos los vehículos &rarr;
              </button>
            </div>
          </div>

          {/* New Panel: Alertas de Mantenimiento y Cumplimiento de Flotilla */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                <Shield className="text-indigo-400 animate-pulse" size={18} />
                Alertas de Cumplimiento de Flotilla (Seguros y Registros)
              </h3>
              {complianceAlerts.length > 0 ? (
                <span className="text-xs text-rose-300 font-bold bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-md shadow-sm flex items-center gap-1">
                  <AlertTriangle size={13} className="text-rose-400" /> {complianceAlerts.length} Alertas Activas
                </span>
              ) : (
                <span className="text-xs text-emerald-300 font-bold bg-emerald-500/15 border border-emerald-500/20 px-2.5 py-1 rounded-md shadow-sm">
                  100% Al Día
                </span>
              )}
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Monitoreo predictivo de vencimientos legales para evitar multas de tránsito o interrupción de cobertura de seguros. Muestra estados críticos (vencidos o próximos a vencer en los siguientes 60 días).
            </p>

            {complianceAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
                <CheckCircle2 size={36} className="text-emerald-400 mb-2 filter drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]" />
                <p className="text-sm font-medium">¡Flotilla totalmente reglamentaria y al día!</p>
                <p className="text-xs">No hay vencimientos de registro ni de seguro en los próximos 60 días.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/5 max-h-[320px] overflow-y-auto pr-1 space-y-1">
                {complianceAlerts.map((alert, idx) => {
                  const isExpired = alert.daysRemaining < 0;
                  const isSoon = alert.daysRemaining >= 0 && alert.daysRemaining <= 15;
                  
                  let badgeStyle = 'bg-rose-500/10 text-rose-300 border-rose-500/20';
                  let daysText = '';
                  
                  if (isExpired) {
                    badgeStyle = 'bg-rose-600/20 text-rose-300 border-rose-500/30 font-extrabold animate-pulse';
                    daysText = `Venció hace ${Math.abs(alert.daysRemaining)} días`;
                  } else {
                    badgeStyle = isSoon 
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' 
                      : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25';
                    daysText = `Vence en ${alert.daysRemaining} días`;
                  }

                  return (
                    <div key={`${alert.vehicleId}-${alert.type}-${idx}`} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/2 px-2 rounded-lg transition-all">
                      <div className="flex items-start gap-2.5">
                        <div className="p-1.5 bg-white/5 rounded mt-0.5 text-slate-300 border border-white/5">
                          {alert.type === 'Seguro' ? (
                            <Shield size={15} className="text-indigo-400" />
                          ) : (
                            <Calendar size={15} className="text-sky-400" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold bg-white/10 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.2 rounded">
                              {alert.vehicleCode}
                            </span>
                            <span className="text-xs font-bold text-slate-100">{alert.vehicleName}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 mt-0.5">
                            <span className="font-medium text-slate-300">{alert.type}:</span>
                            <span className="italic text-slate-400 truncate max-w-[150px]">{alert.policyOrRegistration}</span>
                            <span>•</span>
                            <span>Fecha: <strong className="text-slate-350 font-mono">{alert.expiryDate}</strong></span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex sm:flex-col items-end gap-2 sm:gap-1 text-right shrink-0">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeStyle} uppercase tracking-wider`}>
                          {isExpired ? 'Vencido' : 'Por Vencer'}
                        </span>
                        <span className={`font-mono text-[10.5px] font-semibold ${isExpired ? 'text-rose-400 font-bold' : isSoon ? 'text-amber-300 font-bold' : 'text-slate-300'}`}>
                          {daysText}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10 flex justify-end">
              <button 
                onClick={() => onNavigate('vehiculos')} 
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                Actualizar pólizas y registros de flotilla &rarr;
              </button>
            </div>
          </div>

          {/* Quick interactive view of the parts list with critical low stock */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                <Package className="text-indigo-400" size={18} />
                Suministro Crítico Almacén (Alertas de Stock Mínimo)
              </h3>
              <span className="text-xs text-rose-300 font-medium bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md shadow-xs">
                Requiere Atención
              </span>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center text-slate-400">
                <CheckCircle2 size={36} className="text-emerald-400 mb-2 filter drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]" />
                <p className="text-sm font-medium">¡Almacén completamente abastecido!</p>
                <p className="text-xs">Todos los repuestos superan el umbral de reserva mínima.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/10 max-h-[220px] overflow-y-auto pr-1">
                {lowStockItems.map(item => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-white/5 text-slate-200 border border-white/10 px-1.5 py-0.5 rounded">
                          {item.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-100">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span>Categoría: <strong className="text-slate-300">{item.category}</strong></span>
                        <span>•</span>
                        <span>Costo Unitario: <strong className="text-slate-300">{formatCurrency(item.unitPrice)}</strong></span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono text-amber-300 font-bold bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded">
                        Existencia: {item.stock} / Mín: {item.minStock}
                      </div>
                      <p className="text-[10px] text-rose-400 mt-1 italic">
                        Faltan {item.minStock - item.stock} unidad(es)
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <div className="mt-4 pt-4 border-t border-white/10 flex justify-end">
              <button 
                onClick={() => onNavigate('almacen')} 
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                Abastecer e Inventariar repuestos &rarr;
              </button>
            </div>
          </div>

          {/* Advanced Maintenance Scheduling card */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
              <div>
                <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                  <Settings className="text-indigo-400" size={18} />
                  Programación de Mantenimiento Avanzada (Intervalos Personalizados)
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Establece reglas de kilometraje recurrente y tiempo límite para calibrar las alertas y predecir los próximos mantenimientos automáticos por tipo de vehículo.
                </p>
              </div>
              <button
                onClick={resetToDefault}
                className="text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all self-start sm:self-center"
              >
                Restablecer Valores
              </button>
            </div>

            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs py-2 px-3 rounded-lg mb-4 flex items-center gap-2 animate-bounce">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.keys(defaultIntervalDefaults).map((type) => {
                const isEditing = editingType === type;
                const currentRule = customIntervals[type] || defaultIntervalDefaults[type];
                const isCustomized = JSON.stringify(currentRule) !== JSON.stringify(defaultIntervalDefaults[type]);

                return (
                  <div
                    key={type}
                    className="p-3.5 bg-white/3 border border-white/5 rounded-xl transition-all hover:bg-white/5 hover:border-white/10 flex flex-col justify-between gap-3 relative overflow-hidden group"
                  >
                    {isCustomized && (
                      <span className="absolute top-0 right-0 text-[8.5px] uppercase font-bold tracking-widest bg-indigo-600/30 text-indigo-300 border-l border-b border-indigo-500/20 px-2.5 py-1 rounded-bl-lg shadow-sm">
                        Regla Personalizada
                      </span>
                    )}

                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-300 border border-indigo-500/15">
                        <Wrench size={16} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-100">{type}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Intervalo actual: <strong className="text-slate-200 font-mono">{currentRule.mileage.toLocaleString()} mi</strong> o <strong className="text-slate-200 font-mono">{currentRule.days} días</strong>
                        </p>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3 pt-2 border-t border-white/5 bg-slate-900/40 p-3 rounded-lg">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Millas Odómetro:</label>
                            <input
                              type="number"
                              value={valMileage}
                              onChange={(e) => setValMileage(e.target.value)}
                              placeholder="Ej: 5000"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-1.5 text-xs text-slate-100 font-semibold focus:border-indigo-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Intervalo Días:</label>
                            <input
                              type="number"
                              value={valDays}
                              onChange={(e) => setValDays(e.target.value)}
                              placeholder="Ej: 90"
                              className="w-full bg-slate-950 border border-white/10 rounded-lg p-1.5 text-xs text-slate-100 font-semibold focus:border-indigo-500 outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setEditingType(null)}
                            className="text-[10.5px] font-bold text-slate-400 hover:text-white px-2.5 py-1 hover:bg-white/5 rounded transition-all cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => saveInterval(type)}
                            className="bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white text-[10.5px] font-bold px-3 py-1 rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer"
                          >
                            Guardar Regla
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-between items-center pt-2 border-t border-white/5">
                        <span className="text-[10px] text-slate-500 italic">Previsión preventiva</span>
                        <button
                          onClick={() => startEditing(type)}
                          className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 px-2.5 py-1 rounded border border-transparent hover:border-indigo-500/25 transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          Configurar Intervalo &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right column Content: fuel supply leaderboard and active services list */}
        <div className="space-y-6">
          
          {/* fuel assignments status */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6">
            <h3 className="text-base font-heading font-bold text-white flex items-center gap-2 mb-4">
              <Fuel className="text-indigo-400" size={18} />
              Consumo Semanal de Combustible
            </h3>

            <div className="space-y-4">
              {fuelUsageLeaderboard.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No hay despachos de combustible registrados esta semana.</p>
              ) : (
                fuelUsageLeaderboard.map((row) => (
                  <div key={row.code} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-bold px-1.5 py-0.2 rounded text-[11px]">
                          {row.code}
                        </span>
                        <span className="font-medium text-slate-200 truncate max-w-[130px]">{row.info}</span>
                      </div>
                      <span className="font-mono text-slate-300 text-[11px] shrink-0">
                        <strong>{row.consumed}</strong> / {row.quota} gal
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          row.pct > 90 ? 'bg-rose-500' : row.pct > 70 ? 'bg-amber-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(row.pct, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 text-center">
              <button 
                onClick={() => onNavigate('combustible')} 
                className="text-xs font-bold text-indigo-400 hover:text-indigo-305 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                Gestionar cuotas de combustible &rarr;
              </button>
            </div>
          </div>

          {/* Upcoming Services section based on Auto-Calculations (usage and history) */}
          <div id="upcoming-services-card" className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-500"></div>
            
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-base font-heading font-bold text-white flex items-center gap-2">
                <Sparkles className="text-indigo-400 animate-pulse" size={18} />
                Próximos Servicios Sugeridos
              </h3>
              <span className="text-[10px] font-mono font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                Frecuencia & Uso
              </span>
            </div>
            
            <p className="text-[11.5px] text-slate-400 mb-4 leading-normal">
              Previsión automática de servicios preventivos basada en odómetro, historial de mantenimiento y consumo de combustible.
            </p>

            {upcomingForecast.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No hay vehículos registrados.</p>
            ) : (
              <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
                {upcomingForecast.map((forecast) => {
                  const isOverdue = forecast.daysRemaining <= 0 || forecast.milesRemaining <= 0;
                  const isCritical = forecast.status === 'Crítico';
                  const isWarning = forecast.status === 'Próximo';
                  
                  let textColorClass = 'text-slate-300';
                  let indicatorTagColor = 'bg-white/5 border-white/15 text-slate-300';
                  let alertIconColor = 'text-slate-450';
                  
                  if (isOverdue) {
                    textColorClass = 'text-rose-350';
                    indicatorTagColor = 'bg-rose-500/15 border-rose-500/20 text-rose-350';
                    alertIconColor = 'text-rose-400';
                  } else if (isCritical) {
                    textColorClass = 'text-rose-355';
                    indicatorTagColor = 'bg-rose-500/10 border-rose-500/20 text-rose-355';
                    alertIconColor = 'text-rose-450';
                  } else if (isWarning) {
                    textColorClass = 'text-amber-305';
                    indicatorTagColor = 'bg-amber-500/10 border-amber-500/20 text-amber-305';
                    alertIconColor = 'text-amber-400';
                  }

                  return (
                    <div key={forecast.vehicleId} className="p-3 bg-white/3 border border-white/5 rounded-xl hover:bg-white/5 transition-all flex flex-col gap-2">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/15 px-1.5 py-0.2 rounded">
                            {forecast.vehicleCode}
                          </span>
                          <span className="text-xs font-bold text-white line-clamp-1 truncate max-w-[125px]">{forecast.vehicleName}</span>
                        </div>
                        <span className={`text-[9px] font-sans font-bold px-1.5 py-0.2 rounded border uppercase tracking-wider ${indicatorTagColor}`}>
                          {isOverdue ? 'Vencido' : forecast.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono leading-tight">
                        <div className="flex flex-col">
                          <span className="text-slate-500 font-sans text-[8.5px] uppercase">Programación:</span>
                          <span className={`font-bold flex items-center gap-1 mt-0.5 ${textColorClass}`}>
                            {isOverdue ? (
                              <Clock size={11} className={alertIconColor} />
                            ) : (
                              <CalendarClock size={11} className="text-indigo-400" />
                            )}
                            {forecast.nextServiceDate}
                          </span>
                          <span className="text-[9.5px] text-slate-400 mt-0.5">
                            {isOverdue 
                              ? `Hace ${Math.abs(forecast.daysRemaining)} días` 
                              : `En ${forecast.daysRemaining} días`
                            }
                          </span>
                        </div>

                        <div className="flex flex-col text-right">
                          <span className="text-slate-500 font-sans text-[8.5px] uppercase">Límite Odómetro:</span>
                          <span className="font-bold text-slate-200 mt-0.5">
                            {forecast.nextServiceMileage.toLocaleString()} mi
                          </span>
                          <span className="text-[9.5px] text-slate-400 mt-0.5">
                            {forecast.milesRemaining <= 0 
                              ? 'Límite Superado' 
                              : `Faltan ${forecast.milesRemaining.toLocaleString()} mi`
                            }
                          </span>
                        </div>
                      </div>

                      {/* Info and logics footer */}
                      <div className="text-[9.2px] text-slate-400 border-t border-white/5 pt-1.5 flex justify-between items-center leading-normal">
                        <span className="truncate max-w-[160px] text-slate-450 font-sans">
                          {forecast.logicUsed}
                        </span>
                        <span className="font-extrabold uppercase shrink-0 text-[8.5px] tracking-wide text-indigo-300 px-1 hover:text-white py-0.2 bg-white/5 rounded">
                          Uso {forecast.usageIntensity}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10 text-center">
              <button 
                onClick={() => onNavigate('mantenimiento')}
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                Ver pronósticos detallados &rarr;
              </button>
            </div>
          </div>

          {/* Active scheduled Maintenance tasks overview */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-2xl p-6">
            <h3 className="text-base font-heading font-bold text-white flex items-center gap-2 mb-3">
              <Wrench className="text-indigo-400" size={18} />
              Ordenes de Trabajo Activas
            </h3>
            
            <div className="space-y-3.5 divide-y divide-white/10 max-h-[290px] overflow-y-auto">
              {activeServices.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No hay servicios programados o en progreso.
                </div>
              ) : (
                activeServices.map((service, index) => {
                  const correlatedVehicle = vehicles.find(v => v.id === service.vehicleId);
                  const isProcess = service.status === 'En Proceso';

                  return (
                    <div key={service.id} className={`pt-3 ${index === 0 ? 'pt-0' : ''}`}>
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-white">
                            {correlatedVehicle?.code || 'S/N'}
                          </span>
                          <span className="text-xs text-slate-400">
                            ({correlatedVehicle?.brand})
                          </span>
                        </div>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          isProcess 
                            ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' 
                            : 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20'
                        }`}>
                          {service.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-medium line-clamp-1">
                        {service.description}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                        <span>Mant. {service.type}</span>
                        <span className="font-mono text-slate-400">{service.date}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 text-center">
              <button
                onClick={() => onNavigate('mantenimiento')}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                Programar nuevo servicio &rarr;
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
