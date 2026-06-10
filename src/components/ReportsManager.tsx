import React, { useState } from 'react';
import { Vehicle, MaintenanceService, FuelAssignment, FuelDeliveryLog, UsedPiece } from '../types';
import { 
  BarChart3, 
  Car, 
  Wrench, 
  Fuel, 
  TrendingUp, 
  Calendar, 
  User, 
  DollarSign, 
  SlidersHorizontal, 
  FileText, 
  BadgeAlert,
  Search,
  ChevronDown,
  Clock,
  Gauge,
  Boxes,
  Briefcase,
  Layers,
  Sparkles,
  Printer
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';
import { motion } from 'motion/react';

interface ReportsManagerProps {
  vehicles: Vehicle[];
  services: MaintenanceService[];
  fuelAssignments: FuelAssignment[];
}

export default function ReportsManager({
  vehicles,
  services,
  fuelAssignments
}: ReportsManagerProps) {
  // Navigation inside Reports tab
  const [activeReportTab, setActiveReportTab] = useState<'flota' | 'historial'>('flota');
  
  // Selected vehicle for the individual unit history timeline
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(vehicles[0]?.id || '');
  
  // Date filter
  const [dateRange, setDateRange] = useState<'all' | '30' | '90' | 'year'>('all');
  
  // Search filter for vehicles list in individual view
  const [vehicleSearch, setVehicleSearch] = useState('');

  // 1. Helper to check if a date fits the selected filter
  const isWithinDateRange = (dateStr: string) => {
    if (dateRange === 'all') return true;
    
    const eventDate = new Date(dateStr);
    const today = new Date();
    let limitDate = new Date();
    
    if (dateRange === '30') {
      limitDate.setDate(today.getDate() - 30);
    } else if (dateRange === '90') {
      limitDate.setDate(today.getDate() - 90);
    } else if (dateRange === 'year') {
      limitDate.setFullYear(today.getFullYear() - 1);
    }
    
    return eventDate >= limitDate;
  };

  // 2. operational calculations across the fleet (or filtered by date)
  const calculateInvestmentBreakdown = () => {
    let piecesTotalCost = 0;
    let laborTotalCost = 0;
    let fuelTotalCost = 0;

    // Filtered services
    const filteredServices = services.filter(s => isWithinDateRange(s.date) && s.status === 'Completado');
    
    filteredServices.forEach(s => {
      const servicePartsCost = s.usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);
      const serviceLaborCost = Math.max(0, s.totalCost - servicePartsCost);
      
      piecesTotalCost += servicePartsCost;
      laborTotalCost += serviceLaborCost;
    });

    // Filtered fuel logs
    fuelAssignments.forEach(fa => {
      fa.logs.forEach(log => {
        if (isWithinDateRange(log.date)) {
          fuelTotalCost += log.cost;
        }
      });
    });

    const totalInvestment = piecesTotalCost + laborTotalCost + fuelTotalCost;

    return {
      pieces: piecesTotalCost,
      labor: laborTotalCost,
      fuel: fuelTotalCost,
      total: totalInvestment
    };
  };

  const breakdown = calculateInvestmentBreakdown();

  // 3. Calculate per-vehicle investments to determine high-cost units
  const getVehiclesInvestmentList = () => {
    return vehicles.map(v => {
      let vehiclePieces = 0;
      let vehicleLabor = 0;
      let vehicleFuel = 0;
      let servicesCount = 0;
      let fuelLogsCount = 0;

      // Extract services for this vehicle
      const vehicleServices = services.filter(s => s.vehicleId === v.id && isWithinDateRange(s.date) && s.status === 'Completado');
      servicesCount = vehicleServices.length;

      vehicleServices.forEach(s => {
        const partsCost = s.usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);
        const laborCost = Math.max(0, s.totalCost - partsCost);
        
        vehiclePieces += partsCost;
        vehicleLabor += laborCost;
      });

      // Extract fuel logs for this vehicle
      const assignment = fuelAssignments.find(fa => fa.vehicleId === v.id);
      if (assignment) {
        const matchingLogs = assignment.logs.filter(log => isWithinDateRange(log.date));
        fuelLogsCount = matchingLogs.length;
        vehicleFuel += matchingLogs.reduce((sum, l) => sum + l.cost, 0);
      }

      const total = vehiclePieces + vehicleLabor + vehicleFuel;

      return {
        id: v.id,
        code: v.code,
        brand: v.brand,
        model: v.model,
        type: v.type,
        pieces: vehiclePieces,
        labor: vehicleLabor,
        fuel: vehicleFuel,
        total,
        servicesCount,
        fuelLogsCount
      };
    }).sort((a, b) => b.total - a.total); // Sort highest cost first
  };

  const vehiclesCostList = getVehiclesInvestmentList();

  // 4. Get active timeline events for the selected unit
  const getSelectedVehicleTimeline = () => {
    if (!selectedVehicleId) return [];

    const vehicle = vehicles.find(v => v.id === selectedVehicleId);
    if (!vehicle) return [];

    const timelineEvents: {
      id: string;
      date: string;
      title: string;
      type: 'mantenimiento' | 'combustible' | 'registro';
      tag: string;
      cost: number;
      secondaryCost?: number; // parts cost
      primaryCost?: number; // labor cost
      details: string;
      technicianOrDriver: string;
      extraInfo?: string;
      items?: UsedPiece[];
    }[] = [];

    // Add initial registration event
    timelineEvents.push({
      id: `reg-${vehicle.id}`,
      date: `${vehicle.year}-01-01`, // Rough scale matching year
      title: 'Inclusión en Flota Vehicular',
      type: 'registro',
      tag: 'Alta de Unidad',
      cost: 0,
      details: `Unidad registrada en el sistema con un kilometraje inicial declarado de ${vehicle.currentMileage.toLocaleString()} KM.`,
      technicianOrDriver: 'SGM Sistema'
    });

    // Add maintenance services
    const vehicleServices = services.filter(s => s.vehicleId === selectedVehicleId);
    vehicleServices.forEach(s => {
      const partsCost = s.usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);
      const laborCost = Math.max(0, s.totalCost - partsCost);
      
      timelineEvents.push({
        id: s.id,
        date: s.date,
        title: `Mantenimiento ${s.type}`,
        type: 'mantenimiento',
        tag: s.status,
        cost: s.totalCost,
        secondaryCost: partsCost,
        primaryCost: laborCost,
        details: s.description,
        technicianOrDriver: s.technician,
        items: s.usedPieces
      });
    });

    // Add fuel dispatch logs
    const assignment = fuelAssignments.find(fa => fa.vehicleId === selectedVehicleId);
    if (assignment) {
      assignment.logs.forEach(log => {
        timelineEvents.push({
          id: log.id,
          date: log.date,
          title: 'Abasto de Combustible',
          type: 'combustible',
          tag: log.fuelType || 'Combustible',
          cost: log.cost,
          details: `Despacho de combustible registrado en estación de servicio autorizada.`,
          technicianOrDriver: log.driverName,
          extraInfo: `${log.gallons} Galones sumistrados`
        });
      });
    }

    // Sort descending by date
    return timelineEvents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
  const activeTimeline = getSelectedVehicleTimeline();

  // Selected vehicle cost metrics
  const getSelectedVehicleCosts = () => {
    if (!selectedVehicleId) return { pieces: 0, labor: 0, fuel: 0, total: 0 };
    const stats = vehiclesCostList.find(v => v.id === selectedVehicleId);
    return stats ? stats : { pieces: 0, labor: 0, fuel: 0, total: 0 };
  };

  const vCosts = getSelectedVehicleCosts();

  // Print Report Handler
  const handlePrintReport = () => {
    window.print();
  };

  // Compute stats percentages for visual SVG representation
  const piecesPct = breakdown.total > 0 ? (breakdown.pieces / breakdown.total) * 100 : 0;
  const laborPct = breakdown.total > 0 ? (breakdown.labor / breakdown.total) * 100 : 0;
  const fuelPct = breakdown.total > 0 ? (breakdown.fuel / breakdown.total) * 100 : 0;

  // Filter vehicles selection sidebar
  const filteredVehiclesSelection = vehicles.filter(v => 
    v.brand.toLowerCase().includes(vehicleSearch.toLowerCase()) || 
    v.model.toLowerCase().includes(vehicleSearch.toLowerCase()) ||
    v.code.toLowerCase().includes(vehicleSearch.toLowerCase())
  );

  return (
    <div id="reports-investment-section" className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4 print:hidden">
        <div>
          <h1 className="text-xl font-heading font-bold text-white flex items-center gap-2">
            <BarChart3 className="text-indigo-400" size={24} />
            Análisis de Inversión e Historiales
          </h1>
          <p className="text-xs text-slate-400">
            Reportes contables de operación de la flota vehicular y consulta cronológica de eventos por unidad.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Selector */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-white/10 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 font-semibold">
            <SlidersHorizontal size={13} className="text-slate-400" />
            <span>Período:</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              className="bg-transparent text-white font-bold outline-none border-none cursor-pointer p-0 select-none [&>option]:bg-slate-950"
            >
              <option value="all">Todo el Historial</option>
              <option value="30">Últimos 30 días</option>
              <option value="90">Últimos 90 días</option>
              <option value="year">Último Año</option>
            </select>
          </div>

          {/* Action buttons */}
          <button
            onClick={handlePrintReport}
            className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Printer size={13} className="text-indigo-300" />
            Imprimir Reporte
          </button>
        </div>
      </div>

      {/* Sub tabs selectors */}
      <div className="flex gap-2 p-1.5 bg-slate-950/40 border border-white/5 rounded-xl w-max relative z-10 print:hidden">
        <button
          onClick={() => setActiveReportTab('flota')}
          className={`flex items-center gap-1.5 px-4.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeReportTab === 'flota' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <TrendingUp size={14} /> Distribución de Inversión General
        </button>
        <button
          onClick={() => {
            setActiveReportTab('historial');
            if (vehicles.length > 0 && !selectedVehicleId) {
              setSelectedVehicleId(vehicles[0].id);
            }
          }}
          className={`flex items-center gap-1.5 px-4.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeReportTab === 'historial' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock size={14} /> Historiales y Eventos por Unidad
        </button>
      </div>

      {/* RENDER VIEW: OVERALL FLEET FINANCIAL REPORT */}
      {activeReportTab === 'flota' && (
        <div className="space-y-6">
          
          {/* Quick core totals */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            <div className="bg-white/5 border border-white/10 rounded-xl p-4.5 backdrop-blur-md relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/2 rounded-full blur-xl group-hover:bg-indigo-500/6 transition-all duration-300"></div>
              <div className="flex justify-between items-center text-xs text-slate-400 font-medium">
                <span className="uppercase tracking-wider">Invocación Total Operativa</span>
                <DollarSign size={16} className="text-indigo-400" />
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-white leading-none">{formatCurrency(breakdown.total)}</h3>
                <p className="text-[10px] text-slate-400 mt-1">Capital total destinado a la operación de la flota</p>
              </div>
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-xl p-4.5 backdrop-blur-md relative overflow-hidden group">
              <div className="flex justify-between items-center text-xs text-slate-400 font-medium">
                <span className="uppercase tracking-wider text-emerald-300">Gasto en Repuestos</span>
                <Boxes size={16} className="text-emerald-400" />
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-emerald-300 leading-none">{formatCurrency(breakdown.pieces)}</h3>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Piezas & Accesorios</span>
                  <span className="font-mono text-emerald-300 font-bold">{piecesPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/15 rounded-xl p-4.5 backdrop-blur-md relative overflow-hidden group">
              <div className="flex justify-between items-center text-xs text-slate-400 font-medium">
                <span className="uppercase tracking-wider text-indigo-300">Mano de Obra (Taller)</span>
                <Briefcase size={16} className="text-indigo-400" />
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-indigo-300 leading-none">{formatCurrency(breakdown.labor)}</h3>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Servicios de reparación</span>
                  <span className="font-mono text-indigo-300 font-bold">{laborPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            <div className="bg-sky-500/5 border border-sky-500/15 rounded-xl p-4.5 backdrop-blur-md relative overflow-hidden group">
              <div className="flex justify-between items-center text-xs text-slate-400 font-medium">
                <span className="uppercase tracking-wider text-sky-300">Suministro de Combustible</span>
                <Fuel size={16} className="text-sky-400" />
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-sky-400 leading-none">{formatCurrency(breakdown.fuel)}</h3>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Porción combustible despachado</span>
                  <span className="font-mono text-sky-400 font-bold">{fuelPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>

          </div>

          {/* Graphical Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Visual SVG graph representational donut breakdown */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md flex flex-col justify-between">
              <div>
                <h4 className="text-sm font-bold text-white font-heading">Distribución Financiera SGM</h4>
                <p className="text-[11px] text-slate-400 mt-1">Representación matemática de la inversión en operación de equipos por unidad.</p>
              </div>

              {/* Graphic container */}
              <div className="my-6 flex justify-center items-center relative h-48">
                {breakdown.total > 0 ? (
                  <>
                    <svg width="180" height="180" viewBox="0 0 180 180" className="transform -rotate-90">
                      {/* 1. Pieces (Green) */}
                      <circle
                        cx="90"
                        cy="90"
                        r="70"
                        fill="transparent"
                        stroke="#10b981"
                        strokeWidth="15"
                        strokeDasharray={`${(piecesPct / 100) * 439.8} 439.8`}
                        strokeDashoffset="0"
                        className="transition-all duration-500"
                      />
                      {/* 2. Labor (Indigo) */}
                      <circle
                        cx="90"
                        cy="90"
                        r="70"
                        fill="transparent"
                        stroke="#6366f1"
                        strokeWidth="15"
                        strokeDashoffset={`-${(piecesPct / 100) * 439.8}`}
                        strokeDasharray={`${(laborPct / 100) * 439.8} 439.8`}
                        className="transition-all duration-500"
                      />
                      {/* 3. Fuel (Sky Blue) */}
                      <circle
                        cx="90"
                        cy="90"
                        r="70"
                        fill="transparent"
                        stroke="#0ea5e9"
                        strokeWidth="15"
                        strokeDashoffset={`-${((piecesPct + laborPct) / 100) * 439.8}`}
                        strokeDasharray={`${(fuelPct / 100) * 439.8} 439.8`}
                        className="transition-all duration-500"
                      />
                    </svg>
                    
                    {/* Inner centered metrics */}
                    <div className="absolute text-center">
                      <p className="text-[20px] font-black text-white leading-none">{breakdown.total > 1000 ? `${(breakdown.total / 1000).toFixed(1)}K` : formatCurrency(breakdown.total)}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-1">Inversión Total</p>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-500 text-xs italic text-center">
                    No hay asignaciones ni consumos completados para graficar en el período de tiempo seleccionado.
                  </div>
                )}
              </div>

              {/* Legend indicator */}
              <div className="space-y-2 border-t border-white/5 pt-4">
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-500"></span>
                    <span className="text-slate-300 font-medium">Repuestos / Piezas</span>
                  </div>
                  <span className="font-mono font-bold text-slate-200">{formatCurrency(breakdown.pieces)} ({piecesPct.toFixed(1)}%)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-indigo-500"></span>
                    <span className="text-slate-300 font-medium">Mano de Obra</span>
                  </div>
                  <span className="font-mono font-bold text-slate-200">{formatCurrency(breakdown.labor)} ({laborPct.toFixed(1)}%)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded bg-sky-500"></span>
                    <span className="text-slate-300 font-medium">Combustible Consumido</span>
                  </div>
                  <span className="font-mono font-bold text-slate-200">{formatCurrency(breakdown.fuel)} ({fuelPct.toFixed(1)}%)</span>
                </div>
              </div>

            </div>

            {/* List summarizing investments by individual vehicles (money-pits evaluation) */}
            <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-sm font-bold text-white font-heading">Unidades de Alto Costo / Money-Pits</h4>
                  <p className="text-[11px] text-slate-400 mt-1">Evaluación de gastos operativos totales por vehículo para identificar la rentabilidad operativa de los equipos.</p>
                </div>
                <span className="text-[10px] bg-indigo-500/10 text-indigo-300 font-mono font-black border border-indigo-500/20 px-2.5 py-0.5 rounded">
                  Ordenado por Mayor Costo
                </span>
              </div>

              {/* Table details */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 font-semibold bg-white/2">
                      <th className="p-2.5">Ficha / Vehículo</th>
                      <th className="p-2.5">Piezas / Repuestos</th>
                      <th className="p-2.5">Mano de Obra</th>
                      <th className="p-2.5">Combustible</th>
                      <th className="p-2.5 text-right">Inversión Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vehiclesCostList.map((vCost) => {
                      const sharePct = breakdown.total > 0 ? (vCost.total / breakdown.total) * 100 : 0;
                      
                      return (
                        <tr key={vCost.id} className="border-b border-white/5 hover:bg-white/3 transition-colors last:border-b-0">
                          <td className="p-2.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-black bg-white/10 text-indigo-300 px-1.5 py-0.5 rounded border border-white/10 uppercase">
                                {vCost.code}
                              </span>
                              <div>
                                <span className="font-bold text-white block leading-tight">{vCost.brand}</span>
                                <span className="text-[10px] text-slate-400 leading-none">{vCost.model} • {vCost.type}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5 font-mono text-emerald-300 font-bold">{vCost.pieces > 0 ? formatCurrency(vCost.pieces) : '—'}</td>
                          <td className="p-2.5 font-mono text-indigo-300 font-bold">{vCost.labor > 0 ? formatCurrency(vCost.labor) : '—'}</td>
                          <td className="p-2.5 font-mono text-sky-300 font-bold">{vCost.fuel > 0 ? formatCurrency(vCost.fuel) : '—'}</td>
                          <td className="p-2.5 text-right font-mono">
                            <span className="font-bold text-white block font-mono">{formatCurrency(vCost.total)}</span>
                            <span className="text-[9px] text-slate-450 font-bold block">{sharePct.toFixed(1)}% de la flota</span>
                          </td>
                        </tr>
                      );
                    })}

                    {vehiclesCostList.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center p-8 text-xs italic text-slate-500">
                          Registre vehículos y transacciones completadas para ver la distribución económica.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Economic Recommendation Alert */}
              <div className="mt-5 p-3.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 text-xs rounded-lg flex items-start gap-2.5 leading-relaxed">
                <BadgeAlert size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Auditoría Operativa SGM:</strong> Se sugiere especial atención a las unidades cuyo costo operacional supere el 25% de la inversión general en periodos ordinarios. Evalúe de manera preferente mantenimientos preventivos continuos para mitigar reparaciones correctivas de alto coste.
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* RENDER VIEW: CHRONOLOGICAL VEHICLE HISTORY & TIMELINE EVENT STREAM */}
      {activeReportTab === 'historial' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left panel: Vehicle selection scroll lists */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white font-heading">Selección de Unidad</h4>
            
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar unidad..."
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 p-2.5 pl-8 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 transition-colors"
                id="vehicle-search-report-input"
              />
              <Search className="absolute left-2.5 top-3 text-slate-450" size={13} />
            </div>

            {/* List Selection container */}
            <div className="bg-slate-900/40 border border-white/10 rounded-xl max-h-[460px] overflow-y-auto p-1.5 space-y-1 scrollbar-thin">
              {filteredVehiclesSelection.map((v) => {
                const isSelected = v.id === selectedVehicleId;
                const statsForV = vehiclesCostList.find(c => c.id === v.id);
                const itemsCount = (statsForV?.servicesCount || 0) + (statsForV?.fuelLogsCount || 0);

                return (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVehicleId(v.id)}
                    className={`w-full text-left p-3 rounded-lg flex justify-between items-center transition-all cursor-pointer border ${
                      isSelected 
                        ? 'bg-indigo-500 text-white border-indigo-400 shadow shadow-indigo-500/15' 
                        : 'bg-transparent text-slate-350 hover:bg-white/5 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`font-mono text-[10px] font-black px-1.5 py-0.5 rounded border uppercase shrink-0 ${
                        isSelected ? 'bg-white/20 text-white border-white/10' : 'bg-white/8 text-indigo-300 border-white/5'
                      }`}>
                        {v.code}
                      </span>
                      <div className="truncate max-w-[120px]">
                        <span className={`font-bold block text-xs ${isSelected ? 'text-white' : 'text-slate-200'}`}>{v.brand}</span>
                        <span className={`text-[10px] block truncate ${isSelected ? 'text-indigo-200' : 'text-slate-450'}`}>{v.model} • {v.type}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`font-mono font-bold text-xs ${isSelected ? 'text-white' : 'text-slate-250'}`}>
                        {statsForV ? formatCurrency(statsForV.total) : '0.00'}
                      </span>
                      <span className={`text-[9px] block ${isSelected ? 'text-indigo-150 font-medium' : 'text-slate-450'}`}>
                        {itemsCount} {itemsCount === 1 ? 'evento' : 'eventos'}
                      </span>
                    </div>
                  </button>
                );
              })}

              {filteredVehiclesSelection.length === 0 && (
                <div className="text-center py-10 text-xs text-slate-550 italic">
                  No se encontraron vehículos.
                </div>
              )}
            </div>
          </div>

          {/* Right panel: Timeline & Event streaming for selected vehicle */}
          <div className="lg:col-span-2 space-y-4">
            {selectedVehicle ? (
              <div className="space-y-5">
                
                {/* Visual statistics card for this vehicle */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-5 backdrop-blur-md relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/2 rounded-full blur-3xl group-hover:bg-indigo-500/6 transition-all duration-300"></div>
                  
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 pb-4 border-b border-white/5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black bg-white/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20 uppercase">
                          {selectedVehicle.code}
                        </span>
                        <h3 className="text-base font-bold text-white font-heading">{selectedVehicle.brand} {selectedVehicle.model}</h3>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-semibold uppercase tracking-wide">
                        Clonación estándar: {selectedVehicle.type} • Combustible: {selectedVehicle.fuelType || 'Gasolina Regular'} • Año: {selectedVehicle.year}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Recorrido actual</p>
                      <p className="text-base font-mono font-black text-indigo-300 mt-0.5">{selectedVehicle.currentMileage.toLocaleString()} KM</p>
                    </div>
                  </div>

                  {/* Operational breakdown cost for this unit */}
                  <div className="mt-4.5 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">Inversión Recibida</h4>
                      <p className="text-xs font-mono font-bold text-white">Inversión Acumulada: {formatCurrency(vCosts.total)}</p>
                    </div>

                    {/* Progress representation percentages */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                      
                      <div className="bg-white/3 border border-white/5 p-2 rounded-lg">
                        <div className="flex justify-between text-[11px] text-slate-400 font-medium mb-1.5">
                          <span>Piezas</span>
                          <span className="font-mono text-emerald-300">{formatCurrency(vCosts.pieces)}</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-slate-950/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div 
                            className="bg-emerald-500 h-full rounded-full transition-all"
                            style={{ width: `${vCosts.total > 0 ? (vCosts.pieces / vCosts.total) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="bg-white/3 border border-white/5 p-2 rounded-lg">
                        <div className="flex justify-between text-[11px] text-slate-400 font-medium mb-1.5">
                          <span>Mano de Obra</span>
                          <span className="font-mono text-indigo-300">{formatCurrency(vCosts.labor)}</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-slate-950/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div 
                            className="bg-indigo-500 h-full rounded-full transition-all"
                            style={{ width: `${vCosts.total > 0 ? (vCosts.labor / vCosts.total) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="bg-white/3 border border-white/5 p-2 rounded-lg">
                        <div className="flex justify-between text-[11px] text-slate-400 font-medium mb-1.5">
                          <span>Combustible</span>
                          <span className="font-mono text-sky-300">{formatCurrency(vCosts.fuel)}</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-slate-950/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div 
                            className="bg-sky-500 h-full rounded-full transition-all"
                            style={{ width: `${vCosts.total > 0 ? (vCosts.fuel / vCosts.total) * 100 : 0}%` }}
                          ></div>
                        </div>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Event timeline scroll list */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-slate-300 font-heading">Línea de Vida y Eventos ({activeTimeline.length})</h4>
                  
                  <div className="relative border-l-2 border-slate-800 ml-3 pl-6.5 space-y-6 max-h-[460px] overflow-y-auto pr-2 pb-6 scrollbar-thin">
                    
                    {activeTimeline.map((ev, index) => {
                      // Visual properties based on type
                      let indicatorBg = 'bg-slate-800 border-slate-700';
                      let iconColor = 'text-slate-400';
                      let labelBadgeColor = 'bg-slate-500/10 text-slate-300 border-slate-500/20';
                      
                      if (ev.type === 'mantenimiento') {
                        indicatorBg = 'bg-indigo-500/15 border-indigo-500/30';
                        iconColor = 'text-indigo-400';
                        labelBadgeColor = 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20';
                      } else if (ev.type === 'combustible') {
                        indicatorBg = 'bg-sky-500/15 border-sky-500/30';
                        iconColor = 'text-sky-400';
                        labelBadgeColor = 'bg-sky-500/10 text-sky-300 border-sky-500/20';
                      } else if (ev.type === 'registro') {
                        indicatorBg = 'bg-emerald-500/15 border-emerald-500/30';
                        iconColor = 'text-emerald-400';
                        labelBadgeColor = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
                      }

                      return (
                        <div key={ev.id + index} className="relative group">
                          {/* Left bullet marker node absolute */}
                          <div className={`absolute -left-[37px] top-1 w-6.5 h-6.5 rounded-full border flex items-center justify-center backdrop-blur-md ${indicatorBg} transition-all duration-300 group-hover:scale-110 shadow-lg shadow-black/30 z-10`}>
                            {ev.type === 'mantenimiento' && <Wrench size={11} className={iconColor} />}
                            {ev.type === 'combustible' && <Fuel size={11} className={iconColor} />}
                            {ev.type === 'registro' && <Car size={11} className={iconColor} />}
                          </div>

                          {/* Event body card block */}
                          <div className="bg-white/3 border border-white/5 hover:border-white/10 p-4 rounded-xl space-y-2 transition-all duration-300">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-white/5">
                              <div>
                                <span className="text-[10px] text-indigo-300 font-bold tracking-wider font-mono mr-2 bg-indigo-500/10 border border-indigo-500/10 px-1.5 py-0.2 rounded uppercase">
                                  {ev.type}
                                </span>
                                <h5 className="font-bold text-white text-xs inline-block leading-none">{ev.title}</h5>
                              </div>
                              <span className="text-[10px] font-mono font-bold text-slate-450 flex items-center gap-1">
                                <Calendar size={10} />
                                {formatDate(ev.date)}
                              </span>
                            </div>

                            {/* Details narration */}
                            <p className="text-xs text-slate-300 leading-relaxed font-normal">{ev.details}</p>

                            {/* Optional information display */}
                            {ev.extraInfo && (
                              <p className="text-xs font-semibold text-sky-300 font-mono bg-sky-500/5 p-1 px-2 rounded w-fit uppercase text-[10px] border border-sky-500/10">
                                {ev.extraInfo}
                              </p>
                            )}

                            {/* Embedded parts drawer if type is maintenance and has parts */}
                            {ev.items && ev.items.length > 0 && (
                              <div className="space-y-1.5 mt-2 bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
                                <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Repuestos Consumidos ({ev.items.length}):</span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
                                  {ev.items.map((item, i) => (
                                    <div key={item.pieceId + i} className="flex justify-between p-1 px-1.5 bg-white/2 rounded border border-white/3 font-sans leading-none">
                                      <span className="text-slate-300 truncate max-w-[130px]" title={item.name}>{item.name}</span>
                                      <span className="font-mono text-emerald-300 font-bold shrink-0">{item.quantity} x {formatCurrency(item.unitPrice)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Visual financials and actors */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-2 border-t border-white/5 text-[10.5px] text-slate-400">
                              <div className="flex items-center gap-1">
                                <User size={11} className="text-slate-500" />
                                <span>Responsable: <strong className="text-slate-300">{ev.technicianOrDriver}</strong></span>
                              </div>

                              {ev.cost > 0 && (
                                <div className="text-right flex items-center gap-1.5">
                                  {ev.secondaryCost !== undefined && ev.secondaryCost > 0 && (
                                    <span className="text-[9px] text-slate-450 font-mono font-bold uppercase">
                                      M.O: {formatCurrency(ev.primaryCost || 0)} | Rep: {formatCurrency(ev.secondaryCost)}
                                    </span>
                                  )}
                                  <span className="font-mono text-xs font-bold text-white bg-indigo-500/15 border border-indigo-500/20 px-2 py-0.5 rounded leading-none">
                                    Total: {formatCurrency(ev.cost)}
                                  </span>
                                </div>
                              )}
                            </div>

                          </div>
                        </div>
                      );
                    })}

                    {activeTimeline.length === 0 && (
                      <div className="text-center py-12 text-slate-500 text-xs italic">
                        No hay eventos registrados en la línea de vida de este vehículo.
                      </div>
                    )}

                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 p-12 text-center text-slate-400 rounded-xl max-w-sm mx-auto italic text-xs">
                Registre o seleccione una unidad de la flota para detallar su línea de vida completa.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
