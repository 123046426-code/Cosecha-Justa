import unicodedata
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user_payload, get_password_hash, verify_password
from app.models.models import (
    Carrito,
    CarritoItem,
    Calificacion,
    Categoria,
    Consumidor,
    DetallePedido,
    EstadoPedido,
    HistorialEstadoPedido,
    OpcionEntrega,
    Pedido,
    Productor,
    ProductorOpcionEntrega,
    Producto,
    RevokedAccessToken,
    UnidadMedida,
    Usuario,
)
from app.schemas.mobile import (
    MobileCartQuantity,
    MobileCheckout,
    MobileLogin,
    MobileOrderStatusPatch,
    MobileProductPayload,
    MobileProducerPatch,
    MobileRating,
    MobileRegister,
    MobileRejectOrder,
    MobileStockPatch,
    MobileProductStatusPatch,
    MobileUserPatch,
)

router = APIRouter()

_CATEGORY_TO_DB = {
    "frutas": "Frutas frescas",
    "verduras": "Verduras y hortalizas",
    "cereales": "Legumbres y granos",
    "carne": "Carnes y embutidos locales",
    "lacteos": "Lácteos artesanales",
    "huevos": "Huevos de libre pastoreo",
    "otros": "Miel y derivados",
}
_UNIT_TO_DB = {
    "kg": "Kilogramo",
    "litro": "Litro",
    "pieza": "Pieza",
    "docena": "Docena",
    "paquete": "Paquete",
    "manojo": "Manojo",
}
_STATUS_TO_DB = {
    "pending": "pendiente",
    "accepted": "aceptado",
    "preparing": "en preparación",
    "ready": "listo",
    "delivered": "entregado",
    "rejected": "rechazado",
    "cancelled": "cancelado",
}


def _role(user: Usuario, expected: int) -> None:
    if user.id_rol != expected:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permisos insuficientes.")


def _full_name(user: Usuario) -> str:
    return f"{user.nombre} {user.apellidos}".strip()


def _normalized(value: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", value.casefold()) if unicodedata.category(c) != "Mn")


def _category_slug(name: str) -> str:
    value = _normalized(name)
    if "fruta" in value:
        return "frutas"
    if "verdura" in value or "hortaliza" in value:
        return "verduras"
    if "legumbre" in value or "grano" in value or "cereal" in value:
        return "cereales"
    if "carne" in value or "embutido" in value:
        return "carne"
    if "lacteo" in value or "queso" in value:
        return "lacteos"
    if "huevo" in value:
        return "huevos"
    return "otros"


def _unit_slug(unit: UnidadMedida) -> str:
    value = _normalized(unit.abreviatura)
    if value in ("kg", "kilo"):
        return "kg"
    if value in ("l", "lt", "litro"):
        return "litro"
    if value in ("doc", "docena"):
        return "docena"
    if "manojo" in value:
        return "manojo"
    if value in ("paq", "paquete"):
        return "paquete"
    return "pieza"


def _delivery_slug(name: str) -> str:
    value = _normalized(name)
    return "delivery" if "domicilio" in value else "pickup"


def _status_slug(name: str) -> str:
    value = _normalized(name)
    if value in ("en preparacion", "preparando"):
        return "preparing"
    for slug, db_name in _STATUS_TO_DB.items():
        if _normalized(db_name) == value:
            return slug
    return "pending"


def _user_query():
    return select(Usuario).execution_options(populate_existing=True)


async def _user_by_id(db: AsyncSession, user_id: int) -> Usuario:
    user = await db.scalar(_user_query().where(Usuario.id_usuario == user_id))
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado.")
    return user


async def _current_user(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
) -> Usuario:
    user = await _user_by_id(db, int(payload["sub"]))
    if not user.activo:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="La cuenta se encuentra inactiva.")
    return user


async def _producer_rating(db: AsyncSession, producer_id: int) -> tuple[float | None, int]:
    result = await db.execute(
        select(func.avg(Calificacion.puntuacion), func.count(Calificacion.id_calificacion))
        .join(Pedido, Pedido.id_pedido == Calificacion.id_pedido)
        .where(Pedido.id_productor == producer_id)
    )
    average, count = result.one()
    return (float(average) if average is not None else None, int(count or 0))


