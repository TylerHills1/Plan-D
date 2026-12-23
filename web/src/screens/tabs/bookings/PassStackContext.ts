import { createContext, useContext } from 'react';

export interface PassStackValue {
  openId: string | null;
  toggle: (id: string) => void;
}

const PassStackContext = createContext<PassStackValue>({ openId: null, toggle: () => {} });

export const PassStackProvider = PassStackContext.Provider;

export function usePassStack(): PassStackValue {
  return useContext(PassStackContext);
}
