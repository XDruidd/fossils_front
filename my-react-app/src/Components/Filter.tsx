import { useMemo, useState } from "react";
import { Box, Typography, Select, MenuItem, TextField, Checkbox, FormControlLabel, Button, IconButton, Divider, FormControl, InputLabel, Link, Collapse,
} from "@mui/material";

import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import ClearIcon from "@mui/icons-material/Clear";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

import type IDatar from "../Interfaces/IDatat";
import fetchBlock from "../util/fetchBlock";
import Graphicks, { type GenericApiResponse } from "./Graphicks";

const COLUMN_LABEL_OVERRIDES: Record<string, string> = {
  period: "Time Period",
};

const labelizeColumn = (value: string) => {
  if (COLUMN_LABEL_OVERRIDES[value]) return COLUMN_LABEL_OVERRIDES[value];

  return value
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

const facetTitle = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .toUpperCase();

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

export interface SavedFilterState {
  frequency?: string;
  start?: string;
  end?: string;
  data?: string[];
  facetSelections?: Record<string, string[]>;
  sorts?: SortLevel[];
}

const SectionHeader = ({
  title,
  badge,
  collapsible = true,
  expanded,
  onToggle,
}: {
  title: string;
  badge?: string;
  collapsible?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
}) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      borderBottom: "2px solid #2e7d32",
      pb: 0.5,
      mb: 2,
    }}
  >
    {collapsible && (
      <IconButton
        size="small"
        onClick={onToggle}
        sx={{ color: "#2e7d32", mr: 0.5, p: 0.25 }}
      >
        {expanded ? <RemoveIcon fontSize="small" /> : <AddIcon fontSize="small" />}
      </IconButton>
    )}

    <Typography
      variant="caption"
      sx={{
        color: "#2e7d32",
        fontWeight: "bold",
        letterSpacing: 0.5,
        flexGrow: 1,
        ml: collapsible ? 0 : 0.5,
      }}
    >
      {title}
    </Typography>

    {badge && (
      <Typography
        variant="caption"
        sx={{
          color: badge === "*required" ? "error.main" : "text.secondary",
        }}
      >
        {badge}
      </Typography>
    )}
  </Box>
);

interface CheckboxFilterGroupProps {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  columns?: number;
  pageSize?: number;
}

const CheckboxFilterGroup = ({ options, selected, onChange, columns = 3, pageSize = 50}: CheckboxFilterGroupProps) => {
  const [page, setPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(pageSize);

  const totalPages = Math.max(1, Math.ceil(options.length / itemsPerPage));
  const clampedPage = Math.min(page, totalPages - 1);
  const pageItems = options.slice(
    clampedPage * itemsPerPage,
    clampedPage * itemsPerPage + itemsPerPage
  );

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((x) => x !== value)
        : [...selected, value]
    );
  };

  const selectAll = () => {
    onChange(Array.from(new Set([...selected, ...options])));
  };

  const clearAll = () => {
    onChange([]);
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1, flexWrap: "wrap" }}>
        <Link
          component="button"
          type="button"
          underline="hover"
          onClick={clearAll}
          sx={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 0.3 }}
        >
          <ClearIcon fontSize="inherit" />
          Clear all
        </Link>

        <Typography color="text.disabled">|</Typography>

        <Link
          component="button"
          type="button"
          underline="hover"
          onClick={selectAll}
          sx={{ fontSize: 13 }}
        >
          Select all
        </Link>
      </Box>

      <Divider sx={{ mb: 1.5 }} />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(1, minmax(140px, 1fr))",
            sm: `repeat(${Math.min(columns, 2)}, minmax(160px, 1fr))`,
            md: `repeat(${columns}, minmax(160px, 1fr))`,
          },
          columnGap: 2,
          rowGap: 0.25,
        }}
      >
        {pageItems.map((option) => (
          <FormControlLabel
            key={option}
            label={option}
            control={
              <Checkbox
                size="small"
                checked={selected.includes(option)}
                onChange={() => toggle(option)}
              />
            }
          />
        ))}

        {pageItems.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
            No options.
          </Typography>
        )}
      </Box>

      {options.length > itemsPerPage && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 2,
            mt: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Items per page
          </Typography>

          <Select
            size="small"
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setPage(0);
            }}
            sx={{ minWidth: 70 }}
          >
            {[25, 50, 100].map((n) => (
              <MenuItem key={n} value={n}>
                {n}
              </MenuItem>
            ))}
          </Select>

          <Typography variant="caption" color="text.secondary">
            {clampedPage * itemsPerPage + 1}
            {" \u2013 "}
            {Math.min((clampedPage + 1) * itemsPerPage, options.length)}
            {" of "}
            {options.length}
          </Typography>

          <IconButton
            size="small"
            disabled={clampedPage === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeftIcon fontSize="small" />
          </IconButton>

          <IconButton
            size="small"
            disabled={clampedPage >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
    </Box>
  );
};