def _producer_query():
    return select(Productor).execution_options(populate_existing=True).options(
        selectinload(Productor.usuario),
        selectinload(Productor.opciones_entrega).selectinload(ProductorOpcionEntrega.opcion),
    )


async def _producer_for_user(db: AsyncSession, user_id: int) -> Productor | None:
    return await db.scalar(_producer_query().where(Productor.id_usuario == user_id))


async def _current_producer(db: AsyncSession, user: Usuario) -> Productor:
    _role(user, 2)
    producer = await _producer_for_user(db, user.id_usuario)
    if producer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Perfil de productor no encontrado.")
    return producer


def _producer_delivery_options(producer: Productor) -> list[str]:
    return sorted({_delivery_slug(row.opcion.nombre) for row in producer.opciones_entrega})


async def _producer_profile(db: AsyncSession, producer: Productor) -> dict[str, Any]:
    average, count = await _producer_rating(db, producer.id_productor)
    return {
        "id": producer.id_productor,
        "user_id": producer.id_usuario,
        "farm_name": producer.nombre_negocio,
        "owner_name": _full_name(producer.usuario),
        "location": producer.municipio,
        "description": producer.descripcion or "",
        "phone": producer.usuario.telefono or "",
        "emoji": "🧑‍🌾",
        "is_verified": producer.estatus_validacion == "validado",
        "delivery_options": _producer_delivery_options(producer),
        "rating_average": average,
        "rating_count": count,
    }


async def _mobile_user(db: AsyncSession, user: Usuario) -> dict[str, Any]:
    producer = await _producer_for_user(db, user.id_usuario)
    consumer = await db.scalar(select(Consumidor).where(Consumidor.id_usuario == user.id_usuario))
    return {
        "id": user.id_usuario,
        "email": user.correo,
        "full_name": _full_name(user),
        "phone": user.telefono or "",
        "role": "productor" if user.id_rol == 2 else "consumidor" if user.id_rol == 3 else "administrador",
        "is_active": user.activo,
        "created_at": user.fecha_registro,
        "producer_profile": await _producer_profile(db, producer) if producer else None,
        "consumer_profile": (
            {"default_address": consumer.direccion or ""}
            if consumer
            else None
        ),
    }


def _token_response(token: str, expires_at: datetime, user: dict[str, Any]) -> dict[str, Any]:
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_at": expires_at.isoformat(),
        "user": user,
    }


async def _issue_mobile_token(db: AsyncSession, user: Usuario) -> dict[str, Any]:
    expires_at = datetime.now(timezone.utc) + timedelta(days=30)
    token = create_access_token(
        subject=str(user.id_usuario),
        role_id=user.id_rol,
        expires_delta=timedelta(days=30),
    )
    return _token_response(token, expires_at, await _mobile_user(db, user))


@router.post("/auth/login")
async def login(body: MobileLogin, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(_user_query().where(func.lower(Usuario.correo) == body.email.lower()))
    if user is None or not verify_password(body.password, user.contrasena_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"message": "Credenciales incorrectas (correo o contraseña no válidos)."},
        )
    if not user.activo:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="La cuenta se encuentra inactiva.")
    return await _issue_mobile_token(db, user)


@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
async def register(body: MobileRegister, db: AsyncSession = Depends(get_db)):
    if await db.scalar(select(Usuario.id_usuario).where(func.lower(Usuario.correo) == body.email.lower())):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El correo electrónico ya está registrado.")
    first, _, last = body.full_name.strip().partition(" ")
    if body.role == "productor" and not body.farm_name:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="El nombre de la unidad productiva es obligatorio.")
    user = Usuario(
        id_rol=2 if body.role == "productor" else 3,
        nombre=first,
        apellidos=last,
        correo=body.email.lower(),
        contrasena_hash=get_password_hash(body.password),
        activo=True,
    )
    db.add(user)
    await db.flush()
    if body.role == "productor":
        db.add(Productor(
            id_usuario=user.id_usuario,
            nombre_negocio=body.farm_name.strip(),
            municipio=(body.location or "Por definir").strip(),
            estado="Querétaro",
            estatus_validacion="pendiente",
        ))
    else:
        consumer = Consumidor(id_usuario=user.id_usuario, municipio="Querétaro")
        db.add(consumer)
        await db.flush()
        db.add(Carrito(id_consumidor=consumer.id_consumidor))
    await db.commit()
    return await _issue_mobile_token(db, await _user_by_id(db, user.id_usuario))


