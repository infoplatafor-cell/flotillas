import React, { useState } from 'react';
import { InventoryItem, Supplier, PurchaseOrder, MaintenanceService } from '../types';
import { 
  Package, 
  Plus, 
  Search, 
  AlertTriangle, 
  TrendingDown, 
  ArrowUpRight,
  PlusCircle,
  FolderMinus,
  Edit3,
  Bell,
  Mail,
  Volume2,
  VolumeX,
  Sparkles,
  Check,
  ShieldAlert,
  Users,
  ShoppingCart,
  Truck,
  Upload,
  Download,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';
import SuppliersManager from './SuppliersManager';
import PurchaseOrdersManager from './PurchaseOrdersManager';

interface InventoryManagerProps {
  inventory: InventoryItem[];
  onAddItem: (item: Omit<InventoryItem, 'id'>) => void;
  onUpdateStock: (id: string, newStock: number) => void;
  onEditItem: (item: InventoryItem) => void;
  onBatchImportItems?: (items: Omit<InventoryItem, 'id'>[]) => void;
  suppliers: Supplier[];
  onAddSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  onEditSupplier: (supplier: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  purchaseOrders: PurchaseOrder[];
  onAddPurchaseOrder: (newPO: Omit<PurchaseOrder, 'id' | 'orderNumber'>) => PurchaseOrder;
  onUpdatePurchaseOrder: (po: PurchaseOrder) => void;
  services: MaintenanceService[];
  isReadOnly?: boolean;
}

export default function InventoryManager({ 
  inventory, 
  onAddItem, 
  onUpdateStock,
  onEditItem,
  onBatchImportItems,
  suppliers,
  onAddSupplier,
  onEditSupplier,
  onDeleteSupplier,
  purchaseOrders,
  onAddPurchaseOrder,
  onUpdatePurchaseOrder,
  services,
  isReadOnly = false
}: InventoryManagerProps) {
  // Sub-tab Navigator State
  const [activeSubTab, setActiveSubTab] = useState<'items' | 'suppliers' | 'orders'>('items');

  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [showOnlyLowStock, setShowOnlyLowStock] = useState(false);

  // Form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [errorCode, setErrorCode] = useState('');

  // Fields
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Filtros');
  const [stock, setStock] = useState(0);
  const [minStock, setMinStock] = useState(5);
  const [unitPrice, setUnitPrice] = useState(0);
  const [supplierId, setSupplierId] = useState('');

  // Quick Restock Mode state
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(10);

  // Alerts configuration states
  const [alertEmails, setAlertEmails] = useState(() => {
    return localStorage.getItem('fleet_alert_emails') || 'info.Platafor@gmail.com';
  });
  const [alertAggressiveness, setAlertAggressiveness] = useState<'bajo' | 'medio' | 'alto'>(() => {
    return (localStorage.getItem('fleet_alert_aggressiveness') as 'bajo' | 'medio' | 'alto') || 'medio';
  });
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(() => {
    const saved = localStorage.getItem('fleet_email_alerts_enabled');
    return saved !== 'false';
  });
  const [soundAlertOnZero, setSoundAlertOnZero] = useState(() => {
    const saved = localStorage.getItem('fleet_sound_alert_on_zero');
    return saved === 'true';
  });
  const [isAlertSettingsOpen, setIsAlertSettingsOpen] = useState(false);
  const [alertSaveFeedback, setAlertSaveFeedback] = useState(false);
  const [testAlertActive, setTestAlertActive] = useState(false);
  const [testAlertMessage, setTestAlertMessage] = useState('');

  // CSV Import/Export feature states
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [parsedImportItems, setParsedImportItems] = useState<Omit<InventoryItem, 'id'>[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);

  const handleExportCSV = () => {
    // 0xEF, 0xBB, 0xBF is the BOM for Excel to detect UTF-8
    const headers = ['Código', 'Nombre', 'Categoría', 'Stock', 'MinStock', 'Precio_Unitario', 'Proveedor'];
    const rows = inventory.map(item => {
      const supplier = suppliers.find(s => s.id === item.supplierId);
      return [
        item.code,
        item.name,
        item.category,
        item.stock,
        item.minStock,
        item.unitPrice,
        supplier ? supplier.name : ''
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(v => {
        const valStr = String(v === null || v === undefined ? '' : v);
        if (valStr.includes(',') || valStr.includes(';') || valStr.includes('"') || valStr.includes('\n')) {
          return `"${valStr.replace(/"/g, '""')}"`;
        }
        return valStr;
      }).join(','))
    ].join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Inventario_Flota_Almacen_${new Date().toISOString().slice(0, 10)}.csv`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVImportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.replace(/\r\n/g, '\n').split('\n');
      if (lines.length < 2) {
        setImportErrors(['El archivo está vacío o no contiene suficientes líneas (faltan encabezados o datos).']);
        setParsedImportItems([]);
        return;
      }

      // Check header line for separator selection
      const headerLine = lines[0];
      const countCommas = (headerLine.match(/,/g) || []).length;
      const countSemicolons = (headerLine.match(/;/g) || []).length;
      const separator = countSemicolons > countCommas ? ';' : ',';

      // Helper to split CSV lines safely
      const parseCSVLine = (lineStr: string, delim: string) => {
        const parts: string[] = [];
        let curr = '';
        let inQ = false;
        for (let idx = 0; idx < lineStr.length; idx++) {
          const char = lineStr[idx];
          if (char === '"') {
            inQ = !inQ;
          } else if (char === delim && !inQ) {
            parts.push(curr.trim());
            curr = '';
          } else {
            curr += char;
          }
        }
        parts.push(curr.trim());
        return parts;
      };

      const rawHeaders = parseCSVLine(headerLine, separator);

      // Map indices
      let codeIdx = -1;
      let nameIdx = -1;
      let categoryIdx = -1;
      let stockIdx = -1;
      let minStockIdx = -1;
      let priceIdx = -1;
      let supplierIdx = -1;

      rawHeaders.forEach((col, idx) => {
        const norm = col.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
        if (norm === 'codigo' || norm === 'code' || norm === 'idrepuesto' || norm === 'sku') {
          codeIdx = idx;
        } else if (norm === 'nombre' || norm === 'name' || norm === 'item' || norm === 'descripcion' || norm === 'articulo') {
          nameIdx = idx;
        } else if (norm === 'categoria' || norm === 'category' || norm === 'tipo' || norm === 'grupo') {
          categoryIdx = idx;
        } else if (norm === 'stock' || norm === 'cantidad' || norm === 'existencia' || norm === 'inventario' || norm === 'disponible') {
          stockIdx = idx;
        } else if (norm === 'minstock' || norm === 'stockmin' || norm === 'stockminimo' || norm === 'reserva' || norm === 'minimo') {
          minStockIdx = idx;
        } else if (norm === 'unitprice' || norm === 'precio' || norm === 'costo' || norm === 'preciounitario' || norm === 'costounitario') {
          priceIdx = idx;
        } else if (norm === 'supplierid' || norm === 'idproveedor' || norm === 'proveedor' || norm === 'suplidor' || norm === 'proveedorid' || norm === 'nameproveedor') {
          supplierIdx = idx;
        }
      });

      if (codeIdx === -1) {
        setImportErrors(['No se pudo reconocer la columna requerida "Código" o "codigo". Use un formato con encabezados.']);
        setParsedImportItems([]);
        return;
      }

      const verifiedItems: Omit<InventoryItem, 'id'>[] = [];
      const logs: string[] = [];

      for (let i = 1; i < lines.length; i++) {
        const rawLine = lines[i].trim();
        if (!rawLine) continue;

        const valRow = parseCSVLine(rawLine, separator);
        const codeVal = valRow[codeIdx] ? valRow[codeIdx].trim() : '';
        if (!codeVal) {
          logs.push(`Fila ${i + 1}: Código ausente. Fila omitida.`);
          continue;
        }

        const nameVal = nameIdx > -1 && valRow[nameIdx] ? valRow[nameIdx].trim() : `Repuesto Importado ${codeVal}`;
        let catVal = categoryIdx > -1 && valRow[categoryIdx] ? valRow[categoryIdx].trim() : 'Otro';
        
        // Normalize Category matching
        const matchedCategory = categories.find(c => c.toLowerCase() === catVal.toLowerCase()) || 'Otro';

        const stockStr = stockIdx > -1 && valRow[stockIdx] ? valRow[stockIdx].replace(/[^0-9.-]/g, '') : '10';
        const stockVal = Math.max(0, parseInt(stockStr) || 0);

        const minStockStr = minStockIdx > -1 && valRow[minStockIdx] ? valRow[minStockIdx].replace(/[^0-9.-]/g, '') : '5';
        const minStockVal = Math.max(0, parseInt(minStockStr) || 5);

        const priceStr = priceIdx > -1 && valRow[priceIdx] ? valRow[priceIdx].replace(/[^0-9.-]/g, '') : '0';
        const priceVal = Math.max(0, parseFloat(priceStr) || 0);

        // Map Supplier Name to ID
        let supId: string | undefined = undefined;
        if (supplierIdx > -1 && valRow[supplierIdx]) {
          const fileSup = valRow[supplierIdx].trim();
          const matchedSup = suppliers.find(s => 
            s.id.toLowerCase() === fileSup.toLowerCase() || 
            s.name.toLowerCase() === fileSup.toLowerCase()
          );
          if (matchedSup) {
            supId = matchedSup.id;
          } else if (fileSup) {
            logs.push(`Fila ${i + 1}: Proveedor "${fileSup}" no se encuentra registrado. Se guardará sin enlazar.`);
          }
        }

        verifiedItems.push({
          code: codeVal.toUpperCase(),
          name: nameVal,
          category: matchedCategory,
          stock: stockVal,
          minStock: minStockVal,
          unitPrice: priceVal,
          supplierId: supId
        });
      }

      setParsedImportItems(verifiedItems);
      setImportErrors(logs);
      setImportSuccessMessage(null);
    };

    reader.readAsText(file);
    // Reset file input value so exact same file can be chosen again if needed
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (parsedImportItems.length === 0) return;
    if (onBatchImportItems) {
      onBatchImportItems(parsedImportItems);
      setImportSuccessMessage(`¡Éxito! Se han importado/actualizado correctamente ${parsedImportItems.length} repuestos en la bodega.`);
      setParsedImportItems([]);
      playAlertSound(660, 'sine', 0.2);
    } else {
      setImportErrors(['Error interno: el callback de importación masiva no está disponible en App.tsx.']);
    }
  };

  const [tooltip, setTooltip] = useState<{
    itemId: string;
    x: number;
    y: number;
  } | null>(null);

  const getPieceUsageInfo = (itemId: string) => {
    if (!services || services.length === 0) return null;
    const itemUsedServices = services.filter(service => 
      service.usedPieces?.some(p => p.pieceId === itemId)
    );
    if (itemUsedServices.length === 0) return null;
    
    // Sort descending by date to find the latest
    const sorted = [...itemUsedServices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const latestService = sorted[0];
    const utilizedPiece = latestService.usedPieces.find(p => p.pieceId === itemId);
    
    return {
      date: latestService.date,
      technician: latestService.technician || 'Técnico no especificado',
      description: latestService.description,
      quantity: utilizedPiece ? utilizedPiece.quantity : 0
    };
  };

  const playAlertSound = (pitch = 440, type: OscillatorType = 'sine', duration = 0.15) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = pitch;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.log('Audio not supported or allowed', e);
    }
  };

  const handleSaveAlertSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('fleet_alert_emails', alertEmails);
    localStorage.setItem('fleet_alert_aggressiveness', alertAggressiveness);
    localStorage.setItem('fleet_email_alerts_enabled', String(emailAlertsEnabled));
    localStorage.setItem('fleet_sound_alert_on_zero', String(soundAlertOnZero));
    
    setAlertSaveFeedback(true);
    playAlertSound(580, 'sine', 0.12);
    setTimeout(() => {
      setAlertSaveFeedback(false);
    }, 3000);
  };

  const handleTestAlert = () => {
    if (soundAlertOnZero) {
      playAlertSound(520, 'triangle', 0.15);
      setTimeout(() => playAlertSound(660, 'triangle', 0.25), 150);
    } else {
      playAlertSound(440, 'sine', 0.08);
    }

    if (alertAggressiveness === 'bajo') {
      setTestAlertMessage('Alerta de nivel Bajo. Se muestra un indicador sutil en la pantalla del Almacén sin alterar el flujo visual.');
    } else if (alertAggressiveness === 'medio') {
      setTestAlertMessage('Alerta de nivel Medio. Se despliega el banner amarillo clásico de "Alerta de Reserva Crítica" en el Almacén.');
    } else {
      setTestAlertMessage('🚨 Alerta de nivel Alto (Máxima Prioridad). Renglones de stock en tabla parpadean de color rojo neon de forma insistente, sonora activada y popup lanzado a los correos.');
    }

    setTestAlertActive(true);
    setTimeout(() => {
      setTestAlertActive(false);
    }, 8000);
  };

  const categories = [
    'Filtros',
    'Frenos',
    'Lubricantes',
    'Llantas',
    'Eléctrico',
    'Suspensión',
    'Motor',
    'Otro'
  ];

  const handleOpenAddForm = () => {
    setEditingItem(null);
    setCode(`REP-${Math.floor(100 + Math.random() * 900)}`);
    setName('');
    setCategory('Filtros');
    setStock(10);
    setMinStock(5);
    setUnitPrice(10);
    setSupplierId(suppliers[0]?.id || '');
    setErrorCode('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (item: InventoryItem) => {
    setEditingItem(item);
    setCode(item.code);
    setName(item.name);
    setCategory(item.category);
    setStock(item.stock);
    setMinStock(item.minStock);
    setUnitPrice(item.unitPrice);
    setSupplierId(item.supplierId || '');
    setErrorCode('');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode('');

    if (!code.trim() || !name.trim() || !category) {
      setErrorCode('Todos los campos son obligatorios.');
      return;
    }

    if (stock < 0 || minStock < 0 || unitPrice < 0) {
      setErrorCode('Los números introducidos deben ser mayores o iguales a cero.');
      return;
    }

    if (editingItem) {
      onEditItem({
        id: editingItem.id,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category,
        stock: Number(stock),
        minStock: Number(minStock),
        unitPrice: Number(unitPrice),
        supplierId: supplierId || undefined
      });
    } else {
      // Check code duplicate for new items only
      if (inventory.some(item => item.code.toUpperCase() === code.trim().toUpperCase())) {
        setErrorCode('Ya existe un repuesto con este código de bodega.');
        return;
      }

      onAddItem({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        category,
        stock: Number(stock),
        minStock: Number(minStock),
        unitPrice: Number(unitPrice),
        supplierId: supplierId || undefined
      });
    }

    setIsFormOpen(false);
  };

  const handleQuickRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (restockItem && restockAmount > 0) {
      onUpdateStock(restockItem.id, restockItem.stock + Number(restockAmount));
      setRestockItem(null);
    }
  };

  // Filter lists
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.code.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === 'todos' || item.category === selectedCategory;
    const matchesLowStock = !showOnlyLowStock || (item.stock <= item.minStock);

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  return (
    <div className="space-y-6">
      
      {/* Test Alert Simulator Visual Overlay */}
      {testAlertActive && (
        <div className="fixed top-5 right-5 z-50 max-w-sm bg-[#1e1b4b]/95 border-2 border-rose-500/40 rounded-2xl p-5 shadow-2xl backdrop-blur-xl animate-bounce-short">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-500 text-white rounded-lg animate-pulse shrink-0">
              <Bell size={18} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  Prueba de Alerta: {alertAggressiveness.toUpperCase()}
                </span>
                <button 
                  onClick={() => setTestAlertActive(false)} 
                  className="text-slate-450 hover:text-white text-xs font-bold leading-none cursor-pointer"
                >
                  ×
                </button>
              </div>
              <p className="text-xs font-bold text-white mt-1">Simulación de S.O.S. en Bodega</p>
              <p className="text-[11px] text-slate-300 leading-normal font-sans">
                {testAlertMessage}
              </p>
              
              {emailAlertsEnabled && (
                <div className="pt-2 border-t border-white/5 text-[10px] text-slate-400 flex items-center gap-1">
                  <Mail size={11} className="text-rose-400" />
                  <span className="truncate">Emails notificados: <strong>{alertEmails}</strong></span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-white">Almacén de Piezas y Repuestos</h1>
          <p className="text-xs text-slate-400">Maneje el inventario de materiales e insumos críticos para los servicios mecánicos.</p>
        </div>
        {activeSubTab === 'items' && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-bold px-3.5 py-2 rounded-lg cursor-pointer transition-colors"
              title="Descargar listado actual de bodega en formato CSV"
            >
              <Download size={14} className="text-indigo-400" /> Exportar CSV
            </button>

            {!isReadOnly && (
              <button
                onClick={() => {
                  setIsImportModalOpen(true);
                  setImportSuccessMessage(null);
                  setImportErrors([]);
                  setParsedImportItems([]);
                }}
                className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white text-xs font-bold px-3.5 py-2 rounded-lg cursor-pointer transition-colors"
                title="Importar un archivo CSV para actualizar stock o agregar piezas en lote"
              >
                <Upload size={14} className="text-sky-400" /> Importar CSV
              </button>
            )}

            <button
              onClick={() => setIsAlertSettingsOpen(!isAlertSettingsOpen)}
              className={`flex items-center gap-1.5 border text-xs font-bold px-3 py-2 rounded-lg cursor-pointer transition-all ${
                isAlertSettingsOpen
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-lg shadow-rose-500/15'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              <Bell size={15} className={isAlertSettingsOpen ? "animate-bounce" : ""} /> Configurar Alertas
            </button>
            
            {!isReadOnly && (
              <button
                onClick={handleOpenAddForm}
                className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
              >
                <Plus size={16} /> Agregar Repuesto
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sub-tab Selection Header */}
      <div className="flex border-b border-white/10 gap-2 pb-px shrink-0">
        <button
          onClick={() => {
            setActiveSubTab('items');
            setIsAlertSettingsOpen(false);
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-all flex items-center gap-1.5 focus:outline-none ${
            activeSubTab === 'items'
              ? 'border-indigo-500 text-white font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Package size={14} /> Inventario Físico
        </button>
        <button
          onClick={() => {
            setActiveSubTab('suppliers');
            setIsAlertSettingsOpen(false);
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-all flex items-center gap-1.5 focus:outline-none ${
            activeSubTab === 'suppliers'
              ? 'border-indigo-500 text-white font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users size={14} /> Directorio de Suplidores
        </button>
        <button
          onClick={() => {
            setActiveSubTab('orders');
            setIsAlertSettingsOpen(false);
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 cursor-pointer transition-all flex items-center gap-1.5 relative focus:outline-none ${
            activeSubTab === 'orders'
              ? 'border-indigo-500 text-white font-extrabold'
              : 'border-transparent text-slate-450 hover:text-slate-200'
          }`}
        >
          <ShoppingCart size={14} /> Órdenes de Compra y Entradas
          {purchaseOrders.filter(po => po.status === 'Pendiente').length > 0 && (
            <span className="ml-1 bg-amber-500 text-[10px] font-black text-slate-950 px-1.5 py-0.5 rounded-full animate-pulse">
              {purchaseOrders.filter(po => po.status === 'Pendiente').length}
            </span>
          )}
        </button>
      </div>

      {/* Alert settings collapse card panel */}
      {isAlertSettingsOpen && (
        <div className="bg-white/10 border border-white/10 backdrop-blur-xl p-5 rounded-xl shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Bell className="text-rose-400" size={17} />
              <h3 className="text-sm font-bold text-white font-heading">
                Configuración del Sistema de Alertas de Almacén
              </h3>
            </div>
            <button 
              onClick={() => setIsAlertSettingsOpen(false)} 
              className="text-slate-400 hover:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
            >
              Cerrar
            </button>
          </div>

          <form onSubmit={handleSaveAlertSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Emails targeting */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Correos Electrónicos Destinatarios <span className="text-slate-550 font-normal text-[10px]">(Separados por coma)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400">
                    <Mail size={14} />
                  </span>
                  <input
                    type="text"
                    placeholder="ejemplo@empresa.com, alertas@flota.com"
                    value={alertEmails}
                    onChange={(e) => setAlertEmails(e.target.value)}
                    className="pl-9 pr-4 py-1.5 w-full bg-slate-900/50 border border-white/10 rounded-lg text-xs focus:border-indigo-500/50 outline-none text-slate-100 placeholder-slate-500 font-mono"
                  />
                </div>
              </div>

              {/* Aggressiveness levels selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Nivel de Agresividad de las Notificaciones Visuales
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['bajo', 'medio', 'alto'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setAlertAggressiveness(level)}
                      className={`text-xs font-semibold py-1.5 px-3 rounded-lg border capitalize cursor-pointer transition-all ${
                        alertAggressiveness === level
                          ? level === 'alto'
                            ? 'bg-rose-500/25 text-rose-300 border-rose-500/50 shadow-md shadow-rose-500/10 font-bold'
                            : level === 'medio'
                            ? 'bg-amber-500/25 text-amber-300 border-amber-500/50 shadow-md shadow-amber-500/5 font-bold'
                            : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-300'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Config checkboxes row */}
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 border-t border-white/5">
              <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailAlertsEnabled}
                  onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                  className="rounded text-indigo-500 border-white/20 focus:ring-indigo-500 w-3.5 h-3.5 bg-white/5 cursor-pointer"
                />
                Notificar por correo al bajar de reserva de seguridad
              </label>

              <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundAlertOnZero}
                  onChange={(e) => setSoundAlertOnZero(e.target.checked)}
                  className="rounded text-indigo-500 border-white/20 focus:ring-indigo-500 w-3.5 h-3.5 bg-white/5 cursor-pointer"
                />
                Emitir señal sonora si una existencia disponible llega a cero
              </label>
            </div>

            {/* Actions for settings */}
            <div className="flex justify-between items-center pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleTestAlert}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold py-1.5 px-3.5 rounded-lg border border-slate-700 hover:border-slate-650 cursor-pointer transition-colors"
                title="Lanzar simulación según la configuración actual"
              >
                <Sparkles size={13} className="text-rose-400" /> Probar Alerta
              </button>

              <div className="flex items-center gap-2">
                {alertSaveFeedback && (
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 shrink-0 animate-fade-in">
                    <Check size={14} /> Configuración de alerta guardada
                  </span>
                )}
                <button
                  type="submit"
                  className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-500/10 transition-colors"
                >
                  Guardar Configuración
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {activeSubTab === 'items' && (
        <>
          {/* Warning Box for depleted parts - CONDITIONAL AND DYNAMIC ACCORDING TO AGGRESSIVENESS */}
          {inventory.some(i => i.stock <= i.minStock) && alertAggressiveness !== 'bajo' && (
        alertAggressiveness === 'alto' ? (
          <div className="bg-rose-500/20 border-2 border-rose-500/50 text-white rounded-xl p-5 flex flex-col justify-between gap-4 text-xs backdrop-blur-md animate-pulse shadow-lg shadow-rose-500/10">
            <div className="flex gap-3 items-start">
              <div className="bg-rose-500 p-2 rounded-lg text-white shrink-0 animate-bounce">
                <ShieldAlert size={18} />
              </div>
              <div className="space-y-1">
                <p className="font-extrabold text-rose-300 text-sm tracking-wider uppercase flex items-center gap-1.5 font-heading">
                  ⚠️ ¡ALERTA DE SEGURIDAD MÁXIMA EN BODEGA!
                </p>
                <p className="text-slate-200 mt-1 font-medium leading-relaxed">
                  Piezas críticas han devaluado por debajo del margen absoluto de seguridad establecido. Es obligatorio abastecer existencias lo antes posible para garantizar la operatividad de los talleres mecánicos.
                </p>
                
                {/* Visual List of depleted elements */}
                <div className="pt-2.5 flex flex-wrap gap-2">
                  {inventory.filter(i => i.stock <= i.minStock).map(i => (
                    <span key={i.id} className="bg-slate-950/80 border border-rose-500/35 text-rose-300 font-mono font-bold px-2.5 py-1 rounded-lg text-[10px] uppercase flex items-center gap-1.5 shadow-md">
                      <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping"></span>
                      {i.code} ({i.stock} de {i.minStock} unids)
                    </span>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1.5 border-t border-white/5">
              {emailAlertsEnabled && (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-350 bg-black/40 border border-white/10 px-3 py-1.5 rounded-lg w-full sm:w-auto font-mono">
                  <Mail size={13} className="text-rose-400" />
                  <span>Emails alertados: <strong className="text-slate-200">{alertEmails}</strong></span>
                </div>
              )}
              <button 
                onClick={() => {
                  setShowOnlyLowStock(true);
                  setSelectedCategory('todos');
                }}
                className="text-xs font-black text-white bg-rose-600 hover:bg-rose-500 border border-rose-550/50 px-4 py-2 rounded-lg whitespace-nowrap transition-all cursor-pointer shadow-md shadow-rose-500/20 active:scale-95 text-center w-full sm:w-auto sm:ml-auto"
              >
                FILTRAR PIEZAS CRÍTICAS URGENTES
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs backdrop-blur-md font-sans">
            <div className="flex gap-2 items-start">
              <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
              <div>
                <p className="font-bold">Alerta de Reserva Crítica</p>
                <p className="text-slate-400 mt-0.5 font-sans">Existen piezas con inventario igual o inferior a su mínimo establecido para garantizar mantenimientos programados.</p>
              </div>
            </div>
            <button 
              onClick={() => {
                setShowOnlyLowStock(true);
                setSelectedCategory('todos');
              }}
              className="text-[11px] font-bold text-amber-300 bg-amber-500/25 hover:bg-amber-500/40 border border-amber-500/30 px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer"
            >
              Filtrar Insumos Críticos
            </button>
          </div>
        )
      )}

      {/* Filter and search bar */}
      <div className="bg-white/5 border border-white/10 backdrop-blur-md p-4 rounded-xl flex flex-wrap gap-4 items-center justify-between shadow-lg">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Text search */}
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <span className="absolute left-3 top-2.5 text-slate-400">
              <Search size={15} />
            </span>
            <input
              type="text"
              placeholder="Buscar por código o nombre..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 w-full bg-white/5 border border-white/10 rounded-lg text-xs hover:border-white/20 focus:bg-white/10 focus:border-indigo-500/50 transition-all outline-none text-slate-100 placeholder-slate-400"
            />
          </div>

          {/* Category filter dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setShowOnlyLowStock(false);
            }}
            className="bg-white/5 border border-white/10 text-xs rounded-lg px-3 py-1.5 text-slate-200 focus:border-indigo-500/50 outline-none hover:bg-white/10 [&>option]:bg-slate-900 [&>option]:text-slate-100 font-medium"
          >
            <option value="todos">Todas las Categorías</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Low Stock checkbox status */}
        <div className="flex items-center gap-4">
          <label className="text-xs text-slate-300 font-medium flex items-center gap-1.5 select-none scroll-smooth cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyLowStock}
              onChange={(e) => setShowOnlyLowStock(e.target.checked)}
              className="rounded text-indigo-500 border-white/20 focus:ring-indigo-500 w-3.5 h-3.5 bg-white/5 cursor-pointer"
            />
            Solo existencias bajas
          </label>
        </div>
      </div>

      {/* Main Edit/Register Form inline display */}
      {isFormOpen && (
        <div className="bg-white/10 border border-white/10 backdrop-blur-xl p-6 rounded-xl shadow-xl space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-white/10">
            <h3 className="text-sm font-bold text-white font-heading">
              {editingItem ? `Editar Repuesto: ${editingItem.code}` : 'Agregar Nuevo Repuesto al Almacén'}
            </h3>
            <button 
              onClick={() => setIsFormOpen(false)} 
              className="text-slate-400 hover:text-slate-200 text-xs font-bold cursor-pointer"
            >
              Cerrar
            </button>
          </div>

          {errorCode && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs flex gap-2 items-start">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>{errorCode}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Code */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Código de Bodega</label>
              <input
                type="text"
                placeholder="REP-110"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none uppercase font-mono font-bold"
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nombre del Material o Repuesto</label>
              <input
                type="text"
                placeholder="Ej: Disco de Embrague"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Price */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Precio Unitario</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Supplier Assignment */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Suplidor Habitual</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-200 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none [&>option]:bg-slate-900"
              >
                <option value="">-- Sin Suplidor Asignado --</option>
                {suppliers.map(sup => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name} ({sup.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Stock */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Existencia Inicial (Cantidad)</label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            {/* Minimum Stock requirement */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Stock de Emergencia (Seguridad)</label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-2 text-xs text-slate-100 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>

            <div className="md:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-500/10 transition-colors"
              >
                {editingItem ? 'Guardar Repuesto' : 'Registrar Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Import CSV Modal/Expansion Panel */}
      {isImportModalOpen && (
        <div className="bg-white/10 border border-white/10 backdrop-blur-xl p-6 rounded-2xl shadow-2xl space-y-5 animate-fade-in">
          <div className="flex justify-between items-center pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="text-sky-450" size={20} />
              <div>
                <h3 className="text-sm font-bold text-white font-heading">
                  Sincronización e Importación de Repuestos (CSV)
                </h3>
                <p className="text-[11px] text-slate-400">Migración de existencias y actualizaciones en lote de códigos de producto.</p>
              </div>
            </div>
            <button 
              onClick={() => {
                setIsImportModalOpen(false);
                setParsedImportItems([]);
                setImportErrors([]);
                setImportSuccessMessage(null);
              }}
              className="text-slate-400 hover:text-slate-200 hover:bg-white/5 p-1.5 rounded-lg cursor-pointer transition-all"
            >
              <X size={16} />
            </button>
          </div>

          {/* Format tips */}
          <div className="bg-slate-950/40 border border-white/5 p-3.5 rounded-xl text-xs space-y-2 font-sans">
            <p className="font-semibold text-slate-200">Requerimientos de Formato:</p>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              El archivo plano debe incluir encabezados. Las columnas requeridas para enlazar información son: 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded font-bold">Código</code> (se utiliza para buscar coincidencia y actualizar), 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">Nombre</code>, 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">Categoría</code>, 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">Stock</code>, 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">MinStock</code>, 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">Precio_Unitario</code> y 
              <code className="text-indigo-300 font-mono mx-1 bg-white/5 px-1 rounded">Proveedor</code> (nombre del suplidor).
            </p>
            <div className="bg-black/35 font-mono text-[10px] p-2 rounded text-slate-300 border border-white/5 flex justify-between items-center overflow-x-auto">
              <span>Código,Nombre,Categoría,Stock,MinStock,Precio_Unitario,Proveedor</span>
              <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-sans font-bold shrink-0 ml-4">Separación por coma (,) o punto y coma (;)</span>
            </div>
          </div>

          {importSuccessMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs p-3.5 rounded-xl flex items-start gap-2.5 animate-fade-in">
              <Check className="text-emerald-400 shrink-0 mt-0.5" size={16} />
              <div>
                <p className="font-bold">Importación exitosa</p>
                <p className="text-slate-355 text-[11px] mt-0.5">{importSuccessMessage}</p>
              </div>
            </div>
          )}

          {/* Upload panel & logging dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-1 border-2 border-dashed border-white/10 hover:border-sky-500/40 rounded-2xl p-5 flex flex-col items-center justify-center text-center transition-all bg-white/3 relative group">
              <Upload className="text-sky-400/70 group-hover:text-sky-400 mb-2 transition-colors animate-pulse" size={28} />
              <p className="text-xs font-bold text-slate-200">Subir archivo .CSV</p>
              <p className="text-[10px] text-slate-450 mt-1">Arrastre o haga clic para buscar el archivo</p>
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVImportSelect}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                title="Subir archivo .csv"
              />
            </div>

            {/* Diagnostics and parser outputs */}
            <div className="md:col-span-2 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-350 uppercase tracking-wider text-[10px]">Diagnóstico de Carga</span>
                <span className="text-[10px] font-mono text-slate-500">
                  {parsedImportItems.length} registros válidos mapeados
                </span>
              </div>
              <div className="bg-white/3 border border-white/5 p-3 rounded-xl h-[120px] overflow-y-auto font-mono text-[10px] text-slate-300 space-y-1 scrollbar-thin">
                {importErrors.length > 0 ? (
                  importErrors.map((err, idx) => (
                    <div key={idx} className="text-amber-400/90 leading-relaxed flex items-start gap-1">
                      <span className="text-amber-500 font-bold shrink-0">⚠️</span>
                      <span>{err}</span>
                    </div>
                  ))
                ) : parsedImportItems.length > 0 ? (
                  <div className="text-emerald-400 font-sans text-xs flex items-center gap-1.5 py-1">
                    <Check size={14} className="text-emerald-400" /> ¡Mapeador finalizado! Todos los registros están listos para fusionarse sin errores de estructura.
                  </div>
                ) : (
                  <p className="text-slate-500 italic text-center pt-8">Ningún archivo procesado. Seleccione un CSV para iniciar el mapeo preventivo.</p>
                )}
              </div>
            </div>
          </div>

          {/* Interactive preview comparison */}
          {parsedImportItems.length > 0 && (
            <div className="space-y-2.5 animate-fade-in">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest text-[10px]">Vista Previa de Importación y Conciliación:</h4>
              <div className="bg-white/3 border border-white/5 rounded-xl overflow-hidden max-h-[190px] overflow-y-auto">
                <table className="w-full text-left text-[11px] border-collapse font-sans">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/5 text-slate-400 font-bold">
                      <th className="p-2 px-3">Código</th>
                      <th className="p-2 justify-start">Nombre</th>
                      <th className="p-2 text-center">Categoría</th>
                      <th className="p-2 text-center">Stock</th>
                      <th className="p-2 text-right">Precio</th>
                      <th className="p-2 text-center">Modo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-300 font-sans">
                    {parsedImportItems.map((item, idx) => {
                      const existing = inventory.find(x => x.code.trim().toUpperCase() === item.code.trim().toUpperCase());
                      return (
                        <tr key={idx} className="hover:bg-white/2">
                          <td className="p-2 px-3 font-mono font-bold text-indigo-300">{item.code}</td>
                          <td className="p-2 text-white font-medium max-w-[180px] truncate" title={item.name}>{item.name}</td>
                          <td className="p-2 text-center">{item.category}</td>
                          <td className="p-2 text-center font-mono">
                            {existing ? (
                              <span className="flex items-center justify-center gap-1">
                                <span className="text-slate-500 line-through">{existing.stock}</span>
                                <span className="text-slate-450">&rarr;</span>
                                <span className="text-emerald-300 font-bold">{item.stock}</span>
                              </span>
                            ) : (
                              <span className="text-sky-305 font-bold">{item.stock}</span>
                            )}
                          </td>
                          <td className="p-2 text-right font-mono">{formatCurrency(item.unitPrice)}</td>
                          <td className="p-2 text-center">
                            {existing ? (
                              <span className="text-[9px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/15 px-1.5 py-0.5 rounded font-semibold uppercase">
                                Actualizar
                              </span>
                            ) : (
                              <span className="text-[9px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 px-1.5 py-0.5 rounded font-semibold uppercase">
                                Crear Nuevo
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Dialog Action Buttons */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setIsImportModalOpen(false);
                setParsedImportItems([]);
                setImportErrors([]);
                setImportSuccessMessage(null);
              }}
              className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer transition-all"
            >
              Cerrar Panel
            </button>
            {parsedImportItems.length > 0 && (
              <button
                type="button"
                onClick={handleConfirmImport}
                className="bg-sky-500 hover:bg-sky-400 border border-sky-450/40 text-white font-bold px-5 py-2 rounded-lg text-xs cursor-pointer shadow-lg shadow-sky-500/15 flex items-center gap-2 transition-all active:scale-95"
              >
                <Check size={14} /> Aplicar Importación en Almacén
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick restock overlay drawer */}
      {restockItem && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl shadow-lg max-w-md backdrop-blur-md">
          <p className="text-xs font-bold text-emerald-300 font-heading">Abastecimiento Rápido de Stock</p>
          <p className="text-slate-400 text-[11px] mt-0.5">
            Añadir existencias para <strong>{restockItem.name} ({restockItem.code})</strong>. Existencia actual: {restockItem.stock} unidades.
          </p>
          <form onSubmit={handleQuickRestockSubmit} className="mt-3 flex gap-2">
            <input
              type="number"
              min="1"
              value={restockAmount}
              onChange={(e) => setRestockAmount(Number(e.target.value))}
              className="bg-slate-900/50 border border-white/10 rounded p-1.5 text-xs focus:border-emerald-500/40 outline-none w-28 text-slate-100 font-bold"
            />
            <button
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-3 py-1.5 rounded text-xs cursor-pointer transition-colors shadow-md shadow-emerald-500/10"
            >
              Sumar al Inventario
            </button>
            <button
              type="button"
              onClick={() => setRestockItem(null)}
              className="text-slate-400 hover:text-slate-200 text-xs px-2 cursor-pointer transition-colors"
            >
              Cancelar
            </button>
          </form>
        </div>
      )}

      {/* Main warehouse table grid layout */}
      <div className="bg-white/5 rounded-xl border border-white/10 overflow-hidden shadow-lg backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-slate-300 text-[11px] font-heading font-bold uppercase border-b border-white/10">
                <th className="py-3 px-4">Código / Categ.</th>
                <th className="py-3 px-4">Nombre de Repuesto</th>
                <th className="py-3 px-4 text-right">Precio Unitario</th>
                <th className="py-3 px-4 text-center">Reserva Mínima</th>
                <th className="py-3 px-4 text-center">Existencia Real</th>
                <th className="py-3 px-4 text-right">Acciones de Abasto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-xs text-slate-300">
              {filteredInventory.map(item => {
                const isWarning = item.stock <= item.minStock;

                return (
                  <tr 
                    key={item.id} 
                    onMouseEnter={(e) => {
                      setTooltip({
                        itemId: item.id,
                        x: e.clientX,
                        y: e.clientY
                      });
                    }}
                    onMouseMove={(e) => {
                      setTooltip(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null);
                    }}
                    onMouseLeave={() => {
                      setTooltip(null);
                    }}
                    className={`hover:bg-white/5 transition-all duration-300 ${
                      isWarning 
                        ? alertAggressiveness === 'alto'
                          ? 'bg-rose-500/10 border-l-4 border-rose-500 animate-low-stock-pulse'
                          : 'bg-rose-500/5'
                        : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <span className="font-mono bg-white/10 text-indigo-300 font-bold px-1.5 py-0.5 rounded text-[11px] uppercase border border-indigo-500/20 shadow-xs">
                          {item.code}
                        </span>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase">
                          {item.category}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-white">{item.name}</p>
                      {item.supplierId && (
                        <p className="text-[10px] text-indigo-300/90 mt-0.5 font-medium">
                          Proveedor: <strong className="text-indigo-400 font-semibold">{suppliers.find(s => s.id === item.supplierId)?.name || 'No asignado'}</strong>
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-200">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-medium text-slate-400">
                      {item.minStock} unids
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center">
                        <span className={`font-mono font-extrabold px-3 py-1 rounded-full text-xs flex items-center gap-1.5 ${
                          isWarning 
                            ? alertAggressiveness === 'alto'
                              ? 'bg-rose-500 text-white border border-rose-450 animate-pulse shadow-md shadow-rose-500/30 font-black'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/20' 
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/20'
                        }`}>
                          {item.stock} {isWarning && <TrendingDown size={14} className={alertAggressiveness === 'alto' ? 'text-white animate-bounce' : 'text-rose-400'} />}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {!isReadOnly && (
                          <button
                            onClick={() => {
                              setRestockItem(item);
                              setRestockAmount(10);
                            }}
                            className="flex items-center gap-1 bg-white/5 hover:bg-white/15 hover:text-emerald-300 text-slate-300 text-[10px] font-bold px-2 py-1 rounded border border-white/10 transition-colors cursor-pointer"
                            title="Surtir o comprar más unidades"
                          >
                            <PlusCircle size={12} /> Surtir
                          </button>
                        )}
                        {!isReadOnly && (
                          <button
                            onClick={() => handleOpenEditForm(item)}
                            className="p-1 text-slate-400 hover:text-indigo-300 hover:bg-white/5 rounded transition-colors cursor-pointer"
                            title="Ficha técnica del repuesto"
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredInventory.length === 0 && (
          <div className="p-8 text-center text-slate-500 font-medium">
            <Package size={28} className="mx-auto text-slate-600 mb-2" />
            <p className="text-xs">No se encontraron piezas registradas con las especificaciones dadas.</p>
          </div>
        )}
      </div>
        </>
      )}

      {activeSubTab === 'suppliers' && (
        <SuppliersManager 
          suppliers={suppliers}
          onAddSupplier={onAddSupplier}
          onEditSupplier={onEditSupplier}
          onDeleteSupplier={onDeleteSupplier}
        />
      )}

      {activeSubTab === 'orders' && (
        <PurchaseOrdersManager 
          purchaseOrders={purchaseOrders}
          suppliers={suppliers}
          inventory={inventory}
          onAddPurchaseOrder={onAddPurchaseOrder}
          onUpdatePurchaseOrder={onUpdatePurchaseOrder}
          onUpdateStock={onUpdateStock}
        />
      )}

      {/* Floating Tooltip displaying part usage details on hover */}
      {tooltip && (() => {
        const usage = getPieceUsageInfo(tooltip.itemId);
        const item = inventory.find(i => i.id === tooltip.itemId);
        if (!item) return null;

        const tooltipWidth = 280;
        const tooltipHeight = 160;
        // Clamp tooltip position internally so it never overflows the layout on small boundaries
        const leftPos = tooltip.x + 15 + tooltipWidth > window.innerWidth ? tooltip.x - tooltipWidth - 15 : tooltip.x + 15;
        const topPos = tooltip.y + 15 + tooltipHeight > window.innerHeight ? tooltip.y - tooltipHeight - 15 : tooltip.y + 15;

        return (
          <div 
            className="fixed z-[9999] pointer-events-none bg-slate-900/95 border border-indigo-500/30 p-3.5 rounded-xl shadow-2xl backdrop-blur-md max-w-[280px] w-full space-y-2 text-xs animate-fade-in text-slate-200"
            style={{
              left: `${leftPos}px`,
              top: `${topPos}px`,
            }}
          >
            <div className="flex items-center gap-1.5 border-b border-white/10 pb-1.5">
              <span className="font-mono text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded font-bold">
                {item.code}
              </span>
              <span className="font-bold text-white truncate max-w-[170px]">{item.name}</span>
            </div>
            
            {usage ? (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-slate-400 font-medium font-sans">Último uso:</span>
                  <span className="text-sky-300 font-bold font-mono">{formatDate(usage.date)}</span>
                </div>
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-slate-400 font-medium font-sans">Técnico:</span>
                  <span className="text-slate-100 font-bold font-sans">{usage.technician}</span>
                </div>
                <div className="flex justify-between items-center text-[10.5px]">
                  <span className="text-slate-400 font-medium font-sans">Cant. Usada:</span>
                  <span className="text-emerald-400 font-mono font-bold bg-emerald-500/10 px-1.5 py-0.2 rounded animate-pulse">
                    {usage.quantity} {usage.quantity === 1 ? 'unidad' : 'unidades'}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-white/5 mt-1 text-[10px] text-slate-400 italic leading-tight line-clamp-2">
                  "{usage.description}"
                </div>
              </div>
            ) : (
              <div className="py-2.5 text-center text-[10.5px] text-slate-400 italic">
                Sin registros de uso en mantenimientos anteriores de la flota.
              </div>
            )}
          </div>
        );
      })()}

    </div>
  );
}
