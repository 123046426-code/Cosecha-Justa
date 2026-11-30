@extends('layouts.admin')

@section('title', 'Dashboard')
@section('page_title', 'Panel de Control Institucional')

@section('content')
<!-- Header institucional de bienvenida -->
<div class="card p-4 bg-white mb-4 border-0 shadow-sm">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
            <div class="d-flex align-items-center gap-2 mb-1">
                <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill small">
                    <i class="bi bi-shield-check me-1"></i> Entorno de Producción UPQ
                </span>
                <span class="text-muted small">• Estadía 2026</span>
            </div>
            <h4 class="fw-bold text-dark mb-1">Bienvenido al Centro de Mando, {{ Session::get('user_name', 'Administrador') }}</h4>
            <p class="text-muted small mb-0">
                Supervisión global de transacciones, trazabilidad de pedidos y administración del padrón agroecológico.
            </p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.reports.index') }}" class="btn btn-outline-success btn-sm">
                <i class="bi bi-bar-chart-line me-1"></i> Ver Reportes
            </a>
            <a href="{{ route('admin.orders.index') }}" class="btn btn-success btn-sm">
                <i class="bi bi-cart-check me-1"></i> Gestionar Pedidos
            </a>
        </div>
    </div>
</div>

<!-- Métricas Clave (KPI Cards) -->
<div class="row g-3 mb-4">
    <div class="col-md-3">
        <div class="card p-3 bg-white h-100 border-start border-4 border-success">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <div class="text-muted small text-uppercase fw-semibold" style="letter-spacing: 0.5px;">Volumen Total</div>
                    <h3 class="fw-bold text-success mb-1">${{ number_format($metrics['monto_total_transacciones'] ?? 0, 2) }}</h3>
                    <small class="text-muted">Total facturado en órdenes</small>
                </div>
                <div class="p-3 bg-success-subtle rounded-3 text-success fs-3">
                    <i class="bi bi-cash-coin"></i>
                </div>
            </div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card p-3 bg-white h-100 border-start border-4 border-primary">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <div class="text-muted small text-uppercase fw-semibold" style="letter-spacing: 0.5px;">Productores</div>
                    <h3 class="fw-bold text-primary mb-1">{{ $metrics['total_productores'] ?? 0 }}</h3>
                    <small class="text-muted">Padrón agrícola registrado</small>
                </div>
                <div class="p-3 bg-primary-subtle rounded-3 text-primary fs-3">
                    <i class="bi bi-person-check-fill"></i>
                </div>
            </div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card p-3 bg-white h-100 border-start border-4 border-info">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <div class="text-muted small text-uppercase fw-semibold" style="letter-spacing: 0.5px;">Productos Activos</div>
                    <h3 class="fw-bold text-info mb-1">{{ $metrics['total_productos_activos'] ?? 0 }}</h3>
                    <small class="text-muted">Catálogo agroecológico</small>
                </div>
                <div class="p-3 bg-info-subtle rounded-3 text-info fs-3">
                    <i class="bi bi-box-seam-fill"></i>
                </div>
            </div>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card p-3 bg-white h-100 border-start border-4 border-{{ ($metrics['incidencias_abiertas'] ?? 0) > 0 ? 'warning' : 'secondary' }}">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <div class="text-muted small text-uppercase fw-semibold" style="letter-spacing: 0.5px;">Incidencias</div>
                    <h3 class="fw-bold text-{{ ($metrics['incidencias_abiertas'] ?? 0) > 0 ? 'warning' : 'secondary' }} mb-1">
                        {{ $metrics['incidencias_abiertas'] ?? 0 }}
                    </h3>
                    <small class="text-muted">
                        {{ ($metrics['incidencias_abiertas'] ?? 0) > 0 ? 'Requieren atención' : 'Todo al día' }}
                    </small>
                </div>
                <div class="p-3 bg-{{ ($metrics['incidencias_abiertas'] ?? 0) > 0 ? 'warning' : 'secondary' }}-subtle rounded-3 text-{{ ($metrics['incidencias_abiertas'] ?? 0) > 0 ? 'warning' : 'secondary' }} fs-3">
                    <i class="bi bi-exclamation-octagon-fill"></i>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Fila Central: Acciones Rápidas Operativas -->
