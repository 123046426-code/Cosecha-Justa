@extends('layouts.admin')

@section('title', 'Gestión de Categorías')
@section('page_title', 'Catálogo y CRUD de Categorías (RF-ADM-04)')

@section('content')
<div class="row">
    <!-- Formulario para agregar categoría -->
    <div class="col-md-4 mb-4">
        <div class="card p-4 bg-white">
            <h5 class="fw-bold text-success mb-3">➕ Nueva Categoría</h5>
            <form action="{{ route('admin.categories.store') }}" method="POST">
                @csrf
                <div class="mb-3">
                    <label class="form-label fw-semibold small">Nombre de la Categoría</label>
                    <input type="text" name="nombre" class="form-control" placeholder="Ej: Hortalizas, Cítricos, Lácteos" required>
                </div>
                <div class="mb-3">
                    <label class="form-label fw-semibold small">Tipo de Sector</label>
                    <select name="tipo_sector" class="form-select" required>
                        <option value="agricola">Agrícola (Cultivos, frutas, verduras)</option>
                        <option value="ganadero">Ganadero (Lácteos, carnes, derivados)</option>
                    </select>
                </div>
                <button type="submit" class="btn btn-success w-100 fw-bold">Guardar Categoría</button>
            </form>
        </div>
    </div>

    <!-- Lista de Categorías con CRUD completo -->
    <div class="col-md-8">
        <div class="card bg-white p-3">
            <h6 class="fw-bold mb-3 text-secondary">Categorías Existentes</h6>
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead class="table-light">
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Sector</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($categories as $cat)
                            <tr>
                                <td><span class="badge bg-light text-dark border">#{{ $cat['id_categoria'] }}</span></td>
                                <td class="fw-bold">{{ $cat['nombre'] }}</td>
                                <td>
                                    @if($cat['tipo_sector'] === 'agricola')
                                        <span class="badge bg-success-subtle text-success border border-success-subtle">🌾 Agrícola</span>
                                    @else
                                        <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">🥩 Ganadero</span>
                                    @endif
                                </td>
                                <td>
                                    @if($cat['activa'])
                                        <span class="badge bg-success">Activa</span>
                                    @else
                                        <span class="badge bg-secondary">Inactiva</span>
                                    @endif
                                </td>
                                <td>
                                    <div class="d-flex gap-1 align-items-center">
                                        <!-- Botón Editar -->
                                        <button class="btn btn-outline-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modalEditCategory{{ $cat['id_categoria'] }}" title="Editar Categoría">
                                            <i class="bi bi-pencil-square"></i>
                                        </button>

                                        <!-- Botón Toggle Activar/Desactivar -->
                                        <form action="{{ route('admin.categories.toggle', $cat['id_categoria']) }}" method="POST" class="d-inline">
                                            @csrf
                                            @method('PATCH')
                                            <input type="hidden" name="activa" value="{{ $cat['activa'] ? 'false' : 'true' }}">
                                            <button type="submit" class="btn btn-sm {{ $cat['activa'] ? 'btn-outline-warning' : 'btn-outline-success' }}" title="{{ $cat['activa'] ? 'Desactivar Categoría' : 'Activar Categoría' }}">
                                                <i class="bi {{ $cat['activa'] ? 'bi-eye-slash' : 'bi-eye' }}"></i>
                                            </button>
                                        </form>

                                        <!-- Botón Eliminar Físicamente -->
                                        <form action="{{ route('admin.categories.destroy', $cat['id_categoria']) }}" method="POST" class="d-inline" onsubmit="return confirm('¿Confirmas la eliminación de la categoría \'{{ $cat['nombre'] }}\'? Esta acción fallará si contiene productos asociados.');">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="btn btn-outline-danger btn-sm" title="Eliminar Categoría">
                                                <i class="bi bi-trash"></i>
                                            </button>
                                        </form>
                                    </div>

                                    <!-- Modal Editar Categoría -->
                                    <div class="modal fade" id="modalEditCategory{{ $cat['id_categoria'] }}" tabindex="-1" aria-hidden="true">
                                        <div class="modal-dialog">
                                            <div class="modal-content">
                                                <form action="{{ route('admin.categories.update', $cat['id_categoria']) }}" method="POST">
                                                    @csrf
                                                    @method('PATCH')
                                                    <div class="modal-header">
                                                        <h5 class="modal-title fw-bold">Editar Categoría #{{ $cat['id_categoria'] }}</h5>
                                                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                                    </div>
                                                    <div class="modal-body">
                                                        <div class="mb-3">
                                                            <label class="form-label small fw-semibold">Nombre de la Categoría</label>
                                                            <input type="text" name="nombre" class="form-control" value="{{ $cat['nombre'] }}" required>
                                                        </div>
                                                        <div class="mb-3">
                                                            <label class="form-label small fw-semibold">Tipo de Sector</label>
                                                            <select name="tipo_sector" class="form-select" required>
                                                                <option value="agricola" {{ $cat['tipo_sector'] === 'agricola' ? 'selected' : '' }}>Agrícola (Cultivos, frutas, verduras)</option>
                                                                <option value="ganadero" {{ $cat['tipo_sector'] === 'ganadero' ? 'selected' : '' }}>Ganadero (Lácteos, carnes, derivados)</option>
                                                            </select>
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
                                <td colspan="5" class="text-center text-muted py-4">No hay categorías registradas.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>
@endsection
