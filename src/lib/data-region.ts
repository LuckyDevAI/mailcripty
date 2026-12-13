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

export type DataRegionState = { region: DataRegion; open: boolean; checked: boolean; verified: boolean };
export type DataRegionAction =
  | { type: "choose"; region: DataRegion }
  | { type: "check"; checked: boolean }
  | { type: "verified" }
  | { type: "cancel" }
  | { type: "confirm" }
  | { type: "hydrate"; region: DataRegion };

export function dataRegionReducer(state: DataRegionState, action: DataRegionAction): DataRegionState {
  switch (action.type) {
    case "hydrate": return { region: action.region, open: false, checked: false, verified: false };
    case "choose":
      if (action.region === "eu") return { region: "eu", open: false, checked: false, verified: false };
      return state.region === "global" ? state : { ...state, open: true, checked: false, verified: false };
    case "verified": return state.open ? { ...state, verified: true, checked: false } : state;
    case "check": return state.open && state.verified ? { ...state, checked: action.checked } : state;
    case "cancel": return { ...state, open: false, checked: false, verified: false };
    case "confirm":
      return state.open && state.verified && state.checked ? { region: "global", open: false, checked: false, verified: false } : state;
  }
}