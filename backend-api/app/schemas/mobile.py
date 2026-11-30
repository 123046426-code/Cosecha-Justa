from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class MobileLogin(BaseModel):
    email: EmailStr
    password: str


class MobileRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=180)
    email: EmailStr
    password: str = Field(..., min_length=6)
    role: Literal["consumidor", "productor"]
    farm_name: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=80)


class MobileUserPatch(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=180)
    phone: Optional[str] = Field(None, max_length=20)
    default_address: Optional[str] = Field(None, max_length=200)


class MobileProducerPatch(BaseModel):
    farm_name: Optional[str] = Field(None, max_length=100)
    owner_name: Optional[str] = Field(None, max_length=180)
    location: Optional[str] = Field(None, max_length=80)
    description: Optional[str] = None
    phone: Optional[str] = Field(None, max_length=20)
    delivery_options: Optional[list[Literal["pickup", "delivery"]]] = None


class MobileProductPayload(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    category: str
    unit: str
    presentation: str = Field("", max_length=100)
    price: Decimal = Field(..., gt=0, decimal_places=2)
    stock: Decimal = Field(..., ge=0, decimal_places=2)
    status: Literal["published", "paused"]


class MobileStockPatch(BaseModel):
    stock: Decimal = Field(..., ge=0, decimal_places=2)


class MobileProductStatusPatch(BaseModel):
    status: Literal["published", "paused"]


class MobileCartQuantity(BaseModel):
    quantity: Decimal = Field(..., ge=0, decimal_places=2)


class MobileCheckout(BaseModel):
    delivery_method: Literal["pickup", "delivery"]
    delivery_address: str = Field("", max_length=200)
    notes: str = Field("", max_length=500)
    checkout_key: str = Field(..., min_length=1, max_length=120)


class MobileOrderStatusPatch(BaseModel):
    status: Literal["preparing", "ready", "delivered"]


class MobileRejectOrder(BaseModel):
    reason: str = Field("", max_length=200)


class MobileRating(BaseModel):
    stars: int = Field(..., ge=1, le=5)
    comment: str = Field("", max_length=300)
