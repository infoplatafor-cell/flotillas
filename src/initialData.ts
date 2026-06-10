import { Vehicle, InventoryItem, MaintenanceService, FuelAssignment } from './types';

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'v-1',
    code: 'SD-051',
    brand: 'Toyota',
    model: 'Corolla',
    type: 'Sedán',
    year: 2022,
    currentMileage: 45200,
    status: 'Disponible',
    fuelType: 'Gasolina Premium',
    chassisNumber: 'JT1BURHE7N3120485',
    insuranceType: 'Seguro Full Premium',
    insuranceExpiryDate: '2027-04-15',
    registrationExpiryDate: '2026-06-10',
    plateNumber: 'A854320',
    color: 'Blanco Perlado',
    photo: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&q=80&w=600',
    tireSize: '205/55 R16',
    engineOilType: '0W-20 Sintético',
    engineOilQuarts: 4.4
  },
  {
    id: 'v-2',
    code: 'CM-102',
    brand: 'Volvo',
    model: 'FH16 - Heavy Duty',
    type: 'Camión',
    year: 2020,
    currentMileage: 128500,
    status: 'En Mantenimiento',
    fuelType: 'Diesel',
    chassisNumber: 'YV2RT40D2LA584321',
    insuranceType: 'S. Civil Carga Extendida',
    insuranceExpiryDate: '2026-11-30',
    registrationExpiryDate: '2027-02-28',
    plateNumber: 'L098412',
    color: 'Azul Real',
    photo: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600',
    tireSize: '315/80 R22.5',
    engineOilType: '15W-40 Multigrado',
    engineOilQuarts: 36
  },
  {
    id: 'v-3',
    code: 'CT-223',
    brand: 'Ford',
    model: 'F-150 Ranger',
    type: 'Camioneta',
    year: 2021,
    currentMileage: 78900,
    status: 'Disponible',
    fuelType: 'Gasolina Regular',
    chassisNumber: '1FTFW1C52MF592184',
    insuranceType: 'Seguro Contra Todo Riesgo',
    insuranceExpiryDate: '2027-02-18',
    registrationExpiryDate: '2026-05-02',
    plateNumber: 'L594321',
    color: 'Gris Boreal',
    photo: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=600',
    tireSize: '265/70 R17',
    engineOilType: '5W-30 Sintético',
    engineOilQuarts: 6.0
  },
  {
    id: 'v-4',
    code: 'AB-404',
    brand: 'Mercedes-Benz',
    model: 'Sprinter',
    type: 'Autobús',
    year: 2019,
    currentMileage: 185000,
    status: 'Disponible',
    fuelType: 'Diesel',
    chassisNumber: 'WD3PF4CC6KP892041',
    insuranceType: 'S. Contra Terceros y Pasajeros',
    insuranceExpiryDate: '2026-09-12',
    registrationExpiryDate: '2026-11-15',
    plateNumber: 'I204958',
    color: 'Plata Metálico',
    photo: 'https://images.unsplash.com/photo-1627041539209-183e9ea71158?auto=format&fit=crop&q=80&w=600',
    tireSize: '235/65 R16C',
    engineOilType: '5W-30 Sintético',
    engineOilQuarts: 12.5
  },
  {
    id: 'v-5',
    code: 'MC-005',
    brand: 'Yamaha',
    model: 'XTZ 150',
    type: 'Motocicleta',
    year: 2023,
    currentMileage: 12400,
    status: 'Fuera de Servicio',
    fuelType: 'Gasolina Regular',
    chassisNumber: '9C2KG2038ND185492',
    insuranceType: 'Ley Básico Obligatorio',
    insuranceExpiryDate: '2026-08-01',
    registrationExpiryDate: '2026-04-12',
    plateNumber: 'K492051',
    color: 'Negro Mate / Azul',
    photo: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&q=80&w=600',
    tireSize: '90/90-19 / 110/90-17',
    engineOilType: '20W-50 4T',
    engineOilQuarts: 1.2
  },
  {
    id: 'v-6',
    code: 'SD-088',
    brand: 'Hyundai',
    model: 'Elantra',
    type: 'Sedán',
    year: 2021,
    currentMileage: 53100,
    status: 'Disponible',
    fuelType: 'Gasolina Premium',
    chassisNumber: '5NPDH4AE9MH483011',
    insuranceType: 'Seguro de Cobertura Total',
    insuranceExpiryDate: '2026-12-15',
    registrationExpiryDate: '2026-06-30',
    plateNumber: 'A938201',
    color: 'Rojo Carmín',
    photo: 'https://images.unsplash.com/photo-1616788494707-ec28f08d05a1?auto=format&fit=crop&q=80&w=600',
    tireSize: '205/55 R16',
    engineOilType: '5W-20 Sintético',
    engineOilQuarts: 4.2
  },
  {
    id: 'v-7',
    code: 'CM-109',
    brand: 'Scania',
    model: 'R450 Trailer',
    type: 'Camión',
    year: 2018,
    currentMileage: 310200,
    status: 'Disponible',
    fuelType: 'Diesel',
    chassisNumber: 'YS2R4X20002840501',
    insuranceType: 'Seguro Global de Flotillas',
    insuranceExpiryDate: '2027-01-10',
    registrationExpiryDate: '2026-05-20',
    plateNumber: 'L284012',
    color: 'Blanco Silice',
    photo: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600',
    tireSize: '295/80 R22.5',
    engineOilType: '15W-40 Premium',
    engineOilQuarts: 38.0
  }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'i-1',
    code: 'FIL-302',
    name: 'Filtro de Aceite Premium',
    category: 'Filtros',
    stock: 25,
    minStock: 10,
    unitPrice: 15.50
  },
  {
    id: 'i-2',
    code: 'FRN-441',
    name: 'Pastillas de Freno Delanteras',
    category: 'Frenos',
    stock: 4, // Warning! Less than minimum stock
    minStock: 8,
    unitPrice: 42.00
  },
  {
    id: 'i-3',
    code: 'ACE-540',
    name: 'Aceite Sintético 5W-30 (1 Galón)',
    category: 'Lubricantes',
    stock: 45,
    minStock: 15,
    unitPrice: 34.99
  },
  {
    id: 'i-4',
    code: 'LLA-295',
    name: 'Neumático Radial 205/55 R16',
    category: 'Llantas',
    stock: 12,
    minStock: 6,
    unitPrice: 89.99
  },
  {
    id: 'i-5',
    code: 'BUJ-012',
    name: 'Bujía de Iridio NGK',
    category: 'Eléctrico',
    stock: 80,
    minStock: 20,
    unitPrice: 8.25
  },
  {
    id: 'i-6',
    code: 'BAT-112',
    name: 'Batería Automotriz 12V 75Ah',
    category: 'Eléctrico',
    stock: 2, // Warning! Less than minimum stock
    minStock: 5,
    unitPrice: 110.00
  },
  {
    id: 'i-7',
    code: 'AMR-881',
    name: 'Amortiguador Hidráulico Trasero',
    category: 'Suspensión',
    stock: 14,
    minStock: 4,
    unitPrice: 65.50
  }
];

