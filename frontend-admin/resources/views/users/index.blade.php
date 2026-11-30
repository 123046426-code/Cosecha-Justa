@extends('layouts.admin')

@section('title', 'Usuarios')
@section('page_title', 'Administración y CRUD de Usuarios (RF-ADM-02)')

@section('content')
<div class="card bg-white p-4 mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
            <h6 class="fw-bold text-secondary mb-1">Padrón Integral de Usuarios</h6>
            <small class="text-muted">Control de acceso, administración de perfiles y roles del sistema Cosecha Justa.</small>
        </div>
        <button class="btn btn-success btn-sm" data-bs-toggle="modal" data-bs-target="#modalCreateUser">
            <i class="bi bi-person-plus-fill me-1"></i> Registrar Nuevo Usuario
        </button>
    </div>

    <div class="table-responsive">
        <table class="table table-hover align-middle">
            <thead class="table-light">
                <tr>
                    <th>ID</th>
                    <th>Nombre Completo</th>
                    <th>Correo Electrónico</th>
                    <th>Teléfono</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                @forelse($users as $u)
                <tr>
                    <td><span class="badge bg-light text-dark border">#{{ $u['id_usuario'] }}</span></td>
                    <td class="fw-bold">{{ $u['nombre'] }} {{ $u['apellidos'] }}</td>
                    <td>{{ $u['correo'] }}</td>
                    <td>{{ $u['telefono'] ?? 'Sin registro' }}</td>
                    <td>
                        @if($u['id_rol'] === 1)
                            <span class="badge bg-dark"><i class="bi bi-shield-lock me-1"></i> Administrador</span>
                        @elseif($u['id_rol'] === 2)
                            <span class="badge bg-success"><i class="bi bi-person-badge me-1"></i> Productor</span>
                        @else
                            <span class="badge bg-info text-dark"><i class="bi bi-basket me-1"></i> Consumidor</span>
                        @endif
                    </td>
                    <td>
                        <span class="badge {{ $u['activo'] ? 'bg-success' : 'bg-secondary' }}">
                            {{ $u['activo'] ? 'Activo' : 'Inactivo' }}
                        </span>
                    </td>
                    <td>
                        <div class="d-flex gap-1 align-items-center">
                            <!-- Botón Editar -->
                            <button class="btn btn-outline-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modalEditUser{{ $u['id_usuario'] }}" title="Editar datos del usuario">
                                <i class="bi bi-pencil-square"></i>
                            </button>

                            <!-- Botón Soft Delete / Desactivar -->
                            <form action="{{ route('admin.users.toggle', $u['id_usuario']) }}" method="POST" class="d-inline">
                                @csrf
                                @method('PATCH')
                                <input type="hidden" name="activo" value="{{ $u['activo'] ? 'false' : 'true' }}">
                                <button class="btn btn-sm {{ $u['activo'] ? 'btn-outline-warning' : 'btn-outline-success' }}" type="submit" title="{{ $u['activo'] ? 'Desactivar (Borrado Lógico)' : 'Reactivar Cuenta' }}">
                                    <i class="bi {{ $u['activo'] ? 'bi-person-slash' : 'bi-person-check' }}"></i>
                                </button>
                            </form>

                            <!-- Botón Hard Delete -->
                            <form action="{{ route('admin.users.destroy', $u['id_usuario']) }}" method="POST" class="d-inline" onsubmit="return confirm('¿Confirmas la eliminación definitiva del usuario #{{ $u['id_usuario'] }}? Esta acción no se puede deshacer y fallará si tiene historial transaccional.');">
                                @csrf
                                @method('DELETE')
                                <button class="btn btn-outline-danger btn-sm" type="submit" title="Eliminar definitivamente (Hard Delete)">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </form>
                        </div>

                        <!-- Modal Editar Usuario -->
                        <div class="modal fade" id="modalEditUser{{ $u['id_usuario'] }}" tabindex="-1" aria-hidden="true">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="{{ route('admin.users.update', $u['id_usuario']) }}" method="POST">
                                        @csrf
                                        @method('PATCH')
                                        <div class="modal-header">
                                            <h5 class="modal-title fw-bold">Editar Usuario #{{ $u['id_usuario'] }}</h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Nombre</label>
                                                <input type="text" name="nombre" class="form-control" value="{{ $u['nombre'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Apellidos</label>
                                                <input type="text" name="apellidos" class="form-control" value="{{ $u['apellidos'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Correo Electrónico</label>
                                                <input type="email" name="correo" class="form-control" value="{{ $u['correo'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Teléfono</label>
                                                <input type="text" name="telefono" class="form-control" value="{{ $u['telefono'] }}">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Rol del Sistema</label>
                                                <select name="id_rol" class="form-select" required>
                                                    <option value="1" {{ $u['id_rol'] === 1 ? 'selected' : '' }}>Administrador</option>
                                                    <option value="2" {{ $u['id_rol'] === 2 ? 'selected' : '' }}>Productor</option>
                                                    <option value="3" {{ $u['id_rol'] === 3 ? 'selected' : '' }}>Consumidor</option>
                                                </select>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Nueva Contraseña (Opcional)</label>
                                                <input type="password" name="contrasena" class="form-control" placeholder="Dejar en blanco para conservar la actual">
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancelar</button>
                                            <button type="submit" class="btn btn-primary btn-sm">Guardar Cambios</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </td>
                </tr>
                @empty
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">No se encontraron usuarios registrados.</td>
                </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <!-- Nota técnica explicativa de arquitectura -->
    <div class="mt-4 p-3 bg-light rounded-3 border">
        <h6 class="fw-bold text-dark mb-1"><i class="bi bi-info-circle-fill text-primary me-2"></i>Política de Borrado e Integridad Referencial</h6>
        <p class="text-muted small mb-0">
            <strong>Desactivación Lógica (Soft Delete):</strong> Recomendada para usuarios con historial transaccional (pedidos, productos, incidencias). Previene la pérdida de trazabilidad contable y auditoría fiscal.
            <br>
            <strong>Eliminación Física (Hard Delete):</strong> Disponible únicamente para cuentas recién creadas o de prueba que no posean relaciones de clave foránea en la base de datos.
        </p>
    </div>
</div>

<!-- Modal Crear Usuario -->
<div class="modal fade" id="modalCreateUser" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog">
        <div class="modal-content">
            <form action="{{ route('admin.users.store') }}" method="POST">
                @csrf
                <div class="modal-header">
                    <h5 class="modal-title fw-bold">Registrar Nuevo Usuario</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Nombre</label>
                        <input type="text" name="nombre" class="form-control" placeholder="Ej: Juan" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Apellidos</label>
                        <input type="text" name="apellidos" class="form-control" placeholder="Ej: Pérez García" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Correo Electrónico</label>
                        <input type="email" name="correo" class="form-control" placeholder="usuario@cosechajusta.mx" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Teléfono</label>
                        <input type="text" name="telefono" class="form-control" placeholder="Ej: 4421234567">
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Rol Asignado</label>
                        <select name="id_rol" class="form-select" required>
                            <option value="1">Administrador</option>
                            <option value="2">Productor</option>
                            <option value="3" selected>Consumidor</option>
                        </select>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small fw-semibold">Contraseña Inicial</label>
                        <input type="password" name="contrasena" class="form-control" placeholder="Mínimo 6 caracteres" required>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancelar</button>
                    <button type="submit" class="btn btn-success btn-sm">Crear Usuario</button>
                </div>
            </form>
        </div>
    </div>
</div>
@endsection
