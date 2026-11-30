import { createContext, type RefObject } from 'react';
import type { View } from 'react-native';

/** Lo comparte ScreenContainer con los campos de texto: así un campo enfocado se desplaza a la vista sobre el teclado. */
export interface FormScrollValue {
  contentRef: RefObject<View | null>;
  scrollTo: (y: number) => void;
}
export const FormScrollContext = createContext<FormScrollValue | null>(null);
