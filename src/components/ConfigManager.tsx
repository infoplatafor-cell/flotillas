import React, { useState } from 'react';
import { SystemConfig, AccessProfile, SystemUser, PermissionLevel, AuditEvent } from '../types';
import { 
  Settings, 
  Building2, 
  ShieldCheck, 
  Users, 
  Plus, 
  Edit2, 
  Trash2, 
  Lock, 
  Eye, 
  EyeOff, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  FileText,
  AlertTriangle,
  CheckCircle2,
  LockKeyhole,
  Upload,
  Image
} from 'lucide-react';

interface ConfigManagerProps {
  systemConfig: SystemConfig;
  onUpdateConfig: (updated: SystemConfig) => void;
  accessProfiles: AccessProfile[];
  onAddProfile: (profile: AccessProfile) => void;
  onEditProfile: (profile: AccessProfile) => void;
  onDeleteProfile: (id: string) => void;
  systemUsers: SystemUser[];
  onAddUser: (user: SystemUser) => void;
  onEditUser: (user: SystemUser) => void;
  onDeleteUser: (id: string) => void;
  currentUser: SystemUser | null;
  onLogin: (email: string, password: string) => boolean;
  onLogout: () => void;
  auditLogs?: AuditEvent[];
}

const MODULES_MAP = [
  { key: 'resumen', label: 'Resumen (Dashboard)' },
  { key: 'vehiculos', label: 'Flotilla (Vehículos)' },
  { key: 'almacen', label: 'Almacén (Repuestos & Órdenes)' },
  { key: 'mantenimiento', label: 'Mantenimientos (Servicios)' },
  { key: 'combustible', label: 'Combustible (Cisternas & Consumo)' },
  { key: 'reportes', label: 'Reportes (Inversión & Historiales)' },
  { key: 'configuracion', label: 'Configuración de Sistema' }
] as const;

