from sqlalchemy import text

from app.core.database import Base, engine
from app.models import models  # noqa: F401


async def upgrade_mobile_schema() -> None:
    async with engine.begin() as connection:
        await connection.execute(text(
            "ALTER TABLE productos "
            "ADD COLUMN IF NOT EXISTS presentacion VARCHAR(100) NOT NULL DEFAULT '', "
            "ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, "
            "ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"
        ))
        await connection.execute(text(
            "ALTER TABLE pedidos "
            "ADD COLUMN IF NOT EXISTS notas VARCHAR(500) NOT NULL DEFAULT '', "
            "ADD COLUMN IF NOT EXISTS checkout_key VARCHAR(120), "
            "ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP"
        ))
        await connection.execute(text(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_pedido_checkout_productor "
            "ON pedidos (id_consumidor, checkout_key, id_productor) "
            "WHERE checkout_key IS NOT NULL"
        ))
        await connection.execute(text(
            "INSERT INTO estados_pedido (id_estado, nombre, orden) "
            "SELECT COALESCE((SELECT MAX(id_estado) + 1 FROM estados_pedido), 1), "
            "'cancelado', COALESCE((SELECT MAX(orden) + 1 FROM estados_pedido), 1) "
            "WHERE NOT EXISTS (SELECT 1 FROM estados_pedido WHERE nombre = 'cancelado')"
        ))
        await connection.execute(text(
            "INSERT INTO unidades_medida (id_unidad, nombre, abreviatura) "
            "SELECT COALESCE((SELECT MAX(id_unidad) + 1 FROM unidades_medida), 1), "
            "'Paquete', 'paq' "
            "WHERE NOT EXISTS (SELECT 1 FROM unidades_medida WHERE nombre = 'Paquete')"
        ))
        await connection.run_sync(Base.metadata.create_all)
