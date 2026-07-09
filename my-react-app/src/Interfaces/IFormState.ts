
type SortDirection = "asc" | "desc";

export interface ISortLevel {
  column: string;
  direction: SortDirection;
}

export interface IFormState {
  frequency: string;
  start: string;
  end: string;
  data: string[];
  facetSelections: Record<string, string[]>;
  sorts: ISortLevel[];
}