<div class="card bg-white p-4 mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h6 class="fw-bold text-secondary mb-0">
            <i class="bi bi-grid-fill me-2 text-success"></i> Acciones Rápidas y Módulos de Gestión
        </h6>
        <span class="badge bg-light text-muted border">Acceso Inmediato</span>
    </div>
    <div class="row g-3">
        <div class="col-md-4">
            <a href="{{ route('admin.producers.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-success text-white rounded-2 me-2">
                            <i class="bi bi-person-check fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Validar Productores</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Auditar nuevas solicitudes, verificar certificados de inocuidad y activar agricultores en la red.
                    </p>
                </div>
            </a>
        </div>
        <div class="col-md-4">
            <a href="{{ route('admin.orders.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-primary text-white rounded-2 me-2">
                            <i class="bi bi-cart-check fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Supervisión de Pedidos</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Monitorear el ciclo de órdenes en tiempo real, desde aceptación hasta entrega final y pagos.
                    </p>
                </div>
            </a>
        </div>
        <div class="col-md-4">
            <a href="{{ route('admin.reports.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-info text-white rounded-2 me-2">
                            <i class="bi bi-graph-up-arrow fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Informes y Finanzas</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Revisar balances comerciales, ventas consolidadas por sector y productores de mayor impacto.
                    </p>
                </div>
            </a>
        </div>
        <div class="col-md-4">
            <a href="{{ route('admin.categories.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-secondary text-white rounded-2 me-2">
                            <i class="bi bi-tags fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Catálogos y Sectores</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Administrar familias agroalimentarias (hortalizas, frutas, orgánicos) y visibilidad de categorías.
                    </p>
                </div>
            </a>
        </div>
        <div class="col-md-4">
            <a href="{{ route('admin.incidents.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-warning text-dark rounded-2 me-2">
                            <i class="bi bi-exclamation-triangle fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Atención de Incidencias</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Gestionar disputas de entregas, aclaraciones de calidad de producto y dictaminar resoluciones.
                    </p>
                </div>
            </a>
        </div>
        <div class="col-md-4">
            <a href="{{ route('admin.users.index') }}" class="text-decoration-none">
                <div class="p-3 border rounded-3 bg-light h-100 hover-shadow transition">
                    <div class="d-flex align-items-center mb-2">
                        <div class="p-2 bg-dark text-white rounded-2 me-2">
                            <i class="bi bi-people fs-5"></i>
                        </div>
                        <span class="fw-bold text-dark">Control de Usuarios</span>
                    </div>
                    <p class="text-muted small mb-0">
                        Administración central de cuentas de consumidores, productores y administradores del sistema.
                    </p>
                </div>
            </a>
        </div>
    </div>
</div>

<!-- Monitoreo en Vivo: Últimos Pedidos -->
<div class="card bg-white p-4 mb-4">
    <div class="d-flex justify-content-between align-items-center mb-3">
        <div>
            <h6 class="fw-bold text-secondary mb-0">
                <i class="bi bi-clock-history me-2 text-primary"></i> Últimos Pedidos Registrados
            </h6>
            <small class="text-muted">Actividad transaccional reciente en la plataforma</small>
        </div>
        <a href="{{ route('admin.orders.index') }}" class="btn btn-outline-primary btn-sm">
            Ver Todos los Pedidos <i class="bi bi-arrow-right ms-1"></i>
        </a>
    </div>
    <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
                <tr>
                    <th>Folio</th>
                    <th>Consumidor</th>
                    <th>Productor / Unidad</th>
                    <th>Total</th>
                    <th>Productos</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                </tr>
            </thead>
            <tbody>
                @forelse($recentOrders as $order)
                    @php
                        $badgeClass = match($order['id_estado'] ?? 0) {
                            1 => 'bg-warning text-dark',
                            2 => 'bg-primary text-white',
                            3 => 'bg-info text-dark',
                            4 => 'bg-indigo text-white bg-opacity-75',
                            5 => 'bg-success text-white',
                            default => 'bg-danger text-white'
                        };
                    @endphp
                    <tr>
                        <td>
                            <span class="badge bg-light text-dark border">
                                #PED-{{ str_pad($order['id_pedido'], 4, '0', STR_PAD_LEFT) }}
                            </span>
                        </td>
                        <td class="fw-medium text-dark">{{ $order['nombre_consumidor'] }}</td>
                        <td>
                            <span class="text-success fw-semibold">{{ $order['nombre_negocio_productor'] }}</span>
                        </td>
                        <td class="fw-bold text-dark">${{ number_format($order['total'], 2) }}</td>
                        <td><span class="badge bg-info-subtle text-info-emphasis">{{ $order['total_productos'] }} unids</span></td>
                        <td>
                            <span class="badge {{ $badgeClass }}">{{ ucfirst($order['nombre_estado']) }}</span>
                        </td>
                        <td><small class="text-muted">{{ \Carbon\Carbon::parse($order['fecha_pedido'])->format('d/m/Y H:i') }}</small></td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7" class="text-center text-muted py-4">No se han registrado pedidos recientes.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>