export default function ConfigManager({
  systemConfig,
  onUpdateConfig,
  accessProfiles,
  onAddProfile,
  onEditProfile,
  onDeleteProfile,
  systemUsers,
  onAddUser,
  onEditUser,
  onDeleteUser,
  currentUser,
  onLogin,
  onLogout,
  auditLogs = []
}: ConfigManagerProps) {
  // Navigation
  const [activeSubTab, setActiveSubTab] = useState<'empresa' | 'perfiles' | 'usuarios' | 'auditoria'>('empresa');

  // Audit log search state
  const [auditSearch, setAuditSearch] = useState('');

  // Success/Error notifications
  const [notif, setNotif] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // General Company Config Forms States
  const [companyName, setCompanyName] = useState(systemConfig.companyName);
  const [logoUrl, setLogoUrl] = useState(systemConfig.logoUrl);
  const [address, setAddress] = useState(systemConfig.address);
  const [phone, setPhone] = useState(systemConfig.phone);
  const [email, setEmail] = useState(systemConfig.email);
  const [website, setWebsite] = useState(systemConfig.website);
  const [customPrintNote, setCustomPrintNote] = useState(systemConfig.customPrintNote);

  // Access Profile Modal/Form States
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<AccessProfile | null>(null);
  const [profileName, setProfileName] = useState('');
  const [profilePermissions, setProfilePermissions] = useState<Record<string, PermissionLevel>>({
    resumen: 'completo',
    vehiculos: 'completo',
    almacen: 'completo',
    mantenimiento: 'completo',
    combustible: 'completo',
    reportes: 'completo',
    configuracion: 'no_acceso'
  });

  // User Modal/Form States
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userDepartment, setUserDepartment] = useState('');
  const [userPosition, setUserPosition] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userProfileId, setUserProfileId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [userFormError, setUserFormError] = useState('');

  // ----------------------------------------------------
  // HANDLERS
  // ----------------------------------------------------
  const displayNotification = (type: 'success' | 'error', message: string) => {
    setNotif({ type, message });
    setTimeout(() => setNotif(null), 4000);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) {
        displayNotification('error', 'El archivo es demasiado grande. El límite es de 1.5 MB para almacenamiento dinámico local.');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target?.result as string;
        if (base64String) {
          setLogoUrl(base64String);
          displayNotification('success', 'Logo cargado temporalmente. Guarde los cambios para confirmarlo y guardarlo en la base de datos.');
        }
      };
      reader.onerror = () => {
        displayNotification('error', 'Error al leer el archivo de logotipo.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveCompanyConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      displayNotification('error', 'El nombre de la empresa es obligatorio.');
      return;
    }
    onUpdateConfig({
      companyName,
      logoUrl: logoUrl.trim() || 'https://images.unsplash.com/photo-1516542076529-1ea3854896f2?auto=format&fit=crop&q=85&w=200',
      address,
      phone,
      email,
      website,
      customPrintNote
    });
    displayNotification('success', 'Configuración general guardada correctamente.');
  };

  const handleOpenProfileModal = (profile?: AccessProfile) => {
    if (profile) {
      if (profile.id === 'prof-admin') {
        displayNotification('error', 'El perfil de Administrador con acceso total no se puede modificar.');
        return;
      }
      setEditingProfile(profile);
      setProfileName(profile.name);
      setProfilePermissions({ ...profile.permissions });
    } else {
      setEditingProfile(null);
      setProfileName('');
      setProfilePermissions({
        resumen: 'completo',
        vehiculos: 'completo',
        almacen: 'completo',
        mantenimiento: 'completo',
        combustible: 'completo',
        reportes: 'completo',
        configuracion: 'no_acceso'
      });
    }
    setIsProfileModalOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      displayNotification('error', 'El nombre del perfil es requerido.');
      return;
    }

    const payload: AccessProfile = {
      id: editingProfile ? editingProfile.id : `prof-${Date.now()}`,
      name: profileName,
      permissions: {
        resumen: profilePermissions.resumen || 'no_acceso',
        vehiculos: profilePermissions.vehiculos || 'no_acceso',
        almacen: profilePermissions.almacen || 'no_acceso',
        mantenimiento: profilePermissions.mantenimiento || 'no_acceso',
        combustible: profilePermissions.combustible || 'no_acceso',
        reportes: profilePermissions.reportes || 'no_acceso',
        configuracion: profilePermissions.configuracion || 'no_acceso'
      }
    };

    if (editingProfile) {
      onEditProfile(payload);
      displayNotification('success', 'Perfil de acceso modificado.');
    } else {
      onAddProfile(payload);
      displayNotification('success', 'Perfil de acceso creado.');
    }
    setIsProfileModalOpen(false);
  };

  const handleDeleteProfileClick = (id: string) => {
    if (id === 'prof-admin') {
      displayNotification('error', 'No se puede eliminar el perfil Administrador.');
      return;
    }
    // Check if profile is in use
    const inUse = systemUsers.some(u => u.profileId === id);
    if (inUse) {
      displayNotification('error', 'No se puede eliminar este perfil porque está siendo utilizado por uno o más usuarios.');
      return;
    }

    if (confirm('¿Está seguro de que desea eliminar este perfil de acceso?')) {
      onDeleteProfile(id);
      displayNotification('success', 'Perfil de acceso eliminado.');
    }
  };

  const handleOpenUserModal = (user?: SystemUser) => {
    setUserFormError('');
    if (user) {
      setEditingUser(user);
      setUserName(user.name);
      setUserPhone(user.phone);
      setUserDepartment(user.department);
      setUserPosition(user.position);
      setUserEmail(user.email);
      setUserPassword(user.password);
      setUserProfileId(user.profileId);
    } else {
      setEditingUser(null);
      setUserName('');
      setUserPhone('');
      setUserDepartment('');
      setUserPosition('');
      setUserEmail('');
      setUserPassword('');
      setUserProfileId(accessProfiles[1]?.id || 'prof-admin');
    }
    setIsUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError('');

    if (!userName.trim()) {
      setUserFormError('El nombre del usuario es obligatorio.');
      return;
    }
    if (!userEmail.trim()) {
      setUserFormError('El correo electrónico es obligatorio.');
      return;
    }
    if (userPassword.length < 8) {
      setUserFormError('La contraseña debe tener un mínimo de 8 caracteres.');
      return;
    }
    if (!userProfileId) {
      setUserFormError('Debe ligar un perfil de acceso válido.');
      return;
    }

    // Check duplicate Emails (except self)
    const emailExists = systemUsers.some(u => u.email.toLowerCase() === userEmail.toLowerCase() && (!editingUser || u.id !== editingUser.id));
    if (emailExists) {
      setUserFormError('Este correo electrónico ya está registrado por otro usuario.');
      return;
    }

    const payload: SystemUser = {
      id: editingUser ? editingUser.id : `user-${Date.now()}`,
      name: userName,
      phone: userPhone,
      department: userDepartment,
      position: userPosition,
      email: userEmail.toLowerCase(),
      password: userPassword,
      profileId: userProfileId
    };

    if (editingUser) {
      onEditUser(payload);
      displayNotification('success', 'Usuario modificado con éxito.');
    } else {
      onAddUser(payload);
      displayNotification('success', 'Usuario creado exitosamente.');
    }
    setIsUserModalOpen(false);
  };

  const handleDeleteUserClick = (id: string) => {
    if (id === 'user-admin') {
      displayNotification('error', 'No se puede eliminar el usuario administrador maestro.');
      return;
    }
    if (currentUser && currentUser.id === id) {
      displayNotification('error', 'No puede eliminarse a sí mismo de la sesión activa.');
      return;
    }

    if (confirm('¿Está seguro de que desea eliminar permanentemente este usuario?')) {
      onDeleteUser(id);
      displayNotification('success', 'Usuario eliminado.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-xl font-heading font-bold text-white flex items-center gap-2">
            <Settings className="text-indigo-400" size={24} />
            Configuración & Seguridad
          </h1>
          <p className="text-xs text-slate-400">
            Administración corporativa de la empresa, matrices de roles para control de acceso y base de usuarios con encriptación local.
          </p>
        </div>

        {/* Current user context label */}
        <div className="bg-slate-900 border border-white/10 px-3.5 py-1.5 rounded-xl flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-xs text-slate-300 font-mono">
            Operando como:{" "}
            <strong className="text-white">
              {currentUser ? currentUser.name : 'Administrador'}
            </strong>
          </span>
        </div>
      </div>

      {/* Global Success Alert Box */}
      {notif && (
        <div className={`p-4 rounded-xl border flex items-center gap-2.5 text-xs font-semibold animate-fadeIn ${
          notif.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
        }`}>
          {notif.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{notif.message}</span>
        </div>
      )}

      {/* Tri-tab navigation upgraded to Quad-tab */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-950/40 border border-white/5 rounded-xl w-full sm:w-max relative z-10">
        <button
          onClick={() => setActiveSubTab('empresa')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'empresa' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 size={14} /> Datos de la Empresa
        </button>
        <button
          onClick={() => setActiveSubTab('perfiles')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'perfiles' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck size={14} /> Perfiles de Acceso (Roles)
        </button>
        <button
          onClick={() => setActiveSubTab('usuarios')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'usuarios' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users size={14} /> Control de Usuarios
        </button>
        <button
          onClick={() => setActiveSubTab('auditoria')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === 'auditoria' 
              ? 'bg-indigo-500 text-white shadow shadow-indigo-500/10' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText size={14} /> Registro de Auditoría
        </button>
      </div>

      {/* ----------------------------------------------------
          PANEL 1: DATOS DE LA EMPRESA
          ---------------------------------------------------- */}
      {activeSubTab === 'empresa' && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
          <form onSubmit={handleSaveCompanyConfig} className="space-y-6">
            <div className="border-b border-white/5 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Building2 size={16} className="text-sky-400" />
                Información Institucional de Cabecera
              </h3>
              <p className="text-[11px] text-slate-400">Estos campos modifican dinámicamente el membrete corporativo y los datos de contacto en todos los reportes impresos.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Nombre de la Empresa</label>
                <input 
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                  placeholder="Ej. Flotas Transportes S.A."
                />
              </div>

              <div className="md:col-span-2 bg-[#1e293b]/40 border border-white/5 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center">
                <div className="flex-shrink-0 flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vista Previa</span>
                  <div className="w-16 h-16 rounded-xl bg-slate-950 border border-white/10 flex items-center justify-center overflow-hidden shadow-inner relative group">
                    {logoUrl ? (
                      <img 
                        src={logoUrl} 
                        alt="Vista Previa de Logo" 
                        className="w-full h-full object-cover animate-fade-in"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.src = "https://images.unsplash.com/photo-1516542076529-1ea3854896f2?auto=format&fit=crop&q=85&w=200";
                        }}
                      />
                    ) : (
                      <Image size={24} className="text-slate-500" />
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 space-y-1">
                      <label className="block text-xs font-semibold text-slate-300 flex items-center justify-between">
                        <span>Enlace de URL del Logo o Base64</span>
                        <span className="text-[10px] text-slate-400">(URL o Autogenerado)</span>
                      </label>
                      <input 
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        className="w-full bg-slate-950 border border-white/10 p-2 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-mono"
                        placeholder="Automático al subir o pegue un URL..."
                      />
                    </div>

                    <div className="space-y-1 shrink-0">
                      <label className="block text-xs font-semibold text-slate-300">
                        Subir Logo (.png, .jpg)
                      </label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          id="logo-upload-input"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                        <label
                          htmlFor="logo-upload-input"
                          className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3 py-2.5 rounded-lg cursor-pointer transition-colors shadow-lg shadow-indigo-600/10 whitespace-nowrap"
                        >
                          <Upload size={14} /> Cargar Archivo
                        </label>
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Sugerimos logos de aspecto horizontal o cuadrado. Al cargar una imagen local, el sistema la convertirá y la almacenará dinámicamente en el registro local ("base de datos" persistente del sistema).
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-300">Dirección Física Coorporativa</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-500"><MapPin size={14} /></span>
                  <input 
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 pl-9 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="Calle, No., Ciudad, País"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Teléfono Comercial</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-500"><Phone size={14} /></span>
                  <input 
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 pl-9 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="p. ej. +1 (809) 555-5555"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Correo Electrónico Comercial</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-500"><Mail size={14} /></span>
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 pl-9 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="contacto@empresa.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2 font-sans">
                <label className="block text-xs font-semibold text-slate-300">Página Web Corporativa</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-500"><Globe size={14} /></span>
                  <input 
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 pl-9 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="www.empresa.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Nota de Pie Personalizada para Reportes</span>
                  <span className="text-[10px] text-emerald-400">Saldrá al pie en listados y fichas técnicas</span>
                </label>
                <textarea 
                  rows={3}
                  value={customPrintNote}
                  onChange={(e) => setCustomPrintNote(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 resize-none font-sans"
                  placeholder="Ej. Este reporte contiene información confidencial de activos de la empresa..."
                />
              </div>

            </div>

            <div className="flex justify-end pt-2">
              <button 
                type="submit"
                className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-lg shadow-indigo-500/10 transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 size={13} />
                Guardar Configuración
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ----------------------------------------------------
          PANEL 2: PERFILES DE ACCESO (ROLES)
          ---------------------------------------------------- */}
      {activeSubTab === 'perfiles' && (
        <div className="space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-sky-450" />
                Matriz de Control de Accesos
              </h3>
              <p className="text-[11px] text-slate-400">Configure los niveles de permiso (Consulta o Edición total) por módulo para segmentar el uso por cargo.</p>
            </div>
            <button
              onClick={() => handleOpenProfileModal()}
              className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer shadow-md transition-all flex items-center gap-1"
            >
              <Plus size={14} /> Añadir Perfil
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accessProfiles.map(p => {
              const isAdminProfile = p.id === 'prof-admin';
              
              // Count modules permission distribution
              let completeCount = 0;
              let readCount = 0;
              let noneCount = 0;
              Object.values(p.permissions).forEach(v => {
                if (v === 'completo') completeCount++;
                else if (v === 'consulta') readCount++;
                else noneCount++;
              });

              return (
                <div key={p.id} className="bg-slate-900/60 border border-white/5 hover:border-white/10 rounded-2xl p-5 space-y-4 relative overflow-hidden group transition-all">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                        {p.name}
                        {isAdminProfile && (
                          <span className="bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 text-[9px] px-1.5 py-0.5 rounded font-mono">Maestro</span>
                        )}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">ID: {p.id}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isAdminProfile && (
                        <>
                          <button
                            onClick={() => handleOpenProfileModal(p)}
                            className="p-1.5 bg-white/5 border border-white/5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                            title="Editar Perfil"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteProfileClick(p.id)}
                            className="p-1.5 bg-rose-500/5 border border-rose-500/10 rounded-lg text-rose-405 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
                            title="Eliminar Perfil"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Permission pills summaries */}
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-semibold">
                    <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg py-1">
                      <span className="block text-emerald-300 font-bold">{completeCount}</span>
                      <span className="text-[9px] text-slate-400">Total</span>
                    </div>
                    <div className="bg-amber-500/5 border border-amber-500/10 rounded-lg py-1">
                      <span className="block text-amber-300 font-bold">{readCount}</span>
                      <span className="text-[9px] text-slate-400">Consulta</span>
                    </div>
                    <div className="bg-slate-950 border border-white/5 rounded-lg py-1">
                      <span className="block text-slate-400">{noneCount}</span>
                      <span className="text-[9px] text-slate-400">Sin Acceso</span>
                    </div>
                  </div>

                  {/* Sparky micro permissions table summary */}
                  <div className="pt-2 border-t border-white/5 space-y-1">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider">Matriz de Acceso Rápido:</span>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-slate-300">
                      {MODULES_MAP.map(m => {
                        const level = p.permissions[m.key];
                        let statusColor = 'text-slate-500';
                        let statusLabel = 'Inactivo';
                        if (level === 'completo') {
                          statusColor = 'text-emerald-400 font-bold';
                          statusLabel = 'Escritura';
                        } else if (level === 'consulta') {
                          statusColor = 'text-amber-400';
                          statusLabel = 'Consulta';
                        }
                        return (
                          <div key={m.key} className="flex justify-between items-center py-0.5 font-mono border-b border-white/2">
                            <span className="truncate text-[9.5px]" title={m.label}>{m.key}:</span>
                            <span className={`text-[9px] ${statusColor}`}>{statusLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          PANEL 3: CONTROL DE USUARIOS
          ---------------------------------------------------- */}
      {activeSubTab === 'usuarios' && (
        <div className="space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Users size={16} className="text-sky-450" />
                Catálogo de Usuarios Registrados
              </h3>
              <p className="text-[11px] text-slate-400">Altas, bajas y modificaciones de los funcionarios habilitados para ingresar al sistema comercialmente.</p>
            </div>
            <button
              onClick={() => handleOpenUserModal()}
              className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer shadow-md transition-all flex items-center gap-1"
            >
              <Plus size={14} /> Crear Usuario
            </button>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead className="bg-[#0f172a] text-slate-400 uppercase tracking-wider text-[10px] border-b border-white/10">
                  <tr>
                    <th className="p-4">Colaborador / Cuenta</th>
                    <th className="p-4">Departamento / Cargo</th>
                    <th className="p-4">Teléfono</th>
                    <th className="p-4">Perfil de Acceso</th>
                    <th className="p-4">Contraseña</th>
                    <th className="p-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {systemUsers.map(u => {
                    const profileObj = accessProfiles.find(p => p.id === u.profileId);
                    const isAdminUser = u.id === 'user-admin';
                    return (
                      <tr key={u.id} className="hover:bg-white/2 transition-colors">
                        <td className="p-4">
                          <div className="space-y-0.5">
                            <span className="font-bold text-white block">{u.name}</span>
                            <span className="text-[10px] text-indigo-300 font-mono flex items-center gap-1">
                              <Mail size={10} /> {u.email}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-300">
                          <div className="space-y-0.5">
                            <span className="block font-medium">{u.department || 'Taller General'}</span>
                            <span className="text-[10.5px] text-slate-450 italic">{u.position || 'Operador'}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-300 font-mono">
                          {u.phone || 'Sin registrar'}
                        </td>
                        <td className="p-4">
                          <span className={`inline-block text-[10px] font-bold px-2 py-1 rounded-lg ${
                            u.profileId === 'prof-admin' 
                              ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-300' 
                              : 'bg-white/5 border border-white/10 text-slate-300'
                          }`}>
                            {profileObj ? profileObj.name : 'Sin perfil'}
                          </span>
                        </td>
                        <td className="p-4 text-[10px] font-mono text-slate-450 flex items-center gap-1">
                          <span className="tracking-widest">••••••••</span>
                          <span className="text-[9px] italic" title={u.password}>(Seguridad Local)</span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenUserModal(u)}
                              className="p-1.5 bg-white/5 border border-white/5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                              title="Editar cuenta"
                            >
                              <Edit2 size={11} />
                            </button>
                            <button
                              onClick={() => handleDeleteUserClick(u.id)}
                              disabled={isAdminUser}
                              className={`p-1.5 rounded-lg transition-all ${
                                isAdminUser 
                                  ? 'text-slate-600 bg-slate-950/20 border border-transparent cursor-not-allowed' 
                                  : 'bg-rose-500/5 border border-rose-500/10 text-rose-450 hover:text-rose-350 hover:bg-rose-500/10 cursor-pointer'
                              }`}
                              title={isAdminUser ? "El Administrador maestro no se puede remover" : "Eliminar cuenta"}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          PANEL 4: REGISTRO DE AUDITORÍA
          ---------------------------------------------------- */}
      {activeSubTab === 'auditoria' && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md space-y-6">
          <div className="border-b border-white/5 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <FileText size={16} className="text-indigo-400" />
                Historial de Registro de Auditoría (Logs de Sistema)
              </h3>
              <p className="text-[11px] text-slate-400">
                Seguimiento inmutable de las últimas 50 operaciones del sistema en orden cronológico inverso.
              </p>
            </div>
            {/* Quick stats / count */}
            <div className="bg-slate-900 border border-white/10 px-3.5 py-1.5 rounded-xl text-right">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">Total registrados</span>
              <span className="text-xs text-indigo-400 font-mono font-bold">{auditLogs?.length || 0} Eventos</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Search filter input */}
            <div className="bg-slate-950/60 p-3 rounded-xl border border-white/5 flex flex-col sm:flex-row items-center gap-3">
              <span className="text-xs font-semibold text-slate-300 whitespace-nowrap">Filtrar registros:</span>
              <div className="relative w-full">
                <input 
                  type="text"
                  placeholder="Buscar por usuario, acción o perfil..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-white/15 p-2 px-3 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-sans"
                />
                {auditSearch && (
                  <button 
                    onClick={() => setAuditSearch('')}
                    className="absolute right-3 top-2 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>

            {/* Logs render */}
            {(!auditLogs || auditLogs.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 bg-slate-950/20 border border-white/5 rounded-xl">
                <AlertTriangle size={32} className="text-slate-600 mb-2" />
                <p className="text-xs font-bold text-slate-300">No hay registros de auditoría almacenados.</p>
                <p className="text-[11px] text-slate-400 mt-1">Realice cambios en los módulos habilitados para registrar actividades administrativas.</p>
              </div>
            ) : (() => {
              const filteredLogs = auditLogs.filter(log => {
                const q = auditSearch.toLowerCase();
                return (log.userName || '').toLowerCase().includes(q) ||
                       (log.action || '').toLowerCase().includes(q) ||
                       (log.userPosition || '').toLowerCase().includes(q);
              });

              if (filteredLogs.length === 0) {
                return (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-slate-450 bg-slate-950/10 border border-white/5 rounded-xl">
                    <p className="text-xs font-bold text-slate-300">No se encontraron eventos coincidentes con "{auditSearch}"</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Intente con otro término de búsqueda.</p>
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto rounded-xl border border-white/5 bg-slate-950/40">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-[10px] text-slate-400 font-bold uppercase tracking-widest border-b border-white/10">
                        <th className="p-3.5 pl-4">Marca de Tiempo</th>
                        <th className="p-3.5">Operador (Usuario)</th>
                        <th className="p-3.5">Cargo / Departamento</th>
                        <th className="p-3.5">Acción Ejecutada en el Sistema</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredLogs.map((log) => {
                        const logDate = new Date(log.timestamp);
                        const isAuthAction = log.action === 'Inicio de sesión exitoso' || log.action === 'Cierre de sesión';
                        const isDangerAction = log.action.includes('Se eliminó') || log.action.includes('error');
                        const isCreateAction = log.action.includes('Se creó') || log.action.includes('Se registró') || log.action.includes('Se programó') || log.action.includes('Se agregó');
                        
                        let badgeColor = "bg-slate-900 border-white/5 text-slate-300";
                        if (isAuthAction) {
                          badgeColor = log.action.includes('exitoso') 
                            ? "bg-emerald-500/10 border-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/10 border-amber-500/15 text-amber-300";
                        } else if (isDangerAction) {
                          badgeColor = "bg-rose-500/10 border-rose-500/15 text-rose-300 font-semibold";
                        } else if (isCreateAction) {
                          badgeColor = "bg-cyan-500/10 border-cyan-500/15 text-cyan-300";
                        }

                        return (
                          <tr key={log.id} className="text-xs hover:bg-white/[0.015] transition-colors">
                            <td className="p-3.5 pl-4 font-mono text-slate-400 text-[11px] whitespace-nowrap">
                              {isNaN(logDate.getTime()) ? log.timestamp : logDate.toLocaleString('es-DO', {
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                                hour12: true
                              })}
                            </td>
                            <td className="p-3.5 font-bold text-slate-100 whitespace-nowrap">
                              {log.userName}
                            </td>
                            <td className="p-3.5 text-slate-300 whitespace-nowrap">
                              <span className="text-[11px] text-slate-400 font-mono bg-slate-900 border border-white/5 rounded px-2.5 py-0.5">
                                {log.userPosition || 'Operador'}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span className={`inline-block border rounded px-2.5 py-1 leading-relaxed text-[11px] ${badgeColor}`}>
                                {log.action}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          MODAL: CREAR/EDITAR PERFIL DE ACCESO
          ---------------------------------------------------- */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-2xl rounded-2xl overflow-hidden self-center shadow-2xl animate-scaleUp">
            
            <div className="bg-white/5 px-6 py-4.5 border-b border-white/10 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 uppercase tracking-wide">
                <ShieldCheck size={16} className="text-sky-400" />
                {editingProfile ? 'Editar Perfil de Acceso' : 'Nuevo Perfil de Acceso'}
              </h3>
              <button 
                onClick={() => setIsProfileModalOpen(false)}
                className="text-slate-400 hover:text-white font-black text-xs cursor-pointer bg-white/5 hover:bg-white/10 w-6 h-6 rounded flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Nombre del Perfil</label>
                <input 
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                  placeholder="Ej. Técnico Mecánico, Operador de Cisterna, Financiero"
                />
              </div>

              {/* Matrix of permissions table */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">Niveles de Permiso por Módulo</label>
                <div className="border border-white/10 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300 font-sans">
                    <thead className="bg-[#0f172a] text-[9.5px] uppercase tracking-wider text-slate-450 border-b border-white/10">
                      <tr>
                        <th className="p-3">Módulo del Sistema</th>
                        <th className="p-3 text-center">Sin Acceso</th>
                        <th className="p-3 text-center">Solo Consulta</th>
                        <th className="p-3 text-center">Crear, Mod y Borrar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                      {MODULES_MAP.map(m => {
                        const activeVal = profilePermissions[m.key] || 'no_acceso';
                        
                        const setPerm = (level: PermissionLevel) => {
                          setProfilePermissions(prev => ({
                            ...prev,
                            [m.key]: level
                          }));
                        };

                        return (
                          <tr key={m.key} className="hover:bg-white/2 transition-colors">
                            <td className="p-3 text-slate-200 font-sans font-semibold">
                              {m.label}
                            </td>
                            <td className="p-3 text-center">
                              <input 
                                type="radio" 
                                name={`perm_${m.key}`}
                                checked={activeVal === 'no_acceso'}
                                onChange={() => setPerm('no_acceso')}
                                className="cursor-pointer focus:ring-0 text-slate-500 accent-slate-500 scale-110"
                              />
                            </td>
                            <td className="p-3 text-center">
                              <input 
                                type="radio" 
                                name={`perm_${m.key}`}
                                checked={activeVal === 'consulta'}
                                onChange={() => setPerm('consulta')}
                                className="cursor-pointer focus:ring-0 text-amber-500 accent-amber-500 scale-110"
                              />
                            </td>
                            <td className="p-3 text-center">
                              <input 
                                type="radio" 
                                name={`perm_${m.key}`}
                                checked={activeVal === 'completo'}
                                onChange={() => setPerm('completo')}
                                className="cursor-pointer focus:ring-0 text-emerald-500 accent-emerald-500 scale-110"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="bg-slate-950 border border-white/10 text-slate-300 font-bold text-xs px-4 py-2 rounded-xl hover:border-white/20 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
                >
                  {editingProfile ? 'Guardar Cambios' : 'Crear Perfil'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          MODAL: CREAR/EDITAR CONTROL DE USUARIO
          ---------------------------------------------------- */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-lg rounded-2xl overflow-hidden self-center shadow-2xl animate-scaleUp">
            
            <div className="bg-white/5 px-6 py-4.5 border-b border-white/10 flex justify-between items-center">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 uppercase tracking-wide">
                <Users size={16} className="text-sky-400" />
                {editingUser ? 'Editar Cuenta de Usuario' : 'Crear Nueva Cuenta'}
              </h3>
              <button 
                onClick={() => setIsUserModalOpen(false)}
                className="text-slate-400 hover:text-white font-black text-xs cursor-pointer bg-white/5 hover:bg-white/10 w-6 h-6 rounded flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              
              {userFormError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-lg text-[11px] text-rose-300 font-semibold flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  <span>{userFormError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Nombre Completo del Colaborador</label>
                <input 
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                  placeholder="Ej. Ing. Carlos Mendoza"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Departamento</label>
                  <input 
                    type="text"
                    value={userDepartment}
                    onChange={(e) => setUserDepartment(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="Mantenimiento, Logística"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Cargo</label>
                  <input 
                    type="text"
                    value={userPosition}
                    onChange={(e) => setUserPosition(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500"
                    placeholder="Técnico Supervisor"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Teléfono</label>
                  <input 
                    type="text"
                    value={userPhone}
                    onChange={(e) => setUserPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-mono"
                    placeholder="+1 (809) 000-0000"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Correo Electrónico (Acceso)</label>
                  <input 
                    type="email"
                    required
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-mono"
                    placeholder="usuario@dominio.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">Perfil de Acceso (Matriz)</label>
                  <select 
                    value={userProfileId}
                    onChange={(e) => setUserProfileId(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 p-2.5 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-semibold"
                  >
                    {accessProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="block text-xs font-semibold text-slate-300">Contraseña de Ingreso</label>
                    <span className="text-[10px] text-amber-400">Min. 8 caracteres</span>
                  </div>
                  <div className="relative">
                    <input 
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 p-2.5 pr-9 text-xs text-slate-100 rounded-lg outline-none focus:border-indigo-500 font-mono"
                      placeholder="Debe ser >= 8 caracteres"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="bg-slate-950 border border-white/10 text-slate-300 font-bold text-xs px-4 py-2 rounded-xl hover:border-white/20 transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
                >
                  {editingUser ? 'Guardar Cambios' : 'Crear Cuenta'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
