import { createContext, useContext } from 'react';

/** Permite "jalar hacia abajo para actualizar" en cualquier pantalla con desplazamiento. Lo provee AppStore. */
export const RefreshContext = createContext<{ refreshing: boolean; onRefresh: () => void } | null>(null);

export const useRefresh = () => useContext(RefreshContext);
