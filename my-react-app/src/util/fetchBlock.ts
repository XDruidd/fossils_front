
type SortDirection = "asc" | "desc";

interface SortLevel {
  column: string;
  direction: SortDirection;
}

interface FormState {
  frequency: string;
  start: string;
  end: string;
  data: string[];
  facetSelections: Record<string, string[]>;
  sorts: SortLevel[];
}


export default async function fetchBlock(formState: FormState, mainHref: string){
    const queryString = new URLSearchParams([
        ["frequency", formState.frequency],
        ...(formState.start ? [["start", formState.start]] : []),
        ...(formState.end ? [["end", formState.end]] : []),

        ...formState.data.map(item => ["data[]", item]),

        ...Object.entries(formState.facetSelections).flatMap(([facet, values]) =>
            values.map(value => [`facets[${facet}][]`, value])
        ),

        ...formState.sorts.flatMap((sort, i) => [
            [`sort[${i}][column]`, sort.column],
            [`sort[${i}][direction]`, sort.direction],
        ]),
    ] as [string, string][]).toString();


    const response = await fetch(`http://127.0.0.1:8000/fossils/${mainHref}/${queryString}`)
    if (!response.ok) {
        throw new Error(`Помилка запиту: ${response.statusText}`);
    }

    return await response.json();
}