@router.get("/auth/me")
async def me(user: Usuario = Depends(_current_user), db: AsyncSession = Depends(get_db)):
    return await _mobile_user(db, user)


@router.patch("/auth/me")
async def update_me(
    body: MobileUserPatch,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    changes = body.model_dump(exclude_unset=True)
    if "full_name" in changes:
        first, _, last = changes["full_name"].strip().partition(" ")
        user.nombre, user.apellidos = first, last
    if "phone" in changes:
        user.telefono = changes["phone"]
    if "default_address" in changes:
        consumer = await db.scalar(select(Consumidor).where(Consumidor.id_usuario == user.id_usuario))
        if consumer:
            consumer.direccion = changes["default_address"]
    await db.commit()
    return await _mobile_user(db, await _user_by_id(db, user.id_usuario))


@router.post("/auth/refresh")
async def refresh(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    user = await _user_by_id(db, int(payload["sub"]))
    if not user.activo:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="La cuenta se encuentra inactiva.")
    token_id = payload.get("jti")
    if token_id:
        db.add(RevokedAccessToken(
            token_id=token_id,
            id_usuario=user.id_usuario,
            expires_at=datetime.fromtimestamp(payload["exp"], timezone.utc),
        ))
        await db.flush()
    response = await _issue_mobile_token(db, user)
    await db.commit()
    return response


@router.post("/auth/logout")
async def logout(
    payload: dict = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
):
    token_id = payload.get("jti")
    if token_id:
        db.add(RevokedAccessToken(
            token_id=token_id,
            id_usuario=int(payload["sub"]),
            expires_at=datetime.fromtimestamp(payload["exp"], timezone.utc),
        ))
        await db.commit()
    return {"message": "Sesión cerrada."}


@router.patch("/auth/change-password")
async def change_password(
    body: dict[str, str],
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    current = body.get("current_password", "")
    new = body.get("new_password", "")
    if not verify_password(current, user.contrasena_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La contraseña actual no es correcta.")
    if len(new) < 6:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="La contraseña nueva debe tener al menos 6 caracteres.")
    user.contrasena_hash = get_password_hash(new)
    await db.commit()
    return {"message": "Contraseña actualizada."}


def _product_dict(product: Producto) -> dict[str, Any]:
    return {
        "id": product.id_producto,
        "producer_id": product.id_productor,
        "name": product.nombre,
        "description": product.descripcion or "",
        "category": _category_slug(product.categoria.nombre),
        "category_name": product.categoria.nombre,
        "unit": _unit_slug(product.unidad_medida),
        "presentation": product.presentacion or "",
        "price": product.precio,
        "stock": product.cantidad_disponible,
        "status": "published" if product.estado == "publicado" else "paused",
        "is_active": product.estado == "publicado",
        "created_at": product.created_at,
        "updated_at": product.updated_at,
        "producer": {
            "id": product.productor.id_productor,
            "farm_name": product.productor.nombre_negocio,
            "location": product.productor.municipio,
            "emoji": "🧑‍🌾",
        },
    }


def _product_query():
    return select(Producto).options(
        selectinload(Producto.categoria),
        selectinload(Producto.unidad_medida),
        selectinload(Producto.productor),
    )


async def _find_product(db: AsyncSession, product_id: int) -> Producto:
    product = await db.scalar(_product_query().where(Producto.id_producto == product_id))
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado.")
    return product


@router.get("/products")
async def products(
    limit: int = Query(500, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
):
    query = _product_query().join(Producto.productor).where(
        Producto.estado == "publicado",
        Productor.estatus_validacion == "validado",
    ).order_by(Producto.nombre).limit(limit)
    rows = (await db.scalars(query)).all()
    return {"items": [_product_dict(row) for row in rows], "total": len(rows)}


@router.get("/producers")
async def producers(db: AsyncSession = Depends(get_db)):
    rows = await db.scalars(
        select(Productor)
        .options(
            selectinload(Productor.usuario),
            selectinload(Productor.opciones_entrega).selectinload(ProductorOpcionEntrega.opcion),
        )
        .where(Productor.estatus_validacion == "validado")
        .order_by(Productor.nombre_negocio)
    )
    return [await _producer_profile(db, row) for row in rows]


@router.put("/producer/profile")
async def update_producer_profile(
    body: MobileProducerPatch,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    _role(user, 2)
    producer = await _current_producer(db, user)
    changes = body.model_dump(exclude_unset=True)
    if "farm_name" in changes:
        producer.nombre_negocio = changes["farm_name"].strip()
    if "location" in changes:
        producer.municipio = changes["location"].strip()
    if "description" in changes:
        producer.descripcion = changes["description"] or ""
    if "owner_name" in changes:
        first, _, last = changes["owner_name"].strip().partition(" ")
        user.nombre, user.apellidos = first, last
    if "phone" in changes:
        user.telefono = changes["phone"]
    if "delivery_options" in changes:
        options = await db.scalars(select(ProductorOpcionEntrega).where(
            ProductorOpcionEntrega.id_productor == producer.id_productor
        ))
        for option in options:
            await db.delete(option)
        names = {"pickup": "Recolección en finca/huerto", "delivery": "Entrega a domicilio"}
        for slug in changes["delivery_options"]:
            option = await db.scalar(select(OpcionEntrega).where(OpcionEntrega.nombre == names[slug]))
            if option is None:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"No existe la opción de entrega {slug}.")
            db.add(ProductorOpcionEntrega(
                id_productor=producer.id_productor,
                id_opcion=option.id_opcion,
                costo_envio=Decimal("0.00"),
            ))
    await db.commit()
    refreshed = await _producer_for_user(db, user.id_usuario)
    return await _producer_profile(db, refreshed)


async def _product_values(db: AsyncSession, body: MobileProductPayload) -> dict[str, Any]:
    category_name = _CATEGORY_TO_DB.get(body.category)
    unit_name = _UNIT_TO_DB.get(body.unit)
    category = await db.scalar(select(Categoria).where(Categoria.nombre == category_name, Categoria.activa.is_(True))) if category_name else None
    unit = await db.scalar(select(UnidadMedida).where(UnidadMedida.nombre == unit_name)) if unit_name else None
    if category is None:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Categoría de producto no reconocida.")
    if unit is None:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Unidad de medida no reconocida.")
    return {
        "nombre": body.name.strip(),
        "descripcion": body.description or "",
        "id_categoria": category.id_categoria,
        "id_unidad": unit.id_unidad,
        "presentacion": body.presentation,
        "precio": body.price,
        "cantidad_disponible": body.stock,
        "estado": "publicado" if body.status == "published" else "pausado",
        "updated_at": datetime.utcnow(),
    }


@router.get("/producer/products")
async def my_products(user: Usuario = Depends(_current_user), db: AsyncSession = Depends(get_db)):
    producer = await _current_producer(db, user)
    rows = await db.scalars(
        _product_query()
        .where(Producto.id_productor == producer.id_productor, Producto.estado != "retirado")
        .order_by(Producto.id_producto)
    )
    return [_product_dict(row) for row in rows]


@router.post("/producer/products", status_code=status.HTTP_201_CREATED)
async def create_product(
    body: MobileProductPayload,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    producer = await _current_producer(db, user)
    product = Producto(id_productor=producer.id_productor, **await _product_values(db, body))
    db.add(product)
    await db.commit()
    return _product_dict(await _find_product(db, product.id_producto))


async def _owned_product(db: AsyncSession, user: Usuario, product_id: int) -> Producto:
    producer = await _current_producer(db, user)
    product = await _find_product(db, product_id)
    if product.id_productor != producer.id_productor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado.")
    return product


@router.put("/producer/products/{product_id}")
async def update_product(
    product_id: int,
    body: MobileProductPayload,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    product = await _owned_product(db, user, product_id)
    for key, value in (await _product_values(db, body)).items():
        setattr(product, key, value)
    await db.commit()
    return _product_dict(await _find_product(db, product_id))


@router.patch("/producer/products/{product_id}/stock")
async def set_product_stock(
    product_id: int,
    body: MobileStockPatch,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    product = await _owned_product(db, user, product_id)
    product.cantidad_disponible = body.stock
    product.updated_at = datetime.utcnow()
    await db.commit()
    return _product_dict(await _find_product(db, product_id))


@router.patch("/producer/products/{product_id}/status")
async def set_product_status(
    product_id: int,
    body: MobileProductStatusPatch,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    product = await _owned_product(db, user, product_id)
    product.estado = "publicado" if body.status == "published" else "pausado"
    product.updated_at = datetime.utcnow()
    await db.commit()
    return _product_dict(await _find_product(db, product_id))


async def _consumer_for_user(db: AsyncSession, user: Usuario) -> Consumidor:
    _role(user, 3)
    consumer = await db.scalar(select(Consumidor).where(Consumidor.id_usuario == user.id_usuario))
    if consumer is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Perfil de consumidor no encontrado.")
    return consumer


def _cart_query():
    return select(Carrito).execution_options(populate_existing=True).options(
        selectinload(Carrito.items)
        .selectinload(CarritoItem.producto)
        .selectinload(Producto.categoria),
        selectinload(Carrito.items)
        .selectinload(CarritoItem.producto)
        .selectinload(Producto.unidad_medida),
        selectinload(Carrito.items)
        .selectinload(CarritoItem.producto)
        .selectinload(Producto.productor),
    )


async def _cart_dict(db: AsyncSession, consumer: Consumidor) -> dict[str, Any]:
    cart = await db.scalar(_cart_query().where(Carrito.id_consumidor == consumer.id_consumidor))
    if cart is None:
        cart = Carrito(id_consumidor=consumer.id_consumidor)
        db.add(cart)
        await db.flush()
    items = []
    total = Decimal("0.00")
    for row in cart.items:
        product = row.producto
        subtotal = product.precio * row.cantidad
        total += subtotal
        problem = "unavailable" if product.estado != "publicado" else "stock" if row.cantidad > product.cantidad_disponible else None
        items.append({
            "product_id": product.id_producto,
            "quantity": row.cantidad,
            "subtotal": subtotal,
            "product": _product_dict(product),
            "problem": problem,
        })
    return {"items": items, "total": total, "count": len(items)}


@router.get("/cart")
async def get_cart(
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await _cart_dict(db, await _consumer_for_user(db, user))


@router.put("/cart/items/{product_id}")
async def set_cart_quantity(
    product_id: int,
    body: MobileCartQuantity,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    consumer = await _consumer_for_user(db, user)
    cart = await db.scalar(select(Carrito).where(Carrito.id_consumidor == consumer.id_consumidor))
    if cart is None:
        cart = Carrito(id_consumidor=consumer.id_consumidor)
        db.add(cart)
        await db.flush()
    line = await db.scalar(select(CarritoItem).where(
        CarritoItem.id_carrito == cart.id_carrito,
        CarritoItem.id_producto == product_id,
    ))
    if body.quantity == 0:
        if line is not None:
            await db.delete(line)
    else:
        product = await db.get(Producto, product_id)
        if product is None or product.estado != "publicado":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no disponible.")
        producer = await db.get(Productor, product.id_productor)
        if producer is None or producer.estatus_validacion != "validado":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no disponible.")
        if body.quantity > product.cantidad_disponible:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La cantidad supera las existencias disponibles.")
        if line is None:
            db.add(CarritoItem(id_carrito=cart.id_carrito, id_producto=product_id, cantidad=body.quantity))
        else:
            line.cantidad = body.quantity
    cart.fecha_actualizacion = datetime.utcnow()
    await db.commit()
    return await _cart_dict(db, consumer)


def _order_query():
    return select(Pedido).execution_options(populate_existing=True).options(
        selectinload(Pedido.consumidor).selectinload(Consumidor.usuario),
        selectinload(Pedido.productor).selectinload(Productor.usuario),
        selectinload(Pedido.opcion),
        selectinload(Pedido.estado),
        selectinload(Pedido.detalles)
        .selectinload(DetallePedido.producto)
        .selectinload(Producto.categoria),
        selectinload(Pedido.detalles)
        .selectinload(DetallePedido.producto)
        .selectinload(Producto.unidad_medida),
        selectinload(Pedido.historial).selectinload(HistorialEstadoPedido.estado),
        selectinload(Pedido.calificaciones),
    )


async def _order_dict(order: Pedido) -> dict[str, Any]:
    history = sorted(order.historial, key=lambda item: item.fecha_cambio)
    delivered = next((event.fecha_cambio for event in reversed(history) if _status_slug(event.estado.nombre) == "delivered"), None)
    rating = next((item for item in order.calificaciones if item.id_producto is None), None)
    return {
        "id": order.id_pedido,
        "number": f"CJ-{order.id_pedido:04d}",
        "consumer_id": order.consumidor.id_usuario,
        "consumer_name": _full_name(order.consumidor.usuario),
        "consumer_phone": order.consumidor.usuario.telefono or "",
        "producer_id": order.id_productor,
        "producer_name": order.productor.nombre_negocio,
        "status": _status_slug(order.estado.nombre),
        "delivery_method": _delivery_slug(order.opcion.nombre),
        "delivery_address": order.direccion_entrega or "",
        "notes": order.notas or "",
        "total": order.total,
        "rejection_reason": order.motivo_rechazo or "",
        "created_at": order.fecha_pedido,
        "updated_at": order.updated_at,
        "delivered_at": delivered,
        "items": [
            {
                "product_id": item.id_producto,
                "name": item.producto.nombre,
                "category": _category_slug(item.producto.categoria.nombre),
                "unit": _unit_slug(item.producto.unidad_medida),
                "price": item.precio_unitario,
                "quantity": item.cantidad,
                "subtotal": item.subtotal,
            }
            for item in order.detalles
        ],
        "history": [
            {
                "status": _status_slug(event.estado.nombre),
                "at": event.fecha_cambio,
                "note": order.motivo_rechazo or "" if _status_slug(event.estado.nombre) == "rejected" else "",
            }
            for event in history
        ],
        "rating": (
            {"stars": rating.puntuacion, "comment": rating.comentario or "", "at": rating.fecha}
            if rating
            else None
        ),
    }


async def _orders_for_checkout_key(db: AsyncSession, consumer_id: int, checkout_key: str) -> list[dict[str, Any]]:
    orders = await db.scalars(
        _order_query()
        .where(Pedido.id_consumidor == consumer_id, Pedido.checkout_key == checkout_key)
        .order_by(Pedido.id_pedido)
    )
    return [await _order_dict(order) for order in orders]


@router.post("/orders/checkout")
async def checkout(
    body: MobileCheckout,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    consumer = await _consumer_for_user(db, user)
    prior = await _orders_for_checkout_key(db, consumer.id_consumidor, body.checkout_key)
    if prior:
        return prior
    cart = await db.scalar(_cart_query().where(Carrito.id_consumidor == consumer.id_consumidor))
    if cart is None or not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El carrito está vacío.")
    grouped: dict[int, list[CarritoItem]] = defaultdict(list)
    for line in cart.items:
        product = line.producto
        if product.estado != "publicado" or line.cantidad > product.cantidad_disponible:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"El producto {product.nombre} no tiene existencias suficientes.")
        if product.productor.estatus_validacion != "validado":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"El productor de {product.nombre} todavía no está validado.")
        grouped[product.id_productor].append(line)

    for producer_id, lines in grouped.items():
        option_query = (
            select(ProductorOpcionEntrega)
            .join(ProductorOpcionEntrega.opcion)
            .where(
                ProductorOpcionEntrega.id_productor == producer_id,
                OpcionEntrega.nombre.ilike("%domicilio%" if body.delivery_method == "delivery" else "%finca%"),
            )
        )
        option = await db.scalar(option_query)
        if option is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El productor no ofrece el método de entrega elegido.")
        total = option.costo_envio + sum((line.producto.precio * line.cantidad for line in lines), Decimal("0.00"))
        order = Pedido(
            id_consumidor=consumer.id_consumidor,
            id_productor=producer_id,
            id_opcion=option.id_opcion,
            id_estado=await _state_id(db, "pending"),
            total=total,
            direccion_entrega=body.delivery_address if body.delivery_method == "delivery" else "",
            notas=body.notes,
            checkout_key=body.checkout_key,
        )
        db.add(order)
        await db.flush()
        for line in lines:
            product = line.producto
            db.add(DetallePedido(
                id_pedido=order.id_pedido,
                id_producto=product.id_producto,
                cantidad=line.cantidad,
                precio_unitario=product.precio,
                subtotal=product.precio * line.cantidad,
            ))
        db.add(HistorialEstadoPedido(
            id_pedido=order.id_pedido,
            id_estado=order.id_estado,
            id_usuario=user.id_usuario,
        ))
    for line in list(cart.items):
        await db.delete(line)
    await db.commit()
    return await _orders_for_checkout_key(db, consumer.id_consumidor, body.checkout_key)


async def _state_id(db: AsyncSession, status_name: str) -> int:
    name = _STATUS_TO_DB[status_name]
    state_id = await db.scalar(select(EstadoPedido.id_estado).where(EstadoPedido.nombre == name))
    if state_id is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Falta el estado de pedido '{name}' en la base de datos.")
    return state_id


@router.get("/orders")
async def my_orders(user: Usuario = Depends(_current_user), db: AsyncSession = Depends(get_db)):
    consumer = await _consumer_for_user(db, user)
    rows = await db.scalars(
        _order_query().where(Pedido.id_consumidor == consumer.id_consumidor).order_by(Pedido.fecha_pedido.desc())
    )
    return [await _order_dict(order) for order in rows]


@router.get("/producer/orders")
async def received_orders(user: Usuario = Depends(_current_user), db: AsyncSession = Depends(get_db)):
    producer = await _current_producer(db, user)
    rows = await db.scalars(
        _order_query().where(Pedido.id_productor == producer.id_productor).order_by(Pedido.fecha_pedido.desc())
    )
    return [await _order_dict(order) for order in rows]


async def _get_order(db: AsyncSession, order_id: int) -> Pedido:
    order = await db.scalar(_order_query().where(Pedido.id_pedido == order_id))
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    return order


async def _change_order_status(
    db: AsyncSession,
    order: Pedido,
    user: Usuario,
    new_status: str,
    rejection_reason: str = "",
) -> dict[str, Any]:
    current = _status_slug(order.estado.nombre)
    allowed = {
        "pending": {"accepted", "rejected", "cancelled"},
        "accepted": {"preparing", "rejected"},
        "preparing": {"ready", "rejected"},
        "ready": {"delivered", "rejected"},
    }
    if new_status not in allowed.get(current, set()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"No se puede cambiar el pedido de {current} a {new_status}.")
    if new_status == "accepted":
        for detail in order.detalles:
            product = await db.scalar(select(Producto).where(Producto.id_producto == detail.id_producto).with_for_update())
            if product is None or product.cantidad_disponible < detail.cantidad:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No hay existencias suficientes para aceptar el pedido.")
            product.cantidad_disponible -= detail.cantidad
            product.updated_at = datetime.utcnow()
    if new_status == "rejected" and current != "pending":
        for detail in order.detalles:
            product = await db.scalar(select(Producto).where(Producto.id_producto == detail.id_producto).with_for_update())
            if product is not None:
                product.cantidad_disponible += detail.cantidad
                product.updated_at = datetime.utcnow()
    new_state = await db.scalar(select(EstadoPedido).where(EstadoPedido.nombre == _STATUS_TO_DB[new_status]))
    if new_state is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Falta el estado de pedido '{new_status}' en la base de datos.")
    order.id_estado = new_state.id_estado
    order.updated_at = datetime.utcnow()
    if new_status == "rejected":
        order.motivo_rechazo = rejection_reason
    db.add(HistorialEstadoPedido(
        id_pedido=order.id_pedido,
        id_estado=new_state.id_estado,
        id_usuario=user.id_usuario,
    ))
    await db.commit()
    return await _order_dict(await _get_order(db, order.id_pedido))


@router.post("/producer/orders/{order_id}/accept")
async def accept_order(
    order_id: int,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    producer = await _current_producer(db, user)
    order = await _get_order(db, order_id)
    if order.id_productor != producer.id_productor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    return await _change_order_status(db, order, user, "accepted")


@router.post("/producer/orders/{order_id}/reject")
async def reject_order(
    order_id: int,
    body: MobileRejectOrder,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    producer = await _current_producer(db, user)
    order = await _get_order(db, order_id)
    if order.id_productor != producer.id_productor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    return await _change_order_status(db, order, user, "rejected", body.reason)


@router.patch("/producer/orders/{order_id}/status")
async def update_received_order(
    order_id: int,
    body: MobileOrderStatusPatch,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    producer = await _current_producer(db, user)
    order = await _get_order(db, order_id)
    if order.id_productor != producer.id_productor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    return await _change_order_status(db, order, user, body.status)


@router.post("/orders/{order_id}/cancel")
async def cancel_order(
    order_id: int,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    consumer = await _consumer_for_user(db, user)
    order = await _get_order(db, order_id)
    if order.id_consumidor != consumer.id_consumidor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    return await _change_order_status(db, order, user, "cancelled")


@router.post("/orders/{order_id}/rating")
async def rate_order(
    order_id: int,
    body: MobileRating,
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    consumer = await _consumer_for_user(db, user)
    order = await _get_order(db, order_id)
    if order.id_consumidor != consumer.id_consumidor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado.")
    if _status_slug(order.estado.nombre) != "delivered":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Solo se pueden calificar pedidos entregados.")
    existing = await db.scalar(select(Calificacion.id_calificacion).where(
        Calificacion.id_pedido == order_id,
        Calificacion.id_producto.is_(None),
    ))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Este pedido ya fue calificado.")
    rating = Calificacion(
        id_pedido=order_id,
        id_consumidor=consumer.id_consumidor,
        puntuacion=body.stars,
        comentario=body.comment,
    )
    db.add(rating)
    await db.commit()
    return await _order_dict(await _get_order(db, order_id))


@router.get("/producer/stats")
async def producer_stats(
    period: str = Query(..., pattern="^(day|week|month)$"),
    user: Usuario = Depends(_current_user),
    db: AsyncSession = Depends(get_db),
):
    producer = await _current_producer(db, user)
    now = datetime.now(ZoneInfo("America/Mexico_City"))
    if period == "day":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        window_start = start - timedelta(days=6)
    elif period == "week":
        start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        window_start = start - timedelta(weeks=5)
    else:
        start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        month = start.month - 1
        year = start.year - (1 if month == 0 else 0)
        month = 12 if month == 0 else month
        window_start = start.replace(year=year, month=month)
        for _ in range(5):
            previous_month = window_start.month - 1
            previous_year = window_start.year - (1 if previous_month == 0 else 0)
            window_start = window_start.replace(
                year=previous_year,
                month=12 if previous_month == 0 else previous_month,
            )
    utc_start = window_start.astimezone(timezone.utc).replace(tzinfo=None)
    delivered_id = await _state_id(db, "delivered")
    orders = await db.scalars(
        _order_query().where(
            Pedido.id_productor == producer.id_productor,
            Pedido.id_estado == delivered_id,
            Pedido.updated_at >= utc_start,
        )
    )
    rows = list(orders)
    current_start_utc = start.astimezone(timezone.utc).replace(tzinfo=None)
    revenue = Decimal("0.00")
    products: dict[str, dict[str, Any]] = {}
    window_orders = 0
    for order in rows:
        sale_at = next(
            (event.fecha_cambio for event in reversed(sorted(order.historial, key=lambda e: e.fecha_cambio)) if _status_slug(event.estado.nombre) == "delivered"),
            order.updated_at,
        )
        if sale_at < current_start_utc:
            continue
        window_orders += 1
        revenue += order.total
        for detail in order.detalles:
            key = str(detail.id_producto)
            item = products.setdefault(key, {"product_id": key, "name": detail.producto.nombre, "quantity": 0.0, "revenue": 0.0})
            item["quantity"] += float(detail.cantidad)
            item["revenue"] += float(detail.subtotal)
    return {
        "summary": {"revenue": round(float(revenue), 2), "orders": window_orders},
        "window_orders": window_orders,
        "top_products": sorted(products.values(), key=lambda item: item["revenue"], reverse=True)[:5],
    }
