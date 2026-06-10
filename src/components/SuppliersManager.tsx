import React, { useState } from 'react';
import { Supplier } from '../types';
import { Plus, Edit3, Trash, Phone, Mail, User, ShieldAlert, Check, Contact, Layers } from 'lucide-react';

interface SuppliersManagerProps {
  suppliers: Supplier[];
  onAddSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  onEditSupplier: (supplier: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
}

export default function SuppliersManager({
  suppliers,
  onAddSupplier,
  onEditSupplier,
  onDeleteSupplier
}: SuppliersManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState<'Partes' | 'Servicios' | 'Combustible' | 'Mixto'>('Partes');
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpenAddForm = () => {
    setEditingSupplier(null);
    setName('');
    setContactName('');
    setPhone('');
    setEmail('');
    setType('Partes');
    setErrorMsg('');
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setName(supplier.name);
    setContactName(supplier.contactName);
    setPhone(supplier.phone);
    setEmail(supplier.email);
    setType(supplier.type);
    setErrorMsg('');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactName.trim() || !phone.trim() || !email.trim()) {
      setErrorMsg('Todos los campos son obligatorios para registrar un suplidor.');
      return;
    }

    if (editingSupplier) {
      onEditSupplier({
        id: editingSupplier.id,
        name: name.trim(),
        contactName: contactName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        type
      });
    } else {
      onAddSupplier({
        name: name.trim(),
        contactName: contactName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        type
      });
    }
    setIsFormOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`¿Está seguro de eliminar al suplidor "${name}"? Esto afectará los filtros de compras de este proveedor.`)) {
      onDeleteSupplier(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-heading font-bold text-white flex items-center gap-2">
            Directorio de Suplidores
          </h2>
          <p className="text-xs text-slate-400">Administre proveedores homologados para piezas de recambio, suministros de combustible o servicios de grúa y torno.</p>
        </div>
        <button
          onClick={handleOpenAddForm}
          className="flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-500/10"
        >
          <Plus size={15} /> Registrar Nuevo Suplidor
        </button>
      </div>

      {isFormOpen && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5 shadow-xl space-y-4 animate-fade-in">
          <h3 className="text-sm font-bold text-white font-heading">
            {editingSupplier ? 'Editar Ficha de Proveedor' : 'Registrar Nuevo Proveedor Oficial'}
          </h3>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">Razón Social / Nombre Comercial</label>
              <input
                type="text"
                placeholder="Distribuidora de Repuestos S.A."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">Representante Comercial</label>
              <input
                type="text"
                placeholder="Lic. Carlos Santana"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">Tipo de Suministro</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full bg-slate-950/45 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50 [&>option]:bg-slate-900"
              >
                <option value="Partes">Piezas y Repuestos (Partes)</option>
                <option value="Servicios">Fletes y Servicios Externos</option>
                <option value="Combustible">Combustibles y Lubricantes</option>
                <option value="Mixto">Multiservicio (Mixto)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">Teléfono Directo</label>
              <input
                type="text"
                placeholder="+1 (809) 123-4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50 font-mono"
              />
            </div>

            <div className="space-y-1.5 col-span-1 md:col-span-2 lg:col-span-1">
              <label className="block text-xs text-slate-300">Correo Electrónico para Pedidos</label>
              <input
                type="email"
                placeholder="pedidos@proveedor.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950/40 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500/50 font-mono"
              />
            </div>

            {errorMsg && (
              <div className="col-span-1 md:col-span-2 lg:col-span-3 text-xs text-rose-400 font-bold bg-rose-500/10 border border-rose-500/15 p-2 rounded-lg flex items-center gap-1.5">
                <ShieldAlert size={14} /> {errorMsg}
              </div>
            )}

            <div className="col-span-1 md:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold py-1.5 px-3.5 rounded-lg border border-slate-700 hover:border-slate-650 cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-1.5 rounded-lg text-xs cursor-pointer shadow-lg shadow-indigo-500/10 transition-colors"
              >
                {editingSupplier ? 'Guardar Cambios' : 'Registrar Suplidor'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid List of Suppliers */}
      {suppliers.length === 0 ? (
        <div className="text-center py-10 border border-white/5 rounded-xl text-xs text-slate-400 italic bg-white/2">
          No existen suplidores homologados en el directorio. Presione "Registrar Nuevo Suplidor" para comenzar.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map(sup => (
            <div key={sup.id} className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col justify-between hover:border-white/20 transition-all shadow-md">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className={`inline-block text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      sup.type === 'Partes' 
                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/20' 
                        : sup.type === 'Combustible'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/20'
                        : sup.type === 'Servicios'
                        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20'
                        : 'bg-slate-550/15 text-slate-350 border border-slate-550/20'
                    }`}>
                      {sup.type}
                    </span>
                    <h4 className="text-sm font-bold text-white leading-tight font-heading pt-1">{sup.name}</h4>
                  </div>
                  
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => handleOpenEditForm(sup)}
                      className="p-1 hover:bg-white/10 text-slate-300 hover:text-white rounded transition-colors cursor-pointer"
                      title="Editar suplidor"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(sup.id, sup.name)}
                      className="p-1 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded transition-colors cursor-pointer"
                      title="Eliminar suplidor"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/5 pt-3 text-xs text-slate-300">
                  <div className="flex gap-2 items-center">
                    <User size={13} className="text-slate-450 shrink-0" />
                    <span>Contacto: <strong>{sup.contactName}</strong></span>
                  </div>
                  <div className="flex gap-2 items-center font-mono">
                    <Phone size={13} className="text-slate-450 shrink-0" />
                    <span>Tel: {sup.phone}</span>
                  </div>
                  <div className="flex gap-2 items-center font-mono truncate">
                    <Mail size={13} className="text-slate-450 shrink-0" />
                    <span className="truncate">Email: {sup.email}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
