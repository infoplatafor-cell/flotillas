import React, { useState } from 'react';
import { Vehicle, InventoryItem, MaintenanceService, MaintenanceType, MaintenanceStatus, UsedPiece, Supplier, PurchaseOrder, PurchaseOrderItem, FuelAssignment } from '../types';
import { 
  Wrench, 
  Plus, 
  CheckCircle, 
  Calendar, 
  User, 
  DollarSign, 
  PackageCheck, 
  PlusCircle, 
  Trash, 
  Eye, 
  Play,
  AlertCircle,
  Printer,
  ShoppingCart,
  Check,
  Sparkles,
  Gauge,
  Clock,
  Info
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';
import MaintenanceReportModal from './MaintenanceReportModal';
import { calculateNextMaintenance, MaintenancePrediction } from '../utils/maintenanceCalculator';

interface MaintenanceManagerProps {
  services: MaintenanceService[];
  vehicles: Vehicle[];
  inventory: InventoryItem[];
  fuelAssignments: FuelAssignment[];
  onAddService: (service: Omit<MaintenanceService, 'id'>) => void;
  onUpdateServiceStatus: (id: string, status: MaintenanceStatus) => void;
  onAddPartsToService: (id: string, usedPieces: UsedPiece[], costBonus: number) => void;
  onDeleteService: (id: string) => void;
  suppliers: Supplier[];
  onAddPurchaseOrder: (newPO: Omit<PurchaseOrder, 'id' | 'orderNumber'>) => PurchaseOrder;
  isReadOnly?: boolean;
}

export default function MaintenanceManager({
  services,
  vehicles,
  inventory,
  fuelAssignments,
  onAddService,
  onUpdateServiceStatus,
  onAddPartsToService,
  onDeleteService,
  suppliers,
  onAddPurchaseOrder,
  isReadOnly = false
}: MaintenanceManagerProps) {
  // Navigation tabs of Maintenance manager
  const [activeSubTab, setActiveSubTab] = useState<'ordenes' | 'pronosticos'>('ordenes');

  // Filter states
  const [selectedStatus, setSelectedStatus] = useState<string>('todos');
  const [selectedType, setSelectedType] = useState<string>('todos');

  // Report modal state
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [type, setType] = useState<MaintenanceType>('Preventivo');
  const [status, setStatus] = useState<MaintenanceStatus>('Programado');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [technician, setTechnician] = useState('');
  const [baseServiceCost, setBaseServiceCost] = useState(40); // Base labor cost
  const [errorText, setErrorText] = useState('');

  // Parts allocation modal states
  const [allocatingServiceId, setAllocatingServiceId] = useState<string | null>(null);
  const [tempUsedPieces, setTempUsedPieces] = useState<UsedPiece[]>([]);
  const [selectedPieceId, setSelectedPieceId] = useState('');
  const [pieceQty, setPieceQty] = useState(1);
  const [laborSurplusCost, setLaborSurplusCost] = useState(0);
  const [partsAlert, setPartsAlert] = useState('');

  // Emergency PO States
  const [showPOForm, setShowPOForm] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poQuantity, setPoQuantity] = useState(1);
  const [suggestedItems, setSuggestedItems] = useState<{ id: string; name: string; code: string; stock: number; minStock: number; unitPrice: number; selected: boolean }[]>([]);
  const [poSuccessMessage, setPoSuccessMessage] = useState('');

  // Submit main scheduled order
  const handleCreateServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');

    if (!selectedVehicleId) {
      setErrorText('Por favor seleccione un vehículo de la flotilla.');
      return;
    }

    if (!description.trim() || !technician.trim()) {
      setErrorText('La descripción y el técnico responsable son obligatorios.');
      return;
    }

    onAddService({
      vehicleId: selectedVehicleId,
      type,
      status,
      date,
      description: description.trim(),
      usedPieces: [],
      totalCost: baseServiceCost, // Starts with labor fee
      technician: technician.trim()
    });

    // Reset fields
    setIsFormOpen(false);
    setSelectedVehicleId('');
    setDescription('');
    setTechnician('');
    setBaseServiceCost(40);
  };

  // Parts allocation actions
  const handleOpenAllocating = (service: MaintenanceService) => {
    setAllocatingServiceId(service.id);
    setTempUsedPieces([...service.usedPieces]);
    
    if (inventory.length > 0) {
      setSelectedPieceId(inventory[0].id);
    } else {
      setSelectedPieceId('');
    }
    setPieceQty(1);
    setLaborSurplusCost(0);
    setPartsAlert('');
    setShowPOForm(false);
  };

  const handleInitiatePO = (backorderItem: InventoryItem) => {
    const defaultSupplierId = backorderItem.supplierId || suppliers[0]?.id || '';
    setPoSupplierId(defaultSupplierId);
    setPoQuantity(pieceQty > backorderItem.stock ? pieceQty - backorderItem.stock : 1);
    
    const lowStockItems = inventory
      .filter(i => i.id !== backorderItem.id && i.stock <= i.minStock)
      .map(i => ({
        id: i.id,
        name: i.name,
        code: i.code,
        stock: i.stock,
        minStock: i.minStock,
        unitPrice: i.unitPrice,
        selected: true
      }));
    
    setSuggestedItems(lowStockItems);
    setShowPOForm(true);
    setPoSuccessMessage('');
  };

  const handleCreateEmergencyPO = () => {
    const backorderItem = inventory.find(i => i.id === selectedPieceId);
    if (!backorderItem) return;

    if (!poSupplierId) {
      setPartsAlert('Por favor, selecciona un suplidor para la orden de compra.');
      return;
    }

    const itemsList: PurchaseOrderItem[] = [
      {
        itemId: backorderItem.id,
        name: backorderItem.name,
        quantityOrdered: Number(poQuantity),
        quantityReceived: 0,
        unitPrice: backorderItem.unitPrice
      }
    ];

    suggestedItems.filter(s => s.selected).forEach(s => {
      itemsList.push({
        itemId: s.id,
        name: s.name,
        quantityOrdered: Math.max(10, (s.minStock * 2) - s.stock),
        quantityReceived: 0,
        unitPrice: s.unitPrice
      });
    });

    const totalAmount = itemsList.reduce((sum, item) => sum + (item.quantityOrdered * item.unitPrice), 0);

    onAddPurchaseOrder({
      supplierId: poSupplierId,
      date: new Date().toISOString().split('T')[0],
      items: itemsList,
      totalAmount,
      status: 'Pendiente'
    });

    setPoSuccessMessage(`¡Orden de compra generada de forma exitosa! Se solicitaron ${itemsList.length} materiales.`);
    setShowPOForm(false);
    
    setTimeout(() => {
      setPoSuccessMessage('');
    }, 5000);
  };

  const handleAddTempPiece = () => {
    setPartsAlert('');
    if (!selectedPieceId) {
      setPartsAlert('Selecciona un repuesto válido.');
      return;
    }

    const inventoryItem = inventory.find(i => i.id === selectedPieceId);
    if (!inventoryItem) return;

    if (pieceQty > inventoryItem.stock) {
      setPartsAlert(`No hay suficiente existencia en el almacén. Stock máximo actual: ${inventoryItem.stock}`);
      return;
    }

    // Check if parts are already in the service allocation lists
    const existingIndex = tempUsedPieces.findIndex(p => p.pieceId === selectedPieceId);
    if (existingIndex > -1) {
      const updated = [...tempUsedPieces];
      const newQty = updated[existingIndex].quantity + pieceQty;
      
      if (newQty > inventoryItem.stock) {
        setPartsAlert(`La cantidad total (${newQty}) excede el inventario del almacén (${inventoryItem.stock}).`);
        return;
      }
      
      updated[existingIndex].quantity = newQty;
      setTempUsedPieces(updated);
    } else {
      setTempUsedPieces([
        ...tempUsedPieces,
        {
          pieceId: selectedPieceId,
          name: inventoryItem.name,
          quantity: pieceQty,
          unitPrice: inventoryItem.unitPrice
        }
      ]);
    }

    setPieceQty(1);
  };

  const handleRemoveTempPiece = (index: number) => {
    const updated = tempUsedPieces.filter((_, i) => i !== index);
    setTempUsedPieces(updated);
  };

  const handleSaveAllocatedParts = () => {
    if (allocatingServiceId) {
      onAddPartsToService(allocatingServiceId, tempUsedPieces, laborSurplusCost);
      setAllocatingServiceId(null);
    }
  };

  const filteredServices = services.filter(s => {
    const matchesStatus = selectedStatus === 'todos' || s.status === selectedStatus;
    const matchesType = selectedType === 'todos' || s.type === selectedType;
    return matchesStatus && matchesType;
  });

  // Calculate dynamic maintenance forecasts for all registered units
  const allPredictionForecasts = vehicles
    .map(v => calculateNextMaintenance(v, services, fuelAssignments))
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  const vehiclesWithCriticalAlertsCount = allPredictionForecasts.filter(
    (f) => f.status === 'Crítico' || f.daysRemaining <= 0
  ).length;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-white">Mantenimiento y Reparaciones</h1>
          <p className="text-xs text-slate-400">Planifique servicios preventivos y supervise reparaciones correctivas de la flotilla.</p>
        </div>
        
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-bold px-3.5 py-2 rounded-lg cursor-pointer transition-all shadow-md hover:scale-[1.01] active:opacity-90"
          >
            <Printer size={15} /> Generar Reporte PDF
          </button>

          {!isReadOnly && (
            <button
              onClick={() => {
                if (vehicles.length === 0) {
                  alert('Debe Registrar al menos un vehículo en la sección "Vehículos" antes de programar un mantenimiento.');
                  return;
                }
                setSelectedVehicleId(vehicles[0].id);
                setIsFormOpen(true);
              }}
              className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10 font-sans"
            >
              <Plus size={16} /> Programar Órden de Trabajo
            </button>
          )}
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex border-b border-white/10 gap-6 mt-2 pt-1">
        <button
          onClick={() => setActiveSubTab('ordenes')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all cursor-pointer ${
            activeSubTab === 'ordenes'
              ? 'text-white border-b-2 border-indigo-500 font-extrabold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Órdenes de Trabajo Activas ({filteredServices.length})
        </button>
        <button
          onClick={() => setActiveSubTab('pronosticos')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'pronosticos'
              ? 'text-white border-b-2 border-indigo-500 font-extrabold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Pronóstico y Alertas ({allPredictionForecasts.length})
          {vehiclesWithCriticalAlertsCount > 0 && (
            <span className="bg-rose-500 text-white text-[9.5px] font-extrabold px-1.5 py-0.2 rounded-full animate-pulse shadow-sm">
              {vehiclesWithCriticalAlertsCount} Alertas
            </span>
          )}
        </button>
      </div>

      {/* Filter Options */}
      {activeSubTab === 'ordenes' && (
        <div className="bg-white/5 border border-white/10 backdrop-blur-md p-4 rounded-xl flex flex-wrap gap-4 items-center shadow-lg">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mr-1">Filtros:</span>
        
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="bg-white/5 border border-white/10 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:border-indigo-500/50 outline-none hover:bg-white/10 [&>option]:bg-slate-900 [&>option]:text-slate-100 font-medium"
        >
          <option value="todos">Todos los Estados</option>
          <option value="Programado">Programado</option>
          <option value="En Proceso">En Proceso</option>
          <option value="Completado">Completado</option>
          <option value="Cancelado">Cancelado</option>
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="bg-white/5 border border-white/10 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:border-indigo-500/50 outline-none hover:bg-white/10 [&>option]:bg-slate-900 [&>option]:text-slate-100 font-medium"
        >
          <option value="todos">Todos los Tipos</option>
          <option value="Preventivo">Servicio Preventivo</option>
          <option value="Correctivo">Reparación Correctiva</option>
        </select>
      </div>
      )}

      {/* Program Service Form Container */}
      {isFormOpen && (
        <div className="bg-white/10 border border-white/10 backdrop-blur-xl p-6 rounded-xl shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white font-heading">Nueva Programación de Servicio Mecánico</h3>
            <button 
              onClick={() => setIsFormOpen(false)} 
              className="text-slate-400 hover:text-slate-250 text-xs font-bold cursor-pointer"
            >
              Cerrar
            </button>
          </div>

          {errorText && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs flex gap-2 items-start">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{errorText}</span>
            </div>
          )}

          <form onSubmit={handleCreateServiceSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Vehicle selection */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Seleccionar Vehículo (Ficha)</label>
              <select
                value={selectedVehicleId}
                onChange={(e) => setSelectedVehicleId(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none font-medium [&>option]:bg-slate-900"
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    [{v.code}] {v.brand} {v.model} ({v.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Service Type */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Servicio</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MaintenanceType)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                <option value="Preventivo">Mantenimiento Preventivo</option>
                <option value="Correctivo">Reparación Correctiva</option>
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Fecha Programada</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
              />
            </div>

            {/* Technician */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Técnico / Ingeniero a cargo</label>
              <input
                type="text"
                placeholder="Ej: Ing. Carlos Almonte"
                value={technician}
                onChange={(e) => setTechnician(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Base Labor Cost */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Costo Estimado de Mano de Obra</label>
              <input
                type="number"
                min="0"
                value={baseServiceCost}
                onChange={(e) => setBaseServiceCost(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
              />
            </div>

            {/* Status status selection during entry */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Estado de Orden</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MaintenanceStatus)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                <option value="Programado">Programado</option>
                <option value="En Proceso">En Taller (En Proceso)</option>
              </select>
            </div>

            {/* Description */}
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-300 mb-1">Especificación Técnica o Reporte de Falla</label>
              <textarea
                rows={2}
                placeholder="Describa el servicio, niveles a revisar o el desperfecto del vehículo detalladamente..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-150 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="md:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer transition-colors"
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-500/10 transition-colors"
              >
                Registrar Servicio
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Allocation of supplies modal overlay card */}
      {allocatingServiceId && (
        <div className="bg-white/10 border border-white/15 backdrop-blur-xl p-6 rounded-xl shadow-2xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/10">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-heading">
                <PackageCheck className="text-indigo-400" size={16} />
                Suministro de Repuestos y Materiales de Almacén
              </h3>
              <p className="text-[11px] text-indigo-300 font-bold mt-0.5">
                Órden #: {allocatingServiceId}
              </p>
            </div>
            <button 
              onClick={() => setAllocatingServiceId(null)} 
              className="text-slate-400 hover:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
            >
              Cancelar
            </button>
          </div>

          {poSuccessMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-lg text-xs leading-normal flex items-center gap-2 font-semibold">
              <Check size={15} className="text-emerald-400 shrink-0" />
              <span>{poSuccessMessage}</span>
            </div>
          )}

          {partsAlert && (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs font-medium">
              {partsAlert}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Suministro form left */}
            <div className="space-y-4 bg-white/5 p-4 rounded-xl border border-white/10">
              <p className="text-xs font-bold text-slate-350">Seleccionar Insumo del Stock</p>
              
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Repuesto Disponible</label>
                <select
                  value={selectedPieceId}
                  onChange={(e) => {
                    setSelectedPieceId(e.target.value);
                    setPartsAlert('');
                    setShowPOForm(false);
                  }}
                  className="w-full bg-slate-900/50 border border-white/10 p-2 rounded text-xs select text-slate-200 outline-none [&>option]:bg-slate-900 [&>option]:text-slate-100"
                >
                  <option value="">Seleccione repuesto...</option>
                  {inventory.map(i => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.code}) — Stock: {i.stock} unids {i.stock === 0 ? '⚠️ [AGOTADO]' : ''} [Costo: {formatCurrency(i.unitPrice)}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">Cantidad Requerida</label>
                  <input
                    type="number"
                    min="1"
                    value={pieceQty}
                    onChange={(e) => {
                      setPieceQty(Number(e.target.value));
                      setPartsAlert('');
                    }}
                    className="w-full bg-slate-900/50 border border-white/10 p-1.5 rounded text-xs text-slate-200 font-bold"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleAddTempPiece}
                    disabled={!selectedPieceId}
                    className="w-full flex items-center justify-center gap-1 bg-indigo-500 hover:bg-indigo-400 disabled:bg-white/5 disabled:text-slate-500 text-white font-bold py-2 rounded text-xs transition-colors cursor-pointer shadow-md shadow-indigo-500/15"
                  >
                    <PlusCircle size={14} /> Despachar
                  </button>
                </div>
              </div>

              {/* Emergency Purchase Order suggestion module */}
              {(() => {
                const activePiece = inventory.find(i => i.id === selectedPieceId);
                const hasNoStock = activePiece && (activePiece.stock === 0 || pieceQty > activePiece.stock);
                if (!hasNoStock) return null;

                return (
                  <div className="mt-3 bg-amber-500/15 border border-amber-500/30 p-3 rounded-lg flex flex-col gap-2">
                    <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                      <span>⚠️ Existencia insuficiente ({activePiece.stock} de {pieceQty} unids en stock)</span>
                    </p>
                    <p className="text-[10.5px] text-slate-300 leading-normal font-sans">
                      Este material no tiene disponibilidad o no cubre la cantidad solicitada. Pulse para canalizar una Orden de Compra de repuestos.
                    </p>
                    {!showPOForm ? (
                      <button
                        type="button"
                        onClick={() => handleInitiatePO(activePiece)}
                        className="flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded text-[10px] transition-all cursor-pointer shadow-md font-sans"
                      >
                        <ShoppingCart size={11} /> Generar Orden de Compra de Emergencia
                      </button>
                    ) : (
                      <div className="mt-2 bg-slate-900/80 p-3.5 rounded-lg border border-indigo-500/30 space-y-3">
                        <p className="text-[11px] font-extrabold text-white flex items-center gap-1.5 font-heading">
                          <ShoppingCart size={13} className="text-indigo-400" /> Nuevo Abastecimiento de Emergencia
                        </p>
                        
                        <div className="space-y-1">
                          <label className="block text-[10px] font-semibold text-slate-400">Proveedor</label>
                          <select
                            value={poSupplierId}
                            onChange={(e) => setPoSupplierId(e.target.value)}
                            className="w-full bg-slate-950 border border-white/15 p-1.5 rounded text-xs text-slate-200 outline-none"
                          >
                            <option value="">-- Seleccionar Suplidor --</option>
                            {suppliers.map(s => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.type})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-semibold text-slate-400">Cantidad a Solicitar</label>
                          <input
                            type="number"
                            min="1"
                            value={poQuantity}
                            onChange={(e) => setPoQuantity(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-white/15 p-1.5 rounded text-xs text-slate-100 font-bold font-mono"
                          />
                          <p className="text-[9.5px] text-slate-400 mt-0.5">
                            Costo Unitario: {formatCurrency(activePiece.unitPrice)} • Total item: <strong className="text-white">{formatCurrency((poQuantity || 0) * activePiece.unitPrice)}</strong>
                          </p>
                        </div>

                        {/* Suggested parts below min stock levels */}
                        {suggestedItems.length > 0 && (
                          <div className="space-y-1 border-t border-white/10 pt-2.5">
                            <label className="block text-[10px] font-bold text-indigo-300 flex items-center justify-between">
                              <span>Incluir repuestos con stock crítico:</span>
                              <span className="text-[9px] font-normal text-slate-400">(Añadir a la orden)</span>
                            </label>
                            <div className="max-h-[110px] overflow-y-auto space-y-1.5 pr-1 text-[10px]">
                              {suggestedItems.map((s, idx) => (
                                <label key={s.id} className="flex items-center justify-between gap-1.5 p-1.5 bg-slate-950/40 rounded border border-white/5 cursor-pointer text-slate-300 hover:text-white hover:bg-slate-950 transition-all select-none">
                                  <span className="flex items-center gap-1.5">
                                    <input
                                      type="checkbox"
                                      checked={s.selected}
                                      onChange={(e) => {
                                        const updated = [...suggestedItems];
                                        updated[idx].selected = e.target.checked;
                                        setSuggestedItems(updated);
                                      }}
                                      className="rounded bg-slate-950 border-white/10 text-indigo-500 focus:ring-indigo-500 h-3.5 w-3.5"
                                    />
                                    <span className="truncate font-sans">{s.name}</span>
                                  </span>
                                  <span className="text-[9px] text-rose-300 font-mono font-bold shrink-0 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                                    Stock {s.stock} / {s.minStock} (Mín)
                                  </span>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => setShowPOForm(false)}
                            className="text-slate-400 hover:text-slate-200 text-[10px] font-bold px-1.5 py-1 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={handleCreateEmergencyPO}
                            className="bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-bold px-3 py-1 rounded cursor-pointer shadow-md"
                          >
                            Crear Órden de Compra
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="pt-2 border-t border-white/10 animate-fade-in text-xs">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Configuración de Mano de Obra Adicional:</label>
                <input
                  type="number"
                  min="0"
                  value={laborSurplusCost}
                  onChange={(e) => setLaborSurplusCost(Number(e.target.value))}
                  placeholder="Configurar incremento de mano de obra si aplica"
                  className="w-full bg-slate-900/50 border border-white/10 p-1.5 rounded text-xs text-slate-100 font-mono"
                />
              </div>
            </div>

            {/* List summarizing what parts will be spent */}
            <div className="space-y-4">
              <p className="text-xs font-bold text-slate-350">Materiales Suministrados Provisionalmente:</p>
              
              {tempUsedPieces.length === 0 ? (
                <div className="text-center py-10 bg-white/5 rounded-xl text-xs text-slate-400 border border-dashed border-white/10">
                  Ningún repuesto ha sido asignado a este servicio aún.
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto bg-slate-950/20 p-2.5 rounded-xl border border-white/5">
                  {tempUsedPieces.map((piece, i) => (
                    <div key={piece.pieceId + i} className="bg-white/5 p-2.5 rounded-lg border border-white/10 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white">{piece.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {piece.quantity} unidad(es) • {formatCurrency(piece.unitPrice)} c/u
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-white">
                          {formatCurrency(piece.quantity * piece.unitPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTempPiece(i)}
                          className="text-rose-450 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {/* Totals summation display preview */}
                  <div className="p-2 flex justify-between text-xs font-bold text-slate-250 border-t border-white/10">
                    <span>Total Insumos:</span>
                    <span className="font-mono text-white">
                      {formatCurrency(
                        tempUsedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0)
                      )}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAllocatingServiceId(null)}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 text-xs font-bold py-2 px-4 rounded-lg cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveAllocatedParts}
                  className="bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold py-2 px-4 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
                >
                  Confirmar Asignación
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Services List Grid */}
      {activeSubTab === 'ordenes' && (
        filteredServices.length === 0 ? (
        <div className="bg-white/5 p-12 text-center text-slate-400 border border-white/10 rounded-xl backdrop-blur-md animate-pulse">
          <Wrench size={42} className="mx-auto text-slate-500 mb-2" />
          <p className="text-sm font-semibold text-white">No se encontraron órdenes de trabajo</p>
          <p className="text-xs">Usa "Programar Órden" para registrar un servicio técnico.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredServices.map(service => {
            const vehicle = vehicles.find(v => v.id === service.vehicleId);
            
            // Status visual elements configuration
            let statusColor = 'bg-blue-500/10 text-blue-300 border-blue-500/20';
            if (service.status === 'En Proceso') statusColor = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
            if (service.status === 'Completado') statusColor = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
            if (service.status === 'Cancelado') statusColor = 'bg-slate-500/10 text-slate-400 border-slate-500/20';

            return (
              <div key={service.id} className="bg-white/5 border border-white/10 backdrop-blur-md rounded-xl p-5 hover:bg-white/10 hover:border-white/15 transition-all duration-300 hover:shadow-lg hover:scale-[1.01] flex flex-col justify-between space-y-4">
                
                {/* Upper section */}
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold bg-white/10 text-indigo-300 px-2.5 py-1 rounded border border-indigo-500/30 uppercase">
                          {vehicle?.code || 'S/N'}
                        </span>
                        <span className="text-[11px] font-bold text-slate-400 uppercase">
                          Mantenimiento {service.type}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-200">
                        {vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.year})` : 'Vehículo no encontrado'}
                      </p>
                    </div>

                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border uppercase ${statusColor}`}>
                      {service.status}
                    </span>
                  </div>

                  {/* technical instructions description text */}
                  <p className="text-xs text-slate-300 bg-slate-950/25 p-2.5 rounded-lg border border-white/5 line-clamp-3">
                    {service.description}
                  </p>

                  <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-450 pt-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Calendar size={13} className="text-indigo-400" /> {formatDate(service.date)}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium truncate">
                      <User size={13} className="text-indigo-400" /> {service.technician}
                    </span>
                  </div>
                </div>

                {/* Suministros supplied list if any, with sum total */}
                <div className="border-t border-white/10 pt-3 space-y-2">
                  <div className="flex justify-between items-center text-slate-300">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      Insumos Asignados ({service.usedPieces.length})
                    </span>
                    <span className="text-xs font-mono font-bold text-indigo-300">
                      Costo Total: {formatCurrency(service.totalCost)}
                    </span>
                  </div>

                  {service.usedPieces.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-[90px] overflow-y-auto py-1">
                      {service.usedPieces.map((piece, i) => (
                        <span key={i} className="text-[10px] bg-white/10 text-slate-200 px-2 py-1 rounded-md border border-white/10 flex items-center gap-1 font-medium">
                          {piece.name} ({piece.quantity})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[10px] italic text-slate-500">Ningún repuesto de bodega ha sido asignado aún.</p>
                  )}
                </div>

                {/* technical actions menu */}
                {!isReadOnly && (
                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <div className="flex gap-1.5 matches-btns">
                      
                      {/* Move to In Process */}
                      {service.status === 'Programado' && (
                        <button
                          onClick={() => onUpdateServiceStatus(service.id, 'En Proceso')}
                          className="flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/20 text-amber-300 text-[10px] font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                        >
                          <Play size={11} /> Iniciar Trabajo
                        </button>
                      )}

                      {/* Surtir repuestos parts allocation */}
                      {(service.status === 'Programado' || service.status === 'En Proceso') && (
                        <button
                          onClick={() => handleOpenAllocating(service)}
                          className="flex items-center gap-1 bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-500/20 text-indigo-300 text-[10px] font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                        >
                          <PlusCircle size={11} /> Asignar Repuestos
                        </button>
                      )}

                      {/* Complete Service */}
                      {(service.status === 'En Proceso') && (
                        <button
                          onClick={() => {
                            if (window.confirm('¿Desea cerrar este servicio como COMPLETADO? Esto actualizará el estado del vehículo a Disponible.')) {
                              onUpdateServiceStatus(service.id, 'Completado');
                            }
                          }}
                          className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-md shadow-emerald-500/10"
                        >
                          <CheckCircle size={11} /> Completar Orden
                        </button>
                      )}
                    </div>

                    {/* Delete button (only if not completed/already done) */}
                    {service.status !== 'Completado' && (
                      <button
                        onClick={() => {
                          if (window.confirm('¿Está seguro de eliminar esta órden de trabajo?')) {
                            onDeleteService(service.id);
                          }
                        }}
                        className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer text-xs"
                        title="Eliminar órden de servicio"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )
      )}

      {/* Forecast list Subtab view */}
      {activeSubTab === 'pronosticos' && (
        <div className="space-y-6">
          {/* Diagnostic banner */}
          <div className="bg-gradient-to-r from-indigo-500/10 to-teal-500/10 border border-indigo-500/15 p-5 rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-700"></div>
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="p-3 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/20 shadow-inner">
                <Sparkles size={20} className="animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white font-heading">Calculadora de Próximo Mantenimiento Inteligente</h3>
                <p className="text-xs text-slate-350 leading-relaxed max-w-4xl">
                  Análisis predictivo proactivo basado en kilometraje acumulado, frecuencia histórica de servicio y consumo activo de combustible semanal.
                </p>
                <div className="flex flex-wrap gap-4 pt-2 text-[10.5px] text-slate-400 font-medium">
                  <span className="flex items-center gap-1"><Info size={13} className="text-indigo-400" /> Consumo intensivo acorta los días de intervalo en -25%.</span>
                  <span className="flex items-center gap-1"><Info size={13} className="text-indigo-400" /> Promedios históricos se estiman de forma dinámica tras 2+ servicios.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Predict table */}
          {allPredictionForecasts.length === 0 ? (
            <div className="bg-white/5 p-12 text-center text-slate-400 border border-white/10 rounded-xl">
              <p className="text-sm font-semibold text-white">No hay vehículos registrados en el sistema.</p>
              <p className="text-xs">Registre vehículos primero para habilitar los pronósticos.</p>
            </div>
          ) : (
            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white font-heading">Listado General de Alertas y Diagnóstico</h3>
                  <p className="text-xs text-slate-400">Modelos recomendados de servicio mecánico clasificados según prioridad de desgaste.</p>
                </div>
                <div className="flex gap-2">
                  <span className="flex items-center gap-1.5 text-[10.5px] bg-rose-500/10 border border-rose-500/25 text-rose-300 px-2.5 py-1 rounded-lg font-mono">
                    <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse"></span>
                    {vehiclesWithCriticalAlertsCount} Crítico / Vencido
                  </span>
                  <span className="flex items-center gap-1.5 text-[10.5px] bg-amber-500/10 border border-amber-500/25 text-amber-300 px-2.5 py-1 rounded-lg font-mono">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                    {allPredictionForecasts.filter(f => f.status === 'Próximo').length} Próximo
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto text-[11.5px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white/5 text-slate-400 font-bold border-b border-white/10 text-[10px] uppercase tracking-wider">
                      <th className="p-4 pl-6">Vehículo / Odómetro</th>
                      <th className="p-4">Historial de Tareas</th>
                      <th className="p-4">Consumo & Desgaste</th>
                      <th className="p-4">Fecha Sugerida</th>
                      <th className="p-4">Odo Sugerido</th>
                      <th className="p-4">Estado Alerta</th>
                      <th className="p-4 pr-6 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-sans">
                    {allPredictionForecasts.map((forecast) => {
                      const isOverdue = forecast.daysRemaining <= 0 || forecast.milesRemaining <= 0;
                      const isCritical = forecast.status === 'Crítico';
                      const isWarning = forecast.status === 'Próximo';

                      let badgeColor = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
                      let dateBgColor = 'text-slate-350';

                      if (isOverdue) {
                        badgeColor = 'bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse';
                        dateBgColor = 'text-rose-400 font-extrabold';
                      } else if (isCritical) {
                        badgeColor = 'bg-rose-500/10 text-rose-300 border-rose-500/25';
                        dateBgColor = 'text-rose-300 font-bold';
                      } else if (isWarning) {
                        badgeColor = 'bg-amber-500/10 text-amber-305 border-amber-500/25';
                        dateBgColor = 'text-amber-355 font-bold';
                      }

                      return (
                        <tr key={forecast.vehicleId} className="hover:bg-white/2 transition-colors align-middle text-[11.5px]">
                          <td className="p-4 pl-6 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold bg-white/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20">
                                {forecast.vehicleCode}
                              </span>
                              <span className="font-semibold text-slate-200">{forecast.vehicleName}</span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Tipo: {forecast.vehicleType} • Odómetro actual: <strong className="text-slate-350">{forecast.currentMileage.toLocaleString()} mi</strong>
                            </div>
                          </td>

                          <td className="p-4 space-y-1">
                            <div className="font-semibold text-slate-200 text-xs">
                              {forecast.servicesCount} completados
                            </div>
                            <div className="text-[10px] text-slate-400 font-sans">
                              {forecast.averageDaysBetweenServices 
                                ? `Frecuencia: cada ${forecast.averageDaysBetweenServices} días`
                                : 'Sin historial suficiente'
                              }
                            </div>
                          </td>

                          <td className="p-4 space-y-1">
                            <div className="font-semibold text-slate-300 flex items-center gap-1 font-mono text-xs font-bold">
                              <span>{forecast.fuelConsumedSinceLastService} gal</span>
                              <span className="text-[10px] text-slate-400 font-sans font-normal">consumidos</span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-sans">
                              <span className="bg-slate-800 text-slate-350 font-bold uppercase text-[9px] px-1.5 py-0.2 rounded border border-white/5">
                                Desgaste {forecast.usageIntensity}
                              </span>
                              <span>Est: {forecast.estimatedMPG} MPG</span>
                            </div>
                          </td>

                          <td className="p-4 space-y-0.5 font-mono text-xs">
                            <div className={`text-xs ${dateBgColor}`}>
                              {forecast.nextServiceDate}
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-sans">
                              {isOverdue 
                                ? `Venció hace ${Math.abs(forecast.daysRemaining)} días` 
                                : `Faltan ${forecast.daysRemaining} días`
                              }
                            </div>
                          </td>

                          <td className="p-4 space-y-0.5 font-mono text-xs">
                            <div className="text-xs font-bold text-slate-200">
                              {forecast.nextServiceMileage.toLocaleString()} mi
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-sans">
                              {forecast.milesRemaining <= 0 
                                ? 'Excedido' 
                                : `Faltan ${forecast.milesRemaining.toLocaleString()} mi`
                              }
                            </div>
                          </td>

                          <td className="p-4">
                            <span className={`text-[10px] font-sans font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${badgeColor}`}>
                              {isOverdue ? '⚠️ Vencido' : forecast.status}
                            </span>
                          </td>

                          <td className="p-4 pr-6 text-right">
                            <button
                              onClick={() => {
                                setSelectedVehicleId(forecast.vehicleId);
                                setType('Preventivo');
                                setDate(forecast.nextServiceDate);
                                setTechnician('');
                                setBaseServiceCost(40);
                                setDescription(`Mantenimiento preventivo automático sugerido según odómetro y uso operativo. Odómetro límite: ${forecast.nextServiceMileage} mi.`);
                                setIsFormOpen(true);
                              }}
                              className="inline-flex items-center gap-1 bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-sm"
                            >
                              <Wrench size={11} /> Programar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-white/2 border-t border-white/10 text-[11px] text-slate-400 leading-normal font-sans">
                💡 <strong>Consejo de Operación:</strong> La exactitud de los pronósticos se optimiza dinámicamente con cada despacho de combustible y cada orden de servicio completada.
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Report Generation & Management Modal Overlay */}
      <MaintenanceReportModal 
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        services={services}
        vehicles={vehicles}
      />

    </div>
  );
}
