import React, { useState } from 'react';
import { Vehicle, FuelAssignment, FuelDeliveryLog, FuelType, FuelTank } from '../types';
import { 
  Fuel, 
  Plus, 
  Settings, 
  AlertTriangle, 
  User, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Gauge, 
  DollarSign,
  Filter,
  Database,
  Trash2,
  Edit2,
  ArrowDownCircle,
  AlertCircle,
  Check,
  RefreshCw,
  Info
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';

interface FuelManagerProps {
  fuelAssignments: FuelAssignment[];
  vehicles: Vehicle[];
  onAddLog: (vehicleId: string, log: Omit<FuelDeliveryLog, 'id'>) => void;
  onSetQuota: (vehicleId: string, allowedGallons: number, weekLabel: string) => void;
  // Cistern properties
  fuelTanks?: FuelTank[];
  onAddFuelTank?: (tank: Omit<FuelTank, 'id'>) => void;
  onEditFuelTank?: (tank: FuelTank) => void;
  onDeleteFuelTank?: (id: string) => void;
  onReceiveFuel?: (tankId: string, gallons: number) => void;
  isReadOnly?: boolean;
}

export default function FuelManager({
  fuelAssignments,
  vehicles,
  onAddLog,
  onSetQuota,
  fuelTanks = [],
  onAddFuelTank,
  onEditFuelTank,
  onDeleteFuelTank,
  onReceiveFuel,
  isReadOnly = false
}: FuelManagerProps) {
  // Navigation tabs within fuel module
  const [activeSubTab, setActiveSubTab] = useState<'surtido' | 'cisternas'>('surtido');

  // Config state for new fuel log
  const [selectedVehicleForLog, setSelectedVehicleForLog] = useState('');
  const [gallons, setGallons] = useState<number>(8);
  const [cost, setCost] = useState<number>(24.0); // Estimated price: $3.00/gallon
  const [driverName, setDriverName] = useState('');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [logFuelType, setLogFuelType] = useState<FuelType>('Gasolina Regular');
  const [isLogFormOpen, setIsLogFormOpen] = useState(false);
  const [logError, setLogError] = useState('');

  // Quota configuration state
  const [selectedVehicleForQuota, setSelectedVehicleForQuota] = useState('');
  const [quotaGallons, setQuotaGallons] = useState<number>(30);
  const [weekLabel, setWeekLabel] = useState('Semana 22 (Mayo 2026)');
  const [isQuotaFormOpen, setIsQuotaFormOpen] = useState(false);
  const [quotaError, setQuotaError] = useState('');

  // Fuel Type filter for historical logs
  const [selectedFuelFilter, setSelectedFuelFilter] = useState<string>('todos');

  // Cistern (Cisterna) Management States
  const [isTankFormOpen, setIsTankFormOpen] = useState(false);
  const [editingTank, setEditingTank] = useState<FuelTank | null>(null);
  const [tankName, setTankName] = useState('');
  const [tankFuelType, setTankFuelType] = useState<FuelType>('Gasolina Regular');
  const [tankCapacity, setTankCapacity] = useState<number>(3000);
  const [tankCurrent, setTankCurrent] = useState<number>(1500);
  const [tankCritical, setTankCritical] = useState<number>(500);
  const [tankCriticalPulse, setTankCriticalPulse] = useState<number | undefined>(undefined);
  const [tankError, setTankError] = useState('');

  // Fuel Reception / Refill states
  const [isReceiveFormOpen, setIsReceiveFormOpen] = useState(false);
  const [selectedTankForReceive, setSelectedTankForReceive] = useState('');
  const [receiveGallons, setReceiveGallons] = useState<number>(1000);
  const [receiveError, setReceiveError] = useState('');

  // Quick stats calculations
  const totalWeeklyQuota = fuelAssignments.reduce((sum, fa) => sum + (fa.allowedGallons || 0), 0);
  const totalFuelConsumed = fuelAssignments.reduce((sum, fa) => sum + (fa.consumedGallons || 0), 0);
  const totalFuelSpending = fuelAssignments.reduce((sum, fa) => 
    sum + fa.logs.reduce((logSum, log) => logSum + log.cost, 0), 0
  );

  // Helper when selected vehicle changes to auto-set default fuel type
  const handleVehicleForLogChange = (vehicleId: string) => {
    setSelectedVehicleForLog(vehicleId);
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (vehicle?.fuelType) {
      setLogFuelType(vehicle.fuelType);
    }
  };

  const handleOpenLogForm = () => {
    if (fuelAssignments.length === 0) {
      alert('Primero configure una cuota semanal de galones para al menos un vehículo.');
      return;
    }
    const firstAssigned = fuelAssignments[0];
    handleVehicleForLogChange(firstAssigned.vehicleId);
    setIsLogFormOpen(true);
    setIsQuotaFormOpen(false);
    setLogError('');
  };

  const handleOpenQuotaForm = () => {
    if (vehicles.length === 0) {
      alert('Debe tener vehículos registrados en la flotilla para asignarles cuota.');
      return;
    }
    setSelectedVehicleForQuota(vehicles[0].id);
    setIsQuotaFormOpen(true);
    setIsLogFormOpen(false);
    setQuotaError('');
  };

  const handleCreateLog = (e: React.FormEvent) => {
    e.preventDefault();
    setLogError('');

    if (!selectedVehicleForLog) {
      setLogError('Selecciona un vehículo de la flota.');
      return;
    }

    if (gallons <= 0 || cost <= 0) {
      setLogError('La cantidad de galones y el costo total deben ser mayores a cero.');
      return;
    }

    if (!driverName.trim()) {
      setLogError('El nombre del conductor receptor es obligatorio.');
      return;
    }

    // Validate if enough fuel is in matching cisterna
    const matchedTank = fuelTanks.find(t => t.fuelType === logFuelType);
    if (matchedTank) {
      if (matchedTank.currentGallons < Number(gallons)) {
        setLogError(`Error de existencias: No hay suficiente combustible disponible en la "${matchedTank.name}" (${matchedTank.currentGallons.toLocaleString()} Gal. asignados, solicitado: ${gallons} Gal.).`);
        return;
      }
    }

    // Find if the vehicle has an assignment for the active week
    const currentAssignment = fuelAssignments.find(fa => fa.vehicleId === selectedVehicleForLog);
    
    if (!currentAssignment) {
      setLogError('Este vehículo no tiene una cuota activa asignada para esta semana. Asígnele una cuota primero.');
      return;
    }

    // Checking of exceeding limit
    const potentialTotal = (currentAssignment.consumedGallons || 0) + Number(gallons);
    if (potentialTotal > currentAssignment.allowedGallons) {
      if (!window.confirm(`Alerta: Este despacho (${gallons} Gal) hará que el vehículo supere su cuota semanal por ${potentialTotal - currentAssignment.allowedGallons} Gal. ¿Desea autorizar el suministro de todos modos?`)) {
        return;
      }
    }

    onAddLog(selectedVehicleForLog, {
      date: logDate,
      gallons: Number(gallons),
      cost: Number(cost),
      driverName: driverName.trim(),
      fuelType: logFuelType
    });

    setIsLogFormOpen(false);
    setDriverName('');
    setGallons(8);
    setCost(24.0);
  };

  const handleSetQuotaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuotaError('');

    if (!selectedVehicleForQuota) {
      setQuotaError('Selecciona un vehículo de la lista.');
      return;
    }

    if (quotaGallons <= 0) {
      setQuotaError('La cuota de combustible (galones) debe ser mayor a cero.');
      return;
    }

    if (!weekLabel.trim()) {
      setQuotaError('Especifique la etiqueta de la semana para la asignación.');
      return;
    }

    onSetQuota(selectedVehicleForQuota, Number(quotaGallons), weekLabel.trim());
    setIsQuotaFormOpen(false);
  };

  // Cisterna actions
  const handleOpenTankForm = (tank: FuelTank | null = null) => {
    setTankError('');
    if (tank) {
      setEditingTank(tank);
      setTankName(tank.name);
      setTankFuelType(tank.fuelType);
      setTankCapacity(tank.capacityGallons);
      setTankCurrent(tank.currentGallons);
      setTankCritical(tank.criticalLevelGallons);
      setTankCriticalPulse(tank.criticalPulseLevelGallons);
    } else {
      setEditingTank(null);
      setTankName('');
      setTankFuelType('Gasolina Regular');
      setTankCapacity(5000);
      setTankCurrent(3000);
      setTankCritical(1000);
      setTankCriticalPulse(undefined);
    }
    setIsTankFormOpen(true);
  };

  const handleTankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTankError('');

    if (!tankName.trim()) {
      setTankError('El nombre de la cisterna es obligatorio.');
      return;
    }
    if (tankCapacity <= 0) {
      setTankError('La capacidad total de galones debe ser mayor a cero.');
      return;
    }
    if (tankCurrent < 0) {
      setTankError('El nivel actual no puede ser menor a cero.');
      return;
    }
    if (tankCurrent > tankCapacity) {
      setTankError('El nivel actual no puede superar la capacidad máxima de la cisterna.');
      return;
    }
    if (tankCritical <= 0) {
      setTankError('El nivel crítico asignado debe ser superior a cero.');
      return;
    }
    if (tankCritical >= tankCapacity) {
      setTankError('El nivel crítico debe ser menor que la capacidad total de la cisterna.');
      return;
    }
    if (tankCriticalPulse !== undefined && tankCriticalPulse !== null && !isNaN(tankCriticalPulse)) {
      if (tankCriticalPulse <= 0) {
        setTankError('El nivel de pulsación crítica debe ser superior a cero.');
        return;
      }
      if (tankCriticalPulse >= tankCapacity) {
        setTankError('El nivel de pulsación crítica debe ser menor que la capacidad máxima.');
        return;
      }
    }

    if (editingTank) {
      onEditFuelTank?.({
        ...editingTank,
        name: tankName.trim(),
        fuelType: tankFuelType,
        capacityGallons: Number(tankCapacity),
        currentGallons: Number(tankCurrent),
        criticalLevelGallons: Number(tankCritical),
        criticalPulseLevelGallons: tankCriticalPulse !== undefined && !isNaN(tankCriticalPulse) ? Number(tankCriticalPulse) : undefined
      });
    } else {
      onAddFuelTank?.({
        name: tankName.trim(),
        fuelType: tankFuelType,
        capacityGallons: Number(tankCapacity),
        currentGallons: Number(tankCurrent),
        criticalLevelGallons: Number(tankCritical),
        criticalPulseLevelGallons: tankCriticalPulse !== undefined && !isNaN(tankCriticalPulse) ? Number(tankCriticalPulse) : undefined
      });
    }

    setIsTankFormOpen(false);
  };

  // Fuel refill triggers
  const handleOpenReceiveForm = (tankId: string = '') => {
    setReceiveError('');
    if (fuelTanks.length === 0) {
      alert('Debe tener cisternas de combustible registradas para poder recibir mercancía.');
      return;
    }
    setSelectedTankForReceive(tankId || fuelTanks[0].id);
    setReceiveGallons(1000);
    setIsReceiveFormOpen(true);
  };

  const handleReceiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReceiveError('');

    const parsedGallons = Number(receiveGallons);
    if (parsedGallons <= 0) {
      setReceiveError('La cantidad de galones ingresados debe ser superior a cero.');
      return;
    }

    const matched = fuelTanks.find(t => t.id === selectedTankForReceive);
    if (!matched) {
      setReceiveError('La cisterna especificada no existe.');
      return;
    }

    onReceiveFuel?.(selectedTankForReceive, parsedGallons);
    setIsReceiveFormOpen(false);
  };

  // Identify any cistern in critical state to build ambient top alerts
  const criticalTanks = fuelTanks.filter(t => {
    const threshold = t.criticalPulseLevelGallons !== undefined && t.criticalPulseLevelGallons > 0
      ? t.criticalPulseLevelGallons
      : t.criticalLevelGallons;
    return t.currentGallons <= threshold;
  });

  // Extract all historical logs with correlations
  const allLogs = fuelAssignments.flatMap(fa => 
    fa.logs.map(log => {
      const vehicle = vehicles.find(v => v.id === fa.vehicleId);
      return { 
        ...log, 
        vehicleCode: vehicle?.code || 'S/N',
        vehicleModel: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Desconocido'
      };
    })
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filter logs by selected fuel type
  const filteredLogs = allLogs.filter(log => 
    selectedFuelFilter === 'todos' || log.fuelType === selectedFuelFilter
  );

  return (
    <div id="fuel-manager-section" className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-white flex items-center gap-2">
            <Fuel className="text-sky-400" size={24} />
            Gestión de Surtido de Combustible
          </h1>
          <p className="text-xs text-slate-400">
            Control de cuotas de consumo en <strong className="text-slate-200">galones</strong> para la flota, asignación de límites y registro de facturas por tipo de combustible.
          </p>
        </div>
        
        <div className="flex gap-2.5">
          {!isReadOnly && (
            <>
              {activeSubTab === 'cisternas' ? (
                <>
                  <button
                    onClick={() => handleOpenReceiveForm()}
                    className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-350 text-xs font-semibold py-2 px-3 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ArrowDownCircle size={14} className="text-emerald-400" />
                    Recibir Combustible
                  </button>
                  
                  <button
                    onClick={() => handleOpenTankForm()}
                    className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-450 hover:to-indigo-550 text-white text-xs font-bold py-2 px-3.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-sky-500/10"
                  >
                    <Plus size={15} />
                    Registrar Cisterna
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleOpenQuotaForm}
                    className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-350 text-xs font-semibold py-2 px-3 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Settings size={14} className="text-indigo-400" />
                    Configurar Cuota (Gal.)
                  </button>
                  
                  <button
                    onClick={handleOpenLogForm}
                    className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-450 hover:to-indigo-550 text-white text-xs font-bold py-2 px-3.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-sky-500/10"
                  >
                    <Plus size={15} />
                    Registrar Despacho (Gal.)
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sub tabs selector */}
      <div className="flex border-b border-white/10 gap-1 pb-px">
        <button
          onClick={() => setActiveSubTab('surtido')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeSubTab === 'surtido'
              ? 'border-sky-500 text-white bg-white/3 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-white hover:bg-white/1'
          }`}
        >
          <Gauge size={14} />
          Surtido de Vehículos y Cuotas
        </button>
        <button
          onClick={() => setActiveSubTab('cisternas')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer relative ${
            activeSubTab === 'cisternas'
              ? 'border-sky-500 text-white bg-white/3 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-white hover:bg-white/1'
          }`}
        >
          <Database size={14} />
          Cisternas de Almacenamiento
          {criticalTanks.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute -top-0.5 -right-0.5 animate-ping"></span>
          )}
        </button>
      </div>

      {/* Top Banner Critical alerts if triggered */}
      {criticalTanks.length > 0 && (
        <div className="space-y-2 animate-fade-in">
          {criticalTanks.map(t => (
            <div 
              key={t.id} 
              className="p-3.5 bg-rose-550/15 border border-rose-500/30 text-rose-300 rounded-xl text-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-lg"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="text-rose-400 mt-0.5 shrink-0" size={16} />
                <div>
                  <p className="font-bold text-white leading-tight">🚨 ALERTA: Nivel Crítico en {t.name}</p>
                  <p className="text-slate-300 mt-0.5">
                    El combustible de tipo <strong className="text-emerald-300">{t.fuelType}</strong> ha alcanzado un stock mínimo de <strong className="text-white font-mono">{t.currentGallons.toLocaleString()} Gal</strong> (Límite: {(t.criticalPulseLevelGallons !== undefined && t.criticalPulseLevelGallons > 0 ? t.criticalPulseLevelGallons : t.criticalLevelGallons).toLocaleString()} Gal).
                  </p>
                </div>
              </div>
              <div className="bg-black/30 px-3 py-2 rounded-lg border border-rose-500/20 text-[11px] font-sans md:text-right w-full md:w-auto">
                <p className="text-rose-200 font-bold">📢 RECOMENDACIÓN DE PEDIDO:</p>
                <p className="text-rose-100 italic mt-0.5">Se sugiere solicitar un pedido de inmediato para reabastecer el tanque.</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Primary tab views switcher */}
      {activeSubTab === 'surtido' ? (
        <>
          {/* Metric Cards grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-md">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Cuota de Combustible Planificada</span>
                <Gauge size={18} className="text-indigo-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white">{totalWeeklyQuota}</span>
                <span className="text-xs text-slate-400 font-medium">Galones (Semanal)</span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-md">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider font-sans">Combustible Consumido</span>
                <TrendingUp size={18} className="text-sky-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white">{totalFuelConsumed}</span>
                <span className="text-xs text-sky-400 font-semibold bg-sky-500/10 px-1.5 py-0.2 rounded">
                  {totalWeeklyQuota > 0 ? Math.round((totalFuelConsumed / totalWeeklyQuota) * 100) : 0}% Realizado
                </span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-md">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Gasto Total de Combustible</span>
                <DollarSign size={18} className="text-emerald-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-emerald-300">{formatCurrency(totalFuelSpending)}</span>
                <span className="text-xs text-slate-400 font-medium">acumulado</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left column - Quota lists with Progress Cards */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex justify-between items-center pr-1">
                <h3 className="text-sm font-bold text-slate-300 font-heading">Asignaciones de la Semana Actual</h3>
                <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wider font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10">Galones</span>
              </div>
              
              {fuelAssignments.length === 0 ? (
                <div className="bg-white/5 p-8 text-center text-slate-400 border border-white/10 rounded-xl text-xs backdrop-blur-md">
                  No hay vehículos con cuotas asignadas. Haz clic en "Configurar Cuota" para registrar una.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {fuelAssignments.map(fa => {
                    const vehicle = vehicles.find(v => v.id === fa.vehicleId);
                    const allowed = fa.allowedGallons || 0;
                    const consumed = fa.consumedGallons || 0;
                    const progressPct = allowed > 0 ? Math.min((consumed / allowed) * 100, 100) : 0;
                    const isOverlimit = consumed > allowed;

                    return (
                      <div 
                        key={fa.id} 
                        className="bg-white/5 border border-white/10 backdrop-blur-md p-4.5 rounded-xl transition-all duration-300 hover:bg-white/8 hover:border-white/15 flex flex-col justify-between space-y-3.5 relative overflow-hidden group"
                      >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/2 rounded-full blur-2xl group-hover:bg-sky-500/5 transition-all duration-500"></div>
                        
                        <div>
                          <div className="flex justify-between items-start relative z-10">
                            <span className="font-mono text-xs font-bold bg-white/10 text-sky-300 px-2.5 py-1 rounded border border-sky-500/20 uppercase">
                              {vehicle?.code || 'S/N'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{fa.weekLabel}</span>
                          </div>
                          
                          <h4 className="text-xs font-bold text-white font-heading mt-3.5 flex items-center justify-between">
                            <span>{vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Vehículo Eliminado'}</span>
                          </h4>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Tipo estándar: <strong className="text-slate-300">{vehicle?.type || 'No especificado'}</strong> 
                            {vehicle?.fuelType && (
                              <span> • Combustible: <strong className="text-sky-300">{vehicle.fuelType}</strong></span>
                            )}
                          </p>
                        </div>

                        {/* Gauge metrics in Gallons */}
                        <div className="space-y-1.5 relative z-10">
                          <div className="flex justify-between items-center text-[11px] font-mono">
                            <span className="text-slate-400 font-medium">CONSUMIDO:</span>
                            <span className={`font-bold ${isOverlimit ? 'text-rose-400 font-black flex items-center gap-1 animate-pulse' : 'text-slate-200'}`}>
                              {isOverlimit && <AlertTriangle size={12} />}
                              {consumed} / {allowed} Galones
                            </span>
                          </div>

                          <div className="w-full bg-slate-950/40 h-2.5 rounded-full overflow-hidden border border-white/5 shadow-inner">
                            <div 
                              className={`h-full rounded-full transition-all duration-300 ${
                                isOverlimit 
                                  ? 'bg-gradient-to-r from-rose-500 to-red-650' 
                                  : progressPct > 80 
                                    ? 'bg-gradient-to-r from-amber-500 to-amber-600' 
                                    : 'bg-gradient-to-r from-sky-450 to-indigo-500'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            ></div>
                          </div>

                          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                            <span>Dispo: {Math.max(0, allowed - consumed).toFixed(1)} Gal.</span>
                            <span>{Math.round(progressPct)}% consumido</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right column - Fuel history logs with custom filter */}
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-bold text-white font-heading flex items-center gap-1">
                    <Filter size={14} className="text-indigo-400" />
                    Historial de Entregas
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">Total: {filteredLogs.length}</span>
                </div>

                {/* Selector/filter per FuelType */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">Filtrar:</span>
                  <select 
                    value={selectedFuelFilter}
                    onChange={(e) => setSelectedFuelFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 px-2 py-1 text-[10px] text-slate-250 rounded outline-none focus:border-indigo-500 font-semibold"
                  >
                    <option value="todos" className="bg-slate-900">Todos los combustibles</option>
                    <option value="Gasolina Regular" className="bg-slate-900">Gasolina Regular</option>
                    <option value="Gasolina Premium" className="bg-slate-900">Gasolina Premium</option>
                    <option value="Diesel" className="bg-slate-900">Diesel</option>
                    <option value="GLP" className="bg-slate-900">GLP</option>
                    <option value="GNC" className="bg-slate-900">GNC</option>
                    <option value="Eléctrico" className="bg-slate-900">Eléctrico</option>
                  </select>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-xl p-4 shadow-lg">
                <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
                  {filteredLogs.map((log, index) => (
                    <div key={log.id + index} className="flex gap-2.5 text-xs border-b border-white/5 pb-3 last:border-0 last:pb-0 pt-0.5 group">
                      <div className="p-1 px-1.5 bg-sky-500/10 text-sky-300 rounded font-bold font-mono text-[10px] h-fit shrink-0 border border-sky-500/20 group-hover:bg-sky-500/20 transition-all">
                        {log.vehicleCode}
                      </div>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <span className="font-bold text-white block leading-tight">{log.driverName}</span>
                            <span className="text-[10px] text-slate-400 block leading-tight">{log.vehicleModel}</span>
                          </div>
                          <span className="text-[9px] font-mono text-slate-450 shrink-0 font-medium">{log.date}</span>
                        </div>
                        
                        <div className="flex justify-between items-center text-[10px] text-slate-400">
                          <span className="bg-white/15 text-slate-200 px-1.5 py-0.5 rounded font-bold font-mono text-[9px] flex items-center gap-1.5 border border-white/5">
                            {log.gallons} Gal.
                            {log.fuelType && (
                              <span className="text-sky-300 font-bold border-l border-white/15 pl-1.5 uppercase text-[8px]">{log.fuelType}</span>
                            )}
                          </span>
                          <span className="font-semibold text-emerald-400 font-mono text-xs">
                            {formatCurrency(log.cost)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {filteredLogs.length === 0 && (
                    <div className="text-center py-10 text-slate-500 text-xs italic">
                      No hay despachos que coincidan con el filtro de combustible seleccionado.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Cisterna sub-tab layout: grid of fuel tanks with custom controls */
        <div className="space-y-6">
          <div className="bg-slate-950/25 p-4 rounded-xl border border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
            <div className="space-y-1">
              <h3 className="font-bold text-white text-sm flex items-center gap-1">
                <Database size={15} className="text-sky-400" />
                Monitoreo de Cisternas en Planta
              </h3>
              <p className="text-slate-400">
                Lleve el registro en tiempo real del combustible disponible antes de abastecer los vehículos de la flota.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button 
                onClick={() => handleOpenReceiveForm()}
                className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-[11px] cursor-pointer shadow shadow-emerald-500/10"
              >
                <ArrowDownCircle size={13} />
                Recibir Combustible
              </button>
              <button 
                onClick={() => handleOpenTankForm()}
                className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-[11px] cursor-pointer"
              >
                <Plus size={13} />
                Agregar Nueva Cisterna
              </button>
            </div>
          </div>

          {fuelTanks.length === 0 ? (
            <div className="bg-white/5 p-12 text-center text-slate-400 border border-white/10 rounded-2xl text-xs space-y-3">
              <Database size={32} className="mx-auto text-slate-600 block" />
              <p className="font-semibold text-slate-300">No hay cisternas de combustible registradas.</p>
              <p className="text-[11px] max-w-md mx-auto">Agregue cisternas específicas asignando su respectivo tipo de combustible y límites críticos para prevenir desabastos en su flota.</p>
              <button
                onClick={() => handleOpenTankForm()}
                className="mt-2 bg-indigo-500 hover:bg-indigo-400 text-white font-bold py-1.5 px-4 rounded-lg text-[11px] transition-colors cursor-pointer"
              >
                Crear Cisterna Inicial
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {fuelTanks.map(t => {
                 const threshold = t.criticalPulseLevelGallons !== undefined && t.criticalPulseLevelGallons > 0
                   ? t.criticalPulseLevelGallons
                   : t.criticalLevelGallons;
                 const isCritical = t.currentGallons <= threshold;
                 const percentage = Math.round((t.currentGallons / t.capacityGallons) * 100);
                
                // Color strategies
                let levelColor = 'bg-gradient-to-r from-emerald-400 to-emerald-500';
                let indicatorTextColor = 'text-emerald-300';
                
                if (isCritical) {
                  levelColor = 'bg-gradient-to-r from-red-500 to-orange-500';
                  indicatorTextColor = 'text-rose-400 font-extrabold';
                } else if (percentage < 35) {
                  levelColor = 'bg-gradient-to-r from-amber-400 to-amber-500';
                  indicatorTextColor = 'text-amber-300';
                }

                return (
                  <div 
                    key={t.id}
                    className={`bg-slate-900/40 backdrop-blur-md rounded-2xl border ${
                      isCritical ? 'border-rose-500/40 bg-rose-950/5' : 'border-white/10'
                    } p-5 relative overflow-hidden flex flex-col justify-between space-y-4 shadow-xl transition-all duration-300 hover:translate-y-[-2px]`}
                  >
                    {/* Background glows */}
                    {isCritical && (
                      <div className="absolute inset-0 bg-rose-500/2 animate-pulse pointer-events-none"></div>
                    )}

                    {/* Tank title block */}
                    <div className="space-y-1.5 relative z-10">
                      <div className="flex justify-between items-start">
                        <span className="text-[9.5px] uppercase font-bold tracking-widest font-mono bg-white/5 text-slate-300 px-2 py-0.5 rounded border border-white/5">
                          {t.fuelType}
                        </span>
                        
                        <div className="flex gap-1.5">
                          <button 
                            onClick={() => handleOpenReceiveForm(t.id)}
                            className="p-1 px-1.5 text-slate-400 hover:text-emerald-300 hover:bg-white/5 rounded transition-all cursor-pointer" 
                            title="Recibir / Registrar Carga de Combustible solicitado"
                          >
                            <ArrowDownCircle size={13} />
                          </button>
                          <button 
                            onClick={() => handleOpenTankForm(t)}
                            className="p-1 text-slate-400 hover:text-sky-300 hover:bg-white/5 rounded transition-all cursor-pointer" 
                            title="Editar Cisterna"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button 
                            onClick={() => {
                              if (window.confirm(`¿Está seguro de que desea eliminar la cisterna "${t.name}"? Se perderán sus niveles históricos.`)) {
                                onDeleteFuelTank?.(t.id);
                              }
                            }}
                            className="p-1 text-slate-450 hover:text-rose-400 hover:bg-white/5 rounded transition-all cursor-pointer" 
                            title="Eliminar Cisterna"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-heading font-black text-white text-sm tracking-tight">{t.name}</h4>
                    </div>

                    {/* Progress Gauge */}
                    <div className="space-y-2 relative z-10">
                      <div className="flex justify-between items-baseline text-xs">
                        <span className="text-slate-400 font-sans">Nivel de Stock:</span>
                        <span className={`font-mono ${indicatorTextColor}`}>
                          {t.currentGallons.toLocaleString()} / {t.capacityGallons.toLocaleString()} Gal ({percentage}%)
                        </span>
                      </div>

                      {/* Storage Tank graphic indicator */}
                      <div className="h-6.5 w-full bg-slate-950/50 rounded-lg p-0.5 border border-white/5 overflow-hidden flex items-stretch">
                        <div 
                          className={`rounded-md transition-all duration-500 ${levelColor} ${isCritical ? 'animate-critical-fuel-pulse' : ''}`}
                          style={{ width: `${Math.min(100, percentage)}%` }}
                        >
                          {percentage > 12 && (
                            <span className="text-[9.5px] text-black font-black font-mono ml-2.5 flex items-center h-full drop-shadow-sm">
                              {percentage}%
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Display warning thresholds */}
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>
                          Min. Crítico: <strong className="text-slate-300">{t.criticalLevelGallons.toLocaleString()} Gal</strong>
                          {t.criticalPulseLevelGallons !== undefined && t.criticalPulseLevelGallons > 0 && (
                            <span className="text-sky-400 ml-1.5 font-bold" title="Pulsación crítica personalizada">
                              (Pulsación: {t.criticalPulseLevelGallons.toLocaleString()} Gal)
                            </span>
                          )}
                        </span>
                        <span>Disponible: <span className="font-bold text-slate-200">{(t.capacityGallons - t.currentGallons).toLocaleString()} Gal vacante</span></span>
                      </div>
                    </div>

                    {/* Critical advisory footer */}
                    {isCritical && (
                      <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 text-[10.5px] text-rose-300 font-sans space-y-1 relative z-10">
                        <p className="font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                          <AlertTriangle size={12} className="text-rose-400 block" /> 
                          Abastecimiento Crítico
                        </p>
                        <p className="leading-tight text-[10px] text-slate-300">
                          Existencia de {t.fuelType} en niveles mínimos. Se recomienda formalizar un pedido de reposición al proveedor de combustible de inmediato.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ----------------------------------------------------------------------------------------------------------------------
          MODALS / DIALOGS POPUPS 
         ---------------------------------------------------------------------------------------------------------------------- */}

      {/* Quota set form dialog popup */}
      {isQuotaFormOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 text-xs">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-2xl p-5 shadow-2xl relative animate-fade-in text-slate-200">
            <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-heading">
                <Settings size={15} className="text-indigo-400" /> Configurar Límite de Combustible Semanal
              </h3>
              <button 
                onClick={() => setIsQuotaFormOpen(false)} 
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {quotaError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded mb-4 flex gap-1.5">
                <AlertTriangle size={15} /> <span>{quotaError}</span>
              </div>
            )}

            <form onSubmit={handleSetQuotaSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Vehículo de la Flota</label>
                <select
                  value={selectedVehicleForQuota}
                  onChange={(e) => setSelectedVehicleForQuota(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-200 rounded-lg outline-none [&>option]:bg-slate-900"
                >
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      [{v.code}] {v.brand} {v.model} ({v.fuelType || 'Gasolina Regular'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cuota semanal permitida (Galones)</label>
                <input
                  type="number"
                  min="1"
                  value={quotaGallons}
                  onChange={(e) => setQuotaGallons(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Período de validez</label>
                <input
                  type="text"
                  value={weekLabel}
                  onChange={(e) => setWeekLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none"
                />
              </div>

              <div className="flex justify-end gap-1.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsQuotaFormOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium py-1.5 px-3 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-sky-500 hover:bg-sky-450 text-white font-bold text-xs py-1.5 px-4 rounded-lg cursor-pointer transition-colors"
                >
                  Establecer Cuota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log delivery Dispatch Form overlay */}
      {isLogFormOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 text-xs">
          <div className="bg-slate-900 border border-white/10 w-full max-w-lg rounded-2xl p-5 shadow-2xl relative animate-fade-in text-slate-200 text-left">
            <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-heading">
                <Fuel size={16} className="text-sky-400" /> Registrar Abasto / Surtimiento de Combustible
              </h3>
              <button 
                onClick={() => setIsLogFormOpen(false)} 
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {logError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded mb-4 flex gap-1.5 items-center">
                <AlertCircle size={15} className="shrink-0" /> <span>{logError}</span>
              </div>
            )}

            {/* Quick cisterna level helper indicator for selected fuel type */}
            {(() => {
              const matchingTank = fuelTanks.find(t => t.fuelType === logFuelType);
              if (matchingTank) {
                const threshold = matchingTank.criticalPulseLevelGallons !== undefined && matchingTank.criticalPulseLevelGallons > 0
                  ? matchingTank.criticalPulseLevelGallons
                  : matchingTank.criticalLevelGallons;
                const isCritical = matchingTank.currentGallons <= threshold;
                return (
                  <div className={`p-2.5 rounded-lg border mb-4 text-[11px] font-sans flex items-center justify-between ${
                    isCritical ? 'bg-rose-500/5 border-rose-500/20 text-rose-300' : 'bg-white/3 border-white/5 text-slate-300'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <Database size={13} className={isCritical ? 'text-rose-450' : 'text-slate-400'} />
                      <span>
                        Nivel de cisterna vinculada: <strong>{matchingTank.name}</strong>
                      </span>
                    </div>
                    <span>
                      Existencia: <strong className={isCritical ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>{matchingTank.currentGallons.toLocaleString()} Gal</strong>
                    </span>
                  </div>
                );
              } else {
                return (
                  <div className="p-2 bg-amber-500/5 border border-amber-500/10 rounded-lg text-amber-300 mb-4 text-[10px] sm:text-[11px] flex gap-1.5 items-center">
                    <Info size={12} className="shrink-0" />
                    <span>Nota: No hay cisternas de almacenamiento configuradas para el tipo <strong>{logFuelType}</strong>. El registro se completará sin descontar de stock.</span>
                  </div>
                );
              }
            })()}

            <form onSubmit={handleCreateLog} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Vehículo Asignado</label>
                  <select
                    value={selectedVehicleForLog}
                    onChange={(e) => handleVehicleForLogChange(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none [&>option]:bg-slate-900"
                  >
                    <option value="" disabled>Seleccione un vehículo</option>
                    {fuelAssignments.map(fa => {
                      const veh = vehicles.find(v => v.id === fa.vehicleId);
                      return (
                        <option key={fa.id} value={fa.vehicleId}>
                          [{veh?.code || 'S/N'}] {veh?.brand} {veh?.model} - Cuota: {fa.allowedGallons} Gal.
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Combustible Suministrado</label>
                  <select
                    value={logFuelType}
                    onChange={(e) => setLogFuelType(e.target.value as FuelType)}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none [&>option]:bg-slate-900"
                  >
                    <option value="Gasolina Regular">Gasolina Regular</option>
                    <option value="Gasolina Premium">Gasolina Premium</option>
                    <option value="Diesel">Diesel</option>
                    <option value="GLP">GLP</option>
                    <option value="GNC">GNC</option>
                    <option value="Eléctrico">Eléctrico</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Galones Suministrados</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.01"
                    value={gallons}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setGallons(val);
                      setCost(Math.round(val * 3.00 * 100) / 100);
                    }}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Costo Facturado</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Nombre Chófer / Receptor</label>
                  <input
                    type="text"
                    placeholder="Ej: Marcos Pérez"
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Fecha de Suministro</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs rounded-lg outline-none text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-1.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsLogFormOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold py-1.5 px-3 rounded-lg cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-sky-500 hover:bg-sky-450 text-white font-bold text-xs py-1.5 px-4 rounded-lg cursor-pointer transition-all"
                >
                  Confirmar Suministración
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reg/Edit Cistern Modal Popup */}
      {isTankFormOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 text-xs">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-2xl p-5 shadow-2xl relative animate-fade-in text-slate-200 text-left">
            <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-heading">
                <Database size={15} className="text-indigo-400" /> 
                {editingTank ? 'Modificar Parámetros de Cisterna' : 'Registrar Cisterna de Almacenamiento'}
              </h3>
              <button 
                onClick={() => setIsTankFormOpen(false)} 
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {tankError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded mb-4 flex gap-1.5">
                <AlertTriangle size={15} className="shrink-0" /> <span>{tankError}</span>
              </div>
            )}

            <form onSubmit={handleTankSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Nombre Identificador de Cisterna</label>
                <input 
                  type="text"
                  placeholder="Ej: Cisterna Principal Gasolina Regular"
                  value={tankName}
                  onChange={(e) => setTankName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-150 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Combustible Almacenado</label>
                <select
                  value={tankFuelType}
                  onChange={(e) => setTankFuelType(e.target.value as FuelType)}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none [&>option]:bg-slate-900"
                >
                  <option value="Gasolina Regular">Gasolina Regular</option>
                  <option value="Gasolina Premium">Gasolina Premium</option>
                  <option value="Diesel">Diesel</option>
                  <option value="GLP">GLP</option>
                  <option value="GNC">GNC</option>
                  <option value="Eléctrico">Eléctrico</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Capacidad Max (Gal)</label>
                  <input 
                    type="number"
                    min="1"
                    value={tankCapacity}
                    onChange={(e) => setTankCapacity(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Nivel Actual (Gal)</label>
                  <input 
                    type="number"
                    min="0"
                    value={tankCurrent}
                    onChange={(e) => setTankCurrent(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1 font-semibold text-rose-300">Nivel Crítico (Gal)</label>
                  <input 
                    type="number"
                    min="1"
                    value={tankCritical}
                    onChange={(e) => setTankCritical(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-rose-500/20 p-2 text-xs text-rose-250 rounded-lg outline-none font-mono focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-semibold text-sky-400">Umbral de Pulsación Crítica (Gal)</label>
                  <span className="text-[10px] text-slate-450 italic">Opcional</span>
                </div>
                <input 
                  type="number"
                  min="1"
                  placeholder="Por defecto (usa Nivel Crítico)"
                  value={tankCriticalPulse === undefined ? '' : tankCriticalPulse}
                  onChange={(e) => setTankCriticalPulse(e.target.value === '' ? undefined : Number(e.target.value))}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-mono placeholder:text-slate-600 focus:border-sky-500"
                />
                <p className="text-[10.5px] text-slate-450 leading-relaxed">
                  Defina el número exacto de galones para activar el efecto de pulsación crítica en la barra de nivel, sobrescribiendo el nivel crítico por defecto.
                </p>
              </div>

              <div className="flex justify-end gap-1.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsTankFormOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium py-1.5 px-3 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-sky-500 hover:bg-sky-450 text-white font-bold text-xs py-1.5 px-4 rounded-lg cursor-pointer transition-colors"
                >
                  {editingTank ? 'Guardar Cambios' : 'Registrar Cisterna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive fuel popup form */}
      {isReceiveFormOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 text-xs">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-2xl p-5 shadow-2xl relative animate-fade-in text-slate-200 text-left">
            <div className="flex justify-between items-center pb-3 border-b border-white/10 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-heading">
                <ArrowDownCircle size={15} className="text-emerald-400" />
                Recibir Combustible Solicitado
              </h3>
              <button 
                onClick={() => setIsReceiveFormOpen(false)} 
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {receiveError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded mb-4 flex gap-1.5">
                <AlertTriangle size={15} className="shrink-0" /> <span>{receiveError}</span>
              </div>
            )}

            <form onSubmit={handleReceiveSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Seleccionar Cisterna Destino</label>
                <select
                  value={selectedTankForReceive}
                  onChange={(e) => setSelectedTankForReceive(e.target.value)}
                  className="w-full bg-slate-955 bg-slate-950 border border-white/10 p-2 text-xs text-slate-200 rounded-lg outline-none [&>option]:bg-slate-900"
                >
                  {fuelTanks.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.fuelType}] {t.name} - Actual: {t.currentGallons.toLocaleString()} / {t.capacityGallons.toLocaleString()} Gal
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Volumen solicitado recibido (Galones)</label>
                <input 
                  type="number"
                  min="1"
                  step="0.01"
                  value={receiveGallons}
                  onChange={(e) => setReceiveGallons(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none font-bold font-mono"
                />
              </div>

              {(() => {
                const matched = fuelTanks.find(t => t.id === selectedTankForReceive);
                if (matched) {
                  const newLevel = matched.currentGallons + Number(receiveGallons || 0);
                  const exceeds = newLevel > matched.capacityGallons;
                  return (
                    <div className="p-2.5 bg-white/3 border border-white/5 rounded-lg text-slate-350 text-[11px] leading-relaxed space-y-1">
                      <p><strong>Proyección de Nivel:</strong></p>
                      <p>Nivel proyectado: <strong className={exceeds ? 'text-amber-300' : 'text-emerald-300'}>{newLevel.toLocaleString()} Gal</strong> / {matched.capacityGallons.toLocaleString()} Gal.</p>
                      {exceeds && (
                        <p className="text-[10px] text-amber-300 font-semibold">⚠️ Advertencia: Excede la capacidad total de la cisterna por {(newLevel - matched.capacityGallons).toLocaleString()} Gal.</p>
                      )}
                    </div>
                  );
                }
                return null;
              })()}

              <div className="flex justify-end gap-1.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsReceiveFormOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium py-1.5 px-3 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-450 text-white font-bold text-xs py-1.5 px-4 rounded-lg cursor-pointer transition-all"
                >
                  Confirmar Ingreso a Cisterna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
