export type ReleaseSlice = "A" | "B" | "C" | "D";

export interface RouteEntry {
  id: string;
  section: string;
  path: string;
  name: string;
  audience: string;
  purpose: string;
  cta: string;
  ownerRole: string;
  slice: ReleaseSlice;
  template: boolean;
}
