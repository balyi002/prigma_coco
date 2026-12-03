import React, { useState, useEffect } from 'react';
import Modal from '../../../components/ui/Modal';
import { Check, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';

export default function RoleModal({
  open,
  onClose,
  onSave,
  role = null,
  allPermisosPrivilegios = [],
  loading = false
}) {
  const [nombreRol, setNombreRol] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [accesoDashboard, setAccesoDashboard] = useState(false);
  // Map of id_permiso_privilegio -> boolean (active or not)
  const [selectedPrivs, setSelectedPrivs] = useState({});
  const [expandedPerms, setExpandedPerms] = useState({});
  const [error, setError] = useState('');

  // Group allPermisosPrivilegios by id_permiso / nombre_permiso
  const permisosGrouped = React.useMemo(() => {
    const groups = {};
    allPermisosPrivilegios.forEach((item) => {
      if (!groups[item.id_permiso]) {
        groups[item.id_permiso] = {
          id_permiso: item.id_permiso,
          nombre_permiso: item.nombre_permiso,
          items: []
        };
      }
      groups[item.id_permiso].items.push(item);
    });
    return Object.values(groups).sort((a, b) => a.id_permiso - b.id_permiso);
  }, [allPermisosPrivilegios]);

  const totalSelectedCount = React.useMemo(
    () => Object.values(selectedPrivs).filter(Boolean).length,
    [selectedPrivs]
  );

  useEffect(() => {
    if (open) {
      if (role) {
        setNombreRol(role.nombre_rol || '');
        setDescripcion(role.descripcion || '');
        setAccesoDashboard(Boolean(role.acceso_dashboard));
        const initialMap = {};
        if (role.assignedPermisos && Array.isArray(role.assignedPermisos)) {
          role.assignedPermisos.forEach((p) => {
            if (p.estado_permiso) {
              initialMap[p.id_permiso_privilegio] = true;
            }
          });
        }
        setSelectedPrivs(initialMap);
      } else {
        setNombreRol('');
        setDescripcion('');
        setAccesoDashboard(false);
        setSelectedPrivs({});
      }
      setExpandedPerms({});
      setError('');
    }
  }, [open, role]);

  // Check if a permission is active (if at least one of its privileges is selected)
  const isPermisoActive = (group) => {
    return group.items.some((item) => !!selectedPrivs[item.id_permiso_privilegio]);
  };

  // Toggle all privileges for a given permission
  const handleTogglePermisoGroup = (group) => {
    const active = isPermisoActive(group);
    const newMap = { ...selectedPrivs };
    group.items.forEach((item) => {
      if (active) {
        delete newMap[item.id_permiso_privilegio];
      } else {
        newMap[item.id_permiso_privilegio] = true;
      }
    });
    setSelectedPrivs(newMap);
  };

  // Toggle single privilege
  const handleTogglePrivilegio = (id_permiso_privilegio) => {
    setSelectedPrivs((prev) => {
      const next = { ...prev };
      if (next[id_permiso_privilegio]) {
        delete next[id_permiso_privilegio];
      } else {
        next[id_permiso_privilegio] = true;
      }
      return next;
    });
  };

  // Select all or clear all
  const handleSelectAll = (select) => {
    setAccesoDashboard(select);
    if (!select) {
      setSelectedPrivs({});
      return;
    }
    const all = {};
    allPermisosPrivilegios.forEach((item) => {
      all[item.id_permiso_privilegio] = true;
    });
    setSelectedPrivs(all);
  };

  const handleToggleExpand = (nombrePermiso) => {
    setExpandedPerms((prev) => ({
      ...prev,
      [nombrePermiso]: !prev[nombrePermiso]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nombreRol.trim()) {
      setError('El nombre del rol es obligatorio.');
      return;
    }

    const asignaciones = Object.keys(selectedPrivs)
      .filter((k) => selectedPrivs[k])
      .map((k) => ({
        id_permiso_privilegio: Number(k),
        estado_permiso: true
      }));

    onSave({
      nombre_rol: nombreRol.trim(),
      descripcion: descripcion.trim() || null,
      acceso_dashboard: accesoDashboard,
      asignaciones
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={role ? `Editar Rol — ${role.nombre_rol}` : 'Nuevo Rol del Sistema'}
      wide={true}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-xs font-bold rounded-xl p-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              Nombre del Rol <span className="text-primary">*</span>
            </label>
            <input
              type="text"
              value={nombreRol}
              onChange={(e) => {
                setNombreRol(e.target.value);
                setError('');
              }}
              placeholder="Ej: Administrador, Supervisor, Empleado..."
              maxLength={50}
              required
              className="w-full px-3.5 py-2.5 bg-input-background border border-border rounded-xl text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              Descripción del Rol
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Control total del sistema..."
              maxLength={150}
              className="w-full px-3.5 py-2.5 bg-input-background border border-border rounded-xl text-sm font-medium text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
        </div>

        {/* Sección de Permisos y Privilegios */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" /> Permisos y Privilegios Asignados
                <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-primary/10 text-primary">
                  {totalSelectedCount} / {allPermisosPrivilegios.length}
                </span>
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Selecciona los módulos y sus privilegios específicos (Listar, Crear, Editar, Cambiar de Estado, Eliminar, Exportar, Ver Detalles, Imprimir, Anular).
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Todos
              </button>
              <span className="text-border">|</span>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="text-xs font-bold text-muted-foreground hover:underline cursor-pointer"
              >
                Ninguno
              </button>
            </div>
          </div>

          <label
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer select-none transition-all ${
              accesoDashboard
                ? 'bg-card border-primary/30 shadow-xs'
                : 'bg-muted/40 border-border opacity-75'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={accesoDashboard}
                onChange={() => setAccesoDashboard((prev) => !prev)}
                className="sr-only"
              />
              <div
                className={`w-4.5 h-4.5 rounded-md flex items-center justify-center flex-shrink-0 transition-colors ${
                  accesoDashboard ? 'bg-primary text-white shadow-xs' : 'bg-muted border border-border'
                }`}
              >
                {accesoDashboard && <Check className="w-3 h-3 stroke-[3]" />}
              </div>
              <span className={`font-black ${accesoDashboard ? 'text-foreground' : 'text-muted-foreground'}`}>
                1. Dashboard (Panel Principal)
              </span>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground">
              Sin privilegios granulares
            </span>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {permisosGrouped.map((group) => {
              const active = isPermisoActive(group);
              const activeCount = group.items.filter((it) => !!selectedPrivs[it.id_permiso_privilegio]).length;
              const isExpanded = expandedPerms[group.nombre_permiso] ?? active;

              return (
                <div
                  key={group.nombre_permiso}
                  className={`rounded-xl border p-3 transition-all ${
                    active
                      ? 'bg-card border-primary/30 shadow-xs'
                      : 'bg-muted/40 border-border opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none min-w-0">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => handleTogglePermisoGroup(group)}
                        className="sr-only"
                      />
                      <div
                        className={`w-4.5 h-4.5 rounded-md flex items-center justify-center flex-shrink-0 transition-colors ${
                          active ? 'bg-primary text-white shadow-xs' : 'bg-muted border border-border'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className={`text-xs font-black truncate ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {group.id_permiso}. {group.nombre_permiso}
                      </span>
                    </label>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                      }`}>
                        {activeCount}/{group.items.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleExpand(group.nombre_permiso)}
                        className="p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Privilegios desplegados */}
                  {isExpanded && (
                    <div className="mt-2.5 pt-2 border-t border-border/60 flex flex-wrap gap-1.5">
                      {group.items.map((item) => {
                        const isPrivChecked = !!selectedPrivs[item.id_permiso_privilegio];
                        return (
                          <button
                            type="button"
                            key={item.id_permiso_privilegio}
                            onClick={() => handleTogglePrivilegio(item.id_permiso_privilegio)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                              isPrivChecked
                                ? 'bg-primary/10 border-primary/40 text-primary'
                                : 'bg-background border-border text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            {item.nombre_privilegio}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl font-bold text-foreground text-sm bg-muted hover:bg-muted/80 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl font-black text-white text-sm bg-primary hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Guardando...' : role ? 'Actualizar Rol' : 'Crear Rol'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
