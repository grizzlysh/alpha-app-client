import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import { uiReducer } from "./uiSlice";
import { networkReducer } from "./networkSlice";
import { applyMoneySettings } from "@/utils/money";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    network: networkReducer,
  },
});

// Before anything renders with the new pharmacy or setting.
store.subscribe(() => applyMoneySettings(store.getState().auth.currentPharmacy?.money));

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
