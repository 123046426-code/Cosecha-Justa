@extends('layouts.admin')

@section('title', 'Productores')
@section('page_title', 'Validación y Expedientes de Productores (RF-ADM-03)')

@section('content')
<div class="card bg-white p-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
            <h6 class="fw-bold text-secondary mb-1">Padrón de Productores Locales</h6>
            <small class="text-muted">Auditoría, validación de certificados y edición de expedientes comerciales.</small>
        </div>
    </div>

    <div class="table-responsive">
        <table class="table table-hover align-middle">
            <thead class="table-light">
                <tr>
                    <th>ID</th>
                    <th>Negocio / Finca</th>
                    <th>Ubicación</th>
                    <th>Estado de Validación</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                @forelse($producers as $p)
                <tr>
                    <td class="fw-bold"><span class="badge bg-light text-dark border">#{{ $p['id_productor'] }}</span></td>
                    <td>
                        <div class="fw-bold">{{ $p['nombre_negocio'] }}</div>
                        <small class="text-muted">{{ $p['descripcion'] ?? 'Sin descripción adicional' }}</small>
                    </td>
                    <td>{{ $p['municipio'] }}, {{ $p['estado'] }}</td>
                    <td>
                        @if($p['estatus_validacion'] === 'validado')
                            <span class="badge bg-success"><i class="bi bi-patch-check-fill me-1"></i> Validado</span>
                        @elseif($p['estatus_validacion'] === 'pendiente')
                            <span class="badge bg-warning text-dark"><i class="bi bi-hourglass-split me-1"></i> Pendiente</span>
                        @else
                            <span class="badge bg-danger"><i class="bi bi-x-circle me-1"></i> Rechazado</span>
                        @endif
                    </td>
                    <td>
                        <div class="d-flex gap-1 align-items-center">
                            <!-- Botón Editar Expediente -->
                            <button class="btn btn-outline-primary btn-sm" data-bs-toggle="modal" data-bs-target="#modalEditProducer{{ $p['id_productor'] }}" title="Editar Expediente">
                                <i class="bi bi-pencil-square"></i>
                            </button>

                            <!-- Botón Aprobar -->
                            <form action="{{ route('admin.producers.validate', $p['id_productor']) }}" method="POST" class="d-inline">
                                @csrf
                                @method('PATCH')
                                <input type="hidden" name="estatus" value="validado">
                                <button class="btn btn-success btn-sm" type="submit" {{ $p['estatus_validacion'] === 'validado' ? 'disabled' : '' }} title="Aprobar Productor">
                                    <i class="bi bi-check-lg"></i>
                                </button>
                            </form>

                            <!-- Botón Rechazar -->
                            <form action="{{ route('admin.producers.validate', $p['id_productor']) }}" method="POST" class="d-inline">
                                @csrf
                                @method('PATCH')
                                <input type="hidden" name="estatus" value="rechazado">
                                <button class="btn btn-outline-danger btn-sm" type="submit" {{ $p['estatus_validacion'] === 'rechazado' ? 'disabled' : '' }} title="Rechazar Productor">
                                    <i class="bi bi-ban"></i>
                                </button>
                            </form>
                        </div>

                        <!-- Modal Editar Productor -->
                        <div class="modal fade" id="modalEditProducer{{ $p['id_productor'] }}" tabindex="-1" aria-hidden="true">
                            <div class="modal-dialog">
                                <div class="modal-content">
                                    <form action="{{ route('admin.producers.update', $p['id_productor']) }}" method="POST">
                                        @csrf
                                        @method('PATCH')
                                        <div class="modal-header">
                                            <h5 class="modal-title fw-bold">Editar Expediente de Productor #{{ $p['id_productor'] }}</h5>
                                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                        </div>
                                        <div class="modal-body">
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Nombre de la Finca / Negocio</label>
                                                <input type="text" name="nombre_negocio" class="form-control" value="{{ $p['nombre_negocio'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Municipio</label>
                                                <input type="text" name="municipio" class="form-control" value="{{ $p['municipio'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Estado Federativo</label>
                                                <input type="text" name="estado" class="form-control" value="{{ $p['estado'] }}" required>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label small fw-semibold">Descripción del Cultivo / Producción</label>
                                                <textarea name="descripcion" class="form-control" rows="3">{{ $p['descripcion'] }}</textarea>
                                            </div>
                                        </div>
                                        <div class="modal-footer">
                                            <button type="button" class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancelar</button>
                                            <button type="submit" class="btn btn-primary btn-sm">Actualizar Expediente</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </td>
                </tr>
                @empty
                <tr>
                    <td colspan="5" class="text-center text-muted py-4">No hay productores registrados.</td>
                </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