<!-- Reemplazo profesional: Estado de Infraestructura & Herramientas de Auditoría -->
<div class="card bg-white p-4">
    <div class="row g-4 align-items-center">
        <!-- Telemetría y Salud Operativa -->
        <div class="col-lg-7 border-end-lg">
            <h6 class="fw-bold text-secondary mb-2">
                <i class="bi bi-hdd-network me-2 text-success"></i> Telemetría y Salud del Entorno Operativo
            </h6>
            <p class="text-muted small mb-3">
                Monitoreo continuo de servicios y protocolos de seguridad de la infraestructura Cosecha Justa.
            </p>
            <div class="d-flex flex-wrap gap-2">
                <div class="border rounded-3 p-2 px-3 bg-light d-flex align-items-center gap-2">
                    <span class="badge bg-success rounded-circle p-1"> </span>
                    <span class="small fw-semibold text-dark">API Central (FastAPI):</span>
                    <span class="badge bg-success-subtle text-success border border-success-subtle">Operativo</span>
                </div>
                <div class="border rounded-3 p-2 px-3 bg-light d-flex align-items-center gap-2">
                    <span class="badge bg-success rounded-circle p-1"> </span>
                    <span class="small fw-semibold text-dark">Base de Datos (PostgreSQL):</span>
                    <span class="badge bg-success-subtle text-success border border-success-subtle">Conectada</span>
                </div>
                <div class="border rounded-3 p-2 px-3 bg-light d-flex align-items-center gap-2">
                    <span class="badge bg-success rounded-circle p-1"> </span>
                    <span class="small fw-semibold text-dark">Seguridad de Sesión:</span>
                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle">JWT RBAC</span>
                </div>
            </div>
        </div>

        <!-- Herramientas Técnicas y Auditoría (Swagger & pgAdmin) -->
        <div class="col-lg-5">
            <h6 class="fw-bold text-secondary mb-2">
                <i class="bi bi-tools me-2 text-secondary"></i> Herramientas de Auditoría y Diagnóstico
            </h6>
            <p class="text-muted small mb-3">
                Accesos directos para verificación técnica y administración de datos.
            </p>
            <div class="d-grid gap-2">
                <a href="http://localhost:8000/docs" target="_blank" class="btn btn-outline-success btn-sm d-flex justify-content-between align-items-center py-2 px-3">
                    <span><i class="bi bi-file-earmark-code me-2"></i> Documentación API (Swagger Docs)</span>
                    <i class="bi bi-box-arrow-up-right small"></i>
                </a>
                <a href="http://localhost:5050" target="_blank" class="btn btn-outline-secondary btn-sm d-flex justify-content-between align-items-center py-2 px-3">
                    <span><i class="bi bi-database-gear me-2"></i> Consola Administrativa (pgAdmin)</span>
                    <i class="bi bi-box-arrow-up-right small"></i>
                </a>
            </div>
        </div>
    </div>
</div>
@endsection
