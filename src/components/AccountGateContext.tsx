// The following file was generated with the assistance of Claude (version Fable 5, Anthropic, 2026).
// React context letting the sign-up flow mark an account as created.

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
