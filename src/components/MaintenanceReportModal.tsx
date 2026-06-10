import React, { useState, useMemo } from 'react';
import { MaintenanceService, Vehicle } from '../types';
import { 
  Printer, 
  X, 
  Filter, 
  Calendar, 
  User, 
  DollarSign, 
  Wrench, 
  Settings, 
  FileText,
  AlertCircle,
  TrendingUp,
  Package
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';

interface MaintenanceReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  services: MaintenanceService[];
  vehicles: Vehicle[];
}

export default function MaintenanceReportModal({
  isOpen,
  onClose,
  services,
  vehicles
}: MaintenanceReportModalProps) {
  // Report customization parameters
  const [reportTitle, setReportTitle] = useState('Reporte Operativo de Mantenimiento');
  const [reportSubtitle, setReportSubtitle] = useState('Análisis de Costos, Órdenes de Servicio y Distribución de Insumos');
  const [reportNotes, setReportNotes] = useState('Este documento es un registro oficial generado automáticamente por el sistema de control de flota. Las reparaciones listadas corresponden al período fiscal operativo en curso.');
  const [supervisorName, setSupervisorName] = useState('Ing. Arturo Méndez');
  const [operationsManager, setOperationsManager] = useState('Lic. Francisco Solano');

  // Filter parameters inside report
  const [filterType, setFilterType] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterVehicleId, setFilterVehicleId] = useState<string>('todos');
  const [filterTechnician, setFilterTechnician] = useState<string>('todos');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Extract unique technicians lists
  const techniciansList = useMemo(() => {
    const techs = new Set<string>();
    services.forEach(s => {
      if (s.technician) techs.add(s.technician.trim());
    });
    return Array.from(techs);
  }, [services]);

  // Handle actual filtering
  const sortedAndFilteredServices = useMemo(() => {
    return services
      .filter(service => {
        const matchesType = filterType === 'todos' || service.type === filterType;
        const matchesStatus = filterStatus === 'todos' || service.status === filterStatus;
        const matchesVehicle = filterVehicleId === 'todos' || service.vehicleId === filterVehicleId;
        const matchesTech = filterTechnician === 'todos' || service.technician.trim() === filterTechnician;
        
        let matchesDate = true;
        if (startDate) {
          matchesDate = matchesDate && service.date >= startDate;
        }
        if (endDate) {
          matchesDate = matchesDate && service.date <= endDate;
        }

        return matchesType && matchesStatus && matchesVehicle && matchesTech && matchesDate;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [services, filterType, filterStatus, filterVehicleId, filterTechnician, startDate, endDate]);

  // Statistics and calculations
  const stats = useMemo(() => {
    let totalLabor = 0;
    let totalParts = 0;
    let partsCount = 0;
    
    sortedAndFilteredServices.forEach(s => {
      // Calculate parts cost
      const partsCost = s.usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);
      totalParts += partsCost;
      totalLabor += Math.max(0, s.totalCost - partsCost);
      partsCount += s.usedPieces.reduce((sum, p) => sum + p.quantity, 0);
    });

    const totalCost = totalLabor + totalParts;

    return {
      totalCost,
      totalLabor,
      totalParts,
      partsCount,
      count: sortedAndFilteredServices.length,
      completedCount: sortedAndFilteredServices.filter(s => s.status === 'Completado').length,
      inProcessCount: sortedAndFilteredServices.filter(s => s.status === 'En Proceso').length
    };
  }, [sortedAndFilteredServices]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md overflow-hidden">
      <div 
        id="modal-container"
        className="relative bg-slate-900 border border-white/10 w-full max-w-7xl h-[92vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Modal Top Bar (Interactive UI) */}
        <div className="no-print flex items-center justify-between p-4.5 border-b border-white/10 bg-slate-900/40">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-heading">Generador y Personalizador de Reportes</h2>
              <p className="text-[11px] text-slate-400">Configure los datos y el formato, visualice la vista previa y genere el archivo imprimible.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-all shadow-lg shadow-emerald-500/10 hover:scale-[1.02] active:scale-95"
            >
              <Printer size={15} /> Imprimir / Guardar PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Dynamic Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          
          {/* Left Panel: Parameters and Settings UI */}
          <div className="no-print w-full lg:w-[360px] border-r border-white/10 bg-slate-900/60 p-5 overflow-y-auto space-y-5 shrink-0">
            {/* Report Filters Subsection */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-white/5 text-slate-300">
                <Filter size={14} className="text-indigo-400" />
                <span className="text-xs font-bold font-heading uppercase tracking-wider">Filtros Operativos</span>
              </div>

              {/* Status */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Estado del Servicio</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 [&>option]:bg-slate-950"
                >
                  <option value="todos">Todos los Estados</option>
                  <option value="Programado">Programado</option>
                  <option value="En Proceso">En Proceso</option>
                  <option value="Completado">Completado</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
              </div>

              {/* Type */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Tipo de Mantenimiento</label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 [&>option]:bg-slate-950"
                >
                  <option value="todos">Todos los Tipos</option>
                  <option value="Preventivo">Mantenimiento Preventivo</option>
                  <option value="Correctivo">Reparación Correctiva</option>
                </select>
              </div>

              {/* Vehicle selection */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Unidad de Transporte</label>
                <select
                  value={filterVehicleId}
                  onChange={(e) => setFilterVehicleId(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 [&>option]:bg-slate-950"
                >
                  <option value="todos">Todos los Vehículos</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      [{v.code}] {v.brand} {v.model}
                    </option>
                  ))}
                </select>
              </div>

              {/* Technician */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Técnico Mecánico</label>
                <select
                  value={filterTechnician}
                  onChange={(e) => setFilterTechnician(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 [&>option]:bg-slate-950"
                >
                  <option value="todos">Todos los Técnicos</option>
                  {techniciansList.map(tech => (
                    <option key={tech} value={tech}>{tech}</option>
                  ))}
                </select>
              </div>

              {/* Date Ranges */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Fecha Inicio</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950/40 border border-white/10 p-1.5 text-xs text-slate-200 rounded-lg outline-none font-mono focus:border-indigo-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Fecha Término</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-950/40 border border-white/10 p-1.5 text-xs text-slate-200 rounded-lg outline-none font-mono focus:border-indigo-500/50"
                  />
                </div>
              </div>
            </div>

            {/* Document Content Settings Subsection */}
            <div className="space-y-3.5 pt-3.5 border-t border-white/5">
              <div className="flex items-center gap-1.5 pb-1.5 border-b border-white/5 text-slate-300">
                <Settings size={14} className="text-indigo-400" />
                <span className="text-xs font-bold font-heading uppercase tracking-wider">Identidad de Reporte</span>
              </div>

              {/* Title Input */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Título del Reporte</label>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50"
                />
              </div>

              {/* Subtitle */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Subtítulo</label>
                <textarea
                  rows={2}
                  value={reportSubtitle}
                  onChange={(e) => setReportSubtitle(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 text-sans"
                />
              </div>

              {/* Report Observation/Comments */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Observaciones / Nota al pie</label>
                <textarea
                  rows={3}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Escriba comentarios u observaciones operativas adicionales..."
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50 text-sans"
                />
              </div>

              {/* Signature Supervisors Names */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Firma 1: Supervisor Técnico</label>
                <input
                  type="text"
                  value={supervisorName}
                  onChange={(e) => setSupervisorName(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-450 mb-1">Firma 2: Gerente de Operaciones</label>
                <input
                  type="text"
                  value={operationsManager}
                  onChange={(e) => setOperationsManager(e.target.value)}
                  className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs rounded-lg text-slate-200 outline-none focus:border-indigo-500/50"
                />
              </div>
            </div>
          </div>

          {/* Right Panel: Live Document Preview Box (Mirroring real A4 PDF style) */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-950/45 flex justify-center border-l border-white/5 relative">
            
            {/* Direct notification instruction banner */}
            <div className="no-print absolute top-3 left-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-lg text-[10px] font-sans flex items-center gap-1.5 backdrop-blur-md">
              <AlertCircle size={13} className="animate-pulse" />
              <span>Esto es una vista previa interactiva. El archivo de impresión final usará colores nítidos tipo oficina.</span>
            </div>

            {/* This is the printable node targeting #printable-report. Real print layout strictly white & high-contrast grayscale */}
            <div 
              id="printable-report"
              className="bg-white text-slate-950 w-full max-w-[800px] min-h-[1050px] p-8 sm:p-11 rounded-xl shadow-2xl space-y-7 self-start relative font-sans text-left border border-slate-205"
            >
              
              {/* Report Header Logo & Corporate Identity */}
              <div className="flex justify-between items-start pb-5 border-b-2 border-slate-900">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-heading text-xl font-black text-slate-900 uppercase tracking-tight">
                    <span className="bg-slate-900 text-white rounded p-1 font-mono text-sm leading-none shrink-0">FC</span> 
                    Flota Control S.A.
                  </div>
                  <p className="text-[10px] font-bold text-slate-500 tracking-wider">DEPARTAMENTO DE CONTROL OPERATIVO & LOGÍSTICA</p>
                  <p className="text-[9px] text-slate-400">Av. República de Colombia #520 • Talleres Generales de Flota</p>
                </div>
                
                <div className="text-right space-y-1">
                  <span className="inline-block text-[8px] font-bold border border-slate-800 text-slate-800 px-2 py-0.5 rounded uppercase tracking-widest font-mono">
                    Documento de Taller
                  </span>
                  <p className="text-[10px] font-medium text-slate-600 mt-1">
                    F. Emisión: <strong className="text-slate-900 font-mono">{new Date().toISOString().split('T')[0]}</strong>
                  </p>
                  <p className="text-[9px] text-slate-500">
                    Operador: <span className="font-mono text-slate-800">info.Platafor@gmail.com</span>
                  </p>
                </div>
              </div>

              {/* Formal Document Titles block */}
              <div className="space-y-1.5">
                <h1 className="text-lg font-bold text-slate-900 font-heading leading-tight uppercase tracking-tight border-b border-slate-100 pb-1">
                  {reportTitle || 'Reporte de Mantenimiento'}
                </h1>
                <p className="text-xs font-semibold text-slate-600 leading-normal">
                  {reportSubtitle || 'Resumen operacional de reparaciones e insumos'}
                </p>
              </div>

              {/* Report Active Filter Parameters metadata badge row */}
              <div className="bg-slate-100/75 border border-slate-200/60 p-3 rounded-lg text-[10px] text-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-2 font-medium">
                <div>
                  <span className="text-slate-450 block uppercase text-[8px] font-bold">Unidad (Flota):</span>
                  <span className="font-bold text-slate-900">
                    {filterVehicleId === 'todos' ? 'Todos los vehículos' : vehicles.find(v => v.id === filterVehicleId)?.code || 'Vehículo'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-450 block uppercase text-[8px] font-bold">Estado órdenes:</span>
                  <span className="font-bold text-slate-900 capitalize">{filterStatus}</span>
                </div>
                <div>
                  <span className="text-slate-450 block uppercase text-[8px] font-bold">Tipo Servicio:</span>
                  <span className="font-bold text-slate-900 capitalize">{filterType === 'todos' ? 'Todos los tipos' : filterType}</span>
                </div>
                <div>
                  <span className="text-slate-450 block uppercase text-[8px] font-bold">Rango Fecha:</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {startDate || '∞'} al {endDate || 'Hoy'}
                  </span>
                </div>
              </div>

              {/* Statistics Quick KPI Grid Panel on Preview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-slate-200 p-3 rounded-lg text-left">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Total Órdenes</span>
                  <p className="text-xl font-bold font-heading text-slate-900 mt-0.5">{stats.count}</p>
                </div>
                <div className="border border-slate-200 p-3 rounded-lg text-left">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Completados</span>
                  <p className="text-xl font-bold font-heading text-emerald-700 mt-0.5">{stats.completedCount}</p>
                </div>
                <div className="border border-slate-200 p-3 rounded-lg text-left">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Repuestos Surtidos</span>
                  <p className="text-xl font-bold font-heading text-indigo-700 mt-0.5 font-mono">{stats.partsCount} ud</p>
                </div>
                <div className="border border-slate-205 p-3 rounded-lg text-left bg-slate-50">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block">Inversión Evaluada</span>
                  <p className="text-xl font-extrabold font-heading text-slate-900 mt-0.5 font-mono">{formatCurrency(stats.totalCost)}</p>
                </div>
              </div>

              {/* Breakdown statement list tables */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-heading font-black text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200">
                  Granularidad Detallada de Mantenimientos
                </p>

                {sortedAndFilteredServices.length === 0 ? (
                  <div className="text-center py-10 border border-slate-150 rounded-xl text-xs text-slate-500 italic bg-slate-50">
                    No existen órdenes de trabajo registradas que coincidan con los filtros seleccionados.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] text-left border-collapse">
                      <thead>
                        <tr className="border-b-2 border-slate-800 text-slate-700 font-bold bg-slate-50 text-[10px] uppercase">
                          <th className="py-2 px-2.5 w-[75px]">U. Ficha</th>
                          <th className="py-2 px-2">Fecha</th>
                          <th className="py-2 px-2">Tipo / Técnico</th>
                          <th className="py-2 px-2">Descripción del Servicio</th>
                          <th className="py-2 px-2">Insumos y Materiales</th>
                          <th className="py-2 px-2 text-right">Costo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedAndFilteredServices.map((service) => {
                          const veh = vehicles.find(v => v.id === service.vehicleId);
                          const partsCostVal = service.usedPieces.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
                          
                          return (
                            <tr key={service.id} className="border-b border-slate-200 hover:bg-slate-50/50 align-top">
                              {/* Vehicle Code */}
                              <td className="py-2.5 px-2.5 font-mono font-bold text-slate-900">
                                {veh?.code || 'S/N'}
                                <span className="block text-[8px] font-normal text-slate-400 capitalize">{veh?.brand}</span>
                              </td>
                              
                              {/* Date */}
                              <td className="py-2.5 px-2 font-mono whitespace-nowrap text-slate-700">
                                {service.date}
                              </td>

                              {/* Type status and technician */}
                              <td className="py-2.5 px-2">
                                <span className={`text-[9px] font-bold uppercase block ${service.type === 'Preventivo' ? 'text-indigo-700' : 'text-amber-700'}`}>
                                  {service.type}
                                </span>
                                <span className="text-[9px] text-slate-500 block truncate max-w-[100px]">{service.technician}</span>
                                <span className="inline-block text-[8px] font-medium px-1 bg-slate-100 rounded text-slate-650 mt-0.5">
                                  {service.status}
                                </span>
                              </td>

                              {/* Description */}
                              <td className="py-2.5 px-2 text-slate-800 text-[10.5px] max-w-[180px] leading-tight">
                                {service.description}
                              </td>

                              {/* Spared parts list details */}
                              <td className="py-2.5 px-2 text-[10px] max-w-[160px]">
                                {service.usedPieces.length > 0 ? (
                                  <ul className="list-disc pl-3 text-slate-650 space-y-0.5">
                                    {service.usedPieces.map((p, idx) => (
                                      <li key={idx} className="leading-tight">
                                        {p.name} ({p.quantity} x {formatCurrency(p.unitPrice)})
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-slate-400 italic text-[9px]">S/ Repuestos</span>
                                )}
                              </td>

                              {/* Cost sum of specific cell order */}
                              <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">
                                {formatCurrency(service.totalCost)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Financial Recap Table statement */}
              {sortedAndFilteredServices.length > 0 && (
                <div className="border border-slate-800 p-4 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/80">
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Distribución de Costos Totales Evaluados</span>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] mt-1 text-slate-700 font-medium">
                      <span>Mano de Obra Estimada: <strong className="text-slate-900 font-mono">{formatCurrency(stats.totalLabor)}</strong></span>
                      <span className="text-slate-300">•</span>
                      <span>Repuestos Despachados: <strong className="text-slate-900 font-mono">{formatCurrency(stats.totalParts)}</strong></span>
                    </div>
                  </div>
                  
                  <div className="text-right border-t sm:border-t-0 sm:border-l border-slate-200 pt-2 sm:pt-0 sm:pl-4 self-stretch flex justify-between sm:flex-col items-center sm:items-end shrink-0">
                    <span className="text-[9px] text-slate-500 font-bold uppercase">Monto Total Liquidado</span>
                    <span className="text-base font-extrabold text-slate-900 font-mono tracking-tight mt-0.5">
                      {formatCurrency(stats.totalCost)}
                    </span>
                  </div>
                </div>
              )}

              {/* Printed custom user comments directly formatted with page-break margin */}
              {reportNotes.trim() && (
                <div className="pt-4 border-t border-slate-100 text-left">
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">Observaciones del Documento</span>
                  <p className="text-[10px] text-slate-600 italic leading-relaxed mt-1 font-sans">
                    "{reportNotes}"
                  </p>
                </div>
              )}

              {/* Signatures Panel block */}
              <div className="pt-12 grid grid-cols-2 gap-8 text-center text-[10px]">
                {/* Signature Supervisor */}
                <div className="space-y-1.5">
                  <div className="w-full border-t border-slate-400 max-w-[180px] mx-auto"></div>
                  <p className="font-bold text-slate-900 uppercase tracking-wide">{supervisorName}</p>
                  <p className="text-[8px] text-slate-550 uppercase">INGENIO DE MANTENIMIENTO TÉCNICO</p>
                  <p className="text-[8px] text-slate-400 italic font-mono mt-0.5">Supervisor Autorizador</p>
                </div>

                {/* Signature Operational Manager */}
                <div className="space-y-1.5">
                  <div className="w-full border-t border-slate-400 max-w-[180px] mx-auto"></div>
                  <p className="font-bold text-slate-900 uppercase tracking-wide">{operationsManager}</p>
                  <p className="text-[8px] text-slate-550 uppercase">GERENTE OPERATIVO DE FLOTA</p>
                  <p className="text-[8px] text-slate-400 italic font-mono mt-0.5">Visto Bueno de Operación</p>
                </div>
              </div>

              {/* Footer System Stamp Statement */}
              <div className="pt-6 border-t border-slate-150 text-center text-[8.5px] text-slate-400 whitespace-nowrap overflow-hidden text-ellipsis flex justify-between items-center bg-transparent">
                <span>Generado mediante <strong>Flota Control Suite v4</strong></span>
                <span>Registro Oficial • ID de Operación: FC-REP-{Math.floor(100000 + Math.random() * 900000)}</span>
                <span>Pág 1 de 1</span>
              </div>

            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
