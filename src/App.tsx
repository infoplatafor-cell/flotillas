import React, { useState, useEffect } from 'react';
import { Vehicle, InventoryItem, MaintenanceService, FuelAssignment, FuelDeliveryLog, MaintenanceStatus, UsedPiece, Supplier, PurchaseOrder, FuelTank, SystemConfig, AccessProfile, SystemUser, AuditEvent } from './types';
import { 
  INITIAL_VEHICLES, 
  INITIAL_INVENTORY, 
  INITIAL_MAINTENANCE, 
  INITIAL_FUEL 
} from './initialData';

// Component Imports
import Dashboard from './components/Dashboard';
import VehiclesList from './components/VehiclesList';
import InventoryManager from './components/InventoryManager';
import MaintenanceManager from './components/MaintenanceManager';
import FuelManager from './components/FuelManager';
import ReportsManager from './components/ReportsManager';
import ConfigManager from './components/ConfigManager';

// Icon Imports
import { 
  BarChart3, 
  Car, 
  Package, 
  Wrench, 
  Fuel, 
  Settings,
  HelpCircle,
  TrendingUp,
  RotateCcw
} from 'lucide-react';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('resumen');

  // Core Persistence States
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [services, setServices] = useState<MaintenanceService[]>([]);
  const [fuelAssignments, setFuelAssignments] = useState<FuelAssignment[]>([]);
  
  // Supplier and Purchase Order States
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);

  // Fuel Storage Tanks (Cisternas) State
  const [fuelTanks, setFuelTanks] = useState<FuelTank[]>([]);

  // System Configuration & Permissions states
  const [systemConfig, setSystemConfig] = useState<SystemConfig>({
    companyName: 'Servicios de Flotas Continental',
    logoUrl: 'https://images.unsplash.com/photo-1516542076529-1ea3854896f2?auto=format&fit=crop&q=85&w=200',
    address: 'Av. Las Américas, No. 450, Santo Domingo, RD',
    phone: '+1 (809) 222-3344',
    email: 'contacto@flotascontinental.com',
    website: 'www.flotascontinental.com',
    customPrintNote: '¡Atención! Este reporte es de carácter confidencial e institucional. Todo ordenamiento técnico debe contar con firmas conformes del supervisor y técnico asignado.'
  });
  const [accessProfiles, setAccessProfiles] = useState<AccessProfile[]>([]);
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);


  // Default suppliers database seeding
  const INITIAL_SUPPLIERS: Supplier[] = [
    { id: 'sup-1', name: 'Distribuidora Automotriz del Norte', contactName: 'Juan Pérez', phone: '+1 (809) 555-0123', email: 'ventas@autonorte.com', type: 'Partes' },
    { id: 'sup-2', name: 'Petróleos Nacionales S.A. (PENSA)', contactName: 'Ing. Diana Gómez', phone: '+1 (809) 555-0199', email: 'corporativo@pensa.com.do', type: 'Combustible' },
    { id: 'sup-3', name: 'Taller y Torno Industrial', contactName: 'Pedro Regalado', phone: '+1 (809) 555-0180', email: 'administracion@tallertorno.com', type: 'Servicios' }
  ];

  // Load from LocalStorage or seed initial data
  useEffect(() => {
    const savedVehicles = localStorage.getItem('fleet_vehicles');
    const savedInventory = localStorage.getItem('fleet_inventory');
    const savedServices = localStorage.getItem('fleet_services');
    const savedFuel = localStorage.getItem('fleet_fuel');
    const savedSuppliers = localStorage.getItem('fleet_suppliers');
    const savedPurchaseOrders = localStorage.getItem('fleet_purchase_orders');

    if (savedVehicles) {
      setVehicles(JSON.parse(savedVehicles));
    } else {
      setVehicles(INITIAL_VEHICLES);
      localStorage.setItem('fleet_vehicles', JSON.stringify(INITIAL_VEHICLES));
    }

    if (savedInventory) {
      const parsedInv = JSON.parse(savedInventory) as InventoryItem[];
      // Seed missing supplierId with default helper for existing items if they don't have one
      const seeded = parsedInv.map(item => {
        if (!item.supplierId) {
          // Default i-3 to PENSA (fuel/lubes), others to Norte (parts)
          return { ...item, supplierId: item.category === 'Lubricantes' ? 'sup-2' : 'sup-1' };
        }
        return item;
      });
      setInventory(seeded);
    } else {
      const seededInventory = INITIAL_INVENTORY.map(item => ({
        ...item,
        supplierId: item.category === 'Lubricantes' ? 'sup-2' : 'sup-1'
      }));
      setInventory(seededInventory);
      localStorage.setItem('fleet_inventory', JSON.stringify(seededInventory));
    }

    if (savedServices) {
      setServices(JSON.parse(savedServices));
    } else {
      setServices(INITIAL_MAINTENANCE);
      localStorage.setItem('fleet_services', JSON.stringify(INITIAL_MAINTENANCE));
    }

    if (savedFuel) {
      setFuelAssignments(JSON.parse(savedFuel));
    } else {
      setFuelAssignments(INITIAL_FUEL);
      localStorage.setItem('fleet_fuel', JSON.stringify(INITIAL_FUEL));
    }

    if (savedSuppliers) {
      setSuppliers(JSON.parse(savedSuppliers));
    } else {
      setSuppliers(INITIAL_SUPPLIERS);
      localStorage.setItem('fleet_suppliers', JSON.stringify(INITIAL_SUPPLIERS));
    }

    if (savedPurchaseOrders) {
      setPurchaseOrders(JSON.parse(savedPurchaseOrders));
    } else {
      setPurchaseOrders([]);
      localStorage.setItem('fleet_purchase_orders', JSON.stringify([]));
    }

    const savedTanks = localStorage.getItem('fleet_tanks');
    if (savedTanks) {
      setFuelTanks(JSON.parse(savedTanks));
    } else {
      const initialTanks: FuelTank[] = [
        { id: 'tank-1', name: 'Cisterna Principal Gasolina Regular', fuelType: 'Gasolina Regular', capacityGallons: 5000, currentGallons: 4200, criticalLevelGallons: 1000 },
        { id: 'tank-2', name: 'Cisterna Diésel Alta Capacidad', fuelType: 'Diesel', capacityGallons: 8000, currentGallons: 1100, criticalLevelGallons: 1500 },
        { id: 'tank-3', name: 'Cisterna Auxiliar Gasolina Premium', fuelType: 'Gasolina Premium', capacityGallons: 3000, currentGallons: 2500, criticalLevelGallons: 800 }
      ];
      setFuelTanks(initialTanks);
      localStorage.setItem('fleet_tanks', JSON.stringify(initialTanks));
    }

    const savedConfig = localStorage.getItem('fleet_system_config');
    if (savedConfig) {
      setSystemConfig(JSON.parse(savedConfig));
    } else {
      const defaultConfig: SystemConfig = {
        companyName: 'Servicios de Flotas Continental',
        logoUrl: 'https://images.unsplash.com/photo-1516542076529-1ea3854896f2?auto=format&fit=crop&q=85&w=200',
        address: 'Av. Las Américas, No. 450, Santo Domingo, RD',
        phone: '+1 (809) 222-3344',
        email: 'contacto@flotascontinental.com',
        website: 'www.flotascontinental.com',
        customPrintNote: '¡Atención! Este reporte es de carácter confidencial e institucional. Todo ordenamiento técnico debe contar con firmas conformes del supervisor y técnico asignado.'
      };
      setSystemConfig(defaultConfig);
      localStorage.setItem('fleet_system_config', JSON.stringify(defaultConfig));
    }

    const savedProfiles = localStorage.getItem('fleet_access_profiles');
    let loadedProfiles: AccessProfile[] = [];
    if (savedProfiles) {
      loadedProfiles = JSON.parse(savedProfiles);
      setAccessProfiles(loadedProfiles);
    } else {
      const defaultProfiles: AccessProfile[] = [
        {
          id: 'prof-admin',
          name: 'Administrador',
          permissions: {
            resumen: 'completo',
            vehiculos: 'completo',
            almacen: 'completo',
            mantenimiento: 'completo',
            combustible: 'completo',
            reportes: 'completo',
            configuracion: 'completo'
          }
        },
        {
          id: 'prof-consulta',
          name: 'Consulta General',
          permissions: {
            resumen: 'consulta',
            vehiculos: 'consulta',
            almacen: 'consulta',
            mantenimiento: 'consulta',
            combustible: 'consulta',
            reportes: 'consulta',
            configuracion: 'no_acceso'
          }
        },
        {
          id: 'prof-taller',
          name: 'Jefe de Taller',
          permissions: {
            resumen: 'completo',
            vehiculos: 'completo',
            almacen: 'completo',
            mantenimiento: 'completo',
            combustible: 'consulta',
            reportes: 'consulta',
            configuracion: 'no_acceso'
          }
        }
      ];
      loadedProfiles = defaultProfiles;
      setAccessProfiles(defaultProfiles);
      localStorage.setItem('fleet_access_profiles', JSON.stringify(defaultProfiles));
    }

    const savedUsers = localStorage.getItem('fleet_system_users');
    let loadedUsers: SystemUser[] = [];
    if (savedUsers) {
      loadedUsers = JSON.parse(savedUsers);
      setSystemUsers(loadedUsers);
    } else {
      const defaultUsers: SystemUser[] = [
        {
          id: 'user-admin',
          name: 'Administrador Maestro',
          phone: '+1 (809) 333-4455',
          department: 'Tecnología',
          position: 'Director Técnico de Flotas',
          email: 'admin@flotas.com',
          password: 'admin1234',
          profileId: 'prof-admin'
        },
        {
          id: 'u-jefe',
          name: 'Ing. Carlos Mendoza',
          phone: '+1 (809) 555-0123',
          department: 'Mantenimiento',
          position: 'Supervisor de Taller',
          email: 'carlos@flotas.com',
          password: 'carlos1234',
          profileId: 'prof-taller'
        },
        {
          id: 'u-visit',
          name: 'Auditor Externo',
          phone: '+1 (809) 777-8899',
          department: 'Contabilidad',
          position: 'Auditor Financiero',
          email: 'auditor@flotas.com',
          password: 'auditor1234',
          profileId: 'prof-consulta'
        }
      ];
      loadedUsers = defaultUsers;
      setSystemUsers(defaultUsers);
      localStorage.setItem('fleet_system_users', JSON.stringify(defaultUsers));
    }

    const savedCurrentUser = localStorage.getItem('fleet_current_user');
    if (savedCurrentUser) {
      setCurrentUser(JSON.parse(savedCurrentUser));
    } else {
      const defaultAdminUser = loadedUsers.find(u => u.id === 'user-admin') || loadedUsers[0];
      if (defaultAdminUser) {
        setCurrentUser(defaultAdminUser);
        localStorage.setItem('fleet_current_user', JSON.stringify(defaultAdminUser));
      }
    }

    const savedAuditLogs = localStorage.getItem('fleet_audit_logs');
    if (savedAuditLogs) {
      setAuditLogs(JSON.parse(savedAuditLogs));
    } else {
      const initialLogs: AuditEvent[] = [
        {
          id: 'log-1',
          userId: 'user-admin',
          userName: 'Administrador Maestro',
          userPosition: 'Director Técnico de Flotas',
          action: 'Se inició el sistema y se migraron las configuraciones principales del sistema.',
          timestamp: new Date(Date.now() - 3.5 * 3600000).toISOString()
        },
        {
          id: 'log-2',
          userId: 'u-jefe',
          userName: 'Ing. Carlos Mendoza',
          userPosition: 'Supervisor de Taller',
          action: 'Se programó mantenimiento correctivo para el vehículo FL-102.',
          timestamp: new Date(Date.now() - 2.1 * 3600000).toISOString()
        },
        {
          id: 'log-3',
          userId: 'user-admin',
          userName: 'Administrador Maestro',
          userPosition: 'Director Técnico de Flotas',
          action: 'Se creó una nueva Orden de Compra (OC-101) para Distribuidora Automotriz del Norte.',
          timestamp: new Date(Date.now() - 1.2 * 3600000).toISOString()
        },
        {
          id: 'log-4',
          userId: 'u-visit',
          userName: 'Auditor Externo',
          userPosition: 'Auditor Financiero',
          action: 'Consulta y exportación del consolidado mensual de reportes de combustible.',
          timestamp: new Date(Date.now() - 0.5 * 3600000).toISOString()
        }
      ];
      setAuditLogs(initialLogs);
      localStorage.setItem('fleet_audit_logs', JSON.stringify(initialLogs));
    }
  }, []);

  // Sync to state to LocalStorage
  const saveVehiclesToLocal = (updated: Vehicle[]) => {
    setVehicles(updated);
    localStorage.setItem('fleet_vehicles', JSON.stringify(updated));
  };

  const saveInventoryToLocal = (updated: InventoryItem[]) => {
    setInventory(updated);
    localStorage.setItem('fleet_inventory', JSON.stringify(updated));
  };

  const saveServicesToLocal = (updated: MaintenanceService[]) => {
    setServices(updated);
    localStorage.setItem('fleet_services', JSON.stringify(updated));
  };

  const saveFuelToLocal = (updated: FuelAssignment[]) => {
    setFuelAssignments(updated);
    localStorage.setItem('fleet_fuel', JSON.stringify(updated));
  };

  const saveSuppliersToLocal = (updated: Supplier[]) => {
    setSuppliers(updated);
    localStorage.setItem('fleet_suppliers', JSON.stringify(updated));
  };

  const savePurchaseOrdersToLocal = (updated: PurchaseOrder[]) => {
    setPurchaseOrders(updated);
    localStorage.setItem('fleet_purchase_orders', JSON.stringify(updated));
  };

  const saveFuelTanksToLocal = (updated: FuelTank[]) => {
    setFuelTanks(updated);
    localStorage.setItem('fleet_tanks', JSON.stringify(updated));
  };

  const saveSystemConfigToLocal = (updated: SystemConfig) => {
    setSystemConfig(updated);
    localStorage.setItem('fleet_system_config', JSON.stringify(updated));
  };

  const saveAccessProfilesToLocal = (updated: AccessProfile[]) => {
    setAccessProfiles(updated);
    localStorage.setItem('fleet_access_profiles', JSON.stringify(updated));
  };

  const saveSystemUsersToLocal = (updated: SystemUser[]) => {
    setSystemUsers(updated);
    localStorage.setItem('fleet_system_users', JSON.stringify(updated));
  };

  const saveCurrentUserToLocal = (user: SystemUser | null) => {
    setCurrentUser(user);
    if (user) {
      localStorage.setItem('fleet_current_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('fleet_current_user');
    }
  };

  const logEvent = (action: string, specificUser?: SystemUser | null) => {
    const activeUser = specificUser !== undefined ? specificUser : currentUser;
    const newEvent: AuditEvent = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: activeUser?.id || 'invitado',
      userName: activeUser?.name || 'Invitado de Consulta',
      userPosition: activeUser?.position || 'Anónimo',
      action,
      timestamp: new Date().toISOString()
    };
    
    setAuditLogs(prev => {
      const updated = [newEvent, ...prev].slice(0, 50);
      localStorage.setItem('fleet_audit_logs', JSON.stringify(updated));
      return updated;
    });
  };


  // ----------------------------------------------------
  // ADMINISTRATIVE OPERATORS & SESSION CONTROL
  // ----------------------------------------------------
  const handleUpdateConfig = (updated: SystemConfig) => {
    saveSystemConfigToLocal(updated);
    logEvent(`Se actualizó la configuración de la empresa a "${updated.companyName}"`);
  };

  const handleAddProfile = (profile: AccessProfile) => {
    const updated = [...accessProfiles, profile];
    saveAccessProfilesToLocal(updated);
    logEvent(`Se creó el perfil de acceso "${profile.name}"`);
  };

  const handleEditProfile = (profile: AccessProfile) => {
    const updated = accessProfiles.map(p => p.id === profile.id ? profile : p);
    saveAccessProfilesToLocal(updated);
    logEvent(`Se editó el perfil de acceso "${profile.name}"`);
  };

  const handleDeleteProfile = (id: string) => {
    const profile = accessProfiles.find(p => p.id === id);
    const updated = accessProfiles.filter(p => p.id !== id);
    saveAccessProfilesToLocal(updated);
    logEvent(`Se eliminó el perfil de acceso: ${profile?.name || 'ID ' + id}`);
  };

  const handleAddUser = (user: SystemUser) => {
    const updated = [...systemUsers, user];
    saveSystemUsersToLocal(updated);
    logEvent(`Se registró el usuario "${user.name}" (Perfil: ${user.position})`);
  };

  const handleEditUser = (user: SystemUser) => {
    const updated = systemUsers.map(u => u.id === user.id ? user : u);
    saveSystemUsersToLocal(updated);
    if (currentUser && currentUser.id === user.id) {
      saveCurrentUserToLocal(user);
    }
    logEvent(`Se actualizó la información del usuario "${user.name}"`);
  };

  const handleDeleteUser = (id: string) => {
    const userObj = systemUsers.find(u => u.id === id);
    const updated = systemUsers.filter(u => u.id !== id);
    saveSystemUsersToLocal(updated);
    logEvent(`Se eliminó el usuario: ${userObj ? userObj.name : id}`);
  };

  const handleLogin = (email: string, password: string): boolean => {
    const user = systemUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (user) {
      saveCurrentUserToLocal(user);
      logEvent('Inicio de sesión exitoso', user);
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    if (currentUser) {
      logEvent('Cierre de sesión', currentUser);
    }
    saveCurrentUserToLocal(null);
  };

  // ----------------------------------------------------
  // VEHICLE OPERATORS
  // ----------------------------------------------------
  const handleAddVehicle = (newVehicle: Omit<Vehicle, 'id'>) => {
    const created: Vehicle = {
      ...newVehicle,
      id: `v-${Date.now()}`
    };
    const updated = [created, ...vehicles];
    saveVehiclesToLocal(updated);

    // Automatically provision a default fuel assignment weekly quota of 30 gallons
    const hasFuel = fuelAssignments.some(fa => fa.vehicleId === created.id);
    if (!hasFuel) {
      const defaultFuel: FuelAssignment = {
        id: `f-${Date.now()}`,
        vehicleId: created.id,
        weekLabel: 'Semana 22 (Mayo 2026)',
        allowedGallons: 30,
        consumedGallons: 0,
        logs: []
      };
      saveFuelToLocal([defaultFuel, ...fuelAssignments]);
    }
    logEvent(`Se registró un nuevo vehículo en flota: ${created.brand} ${created.model} (${created.code})`);
  };

  const handleEditVehicle = (updatedVehicle: Vehicle) => {
    const updated = vehicles.map(v => v.id === updatedVehicle.id ? updatedVehicle : v);
    saveVehiclesToLocal(updated);
    logEvent(`Se editó la ficha técnica del vehículo ${updatedVehicle.brand} ${updatedVehicle.model} (${updatedVehicle.code})`);
  };

  const handleDeleteVehicle = (id: string) => {
    const vehicleObj = vehicles.find(v => v.id === id);
    const updated = vehicles.filter(v => v.id !== id);
    saveVehiclesToLocal(updated);
    
    // Also remove fuel allocation
    const updatedFuel = fuelAssignments.filter(fa => fa.vehicleId !== id);
    saveFuelToLocal(updatedFuel);

    // Also delete services associated
    const updatedServices = services.filter(s => s.vehicleId !== id);
    saveServicesToLocal(updatedServices);
    logEvent(`Se eliminó de la flota el vehículo: ${vehicleObj ? vehicleObj.brand + ' ' + vehicleObj.model + ' (' + vehicleObj.code + ')' : 'ID ' + id}`);
  };

  // ----------------------------------------------------
  // BODEGA / INVENTORY OPERATORS
  // ----------------------------------------------------
  const handleAddItem = (newItem: Omit<InventoryItem, 'id'>) => {
    const created: InventoryItem = {
      ...newItem,
      id: `i-${Date.now()}`
    };
    const updated = [created, ...inventory];
    saveInventoryToLocal(updated);
    logEvent(`Se agregó un nuevo repuesto al almacén: ${created.name} (Cód: ${created.code}) con stock inicial ${created.stock}`);
  };

  const handleUpdateStock = (id: string, newStock: number) => {
    const itemObj = inventory.find(i => i.id === id);
    const updated = inventory.map(item => item.id === id ? { ...item, stock: newStock } : item);
    saveInventoryToLocal(updated);
    logEvent(`Se actualizó el stock del repuesto "${itemObj?.name || id}" a ${newStock} unidades`);
  };

  const handleEditItem = (item: InventoryItem) => {
    const updated = inventory.map(i => i.id === item.id ? item : i);
    saveInventoryToLocal(updated);
    logEvent(`Se editó la ficha del repuesto: ${item.name} (Cód: ${item.code})`);
  };

  const handleBatchImportItems = (newItemList: Omit<InventoryItem, 'id'>[]) => {
    const updated = [...inventory];
    newItemList.forEach((incoming, index) => {
      const existingIdx = updated.findIndex(
        x => x.code.trim().toUpperCase() === incoming.code.trim().toUpperCase()
      );
      if (existingIdx > -1) {
        // Merge & update existing item attributes
        updated[existingIdx] = {
          ...updated[existingIdx],
          name: incoming.name || updated[existingIdx].name,
          category: incoming.category || updated[existingIdx].category,
          stock: incoming.stock !== undefined ? Number(incoming.stock) : updated[existingIdx].stock,
          minStock: incoming.minStock !== undefined ? Number(incoming.minStock) : updated[existingIdx].minStock,
          unitPrice: incoming.unitPrice !== undefined ? Number(incoming.unitPrice) : updated[existingIdx].unitPrice,
          supplierId: incoming.supplierId || updated[existingIdx].supplierId
        };
      } else {
        // Create new item
        const created: InventoryItem = {
          ...incoming,
          id: `i-${Date.now()}-${index}-${Math.floor(100 + Math.random() * 900)}`,
          stock: Number(incoming.stock || 0),
          minStock: Number(incoming.minStock || 5),
          unitPrice: Number(incoming.unitPrice || 0)
        };
        updated.push(created);
      }
    });
    saveInventoryToLocal(updated);
    logEvent(`Se importaron ${newItemList.length} repuestos en lote mediante archivo de importación CSV.`);
  };

  // ----------------------------------------------------
  // REPARACIONES / MAINTENANCE OPERATORS
  // ----------------------------------------------------
  const handleAddService = (newService: Omit<MaintenanceService, 'id'>) => {
    const created: MaintenanceService = {
      ...newService,
      id: `m-${Date.now()}`
    };
    const updated = [created, ...services];
    saveServicesToLocal(updated);

    // Automatically adjust vehicle status if scheduled now
    const vehicleObj = vehicles.find(v => v.id === newService.vehicleId);
    if (newService.status === 'En Proceso') {
      const updatedVehicles = vehicles.map(v => 
        v.id === newService.vehicleId ? { ...v, status: 'En Mantenimiento' as const } : v
      );
      saveVehiclesToLocal(updatedVehicles);
    }
    logEvent(`Se programó orden de servicio (${newService.type}) para el vehículo ${vehicleObj?.code || 'ID ' + newService.vehicleId}: "${newService.description}"`);
  };

  const handleUpdateServiceStatus = (id: string, newStatus: MaintenanceStatus) => {
    const serviceObj = services.find(s => s.id === id);
    const vehicleObj = vehicles.find(v => v.id === serviceObj?.vehicleId);
    const updated = services.map(s => {
      if (s.id === id) {
        // Transition vehicle status based on service transitions
        const serviceVehicle = vehicles.find(v => v.id === s.vehicleId);
        if (serviceVehicle) {
          let nextVehicleStatus = serviceVehicle.status;
          if (newStatus === 'En Proceso') {
            nextVehicleStatus = 'En Mantenimiento';
          } else if (newStatus === 'Completado') {
            nextVehicleStatus = 'Disponible';
          }
          
          if (nextVehicleStatus !== serviceVehicle.status) {
            const updatedVehicles = vehicles.map(v => 
              v.id === s.vehicleId ? { ...v, status: nextVehicleStatus } : v
            );
            saveVehiclesToLocal(updatedVehicles);
          }
        }
        return { ...s, status: newStatus };
      }
      return s;
    });
    saveServicesToLocal(updated);
    logEvent(`Se cambió el estado de la órden de trabajo (${vehicleObj?.code || ''}) a: "${newStatus}"`);
  };

  const handleAddPartsToService = (id: string, usedPieces: UsedPiece[], costBonus: number) => {
    // 1. Calculate parts total price
    const partsTotalCost = usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);

    // 2. We must deduct quantity from current stocked warehouse
    let warehouseUpdated = [...inventory];
    const previousService = services.find(s => s.id === id);

    // Revert previous deductions to prevent inventory issues if they modify allocated parts
    if (previousService && previousService.usedPieces.length > 0) {
      previousService.usedPieces.forEach(prevPiece => {
        warehouseUpdated = warehouseUpdated.map(inv => {
          if (inv.id === prevPiece.pieceId) {
            return { ...inv, stock: inv.stock + prevPiece.quantity };
          }
          return inv;
        });
      });
    }

    // Apply new quantity deductions from stock
    usedPieces.forEach(newPiece => {
      warehouseUpdated = warehouseUpdated.map(inv => {
        if (inv.id === newPiece.pieceId) {
          return { ...inv, stock: Math.max(0, inv.stock - newPiece.quantity) };
        }
        return inv;
      });
    });

    // Save updated inventory back
    saveInventoryToLocal(warehouseUpdated);

    // 3. Update Service with pieces and totalCost
    const updatedServices = services.map(s => {
      if (s.id === id) {
        // Labor fee base (keeps previous base + standard increment)
        const currentBase = s.totalCost - (previousService ? previousService.usedPieces.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0) : 0);
        return {
          ...s,
          usedPieces,
          totalCost: currentBase + partsTotalCost + Number(costBonus)
        };
      }
      return s;
    });

    saveServicesToLocal(updatedServices);
    const serviceVehicle = previousService ? vehicles.find(v => v.id === previousService.vehicleId) : null;
    logEvent(`Se asignaron ${usedPieces.length} repuestos a la orden de mantenimiento (${serviceVehicle?.code || 'ID ' + id}) por valor de $${partsTotalCost.toFixed(2)}`);
  };

  const handleDeleteService = (id: string) => {
    // Revert inventory stocks if we delete service that had allocated parts
    const serviceToDelete = services.find(s => s.id === id);
    if (serviceToDelete && serviceToDelete.usedPieces.length > 0) {
      let warehouseUpdated = [...inventory];
      serviceToDelete.usedPieces.forEach(piece => {
        warehouseUpdated = warehouseUpdated.map(inv => {
          if (inv.id === piece.pieceId) {
            return { ...inv, stock: inv.stock + piece.quantity };
          }
          return inv;
        });
      });
      saveInventoryToLocal(warehouseUpdated);
    }

    const updated = services.filter(s => s.id !== id);
    saveServicesToLocal(updated);
    logEvent(`Se eliminó la órden de trabajo para el vehículo con ID ${serviceToDelete?.vehicleId || id}`);
  };

  // ----------------------------------------------------
  // SUPLIDORES Y ORDENES DE COMPRA OPERATORS
  // ----------------------------------------------------
  const handleAddSupplier = (newSupplier: Omit<Supplier, 'id'>) => {
    const created: Supplier = {
      ...newSupplier,
      id: `sup-${Date.now()}`
    };
    const updated = [created, ...suppliers];
    saveSuppliersToLocal(updated);
    logEvent(`Se registró un nuevo suplidor: "${created.name}"`);
  };

  const handleEditSupplier = (supplier: Supplier) => {
    const updated = suppliers.map(s => s.id === supplier.id ? supplier : s);
    saveSuppliersToLocal(updated);
    logEvent(`Se editó la información del suplidor: "${supplier.name}"`);
  };

  const handleDeleteSupplier = (id: string) => {
    const supplierObj = suppliers.find(s => s.id === id);
    const updated = suppliers.filter(s => s.id !== id);
    saveSuppliersToLocal(updated);
    logEvent(`Se eliminó el suplidor: "${supplierObj?.name || id}"`);
  };

  const handleAddPurchaseOrder = (newPO: Omit<PurchaseOrder, 'id' | 'orderNumber'>) => {
    const nextNum = purchaseOrders.length + 1;
    const orderNumber = `OC-${String(nextNum).padStart(3, '0')}`;
    const created: PurchaseOrder = {
      ...newPO,
      id: `po-${Date.now()}`,
      orderNumber
    };
    const updated = [created, ...purchaseOrders];
    savePurchaseOrdersToLocal(updated);
    
    const supplierObj = suppliers.find(s => s.id === newPO.supplierId);
    logEvent(`Se generó la Orden de Compra: ${orderNumber} para el suplidor "${supplierObj?.name || 'ID ' + newPO.supplierId}" por total de $${newPO.totalAmount.toFixed(2)}`);
    return created;
  };

  const handleUpdatePurchaseOrder = (updatedPO: PurchaseOrder) => {
    const updated = purchaseOrders.map(po => po.id === updatedPO.id ? updatedPO : po);
    savePurchaseOrdersToLocal(updated);
    
    // Check if goods received
    let activityText = `Se actualizó la Orden de Compra ${updatedPO.orderNumber}`;
    if (updatedPO.status === 'Recibido') {
      activityText = `Se recibió mercancía completa para la Orden de Compra ${updatedPO.orderNumber}`;
      
      // Auto supply stocks
      let warehouseUpdated = [...inventory];
      updatedPO.items.forEach(poItem => {
        warehouseUpdated = warehouseUpdated.map(invItem => {
          if (invItem.id === poItem.itemId) {
            return { ...invItem, stock: invItem.stock + poItem.quantityReceived };
          }
          return invItem;
        });
      });
      saveInventoryToLocal(warehouseUpdated);
    } else if (updatedPO.status === 'Recibido_Parcial') {
      activityText = `Se recibió mercancía de forma PARCIAL con reporte de faltante para la Orden de Compra ${updatedPO.orderNumber}`;
      
      // Auto supply sub-stocks
      let warehouseUpdated = [...inventory];
      updatedPO.items.forEach(poItem => {
        warehouseUpdated = warehouseUpdated.map(invItem => {
          if (invItem.id === poItem.itemId) {
            return { ...invItem, stock: invItem.stock + poItem.quantityReceived };
          }
          return invItem;
        });
      });
      saveInventoryToLocal(warehouseUpdated);
    }
    logEvent(activityText);
  };

  // ----------------------------------------------------
  // COMBUSTIBLE / FUEL OPERATORS
  // ----------------------------------------------------
  const handleAddFuelLog = (vehicleId: string, log: Omit<FuelDeliveryLog, 'id'>) => {
    const createdLog: FuelDeliveryLog = {
      ...log,
      id: `fl-${Date.now()}`
    };

    const updated = fuelAssignments.map(fa => {
      if (fa.vehicleId === vehicleId) {
        return {
          ...fa,
          consumedGallons: (fa.consumedGallons || 0) + (createdLog.gallons || 0),
          logs: [createdLog, ...fa.logs]
        };
      }
      return fa;
    });

    saveFuelToLocal(updated);

    // Subtract from matching tanks
    if (log.fuelType) {
      const updatedTanks = fuelTanks.map(t => {
        if (t.fuelType === log.fuelType) {
          return {
            ...t,
            currentGallons: Math.max(0, Number((t.currentGallons - (log.gallons || 0)).toFixed(2)))
          };
        }
        return t;
      });
      saveFuelTanksToLocal(updatedTanks);
    }
    const vehicleObj = vehicles.find(v => v.id === vehicleId);
    logEvent(`Despacho de combustible: se despacharon ${log.gallons} galones (${log.fuelType}) al vehículo ${vehicleObj?.code || vehicleId} para el chófer ${log.driverName}`);
  };

  const handleAddFuelTank = (newTank: Omit<FuelTank, 'id'>) => {
    const created: FuelTank = {
      ...newTank,
      id: `tank-${Date.now()}`
    };
    saveFuelTanksToLocal([...fuelTanks, created]);
    logEvent(`Se registró una nueva cisterna de almacenamiento: "${newTank.name}" (${newTank.fuelType})`);
  };

  const handleEditFuelTank = (updatedTank: FuelTank) => {
    saveFuelTanksToLocal(fuelTanks.map(t => t.id === updatedTank.id ? updatedTank : t));
    logEvent(`Se editó la información de la cisterna de almacenamiento: "${updatedTank.name}"`);
  };

  const handleDeleteFuelTank = (id: string) => {
    const tankObj = fuelTanks.find(t => t.id === id);
    saveFuelTanksToLocal(fuelTanks.filter(t => t.id !== id));
    logEvent(`Se eliminó la cisterna de combustible: "${tankObj?.name || id}"`);
  };

  const handleReceiveFuel = (tankId: string, gallons: number) => {
    const tankObj = fuelTanks.find(t => t.id === tankId);
    saveFuelTanksToLocal(fuelTanks.map(t => {
      if (t.id === tankId) {
        return {
          ...t,
          currentGallons: Math.min(t.capacityGallons, Number((t.currentGallons + gallons).toFixed(2)))
        };
      }
      return t;
    }));
    logEvent(`Recarga de Cisterna: se recibieron ${gallons} galones de combustible en la cisterna "${tankObj?.name || tankId}"`);
  };

  const handleSetQuota = (vehicleId: string, allowedGallons: number, weekLabel: string) => {
    const vehicleObj = vehicles.find(v => v.id === vehicleId);
    const existingIndex = fuelAssignments.findIndex(fa => fa.vehicleId === vehicleId);

    if (existingIndex > -1) {
      // Update existing
      const updated = [...fuelAssignments];
      updated[existingIndex] = {
        ...updated[existingIndex],
        allowedGallons,
        weekLabel
      };
      saveFuelToLocal(updated);
    } else {
      // Create new weekly schedule
      const created: FuelAssignment = {
        id: `f-${Date.now()}`,
        vehicleId,
        weekLabel,
        allowedGallons,
        consumedGallons: 0,
        logs: []
      };
      saveFuelToLocal([created, ...fuelAssignments]);
    }
    logEvent(`Se configuró límite semanal de combustible a ${allowedGallons} galones para el vehículo ${vehicleObj?.code || vehicleId}`);
  };

  // Reset to original mock data function to help testing/clearing mistakes
  const handleResetData = () => {
    if (window.confirm('¿Desea restaurar todos los registros originales de prueba? Se perderán las modificaciones actuales.')) {
      setVehicles(INITIAL_VEHICLES);
      setInventory(INITIAL_INVENTORY);
      setServices(INITIAL_MAINTENANCE);
      setFuelAssignments(INITIAL_FUEL);

      localStorage.setItem('fleet_vehicles', JSON.stringify(INITIAL_VEHICLES));
      localStorage.setItem('fleet_inventory', JSON.stringify(INITIAL_INVENTORY));
      localStorage.setItem('fleet_services', JSON.stringify(INITIAL_MAINTENANCE));
      localStorage.setItem('fleet_fuel', JSON.stringify(INITIAL_FUEL));
      
      setActiveTab('resumen');
    }
  };

  const getPermission = (moduleKey: keyof AccessProfile['permissions']): 'consulta' | 'completo' | 'no_acceso' => {
    if (!currentUser) return 'completo';
    const userProfile = accessProfiles.find(p => p.id === currentUser.profileId);
    if (!userProfile) return 'completo';
    return userProfile.permissions[moduleKey] || 'no_acceso';
  };

  // Automatically redirect user if they lack access to the currently selected tab
  useEffect(() => {
    if (!currentUser) return;
    const userProfile = accessProfiles.find(p => p.id === currentUser.profileId);
    if (!userProfile) return;
    
    const permission = userProfile.permissions[activeTab as keyof AccessProfile['permissions']];
    if (permission === 'no_acceso') {
      const firstAvailableTab = (['resumen', 'vehiculos', 'almacen', 'mantenimiento', 'combustible', 'reportes', 'configuracion'] as const)
        .find(tab => {
          const perm = userProfile.permissions[tab];
          return perm && perm !== 'no_acceso';
        });
      if (firstAvailableTab) {
        setActiveTab(firstAvailableTab);
      }
    }
  }, [currentUser, activeTab, accessProfiles]);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col antialiased relative overflow-x-hidden font-sans">
      
      {/* Decorative Aurora Gradients */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/40 via-transparent to-emerald-950/30 pointer-events-none -z-10"></div>
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none -z-10"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/10 blur-[130px] pointer-events-none -z-10"></div>

      {/* Top Banner & Header */}
      <header className="bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4.5 shadow-lg shrink-0 z-20 relative">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            {systemConfig.logoUrl ? (
              <img 
                src={systemConfig.logoUrl} 
                alt="Logo Empresa" 
                className="w-10 h-10 rounded-xl object-cover ring-2 ring-white/10 shadow-lg"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="p-2.5 bg-indigo-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 ring-4 ring-white/5">
                <Wrench size={22} className="animate-pulse" />
              </div>
            )}
            <div>
              <h1 className="text-sm md:text-base font-heading font-black tracking-tight flex flex-wrap items-center gap-1 uppercase text-white leading-tight">
                {systemConfig.companyName}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                SGM • {systemConfig.phone || 'Sistema Global de Mantenimiento'}
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 w-full lg:w-auto justify-end">
            {/* Navigation Tabs (filtered dynamically based on active user's permissions) */}
            <nav className="flex flex-wrap items-center gap-1 justify-center">
              {getPermission('resumen') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('resumen')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'resumen' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <BarChart3 size={14} /> Resumen
                </button>
              )}

              {getPermission('vehiculos') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('vehiculos')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'vehiculos' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Car size={14} /> Flotilla
                </button>
              )}

              {getPermission('almacen') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('almacen')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'almacen' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Package size={14} /> Almacén
                </button>
              )}

              {getPermission('mantenimiento') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('mantenimiento')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'mantenimiento' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Wrench size={14} /> Mantenimientos
                </button>
              )}

              {getPermission('combustible') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('combustible')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'combustible' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Fuel size={14} /> Combustible
                </button>
              )}

              {getPermission('reportes') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('reportes')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'reportes' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <TrendingUp size={14} /> Reportes
                </button>
              )}

              {getPermission('configuracion') !== 'no_acceso' && (
                <button
                  onClick={() => setActiveTab('configuracion')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    activeTab === 'configuracion' 
                      ? 'bg-white/10 text-white border-white/20 shadow-lg backdrop-blur-md' 
                      : 'text-slate-400 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Settings size={14} /> Configuración
                </button>
              )}
            </nav>

            {/* Quick Sandbox Profile Swapper */}
            <div className="bg-slate-900/80 border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-2 shrink-0">
              <div className="flex flex-col text-right">
                <span className="text-[11px] font-bold text-white leading-tight">
                  {currentUser ? currentUser.name : 'Invitado'}
                </span>
                <span className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">
                  {currentUser ? (accessProfiles.find(p => p.id === currentUser.profileId)?.name || 'Sin Rol') : 'Público'}
                </span>
              </div>
              <select
                value={currentUser?.id || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const foundUsr = systemUsers.find(u => u.id === val);
                  if (foundUsr) {
                    saveCurrentUserToLocal(foundUsr);
                  } else {
                    saveCurrentUserToLocal(null);
                  }
                }}
                className="bg-slate-950 border border-white/10 text-slate-200 text-[10px] rounded px-1.5 py-0.5 outline-none cursor-pointer focus:border-indigo-500 font-medium"
              >
                {systemUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    👤 {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 pb-20 relative z-10">
        
        {activeTab === 'resumen' && (
          <Dashboard 
            vehicles={vehicles}
            inventory={inventory}
            services={services}
            fuelAssignments={fuelAssignments}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'vehiculos' && (
          <VehiclesList 
            vehicles={vehicles}
            onAddVehicle={handleAddVehicle}
            onEditVehicle={handleEditVehicle}
            onDeleteVehicle={handleDeleteVehicle}
            services={services}
            fuelAssignments={fuelAssignments}
            isReadOnly={getPermission('vehiculos') === 'consulta'}
          />
        )}

        {activeTab === 'almacen' && (
          <InventoryManager 
            inventory={inventory}
            onAddItem={handleAddItem}
            onUpdateStock={handleUpdateStock}
            onEditItem={handleEditItem}
            onBatchImportItems={handleBatchImportItems}
            suppliers={suppliers}
            onAddSupplier={handleAddSupplier}
            onEditSupplier={handleEditSupplier}
            onDeleteSupplier={handleDeleteSupplier}
            purchaseOrders={purchaseOrders}
            onAddPurchaseOrder={handleAddPurchaseOrder}
            onUpdatePurchaseOrder={handleUpdatePurchaseOrder}
            services={services}
            isReadOnly={getPermission('almacen') === 'consulta'}
          />
        )}

        {activeTab === 'mantenimiento' && (
          <MaintenanceManager 
            services={services}
            vehicles={vehicles}
            inventory={inventory}
            fuelAssignments={fuelAssignments}
            onAddService={handleAddService}
            onUpdateServiceStatus={handleUpdateServiceStatus}
            onAddPartsToService={handleAddPartsToService}
            onDeleteService={handleDeleteService}
            suppliers={suppliers}
            onAddPurchaseOrder={handleAddPurchaseOrder}
            isReadOnly={getPermission('mantenimiento') === 'consulta'}
          />
        )}

        {activeTab === 'combustible' && (
          <FuelManager 
            fuelAssignments={fuelAssignments}
            vehicles={vehicles}
            onAddLog={handleAddFuelLog}
            onSetQuota={handleSetQuota}
            fuelTanks={fuelTanks}
            onAddFuelTank={handleAddFuelTank}
            onEditFuelTank={handleEditFuelTank}
            onDeleteFuelTank={handleDeleteFuelTank}
            onReceiveFuel={handleReceiveFuel}
            isReadOnly={getPermission('combustible') === 'consulta'}
          />
        )}

        {activeTab === 'reportes' && (
          <ReportsManager 
            vehicles={vehicles}
            services={services}
            fuelAssignments={fuelAssignments}
          />
        )}

        {activeTab === 'configuracion' && (
          <ConfigManager
            systemConfig={systemConfig}
            onUpdateConfig={handleUpdateConfig}
            accessProfiles={accessProfiles}
            onAddProfile={handleAddProfile}
            onEditProfile={handleEditProfile}
            onDeleteProfile={handleDeleteProfile}
            systemUsers={systemUsers}
            onAddUser={handleAddUser}
            onEditUser={handleEditUser}
            onDeleteUser={handleDeleteUser}
            currentUser={currentUser}
            onLogin={handleLogin}
            onLogout={handleLogout}
            auditLogs={auditLogs}
          />
        )}

      </main>

      {/* Footer / Reset action utility */}
      <footer className="bg-white/2 border-t border-white/10 py-5 px-6 mt-auto text-xs text-slate-400 backdrop-blur-xl relative z-20">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 SGM - Sistema de Gestión de Vehículos, Almacén y Suministros. Todos los derechos reservados.</p>
          
          <button
            onClick={handleResetData}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-100 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer text-xs font-semibold"
            title="Surtir o comprar más unidades"
          >
            <RotateCcw size={12} /> Reestablecer Datos de Fábrica
          </button>
        </div>
      </footer>

    </div>
  );
}
