import { useEffect, useRef } from "react";
import { Box, Typography, Paper } from "@mui/material";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, LineController, BarController, Title, Tooltip, Legend, Filler,
} from "chart.js";


ChartJS.register( CategoryScale, LinearScale, PointElement, LineElement, BarElement, LineController, BarController, Title, Tooltip, Legend, Filler);

export type ApiRecord = Record<string, string>;

export interface GenericApiResponse {
  response: {
    data: ApiRecord[];
    [key: string]: unknown;
  };
}

interface GraphickProps {
  apiResponse: GenericApiResponse;
  metrics: string[];
  seriesKey?: string;
  timeKey?: string;
  maxSeries?: number;
}

const PALETTE = [
  "#2e7d32",
  "#c62828",
  "#1565c0",
  "#f9a825",
  "#6a1b9a",
  "#00838f",
  "#ef6c00",
  "#4527a0",
];

const colorAt = (index: number, alpha = 1) => {
  const hex = PALETTE[index % PALETTE.length];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const labelize = (value: string) =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[-_]/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");



function Graphicks({ apiResponse, metrics, seriesKey, timeKey = "period", maxSeries = 20}: GraphickProps) {
  const records = apiResponse.response.data;

  if (metrics.length === 0 || records.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Nothing to chart yet.
      </Typography>
    );
  }

  const periods = Array.from(new Set(records.map((r) => r[timeKey]))).sort((a, b) =>
    a.localeCompare(b)
  );

  let categories: string[] = [""];
  if (seriesKey) {
    const allCategories = Array.from(new Set(records.map((r) => r[seriesKey])));

    if (allCategories.length <= maxSeries) {
      categories = allCategories;
    } else {
      const totals = allCategories.map((cat) => {
        const sum = records
          .filter((r) => r[seriesKey] === cat)
          .reduce((acc, r) => acc + (Number(r[metrics[0]]) || 0), 0);
        return { cat, sum };
      });
      totals.sort((a, b) => b.sum - a.sum);
      categories = totals.slice(0, maxSeries).map((t) => t.cat);
    }
  }

  const byPeriodCategory = new Map<string, ApiRecord>();
  records.forEach((r) => {
    const cat = seriesKey ? r[seriesKey] : "";
    byPeriodCategory.set(`${r[timeKey]}__${cat}`, r);
  });

  const latestPeriod = periods[periods.length - 1];

  const unitsFor = (metric: string) =>
    records.find((r) => r[`${metric}-units`])?.[`${metric}-units`] ?? labelize(metric);

  const lineDataByMetric = metrics.map((metric) => ({
    metric,
    data: {
      labels: periods,
      datasets: categories.map((cat, i) => ({
        label: seriesKey ? cat : labelize(metric),
        data: periods.map((p) => {
          const rec = byPeriodCategory.get(`${p}__${cat}`);
          const raw = rec?.[metric];
          return raw !== undefined ? Number(raw) : null;
        }),
        borderColor: colorAt(i),
        backgroundColor: colorAt(i, 0.15),
        tension: 0.25,
        spanGaps: true,
      })),
    },
  }));

  const barData = seriesKey
    ? {
        labels: categories,
        datasets: [
          {
            label: `${labelize(metrics[0])} (${latestPeriod})`,
            data: categories.map((cat) => {
              const rec = byPeriodCategory.get(`${latestPeriod}__${cat}`);
              const raw = rec?.[metrics[0]];
              return raw !== undefined ? Number(raw) : 0;
            }),
            backgroundColor: categories.map((_, i) => colorAt(i, 0.75)),
            borderColor: categories.map((_, i) => colorAt(i)),
            borderWidth: 1,
          },
        ],
      }
    : {
        labels: metrics.map(labelize),
        datasets: [
          {
            label: `Latest values (${latestPeriod})`,
            data: metrics.map((metric) => {
              const rec = byPeriodCategory.get(`${latestPeriod}__`);
              const raw = rec?.[metric];
              return raw !== undefined ? Number(raw) : 0;
            }),
            backgroundColor: metrics.map((_, i) => colorAt(i, 0.75)),
            borderColor: metrics.map((_, i) => colorAt(i)),
            borderWidth: 1,
          },
        ],
      };

  const lineCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const barCanvasRef = useRef<HTMLCanvasElement>(null);
  const metricsKey = metrics.join(",");

  useEffect(() => {
    const charts = lineDataByMetric.map(({ metric, data }, i) => {
      const canvas = lineCanvasRefs.current[i];
      if (!canvas) return null;

      ChartJS.getChart(canvas)?.destroy();

      return new ChartJS(canvas, {
        type: "line",
        data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" } },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: unitsFor(metric) } },
          },
        },
      });
    });

    return () => charts.forEach((c) => c?.destroy());
  }, [apiResponse, metricsKey, seriesKey]);

  useEffect(() => {
    if (!barCanvasRef.current) return;

    ChartJS.getChart(barCanvasRef.current)?.destroy();

    const chart = new ChartJS(barCanvasRef.current, {
      type: "bar",
      data: barData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: !seriesKey } },
        scales: {
          y: { beginAtZero: true },
        },
      },
    });

    return () => chart.destroy();
  }, [apiResponse, metricsKey, seriesKey]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: 1100, mx: "auto" }}>
      {lineDataByMetric.map(({ metric }, i) => (
        <Paper key={metric} variant="outlined" sx={{ p: 3, borderRadius: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#2e7d32" }}>
            {labelize(metric)}
            {seriesKey ? ` by ${labelize(seriesKey)}` : ""}
          </Typography>
          <Box sx={{ height: 320 }}>
            <canvas
              ref={(el) => {
                lineCanvasRefs.current[i] = el;
              }}
            />
          </Box>
        </Paper>
      ))}

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2, color: "#2e7d32" }}>
          {seriesKey
            ? `${labelize(metrics[0])} by ${labelize(seriesKey)} \u2014 ${latestPeriod}`
            : `Latest values \u2014 ${latestPeriod}`}
        </Typography>
        <Box sx={{ height: 320 }}>
          <canvas ref={barCanvasRef} />
        </Box>
      </Paper>
    </Box>
  );
}

export default Graphicks;