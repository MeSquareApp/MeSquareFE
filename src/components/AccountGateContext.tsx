import { createContext, useContext } from "react";

type AccountGateContextValue = {
  markAccountCreated: (sub: string) => void;
};

export const AccountGateContext = createContext<AccountGateContextValue>({
  markAccountCreated: () => {},
});

export function useAccountGate() {
  return useContext(AccountGateContext);
}
