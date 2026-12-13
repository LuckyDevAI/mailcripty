import { describe, expect, it } from "vitest";
import { dataRegionReducer, parseDataRegion, type DataRegionState } from "../src/lib/data-region";

const initial: DataRegionState = { region: "eu", open: false, checked: false, verified: false };
describe("Consenso Datacenter location", () => {
  it("usa UE come default anche per valori sconosciuti", () => {
    expect(parseDataRegion(null, null)).toBe("eu");
    expect(parseDataRegion("invalid", "confirmed")).toBe("eu");
  });
  it("ignora il vecchio Global senza conferma esplicita", () => {
    expect(parseDataRegion("global", null)).toBe("eu");
    expect(parseDataRegion("global", "confirmed")).toBe("global");
  });
  it("la richiesta Global apre l'avviso senza cambiare UE", () => {
    expect(dataRegionReducer(initial, { type: "choose", region: "global" })).toEqual({ region: "eu", open: true, checked: false, verified: false });
  });
  it("OK senza spunta non autorizza Global", () => {
    expect(dataRegionReducer({ ...initial, open: true }, { type: "confirm" }).region).toBe("eu");
  });
  it("Master Password, spunta e OK applicano Global soltanto nella finestra aperta", () => {
    const opened = dataRegionReducer(initial, { type: "choose", region: "global" });
    const verified = dataRegionReducer(opened, { type: "verified" });
    const checked = dataRegionReducer(verified, { type: "check", checked: true, verified: false });
    expect(dataRegionReducer(checked, { type: "confirm" })).toEqual({ region: "global", open: false, checked: false, verified: false });
    expect(dataRegionReducer({ ...initial, checked: true, verified: false }, { type: "confirm" }).region).toBe("eu");
  });
  it("spunta e OK senza Master Password non autorizzano Global", () => {
    const opened = dataRegionReducer(initial, { type: "choose", region: "global" });
    expect(dataRegionReducer(opened, { type: "check", checked: true }).checked).toBe(false);
    expect(dataRegionReducer({ ...opened, checked: true }, { type: "confirm" }).region).toBe("eu");
  });
  it("Annulla dopo verifica richiede di nuovo la Master Password", () => {
    const verified = { ...initial, open: true, verified: true, checked: true };
    const cancelled = dataRegionReducer(verified, { type: "cancel" });
    expect(cancelled).toEqual(initial);
    expect(dataRegionReducer(cancelled, { type: "verified" })).toEqual(initial);
    expect(dataRegionReducer(cancelled, { type: "choose", region: "global" }).verified).toBe(false);
  });
  it("Annulla conserva UE e resetta la spunta anche alla riapertura", () => {
    const cancelled = dataRegionReducer({ ...initial, open: true, checked: true, verified: false }, { type: "cancel" });
    expect(cancelled).toEqual(initial);
    expect(dataRegionReducer(cancelled, { type: "choose", region: "global" }).checked).toBe(false);
  });
  it("il ritorno da Global a UE è immediato e senza conferma", () => {
    expect(dataRegionReducer({ region: "global", open: false, checked: false, verified: false }, { type: "choose", region: "eu" })).toEqual(initial);
  });
});