export const INITIAL_MAINTENANCE: MaintenanceService[] = [
  {
    id: 'm-1',
    vehicleId: 'v-2',
    type: 'Correctivo',
    status: 'En Proceso',
    date: '2026-05-24',
    description: 'Cambio de pastillas de freno delanteras que presentaban ruido excesivo y rectificado de discos.',
    usedPieces: [
      {
        pieceId: 'i-2',
        name: 'Pastillas de Freno Delanteras',
        quantity: 2,
        unitPrice: 42.00
      }
    ],
    totalCost: 144.00, // Includes 60.00 service fee for example or parts cost sum (84.00 parts + 60.00 service)
    technician: 'Ing. Carlos Mendoza'
  },
  {
    id: 'm-2',
    vehicleId: 'v-1',
    type: 'Preventivo',
    status: 'Completado',
    date: '2026-05-20',
    description: 'Mantenimiento preventivo de los 45k km. Cambio de aceite motor, filtro de aceite y revisión general de niveles.',
    usedPieces: [
      {
        pieceId: 'i-1',
        name: 'Filtro de Aceite Premium',
        quantity: 1,
        unitPrice: 15.50
      },
      {
        pieceId: 'i-3',
        name: 'Aceite Sintético 5W-30 (1 Galón)',
        quantity: 1,
        unitPrice: 34.99
      }
    ],
    totalCost: 90.49, // Parts total 50.49 + 40.00 service fee
    technician: 'Téc. Luis Almonte'
  },
  {
    id: 'm-3',
    vehicleId: 'v-5',
    type: 'Correctivo',
    status: 'Programado',
    date: '2026-05-28',
    description: 'Falla en el sistema de encendido eléctrico. Se requiere diagnóstico y posible reemplazo de batería y bujías.',
    usedPieces: [],
    totalCost: 0,
    technician: 'Ing. Carlos Mendoza'
  }
];

export const INITIAL_FUEL: FuelAssignment[] = [
  {
    id: 'f-1',
    vehicleId: 'v-1',
    weekLabel: 'Semana 22 (Mayo 2026)',
    allowedGallons: 15,
    consumedGallons: 11,
    logs: [
      { id: 'fl-1', date: '2026-05-22', gallons: 6, cost: 31.25, driverName: 'Roberto Gómez', fuelType: 'Gasolina Premium' },
      { id: 'fl-2', date: '2026-05-25', gallons: 5, cost: 25.00, driverName: 'Roberto Gómez', fuelType: 'Gasolina Premium' }
    ]
  },
  {
    id: 'f-2',
    vehicleId: 'v-3',
    weekLabel: 'Semana 22 (Mayo 2026)',
    allowedGallons: 30,
    consumedGallons: 22,
    logs: [
      { id: 'fl-3', date: '2026-05-21', gallons: 13, cost: 62.50, driverName: 'Marcos Pérez', fuelType: 'Gasolina Regular' },
      { id: 'fl-4', date: '2026-05-24', gallons: 9, cost: 43.75, driverName: 'Marcos Pérez', fuelType: 'Gasolina Regular' }
    ]
  },
  {
    id: 'f-3',
    vehicleId: 'v-2',
    weekLabel: 'Semana 22 (Mayo 2026)',
    allowedGallons: 80,
    consumedGallons: 40,
    logs: [
      { id: 'fl-5', date: '2026-05-23', gallons: 40, cost: 187.50, driverName: 'Juan Rodríguez', fuelType: 'Diesel' }
    ]
  },
  {
    id: 'f-4',
    vehicleId: 'v-4',
    weekLabel: 'Semana 22 (Mayo 2026)',
    allowedGallons: 40,
    consumedGallons: 0,
    logs: []
  }
];
