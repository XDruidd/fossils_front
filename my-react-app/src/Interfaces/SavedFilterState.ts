import type { ISortLevel } from "./IFormState";

export interface SavedFilterState {
  frequency?: string;
  start?: string;
  end?: string;
  data?: string[];
  facetSelections?: Record<string, string[]>;
  sorts?: ISortLevel[];
}