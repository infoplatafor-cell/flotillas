import React, { useState, useMemo } from 'react';
import { PurchaseOrder, Supplier, InventoryItem, PurchaseOrderItem, ShortageReport } from '../types';
import { 
  Plus, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  Trash, 
  Truck, 
  DollarSign, 
  Inbox, 
  ShieldAlert, 
  ShoppingCart, 
  Calendar, 
  ArrowDownCircle, 
  X, 
  Check, 
  User, 
  Users 
} from 'lucide-react';
import { formatCurrency } from '../utils/helpers';

interface PurchaseOrdersManagerProps {
  purchaseOrders: PurchaseOrder[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  onAddPurchaseOrder: (newPO: Omit<PurchaseOrder, 'id' | 'orderNumber'>) => PurchaseOrder;
  onUpdatePurchaseOrder: (po: PurchaseOrder) => void;
  onUpdateStock: (id: string, newStock: number) => void;
}

export default function PurchaseOrdersManager({
  purchaseOrders,
  suppliers,
  inventory,
  onAddPurchaseOrder,
  onUpdatePurchaseOrder,
  onUpdateStock
}: PurchaseOrdersManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isArrivalOpen, setIsArrivalOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);

  // Core Form Fields (New purchase order)
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [orderItems, setOrderItems] = useState<Omit<PurchaseOrderItem, 'quantityReceived'>[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Arrival / Reception Fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [receiptRemarks, setReceiptRemarks] = useState('');
  const [receivedQuantities, setReceivedQuantities] = useState<Record<string, number>>({}); // item_id -> quantity

  // Suggesting items on low stock filter list
  const lowStockItems = useMemo(() => {
    return inventory.filter(i => i.stock <= i.minStock);
  }, [inventory]);

  const handleOpenAddForm = () => {
    setErrorMsg('');
    setSelectedSupplierId(suppliers[0]?.id || '');
    setOrderItems([]);
    setIsFormOpen(true);
  };

  // Add low stock suggested items to the purchase order items list
  const handleAutoSuggestAll = () => {
    if (!selectedSupplierId) {
      alert('Por favor, seleccione un suplidor primero.');
      return;
    }
    
    // Filter the suggested items that correspond to this supplier or have no supplier
    const relevantSuggestions = lowStockItems.filter(
      item => !item.supplierId || item.supplierId === selectedSupplierId
    );

    if (relevantSuggestions.length === 0) {
      alert('No hay ítems con nivel mínimo acumulados para este suplidor.');
      return;
    }

    const nextItems = [...orderItems];
    relevantSuggestions.forEach(item => {
      if (!nextItems.some(ni => ni.itemId === item.id)) {
        nextItems.push({
          itemId: item.id,
          name: item.name,
          quantityOrdered: Math.max(1, item.minStock * 2 - item.stock), // suggest restocking to twice the min
          unitPrice: item.unitPrice
        });
      }
    });

    setOrderItems(nextItems);
  };

  const handleAddItemToOrder = (itemId: string) => {
    const item = inventory.find(i => i.id === itemId);
    if (!item) return;

    if (orderItems.some(ni => ni.itemId === itemId)) {
      alert('Este ítem ya está agregado a la orden.');
      return;
    }

    setOrderItems([
      ...orderItems,
      {
        itemId: item.id,
        name: item.name,
        quantityOrdered: 5,
        unitPrice: item.unitPrice
      }
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, idx) => idx !== index));
  };

  const handleQuantityChange = (index: number, val: number) => {
    const updated = [...orderItems];
    updated[index].quantityOrdered = Math.max(1, Math.floor(val));
    setOrderItems(updated);
  };

  const handlePriceChange = (index: number, val: number) => {
    const updated = [...orderItems];
    updated[index].unitPrice = Math.max(0, val);
    setOrderItems(updated);
  };

