export type VehicleType = 'Sedán' | 'Camioneta' | 'Camión' | 'Autobús' | 'Motocicleta' | 'Otro';

export type VehicleStatus = 'Disponible' | 'En Mantenimiento' | 'Fuera de Servicio';

export type FuelType = 'Gasolina Regular' | 'Gasolina Premium' | 'Diesel' | 'GLP' | 'GNC' | 'Eléctrico';

export interface Vehicle {
  id: string;
  code: string; // XX-000 format (2 alphanumeric + 3 or more digits)
  brand: string;
  model: string;
  type: VehicleType;
  year: number;
  currentMileage: number;
  status: VehicleStatus;
  fuelType?: FuelType;
  chassisNumber?: string;
  insuranceType?: string;
  insuranceExpiryDate?: string;
  registrationExpiryDate?: string;
  plateNumber?: string;
  color?: string;
  photo?: string;
  tireSize?: string;
  engineOilType?: string;
  engineOilQuarts?: number;
}

export interface InventoryItem {
  id: string;
  code: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  unitPrice: number;
  supplierId?: string; // Optional reference to their supplier
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  type: 'Partes' | 'Servicios' | 'Combustible' | 'Mixto';
}

export interface PurchaseOrderItem {
  itemId: string;
  name: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
}

export interface ShortageReport {
  id: string;
  poId: string;
  poNumber: string;
  invoiceNumber: string;
  date: string;
  missingItems: {
    itemId: string;
    name: string;
    ordered: number;
    received: number;
    missing: number;
  }[];
  remarks: string;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string; // e.g. OC-001
  supplierId: string;
  status: 'Pendiente' | 'Recibido' | 'Recibido_Parcial';
  date: string; // YYYY-MM-DD
  items: PurchaseOrderItem[];
  totalAmount: number;
  invoiceNumber?: string;
  receivedDate?: string;
  shortageReport?: ShortageReport;
}

export type MaintenanceType = 'Preventivo' | 'Correctivo';

export type MaintenanceStatus = 'Programado' | 'En Proceso' | 'Completado' | 'Cancelado';

export interface UsedPiece {
  pieceId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface MaintenanceService {
  id: string;
  vehicleId: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  date: string; // YYYY-MM-DD
  description: string;
  usedPieces: UsedPiece[];
  totalCost: number;
  technician: string;
}

export interface FuelDeliveryLog {
  id: string;
  date: string;
  gallons: number;
  cost: number;
  driverName: string;
  fuelType?: FuelType;
}

export interface FuelAssignment {
  id: string;
  vehicleId: string;
  weekLabel: string; // e.g., "Semana 22 - May 2026"
  allowedGallons: number; // Weekly quota
  consumedGallons: number; // Sum of logs for this assignment
  logs: FuelDeliveryLog[];
}

export interface FuelTank {
  id: string;
  name: string;
  fuelType: FuelType;
  capacityGallons: number;
  currentGallons: number;
  criticalLevelGallons: number;
  criticalPulseLevelGallons?: number;
}

export interface SystemConfig {
  companyName: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  customPrintNote: string;
}

export type PermissionLevel = 'no_acceso' | 'consulta' | 'completo';

export interface AccessProfile {
  id: string;
  name: string;
  permissions: {
    resumen: PermissionLevel;
    vehiculos: PermissionLevel;
    almacen: PermissionLevel;
    mantenimiento: PermissionLevel;
    combustible: PermissionLevel;
    reportes: PermissionLevel;
    configuracion: PermissionLevel;
  };
}

export interface SystemUser {
  id: string;
  name: string;
  phone: string;
  department: string;
  position: string;
  email: string;
  password: string; // Min 8 characters
  profileId: string; // References AccessProfile.id
}

export interface AuditEvent {
  id: string;
  userId: string;
  userName: string;
  userPosition?: string;
  action: string;
  timestamp: string;
}