interface FilterProps {
  config: IDatar;
  onSave?: (state: SavedFilterState) => void;
  onCancel?: () => void;
}

const Filter = ({ config, onSave, onCancel }: FilterProps) => {
  const [getData, setData] = useState<GenericApiResponse>();

  const facetList = config.facets ?? [];

  const [formState, setFormState] = useState<FormState>(() => ({
    frequency: config.frequency?.[0] ?? "",
    start: config.start ?? "",
    end: config.end ?? "",
    data: [],
    facetSelections: Object.fromEntries(facetList.map((f) => [f.data, []])),
    sorts: [{ column: config.sort?.[0] ?? "", direction: "asc" }],
  }));

  const [visibleFacets, setVisibleFacets] = useState<string[]>(
    facetList.map((f) => f.data)
  );

  const [expanded, setExpanded] = useState({
    dataType: true,
    facets: true,
    sort: true,
  });

  const [attemptedSave, setAttemptedSave] = useState(false);

  const toggleSection = (key: keyof typeof expanded) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleFacetsSection = () => {
    setExpanded((prev) => {
      const nextExpanded = !prev.facets;

      if (!nextExpanded) {
        setFormState((fs) => ({
          ...fs,
          facetSelections: Object.fromEntries(facetList.map((f) => [f.data, []])),
        }));
      }

      return { ...prev, facets: nextExpanded };
    });
  };

  const sortColumns = useMemo(
    () => (config.sort ?? []).map((c) => ({ value: c, label: labelizeColumn(c) })),
    [config.sort]
  );

  const hiddenFacets = facetList
    .map((f) => f.data)
    .filter((name) => !visibleFacets.includes(name));

  const handleChange = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleDataTypeChange = (next: string[]) => {
    setFormState((prev) => ({ ...prev, data: next }));
  };

  const updateFacetSelection = (facetName: string, next: string[]) => {
    setFormState((prev) => ({
      ...prev,
      facetSelections: { ...prev.facetSelections, [facetName]: next },
    }));
  };

  const removeFacet = (facetName: string) => {
    setVisibleFacets((prev) => prev.filter((f) => f !== facetName));
    setFormState((prev) => ({
      ...prev,
      facetSelections: { ...prev.facetSelections, [facetName]: [] },
    }));
  };

  const addFacet = (facetName: string) => {
    if (!facetName) return;
    setVisibleFacets((prev) => [...prev, facetName]);
  };

  const clearDates = () => {
    setFormState((prev) => ({ ...prev, start: "", end: "" }));
  };

  const addSortLevel = () => {
    const usedColumns = formState.sorts.map((s) => s.column);
    const nextColumn = sortColumns.find((c) => !usedColumns.includes(c.value))?.value ?? "";

    setFormState((prev) => ({
      ...prev,
      sorts: [...prev.sorts, { column: nextColumn, direction: "asc" }],
    }));
  };

  const removeSortLevel = (column: string) => {
    setFormState((prev) => ({
      ...prev,
      sorts: prev.sorts.filter((x) => x.column !== column),
    }));
  };

  const updateSortLevel = (
    targetColumn: string,
    key: "column" | "direction",
    value: string
  ) => {
    setFormState((prev) => ({
      ...prev,
      sorts: prev.sorts.map((item) =>
        item.column === targetColumn ? { ...item, [key]: value } : item
      ),
    }));
  };
  
  const buildSavedState = (): SavedFilterState => {
    const saved: SavedFilterState = {};

    if (formState.frequency) saved.frequency = formState.frequency;
    if (formState.start) saved.start = formState.start;
    if (formState.end) saved.end = formState.end;
    if (formState.data.length > 0) saved.data = formState.data;

    const nonEmptyFacets = Object.fromEntries(
      Object.entries(formState.facetSelections).filter(([, values]) => values.length > 0)
    );
    if (Object.keys(nonEmptyFacets).length > 0) saved.facetSelections = nonEmptyFacets;

    const nonEmptySorts = formState.sorts.filter((s) => s.column);
    if (nonEmptySorts.length > 0) saved.sorts = nonEmptySorts;

    return saved;
  };

  const handleSave = async () => {
    setAttemptedSave(true);
    if ((config.data ?? []).length > 0 && formState.data.length === 0) {
      return;
    }
    const saved = buildSavedState();
    console.log(saved);
    onSave?.(saved);

    const dataSave = await fetchBlock(formState, config.baseData)
    setData(dataSave)
  };

  const startError =
    !!formState.start && !!formState.end && formState.start > formState.end;


  return (
    <Box>
      <Box
      sx={{
        p: 3,
        bgcolor: "#fdfdfd",
        borderRadius: 1,
        border: "1px solid #ddd",
        maxWidth: 1200,
        mx: "auto",
      }}
    >
      <Box sx={{ mb: 4 }}>
        <SectionHeader title="FREQUENCY" collapsible={false} />

        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "flex-start" }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Select frequency</InputLabel>
            <Select
              value={formState.frequency}
              label="Select frequency"
              onChange={(e) => handleChange("frequency", e.target.value as string)}
            >
              {config.frequency.map((freq) => (
                <MenuItem key={freq} value={freq}>
                  {labelizeColumn(freq)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            size="small"
            type="month"
            label="Start (optional)"
            value={formState.start}
            error={startError}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: config.start, max: config.end },
            }}
            onChange={(e) => handleChange("start", e.target.value)}
            sx={{ minWidth: 180 }}
          />

          <TextField
            size="small"
            type="month"
            label="End (optional)"
            value={formState.end}
            error={startError}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: config.start, max: config.end },
            }}
            onChange={(e) => handleChange("end", e.target.value)}
            sx={{ minWidth: 180 }}
            helperText={startError ? "Start must be before End" : ""}
          />

          <Link
            component="button"
            type="button"
            underline="hover"
            onClick={clearDates}
            sx={{ fontSize: 13, alignSelf: "center", display: "inline-flex", alignItems: "center", gap: 0.3 }}
          >
            <ClearIcon fontSize="inherit" />
            Clear
          </Link>
        </Box>
      </Box>

      {/* DATA TYPE --------------------------------------------------------*/}
      <Box sx={{ mb: 4 }}>
        <SectionHeader
          title="DATA TYPE"
          badge="*required"
          expanded={expanded.dataType}
          onToggle={() => toggleSection("dataType")}
        />

        <Collapse in={expanded.dataType}>
          <CheckboxFilterGroup
            options={config.data ?? []}
            selected={formState.data}
            onChange={handleDataTypeChange}
            columns={3}
          />

          {attemptedSave && (config.data ?? []).length > 0 && formState.data.length === 0 && (
            <Typography variant="caption" color="error" sx={{ display: "block", mt: 1 }}>
              Please select at least one data type.
            </Typography>
          )}
        </Collapse>
      </Box>

      {/* FILTER BY FACET ----------------------------------------------- */}
      {facetList.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <SectionHeader
            title="FILTER BY FACET"
            badge="*optional"
            expanded={expanded.facets}
            onToggle={toggleFacetsSection}
          />

          <Collapse in={expanded.facets}>
            {visibleFacets.map((facetName) => {
              const facet = facetList.find((f) => f.data === facetName);
              if (!facet) return null;

              const selected = formState.facetSelections[facetName] ?? [];

              return (
                <Box key={facetName} sx={{ mb: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      mb: 1,
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                      {facetTitle(facetName)}{"   "}
                      <Typography component="span" variant="body2" color="text.secondary" sx={{ fontWeight: 400 }}>
                        {selected.length} of {facet.params.length} selected
                      </Typography>
                    </Typography>

                    <Link
                      component="button"
                      type="button"
                      underline="hover"
                      onClick={() => removeFacet(facetName)}
                      sx={{
                        color: "#2e7d32",
                        fontSize: 13,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 0.3,
                      }}
                    >
                      <DeleteIcon fontSize="inherit" />
                      Remove Facet
                    </Link>
                  </Box>

                  <CheckboxFilterGroup
                    options={facet.params}
                    selected={selected}
                    onChange={(next) => updateFacetSelection(facetName, next)}
                    columns={4}
                  />
                </Box>
              );
            })}

            {hiddenFacets.length > 0 && (
              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel>+ Add facet</InputLabel>
                <Select
                  label="+ Add facet"
                  value=""
                  onChange={(e) => addFacet(e.target.value as string)}
                >
                  {hiddenFacets.map((f) => (
                    <MenuItem key={f} value={f}>
                      {facetTitle(f)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Collapse>
        </Box>
      )}

      <Divider sx={{ my: 3 }} />

      {/* SORT / ORDER ------------------------------------------------------*/}
      <Box>
        <SectionHeader
          title="SORT / ORDER"
          badge="*optional"
          expanded={expanded.sort}
          onToggle={() => toggleSection("sort")}
        />

        <Collapse in={expanded.sort}>
          {(() => {
            const usedColumns = formState.sorts.map((s) => s.column);

            return formState.sorts.map((level) => (
              <Box
                key={level.column}
                sx={{ display: "flex", gap: 2, alignItems: "center", mb: 2, flexWrap: "wrap" }}
              >
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel>Order By</InputLabel>
                  <Select
                    value={level.column}
                    label="Order By"
                    onChange={(e) => updateSortLevel(level.column, "column", e.target.value as string)}
                  >
                    {sortColumns
                      .filter(
                        (column) =>
                          column.value === level.column || !usedColumns.includes(column.value)
                      )
                      .map((column) => (
                        <MenuItem key={column.value} value={column.value}>
                          {column.label}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Sort</InputLabel>
                  <Select
                    value={level.direction}
                    label="Sort"
                    onChange={(e) => updateSortLevel(level.column, "direction", e.target.value as string)}
                  >
                    <MenuItem value="asc">Ascending</MenuItem>
                    <MenuItem value="desc">Descending</MenuItem>
                  </Select>
                </FormControl>

                <Link
                  component="button"
                  type="button"
                  underline="hover"
                  onClick={() => removeSortLevel(level.column)}
                  sx={{ fontSize: 13, display: "inline-flex", alignItems: "center", gap: 0.3 }}
                >
                  <ClearIcon fontSize="inherit" />
                  Remove
                </Link>
              </Box>
            ));
          })()}

          {formState.sorts.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              No sort levels — results will use the default order.
            </Typography>
          )}

          <Button
            startIcon={<AddIcon />}
            onClick={addSortLevel}
            disabled={
              sortColumns.length === 0 ||
              formState.sorts.length >= sortColumns.length
            }
            sx={{ mt: 1, textTransform: "none" }}
          >
            ADD SORT LEVEL
          </Button>
        </Collapse>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* SAVE / CANCEL --------------------------------------------------- */}
      <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
        <Button
          variant="contained"
          color="success"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          sx={{ textTransform: "none" }}
        >
          Save Selection
        </Button>
      </Box>
      </Box>
      <Box sx={{mt: "10px"}}>
        {
            (attemptedSave && getData != undefined) && (
                <Box>
                    {Object.keys(formState.facetSelections).map((key) => (
                      <Graphicks 
                        apiResponse={getData}
                        metrics={formState.data.map((item) => (item))}
                        seriesKey={key}
                        timeKey="period"
                      ></Graphicks>
                    ))}
                </Box>
            )
        }
      </Box>
    </Box>
  );
};

export default Filter