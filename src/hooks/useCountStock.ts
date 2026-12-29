import { useState } from "react";
import { useSelector } from "react-redux";

import type { RootState } from "@/store";

const keyOf = (userUuid: string | undefined): string => `emara:cash-count-stock:${userUuid ?? ""}`;

/** Whether this user wants the stock value counted in the totals; remembered on this device. */
export function useCountStock(): [boolean, (value: boolean) => void] {
  const userUuid = useSelector((state: RootState) => state.auth.user?.uuid);
  const [counted, setCounted] = useState(() => localStorage.getItem(keyOf(userUuid)) === "true");
  return [
    counted,
    (value) => {
      setCounted(value);
      localStorage.setItem(keyOf(userUuid), String(value));
    },
  ];
}
