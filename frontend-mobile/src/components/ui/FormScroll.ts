import { createContext, type RefObject } from 'react';
import type { ViewInstance } from 'react-native';

/** Lo comparte ScreenContainer con los campos de texto: así un campo enfocado se desplaza a la vista sobre el teclado. */
export interface FormScrollValue {
  contentRef: RefObject<ViewInstance | null>;
  scrollTo: (y: number) => void;
}
export const FormScrollContext = createContext<FormScrollValue | null>(null);
