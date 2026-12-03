import React, { useState, useEffect } from 'react';
import { Plus, Lock, Edit2, Trash2, Check, X, ShieldAlert, ShieldCheck } from 'lucide-react';
import { roleService } from '../services/roleService';
import RoleModal from '../components/RoleModal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import Toast from '../../../components/ui/Toast';

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [allPermisosPrivilegios, setAllPermisosPrivilegios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirmar',
    variant: 'danger',
    onConfirm: null
  });
  const [toast, setToast] = useState({
    open: false,
    type: 'success',
    title: '',
    message: ''
  });

  // Lista canónica exacta de los 14 permisos según negocio_db
  const canonicalPerms = [
    'Dashboard',
    'Roles',
    'Usuarios',
    'Categoria de Productos',
    'Productos',
    'Proveedores',
    'Compras',
    'Categoria de Servicios',
    'Servicios',
    'Empleados',
    'Agenda',
    'Ventas',
    'Pedidos',
    'Clientes'
  ];

  const showToast = (type, title, message) => {
    setToast({ open: true, type, title, message });
  };

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, open: false, onConfirm: null }));
  };

  const fetchRolesData = async () => {
    try {
      setLoading(true);
      const [rolesData, ppsData] = await Promise.all([
        roleService.getRoles(),
        roleService.getPermisosPrivilegios()
      ]);

      // Cargar permisos asignados para cada rol
      const rolesWithPerms = await Promise.all(
        rolesData.map(async (r) => {
          try {
            const assigned = await roleService.getRolePermisos(r.id_rol);
            return { ...r, assignedPermisos: assigned };
          } catch (e) {
            console.error('Error cargando permisos del rol', r.id_rol, e);
            return { ...r, assignedPermisos: [] };
          }
        })
      );

      setRoles(rolesWithPerms);
      setAllPermisosPrivilegios(ppsData);
    } catch (err) {
      console.error('Error cargando roles:', err);
      showToast('error', 'Error de carga', 'No se pudieron cargar los roles y permisos del sistema.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRolesData();
  }, []);

  const handleCreateNew = () => {
    setEditingRole(null);
    setModalOpen(true);
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setModalOpen(true);
  };

  // Preguntar confirmación antes de crear o actualizar un rol y sus privilegios
  const handleSaveRole = (formData) => {
    const isEditing = Boolean(editingRole);
    const totalPrivs = formData.asignaciones?.length || 0;

    setConfirmState({
      open: true,
      variant: 'primary',
      confirmLabel: isEditing ? 'Sí, actualizar rol' : 'Sí, crear rol',
      title: isEditing
        ? `¿Estás seguro de actualizar el rol "${formData.nombre_rol}"?`
        : `¿Estás seguro de crear el rol "${formData.nombre_rol}"?`,
      message: isEditing
        ? `Se aplicarán los cambios de información y se asignarán ${totalPrivs} privilegio(s) activo(s) a este rol.`
        : `Se registrará el nuevo rol en el sistema con ${totalPrivs} privilegio(s) activo(s).`,
      onConfirm: async () => {
        closeConfirm();
        try {
          setSaving(true);
          if (isEditing) {
            await roleService.updateRole(editingRole.id_rol, {
              nombre_rol: formData.nombre_rol,
              descripcion: formData.descripcion,
              acceso_dashboard: formData.acceso_dashboard
            });
            await roleService.updateRolePermisos(editingRole.id_rol, formData.asignaciones);
            showToast(
              'success',
              'Rol actualizado',
              `El rol "${formData.nombre_rol}" y sus ${totalPrivs} privilegios se guardaron correctamente.`
            );
          } else {
            await roleService.createRole({
              nombre_rol: formData.nombre_rol,
              descripcion: formData.descripcion,
              acceso_dashboard: formData.acceso_dashboard,
              asignaciones: formData.asignaciones
            });
            showToast(
              'success',
              'Rol creado con éxito',
              `Se creó el rol "${formData.nombre_rol}" con ${totalPrivs} privilegios asignados.`
            );
          }
          setModalOpen(false);
          setEditingRole(null);
          await fetchRolesData();
        } catch (err) {
          console.error('Error al guardar el rol:', err);
          showToast(
            'error',
            'Error al guardar',
            err.response?.data?.error || err.message || 'Ocurrió un problema al guardar el rol.'
          );
        } finally {
          setSaving(false);
        }
      }
    });
  };

  // Preguntar confirmación antes de activar/desactivar el rol
  const handleToggleStatus = (role) => {
    const newStatus = !role.estado;
    const accion = newStatus ? 'activar' : 'desactivar';

    setConfirmState({
      open: true,
      variant: 'primary',
      confirmLabel: newStatus ? 'Sí, activar' : 'Sí, desactivar',
      title: `¿Estás seguro de ${accion} el rol "${role.nombre_rol}"?`,
      message: newStatus
        ? 'Los usuarios con este rol volverán a tener acceso según sus permisos asignados.'
        : 'Los usuarios asociados a este rol no podrán operar mientras permanezca inactivo.',
      onConfirm: async () => {
        closeConfirm();
        try {
          await roleService.updateRoleStatus(role.id_rol, newStatus);
          setRoles((prev) =>
            prev.map((r) => (r.id_rol === role.id_rol ? { ...r, estado: newStatus ? 1 : 0 } : r))
          );
          showToast(
            newStatus ? 'success' : 'warning',
            `Rol ${newStatus ? 'activado' : 'desactivado'}`,
            `El rol "${role.nombre_rol}" ahora está ${newStatus ? 'activo' : 'inactivo'}.`
          );
        } catch (err) {
          console.error('Error actualizando estado del rol:', err);
          showToast(
            'error',
            'Error al cambiar estado',
            err.response?.data?.error || err.message || 'No se pudo actualizar el estado del rol.'
          );
        }
      }
    });
  };

  // Preguntar confirmación antes de eliminar el rol
  const handleDeleteRole = (role) => {
    setConfirmState({
      open: true,
      variant: 'danger',
      confirmLabel: 'Sí, eliminar rol',
      title: `¿Estás seguro de eliminar el rol "${role.nombre_rol}"?`,
      message: 'Esta acción eliminará el rol y todas sus asignaciones de permisos y privilegios. No se puede deshacer.',
      onConfirm: async () => {
        closeConfirm();
        try {
          await roleService.deleteRole(role.id_rol);
          setRoles((prev) => prev.filter((r) => r.id_rol !== role.id_rol));
          showToast(
            'success',
            'Rol eliminado',
            `El rol "${role.nombre_rol}" fue eliminado permanentemente.`
          );
        } catch (err) {
          console.error('Error al eliminar rol:', err);
          showToast(
            'error',
            'No se pudo eliminar',
            err.response?.data?.error || err.message || 'No se puede eliminar este rol.'
          );
        }
      }
    });
  };

  // Obtener estadísticas de privilegios por permiso para un rol
  const getPermisoStats = (role, permName) => {
    if (permName === 'Dashboard') {
      const hasDash = Boolean(role.acceso_dashboard);
      return {
        active: hasDash,
        isBase: true,
        activeCount: 0,
        totalCount: 0,
        privNames: hasDash ? ['Acceso al Dashboard habilitado'] : ['Sin acceso al Dashboard']
      };
    }
    const matching = (role.assignedPermisos || []).filter((p) => p.nombre_permiso === permName);
    const activeItems = matching.filter((p) => Boolean(p.estado_permiso));
    return {
      active: activeItems.length > 0,
      isBase: false,
      activeCount: activeItems.length,
      totalCount: matching.length,
      privNames: activeItems.map((p) => p.nombre_privilegio)
    };
  };

  return (
    <div className="space-y-6">
      {/* Notificación flotante tipo Toast */}
      <Toast toast={toast} onClose={() => setToast((prev) => ({ ...prev, open: false }))} />

      {/* Cabecera del módulo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-black text-xl text-foreground">Roles, Permisos y Privilegios</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gestión de roles del sistema acorde a la matriz de 14 permisos y 66 privilegios de la base de datos
          </p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-4 py-2.5 rounded-xl font-black text-white text-sm bg-primary hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo Rol
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-card rounded-2xl border border-border p-6 h-64 animate-pulse" />
          ))}
        </div>
      ) : roles.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <p className="font-bold text-foreground">No hay roles registrados</p>
          <p className="text-xs text-muted-foreground">Crea tu primer rol usando el botón superior.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {roles.map((role) => {
            const isAdmin = role.nombre_rol.toLowerCase().includes('admin');
            const totalActivePrivs = (role.assignedPermisos || []).filter((p) => Boolean(p.estado_permiso)).length;

            return (
              <div
                key={role.id_rol}
                className={`bg-card rounded-2xl border p-6 shadow-xs transition-all hover:border-primary/30 flex flex-col justify-between space-y-5 ${
                  role.estado ? 'border-border' : 'border-border opacity-75'
                }`}
              >
                {/* Cabecera de la tarjeta */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        isAdmin
                          ? 'bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-300'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-black text-base text-foreground truncate">
                          {role.nombre_rol}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-muted text-muted-foreground border border-border">
                          {totalActivePrivs}/{allPermisosPrivilegios.length} priv.
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {role.descripcion || 'Sin descripción asignada'}
                      </p>
                    </div>
                  </div>

                  {/* Acciones de la tarjeta */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <ToggleSwitch
                      checked={Boolean(role.estado)}
                      onChange={() => handleToggleStatus(role)}
                    />
                    <button
                      onClick={() => handleEditRole(role)}
                      className="p-1.5 rounded-lg text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                      title="Editar Rol y Privilegios"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="p-1.5 rounded-lg text-destructive hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      title="Eliminar Rol"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Lista de Permisos Asignados */}
                <div className="space-y-2.5 pt-2 border-t border-border">
                  <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    PERMISOS Y PRIVILEGIOS ASIGNADOS
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {canonicalPerms.map((permName) => {
                      const stats = getPermisoStats(role, permName);
                      const tooltipText = stats.isBase
                        ? 'Acceso base al panel principal'
                        : stats.active
                        ? `Privilegios: ${stats.privNames.join(', ')}`
                        : 'Sin privilegios asignados';

                      return (
                        <div
                          key={permName}
                          title={tooltipText}
                          className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            stats.active
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/40'
                              : 'bg-muted text-muted-foreground border border-transparent opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            {stats.active ? (
                              <Check className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
                            ) : (
                              <X className="w-3.5 h-3.5 flex-shrink-0 stroke-[2.5]" />
                            )}
                            <span className="truncate">{permName}</span>
                          </div>
                          {!stats.isBase && stats.totalCount > 0 && (
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md flex-shrink-0 ${
                                stats.active
                                  ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                                  : 'bg-background/60 text-muted-foreground'
                              }`}
                            >
                              {stats.activeCount}/{stats.totalCount}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Creación / Edición */}
      <RoleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveRole}
        role={editingRole}
        allPermisosPrivilegios={allPermisosPrivilegios}
        loading={saving}
      />

      {/* Diálogo de Confirmación para todas las acciones */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}
