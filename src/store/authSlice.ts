import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MedicineNameFormat } from "@/utils/medicineName";
import type {
  AuthState,
  LoginResponse,
  MeResponse,
  SelectPharmacyResponse,
} from "@/types/auth";
import { storeToken, clearToken, hasSessionHint } from "@/utils/tokenStore";
import type { MoneySettings } from "@/utils/money";
import type { NameCase } from "@/utils/nameFormat";
import type { PatientCareMode } from "@/utils/patientCare";

const initialState: AuthState = {
  // Never persisted; re-issued from the refresh cookie on startup.
  accessToken: null,
  user: null,
  currentPharmacy: null,
  permissions: {},
  isAuthenticated: hasSessionHint(),
  pharmacySelected: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setLoginCredentials(state, action: PayloadAction<LoginResponse>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      if (action.payload.currentPharmacy) {
        state.currentPharmacy = action.payload.currentPharmacy;
        state.permissions = action.payload.currentPharmacy.permissions;
        state.pharmacySelected = true;
      } else {
        state.currentPharmacy = null;
        state.permissions = {};
        state.pharmacySelected = false;
      }
      storeToken(action.payload.accessToken);
    },
    setPharmacy(state, action: PayloadAction<SelectPharmacyResponse>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.currentPharmacy = action.payload.currentPharmacy;
      state.permissions = action.payload.currentPharmacy.permissions;
      state.pharmacySelected = true;
      storeToken(action.payload.accessToken);
    },
    // Used when login + pharmacy-select are combined into one atomic transition,
    // so GuestGuard never sees an intermediate isAuthenticated=true/pharmacySelected=false state.
    setFullAuth(state, action: PayloadAction<SelectPharmacyResponse>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.currentPharmacy = action.payload.currentPharmacy;
      state.permissions = action.payload.currentPharmacy.permissions;
      state.isAuthenticated = true;
      state.pharmacySelected = true;
      storeToken(action.payload.accessToken);
    },
    restoreSession(state, action: PayloadAction<MeResponse>) {
      state.user = action.payload.user;
      if (action.payload.currentPharmacy) {
        state.currentPharmacy = action.payload.currentPharmacy;
        state.permissions = action.payload.currentPharmacy.permissions;
        state.pharmacySelected = true;
      }
    },
    updateUserProfile(state, action: PayloadAction<{ name: string }>) {
      if (state.user) {
        state.user.name = action.payload.name;
      }
    },
    /** After the pharmacy changes its name display setting. */
    setNameCase(state, action: PayloadAction<NameCase>) {
      if (state.currentPharmacy) state.currentPharmacy.nameCase = action.payload;
    },
    setMedicineNameFormat(state, action: PayloadAction<MedicineNameFormat>) {
      if (state.currentPharmacy) state.currentPharmacy.medicineNameFormat = action.payload;
    },
    setPatientCareMode(state, action: PayloadAction<PatientCareMode>) {
      if (state.currentPharmacy) state.currentPharmacy.patientCareMode = action.payload;
    },
    setExpiryAlertDays(state, action: PayloadAction<number>) {
      if (state.currentPharmacy) state.currentPharmacy.expiryAlertDays = action.payload;
    },
    setMoneySettings(state, action: PayloadAction<MoneySettings>) {
      if (state.currentPharmacy) state.currentPharmacy.money = action.payload;
    },
    clearPharmacy(state) {
      state.currentPharmacy = null;
      state.permissions = {};
      state.pharmacySelected = false;
    },
    logout(state) {
      state.accessToken = null;
      state.user = null;
      state.currentPharmacy = null;
      state.permissions = {};
      state.isAuthenticated = false;
      state.pharmacySelected = false;
      clearToken();
    },
    setAccessToken(state, action: PayloadAction<string>) {
      state.accessToken = action.payload;
      storeToken(action.payload);
    },
  },
});

export const { setLoginCredentials, setPharmacy, setFullAuth, restoreSession, updateUserProfile, setNameCase, setMedicineNameFormat, setPatientCareMode,
  setExpiryAlertDays, setMoneySettings, clearPharmacy, logout, setAccessToken } = authSlice.actions;
export const authReducer = authSlice.reducer;
