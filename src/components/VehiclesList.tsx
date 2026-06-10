import React, { useState } from 'react';
import { Vehicle, VehicleType, VehicleStatus, FuelType, MaintenanceService, FuelAssignment, UsedPiece } from '../types';
import { 
  Car, 
  Plus, 
  Search, 
  SlidersHorizontal,
  Edit2, 
  Trash2, 
  AlertCircle, 
  RefreshCw,
  Sparkles,
  Info,
  History,
  X,
  Wrench,
  Fuel,
  Calendar,
  User,
  Shield,
  Droplet,
  Eye,
  Upload
} from 'lucide-react';
import { validateVehicleCode, generateSuggestedCode, formatDate, formatCurrency } from '../utils/helpers';

interface VehiclesListProps {
  vehicles: Vehicle[];
  onAddVehicle: (vehicle: Omit<Vehicle, 'id'>) => void;
  onEditVehicle: (vehicle: Vehicle) => void;
  onDeleteVehicle: (id: string) => void;
  services?: MaintenanceService[];
  fuelAssignments?: FuelAssignment[];
  isReadOnly?: boolean;
}

export default function VehiclesList({ 
  vehicles, 
  onAddVehicle, 
  onEditVehicle, 
  onDeleteVehicle,
  services = [],
  fuelAssignments = [],
  isReadOnly = false
}: VehiclesListProps) {
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('todos');
  const [selectedStatus, setSelectedStatus] = useState<string>('todos');
  const [isGroupedByType, setIsGroupedByType] = useState(true); // default true for sorting/ordering by type

  // Detailed modal history events
  const [historyVehicle, setHistoryVehicle] = useState<Vehicle | null>(null);

  // Helper to build timeline events for selected vehicle in modal
  const getVehicleTimeline = (vId: string) => {
    const v = vehicles.find(item => item.id === vId);
    if (!v) return [];

    const events: {
      id: string;
      date: string;
      title: string;
      type: 'mantenimiento' | 'combustible' | 'registro';
      tag: string;
      cost: number;
      details: string;
      technicianOrDriver: string;
      items?: UsedPiece[];
    }[] = [];

    // Registration event
    events.push({
      id: `reg-${v.id}`,
      date: `${v.year}-01-01`,
      title: 'Inclusión en Flota Vehicular',
      type: 'registro',
      tag: 'Alta de Unidad',
      cost: 0,
      details: `Unidad registrada en el sistema con un kilometraje inicial de ${v.currentMileage.toLocaleString()} KM.`,
      technicianOrDriver: 'SGM Sistema'
    });

    // Services
    const serviceList = services.filter(s => s.vehicleId === vId);
    serviceList.forEach(s => {
      events.push({
        id: s.id,
        date: s.date,
        title: `Mantenimiento ${s.type}`,
        type: 'mantenimiento',
        tag: s.status,
        cost: s.totalCost,
        details: s.description,
        technicianOrDriver: s.technician,
        items: s.usedPieces
      });
    });

    // Fuel dispatches
    const assignment = fuelAssignments.find(fa => fa.vehicleId === vId);
    if (assignment) {
      assignment.logs.forEach(log => {
        events.push({
          id: log.id,
          date: log.date,
          title: `Despacho Combustible`,
          type: 'combustible',
          tag: log.fuelType || 'Combustible',
          cost: log.cost,
          details: `Abasto de combustible de ${log.gallons} Galones.`,
          technicianOrDriver: log.driverName
        });
      });
    }

    // Sort descending
    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [errorCode, setErrorCode] = useState('');

  // Fields for new/edited vehicle
  const [code, setCode] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [type, setType] = useState<VehicleType>('Sedán');
  const [year, setYear] = useState(new Date().getFullYear());
  const [currentMileage, setCurrentMileage] = useState(0);
  const [status, setStatus] = useState<VehicleStatus>('Disponible');
  const [fuelType, setFuelType] = useState<FuelType>('Gasolina Regular');
  const [chassisNumber, setChassisNumber] = useState('');
  const [insuranceType, setInsuranceType] = useState('');
  const [insuranceExpiryDate, setInsuranceExpiryDate] = useState('');
  const [registrationExpiryDate, setRegistrationExpiryDate] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [color, setColor] = useState('');
  const [photo, setPhoto] = useState('');
  const [tireSize, setTireSize] = useState('');
  const [engineOilType, setEngineOilType] = useState('');
  const [engineOilQuarts, setEngineOilQuarts] = useState<number | ''>('');

  // Triggered when opening form (either create or edit)
  const handleOpenCreateForm = () => {
    setEditingVehicle(null);
    const suggested = generateSuggestedCode('Sedán', vehicles);
    setCode(suggested);
    setBrand('');
    setModel('');
    setType('Sedán');
    setYear(new Date().getFullYear());
    setCurrentMileage(0);
    setStatus('Disponible');
    setFuelType('Gasolina Regular');
    setChassisNumber('');
    setInsuranceType('');
    setInsuranceExpiryDate('');
    setRegistrationExpiryDate('');
    setPlateNumber('');
    setColor('');
    setPhoto('');
    setTireSize('');
    setEngineOilType('');
    setEngineOilQuarts('');
    setErrorCode('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setCode(vehicle.code);
    setBrand(vehicle.brand);
    setModel(vehicle.model);
    setType(vehicle.type);
    setYear(vehicle.year);
    setCurrentMileage(vehicle.currentMileage);
    setStatus(vehicle.status);
    setFuelType(vehicle.fuelType || 'Gasolina Regular');
    setChassisNumber(vehicle.chassisNumber || '');
    setInsuranceType(vehicle.insuranceType || '');
    setInsuranceExpiryDate(vehicle.insuranceExpiryDate || '');
    setRegistrationExpiryDate(vehicle.registrationExpiryDate || '');
    setPlateNumber(vehicle.plateNumber || '');
    setColor(vehicle.color || '');
    setPhoto(vehicle.photo || '');
    setTireSize(vehicle.tireSize || '');
    setEngineOilType(vehicle.engineOilType || '');
    setEngineOilQuarts(vehicle.engineOilQuarts !== undefined && vehicle.engineOilQuarts !== null ? vehicle.engineOilQuarts : '');
    setErrorCode('');
    setIsFormOpen(true);
  };

  const handleTypeChangeInForm = (newType: VehicleType) => {
    setType(newType);
    if (!editingVehicle) {
      // Suggest suggested code for new vehicle type
      const suggested = generateSuggestedCode(newType, vehicles);
      setCode(suggested);
    }
  };

  const handleAutogenerateCode = () => {
    const suggested = generateSuggestedCode(type, vehicles);
    setCode(suggested);
    setErrorCode('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode('');

    if (!code.trim() || !brand.trim() || !model.trim()) {
      setErrorCode('Todos los campos son obligatorios.');
      return;
    }

    // Validate code pattern (2 alpha, hyphen sequence)
    if (!validateVehicleCode(code)) {
      setErrorCode('El código/ficha es inválido. Debe contener 2 letras/números seguidos de un número de secuencia (Ej: SD-045, AB112).');
      return;
    }

    // Check code uniqueness
    const normalizedCode = code.trim().toUpperCase();
    const isDuplicate = vehicles.some(v => 
      v.code.toUpperCase() === normalizedCode && (!editingVehicle || v.id !== editingVehicle.id)
    );

    if (isDuplicate) {
      setErrorCode('Este código de ficha ya está asignado a otro vehículo.');
      return;
    }

    if (editingVehicle) {
      onEditVehicle({
        id: editingVehicle.id,
        code: normalizedCode,
        brand: brand.trim(),
        model: model.trim(),
        type,
        year: Number(year),
        currentMileage: Number(currentMileage),
        status,
        fuelType,
        chassisNumber: chassisNumber.trim(),
        insuranceType: insuranceType.trim(),
        insuranceExpiryDate: insuranceExpiryDate,
        registrationExpiryDate: registrationExpiryDate,
        plateNumber: plateNumber.trim().toUpperCase(),
        color: color.trim(),
        photo: photo.trim(),
        tireSize: tireSize.trim(),
        engineOilType: engineOilType.trim(),
        engineOilQuarts: engineOilQuarts === '' ? undefined : Number(engineOilQuarts)
      });
    } else {
      onAddVehicle({
        code: normalizedCode,
        brand: brand.trim(),
        model: model.trim(),
        type,
        year: Number(year),
        currentMileage: Number(currentMileage),
        status,
        fuelType,
        chassisNumber: chassisNumber.trim(),
        insuranceType: insuranceType.trim(),
        insuranceExpiryDate: insuranceExpiryDate,
        registrationExpiryDate: registrationExpiryDate,
        plateNumber: plateNumber.trim().toUpperCase(),
        color: color.trim(),
        photo: photo.trim(),
        tireSize: tireSize.trim(),
        engineOilType: engineOilType.trim(),
        engineOilQuarts: engineOilQuarts === '' ? undefined : Number(engineOilQuarts)
      });
    }

    setIsFormOpen(false);
  };

  // Filter vehicles
  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = 
      v.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.code.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = selectedType === 'todos' || v.type === selectedType;
    const matchesStatus = selectedStatus === 'todos' || v.status === selectedStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  // Grouping by type
  const vehicleTypesList: VehicleType[] = ['Sedán', 'Camioneta', 'Camión', 'Autobús', 'Motocicleta', 'Otro'];

  return (
    <div className="space-y-6">
      
      {/* Header and Add action button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-white">Control de Flotilla de Vehículos</h1>
          <p className="text-xs text-slate-400">Ordene y administre la ficha de registro, el kilometraje actual y el estado técnico.</p>
        </div>
        {!isReadOnly && (
          <button
            onClick={handleOpenCreateForm}
            className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
          >
            <Plus size={16} /> Registrar Vehículo
          </button>
        )}
      </div>

      {/* Filter Options dashboard */}
      <div className="bg-white/5 border border-white/10 backdrop-blur-md p-4 rounded-xl flex flex-wrap gap-4 items-center justify-between shadow-lg">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Text search */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Search size={15} />
            </span>
            <input
              type="text"
              placeholder="Buscar por Marca, Ficha o Modelo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 w-full bg-white/5 border border-white/10 rounded-lg text-xs hover:border-white/20 focus:bg-white/10 focus:border-indigo-500/50 transition-all outline-none text-slate-100 placeholder-slate-400"
            />
          </div>

          {/* Type filter button */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-white/5 border border-white/10 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:border-indigo-500/50 outline-none hover:bg-white/10 [&>option]:bg-slate-900 [&>option]:text-slate-100"
          >
            <option value="todos">Todos los Tipos</option>
            {vehicleTypesList.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {/* Status filter button */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-white/5 border border-white/10 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:border-indigo-500/50 outline-none hover:bg-white/10 [&>option]:bg-slate-900 [&>option]:text-slate-100"
          >
            <option value="todos">Todos los Estados</option>
            <option value="Disponible">Disponible</option>
            <option value="En Mantenimiento">En Mantenimiento</option>
            <option value="Fuera de Servicio">Fuera de Servicio</option>
          </select>
        </div>

        {/* Ordering criteria controller */}
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={isGroupedByType}
              onChange={(e) => setIsGroupedByType(e.target.checked)}
              className="rounded text-indigo-500 border-white/20 focus:ring-indigo-500 w-3.5 h-3.5 bg-white/5 cursor-pointer"
            />
            Agrupar por Tipo de Vehículo
          </label>
        </div>
      </div>

      {/* Form Card overlay if requested */}
      {isFormOpen && (
        <div className="bg-white/10 border border-white/10 backdrop-blur-xl p-6 rounded-xl shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white font-heading">
              {editingVehicle ? `Editar Vehículo: ${editingVehicle.code}` : 'Registrar Nuevo Vehículo'}
            </h3>
            <button 
              onClick={() => setIsFormOpen(false)} 
              className="text-slate-400 hover:text-slate-200 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          {errorCode && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs flex gap-2 items-start">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{errorCode}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Type */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Vehículo</label>
              <select
                value={type}
                onChange={(e) => handleTypeChangeInForm(e.target.value as VehicleType)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                {vehicleTypesList.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Ficha / Code */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1 flex justify-between items-center">
                <span>Ficha / Código (2 Alfa + Secuencia)</span>
                <button
                  type="button"
                  onClick={handleAutogenerateCode}
                  className="text-[10px] text-indigo-300 hover:text-indigo-200 flex items-center gap-0.5 cursor-pointer font-bold"
                  title="Generar Ficha sugerida"
                >
                  <Sparkles size={11} /> Autogenerar
                </button>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej: SD-105"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none uppercase font-mono font-bold"
                />
              </div>
            </div>

            {/* brand */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Marca</label>
              <input
                type="text"
                placeholder="Ej: Toyota, Volvo"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Model */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Modelo</label>
              <input
                type="text"
                placeholder="Ej: Corolla, Ranger, etc"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Year */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Año de Fabricación</label>
              <input
                type="number"
                min="1990"
                max={new Date().getFullYear() + 2}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Mileage */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Kilometraje Actual (KM)</label>
              <input
                type="number"
                min="0"
                value={currentMileage}
                onChange={(e) => setCurrentMileage(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Estado de Operación</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as VehicleStatus)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                <option value="Disponible">Disponible</option>
                <option value="En Mantenimiento">En Mantenimiento (Taller)</option>
                <option value="Fuera de Servicio">Fuera de Servicio</option>
              </select>
            </div>

            {/* Fuel Type */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Combustible</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                <option value="Gasolina Regular">Gasolina Regular</option>
                <option value="Gasolina Premium">Gasolina Premium</option>
                <option value="Diesel">Diesel</option>
                <option value="GLP">GLP</option>
                <option value="GNC">GNC</option>
                <option value="Eléctrico">Eléctrico</option>
              </select>
            </div>

            {/* Número de Chasis */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Número de Chasis / VIN</label>
              <input
                type="text"
                placeholder="Ej: JT1BURHE..."
                value={chassisNumber}
                onChange={(e) => setChassisNumber(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none uppercase font-mono"
              />
            </div>

            {/* Número de Placa */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Número de Placa</label>
              <input
                type="text"
                placeholder="Ej: A854320"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none uppercase font-mono"
              />
            </div>

            {/* Color del Vehículo */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Color del Vehículo</label>
              <input
                type="text"
                placeholder="Ej: Blanco Perlado, Gris"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Tipo de Seguro */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Seguro</label>
              <input
                type="text"
                placeholder="Ej: Full Premium"
                value={insuranceType}
                onChange={(e) => setInsuranceType(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Fecha de Vencimiento de Seguro */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Vencimiento del Seguro</label>
              <input
                type="date"
                value={insuranceExpiryDate}
                onChange={(e) => setInsuranceExpiryDate(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Fecha de Vencimiento de Registro */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Vencimiento de Registro / Marbete</label>
              <input
                type="date"
                value={registrationExpiryDate}
                onChange={(e) => setRegistrationExpiryDate(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Foto del Vehículo */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">Foto del Vehículo</label>
              
              {/* Dynamic image preview */}
              {photo ? (
                <div className="relative w-full h-32 rounded-lg overflow-hidden border border-white/10 bg-slate-950/50 flex items-center justify-center group">
                  <img 
                    src={photo} 
                    alt="Vista previa del vehículo" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-[10px] text-white font-semibold tracking-wider uppercase bg-black/60 px-2 py-1 rounded">Foto Cargada</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhoto('')}
                    className="absolute top-2 right-2 p-1 bg-slate-950/80 hover:bg-rose-600 border border-white/10 text-white rounded-full transition-colors cursor-pointer"
                    title="Remover foto"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div className="w-full h-16 rounded-lg border border-dashed border-white/10 bg-slate-950/20 flex flex-col items-center justify-center text-[10px] text-slate-400 gap-1">
                  <span>Sin foto cargada</span>
                  <span className="text-slate-500">Agregue un enlace o suba un archivo</span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enlace de imagen (URL)..."
                  value={photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  className="flex-1 bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none placeholder-slate-500"
                />
                
                <input
                  type="file"
                  id="vehicle-photo-upload"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setPhoto(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                />
                
                <label
                  htmlFor="vehicle-photo-upload"
                  className="flex items-center gap-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer select-none shrink-0"
                  title="Seleccionar foto de su dispositivo"
                >
                  <Upload size={14} />
                  <span>Subir</span>
                </label>
              </div>
              <p className="text-[10px] text-slate-400">Inserta un enlace web o selecciona una foto de tu computadora/dispositivo.</p>
            </div>

            {/* Numeración de Neumáticos */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Numeración de Neumáticos</label>
              <input
                type="text"
                placeholder="Ej: 205/55 R16"
                value={tireSize}
                onChange={(e) => setTireSize(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
              />
            </div>

            {/* Tipo de Aceite de Motor */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Tipo de Aceite de Motor</label>
              <input
                type="text"
                placeholder="Ej: 5W-30 Sintético"
                value={engineOilType}
                onChange={(e) => setEngineOilType(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Cantidad de Aceite */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Cantidad de Aceite (Cuartos)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                placeholder="Ej: 4.5"
                value={engineOilQuarts}
                onChange={(e) => setEngineOilQuarts(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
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
                {editingVehicle ? 'Guardar Cambios' : 'Registrar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid listing */}
      {filteredVehicles.length === 0 ? (
        <div className="bg-white/5 p-12 text-center text-slate-400 border border-white/10 rounded-xl backdrop-blur-md">
          <Car size={48} className="mx-auto text-slate-500 mb-3" />
          <p className="text-sm font-semibold text-white">No se encontraron vehículos</p>
          <p className="text-xs">Intenta relajar los filtros o registrar un nuevo vehículo en la flotilla.</p>
        </div>
      ) : isGroupedByType ? (
        // Renders divided cleanly by VehicleType
        <div className="space-y-8">
          {vehicleTypesList.map(type => {
            const listForType = filteredVehicles.filter(v => v.type === type);
            if (listForType.length === 0) return null;

            return (
              <div key={type} className="space-y-3">
                <div className="flex items-center gap-2 border-b border-white/10 pb-1.5 matches-decor">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]"></span>
                  <h3 className="text-sm font-heading font-bold text-slate-300 uppercase tracking-widest">{type}s ({listForType.length})</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {listForType.map(vehicle => (
                    <VehicleCard 
                       key={vehicle.id} 
                       vehicle={vehicle} 
                       onEdit={handleOpenEditForm}
                       onDelete={onDeleteVehicle}
                       onViewHistory={setHistoryVehicle}
                       isReadOnly={isReadOnly}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        // Regular continuous list of vehicles
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map(vehicle => (
            <VehicleCard 
              key={vehicle.id} 
              vehicle={vehicle} 
              onEdit={handleOpenEditForm}
              onDelete={onDeleteVehicle}
              onViewHistory={setHistoryVehicle}
              isReadOnly={isReadOnly}
            />
          ))}
        </div>
      )}

      {/* Event history list modal */}
      {historyVehicle && (() => {
        const timeline = getVehicleTimeline(historyVehicle.id);
        const fuelTotal = fuelAssignments.find(fa => fa.vehicleId === historyVehicle.id)?.logs.reduce((sum, l) => sum + l.cost, 0) || 0;
        const maintenanceTotal = services.filter(s => s.vehicleId === historyVehicle.id && s.status === 'Completado').reduce((sum, s) => sum + s.totalCost, 0);
        const cumulativeCost = fuelTotal + maintenanceTotal;

        return (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4 text-xs">
            <div className="bg-slate-900 border border-white/10 w-full max-w-2xl rounded-2xl flex flex-col max-h-[90vh] shadow-2xl overflow-hidden animate-fade-in text-slate-200">
              
              {/* Header */}
              <div className="flex justify-between items-center p-5 border-b border-white/10 bg-white/2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-black bg-white/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20 uppercase">
                    {historyVehicle.code}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-heading">{historyVehicle.brand} {historyVehicle.model}</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Línea cronológica de misiones, mantenimiento e ingresos de abasto de combustible.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setHistoryVehicle(null)}
                  className="p-1 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Stats highlights */}
              <div className="grid grid-cols-3 gap-3 p-4 bg-slate-950/30 border-b border-white/5 text-center">
                <div className="bg-white/2 border border-white/5 p-2 rounded-lg">
                  <p className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Inversión Combustible</p>
                  <p className="font-bold text-white font-mono mt-0.5">{formatCurrency(fuelTotal)}</p>
                </div>
                <div className="bg-white/2 border border-white/5 p-2 rounded-lg">
                  <p className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Reparaciones (Taller)</p>
                  <p className="font-bold text-white font-mono mt-0.5">{formatCurrency(maintenanceTotal)}</p>
                </div>
                <div className="bg-white/2 border border-white/5 p-2 rounded-lg">
                  <p className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Inversión Operativa Activa</p>
                  <p className="font-bold text-indigo-400 font-mono mt-0.5">{formatCurrency(cumulativeCost)}</p>
                </div>
              </div>

              {/* Scroll Timeline body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
                <div className="relative border-l-2 border-slate-800 ml-3 pl-6.5 space-y-5">
                  {timeline.map((ev, index) => {
                    let indicatorBg = 'bg-slate-800 border-slate-700';
                    let iconColor = 'text-slate-400';
                    
                    if (ev.type === 'mantenimiento') {
                      indicatorBg = 'bg-indigo-500/15 border-indigo-500/30';
                      iconColor = 'text-indigo-400';
                    } else if (ev.type === 'combustible') {
                      indicatorBg = 'bg-sky-500/15 border-sky-500/30';
                      iconColor = 'text-sky-400';
                    } else if (ev.type === 'registro') {
                      indicatorBg = 'bg-emerald-500/15 border-emerald-500/30';
                      iconColor = 'text-emerald-400';
                    }

                    return (
                      <div key={ev.id + index} className="relative group/tml text-xs">
                        <div className={`absolute -left-[35px] top-0.5 w-6 h-6 rounded-full border flex items-center justify-center backdrop-blur-md ${indicatorBg} z-10`}>
                          {ev.type === 'mantenimiento' && <Wrench size={10} className={iconColor} />}
                          {ev.type === 'combustible' && <Fuel size={10} className={iconColor} />}
                          {ev.type === 'registro' && <Car size={10} className={iconColor} />}
                        </div>

                        <div className="bg-white/2 border border-white/3 hover:border-white/5 p-3 rounded-lg space-y-1.5 transition-all text-left">
                          <div className="flex justify-between items-center border-b border-white/5 pb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-200 text-[11px]">{ev.title}</span>
                              <span className="text-[8.5px] font-mono uppercase bg-white/5 border border-white/5 text-slate-400 px-1 py-0.1 rounded font-semibold">{ev.tag}</span>
                            </div>
                            <span className="text-[9.5px] font-mono text-slate-450">{formatDate(ev.date)}</span>
                          </div>

                          <p className="text-slate-350 leading-relaxed text-[10.5px]">{ev.details}</p>

                          {ev.items && ev.items.length > 0 && (
                            <div className="bg-black/25 p-2 rounded border border-white/3 text-[10px] space-y-1">
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Piezas Consumidas:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {ev.items.map((pi, idx) => (
                                  <span key={idx} className="bg-white/3 border border-white/3 text-emerald-300 font-semibold px-2 py-0.5 rounded font-mono text-[9.5px]">
                                    {pi.name} ({pi.quantity} u)
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex justify-between items-center pt-1.5 border-t border-white/3 text-[9.5px] text-slate-450 font-sans">
                            <span className="flex items-center gap-1">
                              <User size={10} className="text-slate-500" />
                              <span>Responsable: <strong className="text-slate-300">{ev.technicianOrDriver}</strong></span>
                            </span>
                            {ev.cost > 0 && (
                              <span className="font-mono font-bold text-white bg-indigo-500/10 px-1.5 py-0.1 rounded">
                                {formatCurrency(ev.cost)}
                              </span>
                            )}
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Close footer */}
              <div className="p-4 border-t border-white/10 bg-white/2 text-right">
                <button
                  type="button"
                  onClick={() => setHistoryVehicle(null)}
                  className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
                >
                  Aceptar y Cerrar
                </button>
              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
}

interface VehicleCardProps {
  key?: string;
  vehicle: Vehicle;
  onEdit: (v: Vehicle) => void;
  onDelete: (id: string) => void;
  onViewHistory: (v: Vehicle) => void;
  isReadOnly?: boolean;
}

function VehicleCard({ vehicle, onEdit, onDelete, onViewHistory, isReadOnly = false }: VehicleCardProps) {
  const [showSpecs, setShowSpecs] = useState(false);

  // Styles based on status
  let statusBadgeColor = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
  if (vehicle.status === 'En Mantenimiento') {
    statusBadgeColor = 'bg-amber-500/10 text-amber-300 border-amber-500/20';
  } else if (vehicle.status === 'Fuera de Servicio') {
    statusBadgeColor = 'bg-rose-500/10 text-rose-300 border-rose-500/20';
  }

  // Insurance status check (Current local date is May 26, 2026)
  const isInsuranceExpired = vehicle.insuranceExpiryDate 
    ? new Date(vehicle.insuranceExpiryDate).getTime() < new Date('2026-05-26').getTime() 
    : false;

  const isRegistrationExpired = vehicle.registrationExpiryDate 
    ? new Date(vehicle.registrationExpiryDate).getTime() < new Date('2026-05-26').getTime() 
    : false;

  const getColorDotClass = (col: string = '') => {
    const norm = col.toLowerCase();
    if (norm.includes('blanc')) return 'bg-white border border-white/30';
    if (norm.includes('azul')) return 'bg-blue-500';
    if (norm.includes('gris') || norm.includes('plata')) return 'bg-slate-400';
    if (norm.includes('negr')) return 'bg-slate-900 border border-white/20';
    if (norm.includes('roj')) return 'bg-rose-600';
    if (norm.includes('verd')) return 'bg-emerald-600';
    if (norm.includes('amarill')) return 'bg-amber-400';
    return 'bg-gradient-to-tr from-indigo-500 to-teal-500';
  };

  return (
    <div className="bg-white/5 border border-white/10 backdrop-blur-md p-5 rounded-xl hover:bg-white/10 hover:border-white/15 transition-all duration-300 hover:scale-[1.015] hover:shadow-lg shadow-black/10 flex flex-col justify-between animate-fade-in">
      <div>
        {/* Photo header with overlayed license plate */}
        {vehicle.photo ? (
          <div className="relative w-full h-32 rounded-lg overflow-hidden mb-3 border border-white/5 bg-slate-950">
            <img 
              src={vehicle.photo} 
              alt={`${vehicle.brand} ${vehicle.model}`} 
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
              referrerPolicy="no-referrer"
            />
            {vehicle.plateNumber && (
              <div className="absolute bottom-2 right-2 bg-slate-950/85 border border-white/10 px-2 py-0.5 rounded text-[10px] font-mono font-bold text-indigo-350 shadow-sm uppercase">
                Placa: {vehicle.plateNumber}
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-24 rounded-lg bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border border-white/5 flex items-center justify-center mb-3 text-slate-500 relative">
            <Car size={32} className="opacity-40" />
            <span className="text-[9px] font-mono absolute bottom-1 right-2 text-slate-400 uppercase">Sin Imagen</span>
          </div>
        )}

        <div className="flex justify-between items-start gap-2 mb-2">
          {/* Alphanumeric + sequence code */}
          <div className="flex flex-col">
            <span className="font-mono text-xs font-black tracking-wider bg-white/10 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30 inline-block uppercase">
              {vehicle.code}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 font-semibold uppercase">{vehicle.type}</span>
          </div>

          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeColor}`}>
            {vehicle.status}
          </span>
        </div>

        <h4 className="text-sm font-heading font-bold text-white tracking-tight">
          {vehicle.brand} {vehicle.model}
        </h4>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Combustible: <span className="text-sky-300 font-semibold">{vehicle.fuelType || 'Gasolina Regular'}</span>
        </p>
        
        {/* Basic specifications */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs border-y border-white/5 py-2.5 text-slate-350">
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Año</p>
            <p className="font-semibold text-slate-200">{vehicle.year}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-medium">Recorrido</p>
            <p className="font-semibold text-slate-200 font-mono">{vehicle.currentMileage.toLocaleString()} KM</p>
          </div>
        </div>

        {/* Collapsible expanded high-detail specs */}
        {showSpecs && (
          <div className="mt-3 space-y-2 bg-black/15 border border-white/5 p-3 rounded-lg text-[10.5px] text-slate-300 transition-all duration-300 animate-fade-in">
            <div className="flex justify-between border-b border-white/5 pb-1 gap-2">
              <span className="text-slate-400">Chasis (VIN):</span>
              <span className="font-mono font-medium text-white select-all">{vehicle.chassisNumber || 'No registrado'}</span>
            </div>
            
            {vehicle.plateNumber && (
              <div className="flex justify-between border-b border-white/5 pb-1 gap-2">
                <span className="text-slate-400">Placa:</span>
                <span className="font-mono text-white select-all">{vehicle.plateNumber}</span>
              </div>
            )}

            <div className="flex justify-between border-b border-white/5 pb-1 gap-2 items-center">
              <span className="text-slate-400">Color:</span>
              <span className="text-white flex items-center gap-1.5 font-medium">
                <span className={`w-2 h-2 rounded-full ${getColorDotClass(vehicle.color)}`}></span>
                {vehicle.color || 'No registrado'}
              </span>
            </div>

            <div className="flex justify-between border-b border-white/5 pb-1 gap-2">
              <span className="text-slate-400">Neumáticos:</span>
              <span className="text-slate-200 font-medium">{vehicle.tireSize || 'No registrado'}</span>
            </div>

            <div className="flex justify-between border-b border-white/5 pb-1 gap-2">
              <span className="text-slate-400">Aceite Recomendado:</span>
              <span className="text-indigo-300 font-semibold flex items-center gap-1">
                <Droplet size={11} className="text-indigo-400" />
                {vehicle.engineOilType || 'No registrado'}
              </span>
            </div>

            <div className="flex justify-between border-b border-white/5 pb-1 gap-2">
              <span className="text-slate-400">Capacidad Aceite:</span>
              <span className="text-slate-200 font-mono font-bold">
                {vehicle.engineOilQuarts !== undefined && vehicle.engineOilQuarts !== null
                  ? `${vehicle.engineOilQuarts} cuartos (qts)`
                  : 'No registrado'
                }
              </span>
            </div>

            <div className="border-t border-white/5 mt-2 pt-2 space-y-1.5">
              <span className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold block flex items-center gap-1">
                <Shield size={11} className="text-slate-400" /> Cobertura de Seguro
              </span>
              <div className="flex flex-col gap-1.5 bg-slate-900/45 p-2 rounded border border-white/5">
                <div className="flex justify-between">
                  <span className="text-slate-405 font-medium">Póliza:</span>
                  <span className="text-white font-semibold">{vehicle.insuranceType || 'N/D'}</span>
                </div>
                <div className="flex justify-between items-center bg-black/20 p-1.5 rounded mt-0.5">
                  <span className="text-slate-400 text-[10px]">Vencimiento:</span>
                  <span className={`font-mono text-[10px] font-bold ${isInsuranceExpired ? 'text-rose-400 animate-pulse' : 'text-slate-200'}`}>
                    {vehicle.insuranceExpiryDate || 'N/D'}
                  </span>
                </div>
                {isInsuranceExpired && (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[9px] px-1.5 py-0.5 rounded text-center font-bold font-sans animate-pulse">
                    ⚠️ Seguro Vencido
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-white/5 mt-2 pt-2 space-y-1.5">
              <span className="text-[9.5px] uppercase tracking-wider text-slate-400 font-bold block flex items-center gap-1">
                <Calendar size={11} className="text-slate-400" /> Registro / Matriculación
              </span>
              <div className="flex flex-col gap-1.5 bg-slate-900/45 p-2 rounded border border-white/5">
                <div className="flex justify-between items-center bg-black/20 p-1.5 rounded mt-0.5">
                  <span className="text-slate-400 text-[10px]">Expira Registro:</span>
                  <span className={`font-mono text-[10px] font-bold ${isRegistrationExpired ? 'text-rose-400 animate-pulse' : 'text-slate-200'}`}>
                    {vehicle.registrationExpiryDate || 'N/D'}
                  </span>
                </div>
                {isRegistrationExpired && (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[9px] px-1.5 py-0.5 rounded text-center font-bold font-sans animate-pulse">
                    ⚠️ Registro Vencido
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>

      <div className="flex justify-between items-center mt-4 border-t border-white/5 pt-3.5">
        <button
          type="button"
          onClick={() => setShowSpecs(!showSpecs)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/5 border border-white/10 text-slate-350 hover:text-white hover:bg-white/15 transition-all text-[10px] font-bold cursor-pointer`}
          title={showSpecs ? "Ocultar ficha técnica" : "Ver especificaciones completas"}
        >
          <Eye size={12} className={showSpecs ? "text-indigo-400" : "text-slate-400"} />
          {showSpecs ? "Ocultar Ficha" : "Ver Ficha"}
        </button>

        <div className="flex justify-end gap-1">
          <button
            onClick={() => onViewHistory(vehicle)}
            className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
            title="Ver historial y timeline"
          >
            <History size={14} />
          </button>
          {!isReadOnly && (
            <button
              onClick={() => onEdit(vehicle)}
              className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
              title="Editar vehículo"
            >
              <Edit2 size={14} />
            </button>
          )}
          {!isReadOnly && (
            <button
              onClick={() => {
                if (window.confirm(`¿Está seguro de eliminar el vehículo ${vehicle.code} (${vehicle.brand} ${vehicle.model})?`)) {
                  onDelete(vehicle.id);
                }
              }}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
              title="Eliminar vehículo"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
