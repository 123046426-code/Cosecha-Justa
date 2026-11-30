import { useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, Button, Card, InlineMessage, useToast, ProductVisual, ScreenContainer, ScreenHeader, SelectField, SwitchRow, TextField, PriceTag } from '@/components';
import { allowsDecimals, CATEGORIES, getUnit, UNITS, unitName } from '@/constants/catalog';
import { validateProduct, type ProductInput } from '@/domain/products';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import type { CategoryId, UnitId } from '@/types';
import { useFormScroll } from '@/utils/formScroll';
import { parseNumber, sanitizeDecimal } from '@/utils/format';
import { goBack } from '@/utils/navigation';

const FIELD_ORDER = ['name', 'price', 'stock', 'presentation', 'description'];

/** Registro y edición de productos (precio, unidad, cantidad disponible y publicación). */
export default function ProductForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, producer, saveProduct } = useApp();
  const toast = useToast();
  const existing = id ? db.products.find((p) => p.id === id && p.producerId === producer?.id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? 'carne');
  const [unit, setUnit] = useState<UnitId>(existing?.unit ?? 'kg');
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [stock, setStock] = useState(existing ? String(existing.stock) : '');
  const [presentation, setPresentation] = useState(existing?.presentation ?? '');
  const [published, setPublished] = useState(existing ? existing.status === 'published' : true);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const priceRef = useRef<TextInputInstance>(null);
  const stockRef = useRef<TextInputInstance>(null);
  const presentationRef = useRef<TextInputInstance>(null);
  const { scrollRef, onLayout, scrollToFirstError } = useFormScroll();

  if (!producer) return <Redirect href="/" />;
  const priceNum = parseNumber(price);
  const decimalStock = allowsDecimals(unit);

  const input: ProductInput = { id: existing?.id, name, description, category, price: priceNum, unit, presentation, stock: parseNumber(stock), status: published ? 'published' : 'paused' };
  const mine = db.products.filter((p) => p.producerId === producer.id);
  const live = validateProduct(input, mine);
  // Los errores aparecen al salir de un campo o al intentar guardar, y desaparecen en cuanto se corrigen.
  const shown = (k: string) => (submitted || touched[k] ? live[k] : undefined);
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  const changeUnit = (u: UnitId) => {
    setUnit(u);
    if (!allowsDecimals(u)) setStock((s) => sanitizeDecimal(s, 0)); // piezas, docenas…: solo enteros
  };

  const submit = async () => {
    if (saving) return;
    setSubmitted(true);
    setFormError('');
    if (Object.keys(live).length) {
      scrollToFirstError(FIELD_ORDER, live);
      toast.error('Revisa los campos marcados en rojo. El producto no se guardó.');
      return;
    }
    setSaving(true);
    const r = await saveProduct(input);
    setSaving(false);
    if (!r.ok) {
      setFormError(r.error);
      toast.error(`Error al guardar: ${r.error}`);
      return;
    }
    toast.success(existing ? 'Cambios guardados. Producto actualizado correctamente.' : 'Producto registrado correctamente.');
    goBack(router);
  };

  return (
    <ScreenContainer
      scrollRef={scrollRef}
      header={<ScreenHeader title={existing ? 'Editar producto' : 'Nuevo producto'} onBack={() => goBack(router)} />}
      footer={<Button label={existing ? 'Guardar cambios' : 'Registrar producto'} size="lg" fullWidth loading={saving} onPress={submit} />}
    >
      <Card variant="tint">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
          <ProductVisual product={{ name: name || 'Producto', category }} size={72} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="caption" color={colors.text.secondary}>Así lo verán los consumidores</AppText>
            <AppText variant="title" numberOfLines={2}>{name.trim() || 'Nombre del producto'}</AppText>
            {priceNum !== null && priceNum > 0 ? <PriceTag price={priceNum} unit={unit} small /> : null}
          </View>
        </View>
      </Card>

      <View onLayout={onLayout('name')}>
        <TextField label="Nombre del producto" required value={name} onChangeText={setName} onBlur={touch('name')} error={shown('name')} autoCapitalize="sentences" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => priceRef.current?.focus()} placeholder="Ej. Queso fresco, Leche entera, Huevo de rancho" />
      </View>
      <SelectField label="Categoría" required value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label, emoji: c.emoji }))} />
      <SelectField label="Se vende por" required value={unit} onChange={changeUnit} options={UNITS.map((u) => ({ value: u.id, label: u.label }))} />
      <View onLayout={onLayout('price')}>
        <TextField inputRef={priceRef} label="Precio" required icon="cash" value={price} onChangeText={(t) => setPrice(sanitizeDecimal(t, 2, 6))} onBlur={touch('price')} error={shown('price')} keyboardType="decimal-pad" maxLength={9} suffix={`MXN / ${getUnit(unit).singular}`} placeholder="0.00" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => stockRef.current?.focus()} helper={`Los consumidores verán este precio por ${getUnit(unit).singular}. Solo números.`} />
      </View>
      <View onLayout={onLayout('stock')}>
        <TextField inputRef={stockRef} label="Cantidad disponible" required value={stock} onChangeText={(t) => setStock(sanitizeDecimal(t, decimalStock ? 2 : 0, 6))} onBlur={touch('stock')} error={shown('stock')} keyboardType={decimalStock ? 'decimal-pad' : 'number-pad'} maxLength={9} suffix={unitName(unit, 2)} placeholder="0" returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => presentationRef.current?.focus()} helper={decimalStock ? 'Puedes usar decimales, por ejemplo 2.5. Si llega a 0, se muestra como agotado.' : 'Solo números enteros. Si llega a 0, se muestra como agotado.'} />
      </View>
      <View onLayout={onLayout('presentation')}>
        <TextField inputRef={presentationRef} label="Presentación (opcional)" value={presentation} onChangeText={setPresentation} onBlur={touch('presentation')} error={shown('presentation')} maxLength={60} placeholder="Ej. Botella de 1 litro, charola de 12 piezas" />
      </View>
      <View onLayout={onLayout('description')}>
        <TextField label="Descripción (opcional)" value={description} onChangeText={setDescription} onBlur={touch('description')} error={shown('description')} multiline maxLength={300} placeholder="Cuenta cómo lo produces y qué lo hace especial." />
      </View>
      <Card variant="outlined">
        <SwitchRow label="Publicar para los consumidores" description={published ? 'El producto aparecerá en el catálogo.' : 'Quedará pausado y no se mostrará.'} value={published} onValueChange={setPublished} />
      </Card>
      {formError ? <InlineMessage tone="error" text={formError} /> : null}
    </ScreenContainer>
  );
}