  const handleSubmitPO = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedSupplierId) {
      setErrorMsg('Debe seleccionar un suplidor.');
      return;
    }

    if (orderItems.length === 0) {
      setErrorMsg('Debe agregar al menos un ítem a la orden de compra.');
      return;
    }

    const totalAmount = orderItems.reduce((sum, item) => sum + item.quantityOrdered * item.unitPrice, 0);

    onAddPurchaseOrder({
      supplierId: selectedSupplierId,
      status: 'Pendiente',
      date: new Date().toISOString().split('T')[0],
      items: orderItems.map(item => ({
        ...item,
        quantityReceived: 0
      })),
      totalAmount
    });

    setIsFormOpen(false);
  };

  // Open the receiving cargo workflow dialog
  const handleOpenArrival = (po: PurchaseOrder) => {
    setSelectedPO(po);
    setInvoiceNumber('');
    setReceiptRemarks('');
    
    // Initialize received quantities to ordering quantities as helper
    const initialRecs: Record<string, number> = {};
    po.items.forEach(item => {
      initialRecs[item.itemId] = item.quantityOrdered;
    });
    setReceivedQuantities(initialRecs);
    setIsArrivalOpen(true);
  };

  const handleReceivedQtyChange = (itemId: string, val: number) => {
    setReceivedQuantities({
      ...receivedQuantities,
      [itemId]: Math.max(0, Math.floor(val))
    });
  };

  const handleSubmitArrival = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPO) return;

    if (!invoiceNumber.trim()) {
      alert('Debe registrar el número de factura del suplidor para dar entrada al inventario.');
      return;
    }

    // Process receiving quantities, adjust physical warehouse state stocks, and compute shortage checks
    let someShortage = false;
    const missingDetails: ShortageReport['missingItems'] = [];

    const updatedItems = selectedPO.items.map(item => {
      const recQty = receivedQuantities[item.itemId] !== undefined ? receivedQuantities[item.itemId] : 0;
      
      // Compute missing if received is lower than requested
      if (recQty < item.quantityOrdered) {
        someShortage = true;
        missingDetails.push({
          itemId: item.itemId,
          name: item.name,
          ordered: item.quantityOrdered,
          received: recQty,
          missing: item.quantityOrdered - recQty
        });
      }

      // Add to physical warehouse stock!
      const targetInvItem = inventory.find(inv => inv.id === item.itemId);
      if (targetInvItem) {
        onUpdateStock(item.itemId, targetInvItem.stock + recQty);
      }

      return {
        ...item,
        quantityReceived: recQty
      };
    });

    let shortageReportObj: ShortageReport | undefined = undefined;
    if (someShortage) {
      shortageReportObj = {
        id: `sr-${Date.now()}`,
        poId: selectedPO.id,
        poNumber: selectedPO.orderNumber,
        invoiceNumber: invoiceNumber.trim(),
        date: new Date().toISOString().split('T')[0],
        missingItems: missingDetails,
        remarks: receiptRemarks.trim() || 'Despachado parcialmente por el suplidor.'
      };
    }

    onUpdatePurchaseOrder({
      ...selectedPO,
      status: someShortage ? 'Recibido_Parcial' : 'Recibido',
      items: updatedItems,
      invoiceNumber: invoiceNumber.trim(),
      receivedDate: new Date().toISOString().split('T')[0],
      shortageReport: shortageReportObj
    });

    setIsArrivalOpen(false);
    setSelectedPO(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-heading font-bold text-white flex items-center gap-2">
            Órdenes de Compra y Entradas
          </h2>
          <p className="text-xs text-slate-400">
            Genere pedidos, reponga mercancía sugerida según stock crítico y dé de alta las entradas al taller.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {lowStockItems.length > 0 && (
            <span className="bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-lg px-3 py-2 text-xs font-bold animate-pulse flex items-center gap-1.5 justify-center">
              <AlertTriangle size={15} /> {lowStockItems.length} insumos en nivel crítico
            </span>
          )}
          <button
            onClick={handleOpenAddForm}
            className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
          >
            <Plus size={15} /> Crear Orden de Compra (P.O.)
          </button>
        </div>
      </div>

      {/* NEW ORDER CARD WRAPPER */}
      {isFormOpen && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 shadow-xl space-y-4 animate-fade-in text-xs text-slate-300">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-sm font-bold text-white font-heading">
              Planificación de Orden de Compra de Repuestos
            </h3>
            <button onClick={() => setIsFormOpen(false)} className="text-slate-400 hover:text-white font-bold cursor-pointer">×</button>
          </div>

          <form onSubmit={handleSubmitPO} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Supplier select combo */}
              <div className="space-y-1">
                <label className="block text-xs text-slate-300 font-medium">Asignar Proveedor Destinatario</label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => {
                    setSelectedSupplierId(e.target.value);
                    // Clear previous items to avoid provider mix-ups unless desired
                    setOrderItems([]);
                  }}
                  className="w-full bg-slate-950/45 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50 [&>option]:bg-slate-900"
                >
                  <option value="">Seleccione un Proveedor...</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.type})
                    </option>
                  ))}
                </select>
              </div>

              {/* Items in inventory selector */}
              <div className="space-y-1">
                <label className="block text-xs text-slate-300 font-medium">Buscar Piezas de Almacén</label>
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddItemToOrder(e.target.value);
                      e.target.value = ''; // Reset select
                    }
                  }}
                  className="w-full bg-slate-950/45 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50 [&>option]:bg-slate-950"
                >
                  <option value="">-- Seleccionar y Agregar Ítem a mano --</option>
                  {inventory
                    .filter(item => !selectedSupplierId || !item.supplierId || item.supplierId === selectedSupplierId)
                    .map(item => (
                      <option key={item.id} value={item.id}>
                        [{item.code}] {item.name} (Stock: {item.stock} / Mín: {item.minStock})
                      </option>
                    ))
                  }
                </select>
              </div>
            </div>

            {/* Quick Restocking Smart Suggestion Link */}
            {selectedSupplierId && (
              <div className="flex justify-between items-center bg-indigo-500/10 border border-indigo-500/15 p-2.5 rounded-lg">
                <div className="flex items-center gap-1.5">
                  <ShoppingCart size={14} className="text-indigo-400" />
                  <span>
                    El sistema detecta artículos con nivel de inventario inferior al mínimo.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAutoSuggestAll}
                  className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[10px] px-3 py-1 rounded cursor-pointer transition-colors"
                >
                  💡 Auto-agregar Ítems de Reserva Crítica
                </button>
              </div>
            )}

            {/* Order item lines list table */}
            <div className="space-y-2">
              <span className="block text-xs font-bold text-white uppercase tracking-wider">Líneas de Pedido</span>
              {orderItems.length === 0 ? (
                <div className="text-center py-6 border border-white/5 border-dashed rounded-lg italic text-slate-500">
                  No hay renglones en esta orden de compra. Agregue ítems o cargue las sugerencias.
                </div>
              ) : (
                <div className="border border-white/10 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300 border-collapse">
                    <thead>
                      <tr className="bg-white/5 border-b border-white/10 text-[10px] uppercase text-slate-400 font-bold">
                        <th className="p-2">Ítem / Repuesto</th>
                        <th className="p-2 text-center w-[120px]">Cantidad Pedida</th>
                        <th className="p-2 text-center w-[120px]">Costo Unitario</th>
                        <th className="p-2 text-right w-[110px]">Subtotal</th>
                        <th className="p-2 text-center w-[50px]">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderItems.map((item, idx) => (
                        <tr key={item.itemId} className="border-b border-white/5 hover:bg-white/2">
                          <td className="p-2 font-medium text-slate-100">{item.name}</td>
                          <td className="p-2 text-center">
                            <input
                              type="number"
                              min="1"
                              value={item.quantityOrdered}
                              onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                              className="text-center bg-slate-950 p-1 w-20 rounded border border-white/10 text-xs font-mono"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(e) => handlePriceChange(idx, Number(e.target.value))}
                              className="text-center bg-slate-950 p-1 w-24 rounded border border-white/10 text-xs font-mono"
                            />
                          </td>
                          <td className="p-2 text-right font-mono text-slate-200">
                            {formatCurrency(item.quantityOrdered * item.unitPrice)}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-slate-400 hover:text-rose-450 rounded cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="p-3 bg-white/2 border-t border-white/5 text-right font-bold text-white text-xs">
                    Importe Estimado de Compra: <span className="font-mono text-indigo-300 ml-1">
                      {formatCurrency(orderItems.reduce((sum, i) => sum + i.quantityOrdered * i.unitPrice, 0))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="text-xs text-rose-400 font-bold bg-rose-500/10 border border-rose-500/15 p-2 rounded-lg flex items-center gap-1.5">
                <ShieldAlert size={14} /> {errorMsg}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold py-1.5 px-3.5 rounded-lg border border-slate-700 hover:border-slate-650 cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-500/10"
              >
                Lanzar Orden de Compra
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ARRIVAL SHIPMENT CHECK IN PANEL CARD */}
      {isArrivalOpen && selectedPO && (
        <div className="bg-slate-900 border-2 border-indigo-500/50 rounded-xl p-5 shadow-2xl space-y-4 animate-fade-in text-xs text-slate-300 max-w-2xl mx-auto">
          <div className="flex justify-between items-center border-b border-white/10 pb-2">
            <h3 className="text-sm font-bold text-white font-heading flex items-center gap-1.5">
              <Truck size={16} className="text-indigo-400" /> Registrar Entrada de Factura: {selectedPO.orderNumber}
            </h3>
            <button onClick={() => { setIsArrivalOpen(false); setSelectedPO(null); }} className="text-slate-400 hover:text-white font-bold text-lg cursor-pointer">×</button>
          </div>

          <form onSubmit={handleSubmitArrival} className="space-y-4">
            <div className="bg-slate-950 p-3 rounded-lg border border-white/5 text-[11px] grid grid-cols-2 gap-2 text-slate-400">
              <div>
                <span>Proveedor:</span> <strong className="text-slate-200">{suppliers.find(s => s.id === selectedPO.supplierId)?.name || 'S/N'}</strong>
              </div>
              <div className="text-right">
                <span>Fecha Solicitud:</span> <strong className="text-slate-200">{selectedPO.date}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-100">Número de Factura de Compra <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="FC-8902123"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full bg-slate-950 border border-white/15 p-2 text-xs text-white rounded-lg outline-none font-mono focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-100">Observaciones Generales de Recepción</label>
                <input
                  type="text"
                  placeholder="Se recibió embalaje en buen estado. Faltaron filtros."
                  value={receiptRemarks}
                  onChange={(e) => setReceiptRemarks(e.target.value)}
                  className="w-full bg-slate-950 border border-white/15 p-2 text-xs text-white rounded-lg outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-xs font-bold text-slate-100 uppercase tracking-widest">Confrontamiento de Cantidades</span>
              
              <div className="border border-white/10 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300 border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase">
                      <th className="p-2.5">Artículo</th>
                      <th className="p-2.5 text-center w-[120px]">Pedida (P.O.)</th>
                      <th className="p-2.5 text-center w-[140px]">Recibida (Factura)</th>
                      <th className="p-2.5 text-right w-[100px]">Situación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPO.items.map((item) => {
                      const rec = receivedQuantities[item.itemId] ?? 0;
                      const isComplete = rec === item.quantityOrdered;
                      const isDiscrepancy = rec < item.quantityOrdered;
                      
                      return (
                        <tr key={item.itemId} className="border-b border-white/5 hover:bg-indigo-500/5">
                          <td className="p-2.5 font-medium text-white">{item.name}</td>
                          <td className="p-2.5 text-center font-mono font-bold text-slate-400">
                            {item.quantityOrdered} ud
                          </td>
                          <td className="p-2.5 text-center">
                            <input
                              type="number"
                              min="0"
                              max={item.quantityOrdered * 5}
                              value={rec}
                              onChange={(e) => handleReceivedQtyChange(item.itemId, Number(e.target.value))}
                              className="text-center font-bold font-mono bg-slate-950 p-1 w-20 rounded border border-white/20 text-xs text-indigo-200 focus:border-indigo-500"
                            />
                          </td>
                          <td className="p-2.5 text-right">
                            {isComplete ? (
                              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                                Completo
                              </span>
                            ) : isDiscrepancy ? (
                              <span className="text-[10px] bg-rose-500/10 border border-rose-500/25 text-rose-300 font-bold px-2 py-0.5 rounded-full animate-pulse">
                                Faltante: {item.quantityOrdered - rec} ud
                              </span>
                            ) : (
                              <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 font-bold px-2 py-0.5 rounded-full">
                                Excedente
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

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => { setIsArrivalOpen(false); setSelectedPO(null); }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold py-1.5 px-3.5 rounded-lg border border-slate-700 hover:border-slate-650 cursor-pointer"
              >
                Cancelar Entrada
              </button>
              <button
                type="submit"
                className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                Confirmar Arribo e Incrementar Stock
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DASHBOARD LIST OF ORDERS */}
      {purchaseOrders.length === 0 ? (
        <div className="text-center py-10 border border-white/5 rounded-xl text-xs text-slate-400 italic bg-white/2 space-y-2">
          <ShoppingCart size={24} className="mx-auto text-slate-600 mb-1" />
          <p>No se han registrado órdenes de compra de suministros.</p>
          <p className="text-[11px] text-slate-500">Cree órdenes para reponer materiales mínimos y controle el abasto de la bodega.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <div className="p-4 bg-white/5 font-bold font-heading text-sm text-white flex justify-between items-center border-b border-white/10">
              <span>Bitácora de Solicitudes de Compra y Estado</span>
              <span className="text-xs text-slate-400">Total: {purchaseOrders.length}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead>
                  <tr className="bg-slate-950/40 border-b border-white/10 text-[10px] uppercase font-bold text-slate-400">
                    <th className="p-3 w-[110px]">Cód. Orden</th>
                    <th className="p-3">Suplidor</th>
                    <th className="p-3">Fecha Pedido</th>
                    <th className="p-3 text-center">Renglones</th>
                    <th className="p-3 text-right">Importe Total</th>
                    <th className="p-3 text-center">Estado Logístico</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseOrders.map(po => {
                    const sup = suppliers.find(s => s.id === po.supplierId);
                    
                    return (
                      <tr key={po.id} className="border-b border-white/5 hover:bg-white/2">
                        <td className="p-3 font-mono font-bold text-white">{po.orderNumber}</td>
                        <td className="p-3">
                          <span className="font-bold text-slate-200">{sup?.name || 'Inexistente'}</span>
                          <span className="block text-[10px] text-slate-400">Representante: {sup?.contactName}</span>
                        </td>
                        <td className="p-3 font-mono">{po.date}</td>
                        <td className="p-3 text-center font-bold text-slate-100">{po.items.length} piezas</td>
                        <td className="p-3 text-right font-mono font-bold text-indigo-300">
                          {formatCurrency(po.totalAmount)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            po.status === 'Pendiente'
                              ? 'bg-amber-500/10 border border-amber-500/20 text-amber-300'
                              : po.status === 'Recibido_Parcial'
                              ? 'bg-rose-500/20 border border-rose-500/30 text-rose-300 font-extrabold animate-pulse'
                              : 'bg-emerald-500/15 border border-emerald-500/20 text-emerald-300'
                          }`}>
                            {po.status === 'Pendiente' ? 'Pendiente Despacho' : po.status === 'Recibido_Parcial' ? 'Arribo Parcial' : 'Recibido'}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {po.status === 'Pendiente' && (
                            <button
                              onClick={() => handleOpenArrival(po)}
                              className="bg-indigo-500 hover:bg-indigo-400 hover:scale-[1.02] text-white font-bold px-3 py-1.5 rounded text-[10px] cursor-pointer transition-all flex items-center justify-center gap-1 inline-flex"
                            >
                              <Truck size={12} /> Recibir Factura
                            </button>
                          )}
                          {po.invoiceNumber && (
                            <div className="text-[10px] text-slate-400 text-right space-y-0.5">
                              <span className="block font-mono">Factura: <strong>{po.invoiceNumber}</strong></span>
                              <span className="block">Recibido: {po.receivedDate}</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* REPORTS FOR SHORTAGES (REPORTES DE FALTANTES) */}
          <div className="space-y-3 pt-4">
            <h3 className="text-sm font-bold text-white font-heading flex items-center gap-2">
              <AlertTriangle className="text-rose-400" size={17} /> Informes Automáticos de Discrepancias / Faltantes
            </h3>
            
            {purchaseOrders.filter(po => po.shortageReport).length === 0 ? (
              <div className="text-center py-6 border border-white/5 border-dashed rounded-xl text-xs text-slate-500 italic bg-white/2">
                Excelente desempeño: No se registran discrepancias o entregas con faltantes en las facturas recibidas de suplidores.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {purchaseOrders
                  .filter(po => po.shortageReport)
                  .map(po => {
                    const r = po.shortageReport!;
                    const supName = suppliers.find(s => s.id === po.supplierId)?.name || 'Suplidor';
                    
                    return (
                      <div key={r.id} className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 space-y-3.5 relative shadow-md">
                        <div className="flex justify-between items-start border-b border-rose-500/10 pb-2">
                          <div>
                            <span className="text-[9px] bg-rose-500 text-white font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              DISCREPANCIA DETECTADA
                            </span>
                            <h4 className="font-bold text-white text-xs mt-1.5">Orden: {r.poNumber} — {supName}</h4>
                          </div>
                          
                          <div className="text-right font-mono text-[10px] text-slate-400">
                            <div>Factura: <strong className="text-slate-200">{r.invoiceNumber}</strong></div>
                            <div>F. Control: {r.date}</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="block text-[10px] font-bold text-slate-300 uppercase tracking-widest">
                            Detalles de Cantidades Incompletas:
                          </span>
                          
                          <div className="space-y-1.5 font-sans">
                            {r.missingItems.map(item => (
                              <div key={item.itemId} className="flex justify-between items-center text-[11px] bg-slate-950/50 p-2 rounded border border-rose-500/10">
                                <span className="text-slate-200 font-medium">{item.name}</span>
                                <div className="space-x-3 text-right text-xs">
                                  <span className="text-slate-400">Pedidas: {item.ordered}</span>
                                  <span className="text-emerald-400">Recibidas: {item.received}</span>
                                  <span className="text-rose-400 font-bold font-mono">Falta: -{item.missing}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {r.remarks && (
                          <div className="bg-black/20 p-2.5 rounded text-[11px] text-slate-350 italic border-l-2 border-rose-500">
                            Nota del Almacén: "{r.remarks}"
                          </div>
                        )}
                      </div>
                    );
                  })
                }
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
