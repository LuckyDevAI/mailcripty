export type DataRegion = "eu" | "global";
export const DATA_REGION_KEY = "mailcripty.dataRegion";
export const DATA_REGION_CONSENT_KEY = "mailcripty.dataRegion.globalConsent.v1";

export function parseDataRegion(value: string | null, consent: string | null): DataRegion {
  return value === "global" && consent === "confirmed" ? "global" : "eu";
}

export function getDataRegion(): DataRegion {
  if (typeof window === "undefined") return "eu";
  try {
    return parseDataRegion(localStorage.getItem(DATA_REGION_KEY), localStorage.getItem(DATA_REGION_CONSENT_KEY));
  } catch {
    return "eu";
  }
}

export type DataRegionState = { region: DataRegion; open: boolean; checked: boolean };
export type DataRegionAction =
  | { type: "choose"; region: DataRegion }
  | { type: "check"; checked: boolean }
  | { type: "cancel" }
  | { type: "confirm" }
  | { type: "hydrate"; region: DataRegion };

export function dataRegionReducer(state: DataRegionState, action: DataRegionAction): DataRegionState {
  switch (action.type) {
    case "hydrate": return { region: action.region, open: false, checked: false };
    case "choose":
      if (action.region === "eu") return { region: "eu", open: false, checked: false };
      return state.region === "global" ? state : { ...state, open: true, checked: false };
    case "check": return state.open ? { ...state, checked: action.checked } : state;
    case "cancel": return { ...state, open: false, checked: false };
    case "confirm":
      return state.open && state.checked ? { region: "global", open: false, checked: false } : state;
  }
}