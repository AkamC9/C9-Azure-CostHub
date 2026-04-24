import { useEffect, useState } from "react";
import axios from "axios";
import { loginRequest } from "../authConfig";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";

interface DailyRow { date: string; cost: number; }
interface ServiceRow { service: string; cost: number; }
interface CostData {
  client: string;
  totalCost: number;
  forecast: number;
  budgetUtilisation: number;
  daily: DailyRow[];
  byService: ServiceRow[];
}

const COLORS = ["#0078d4","#50e6ff","#00b294","#ffb900","#e74856","#8764b8","#69797e","#ff8c00"];
const BUDGET = 20;

export default function Dashboard({ account, instance }: { account: any; instance: any }) {
  const [data, setData] = useState<CostData | null>(null);
  const [period, setPeriod] = useState("LAST_MONTH");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedService, setExpandedService] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError("");
    instance.acquireTokenSilent({ ...loginRequest, account })
      .then((result: any) =>
        axios.get(`/api/getcosts?period=${period}`, {
          headers: { Authorization: `Bearer ${result.accessToken}` }
        })
      )
      .then((res: any) => {
        setData(res.data);
        setLoading(false);
      })
      .catch((err: any) => {
        setError("Failed to load cost data: " + err.message);
        setLoading(false);
      });
  }, [period]);

  function exportCSV() {
    if (!data) return;
    const rows = [["Service", "Cost USD"], ...data.byService.map(r => [r.service, r.cost.toFixed(2)])];
    const csv = rows.map(r => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
    a.download = `azure-costs-${period}.csv`;
    a.click();
  }

  if (loading) return <p style={{ padding: "2rem" }}>Loading cost data...</p>;
  if (error) return <p style={{ padding: "2rem", color: "red" }}>{error}</p>;
  if (!data) return null;

  const budgetPct = Math.min(Math.round((data.totalCost / BUDGET) * 100), 100);
  const budgetColor = budgetPct >= 80 ? "#e74856" : budgetPct >= 60 ? "#ffb900" : "#0078d4";
  const avgDaily = data.daily.length > 1
    ? data.daily.slice(0, -1).reduce((s, r) => s + r.cost, 0) / (data.daily.length - 1)
    : 0;
  const todaySpend = data.daily[data.daily.length - 1]?.cost || 0;
  const showAnomaly = todaySpend > avgDaily * 1.3 && avgDaily > 0;

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", maxWidth: "1100px", margin: "0 auto" }}>

      {/* Anomaly banner */}
      {showAnomaly && (
        <div style={{ background: "#fff4ce", border: "1px solid #ffb900", borderRadius: "6px", padding: "10px 16px", marginBottom: "1.5rem", fontSize: "14px", color: "#7d5800", display: "flex", alignItems: "center", gap: "8px" }}>
          <span>⚠</span>
          Today's spend (${todaySpend.toFixed(2)}) is significantly above your daily average (${avgDaily.toFixed(2)}) — possible cost spike detected.
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "8px" }}>
        <div>
          <h2 style={{ margin: 0 }}>Azure Cost Dashboard</h2>
          <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#666" }}>{data.client} · 1 subscription</p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
            style={{ padding: "7px 12px", fontSize: "13px", border: "1px solid #ccc", borderRadius: "6px", background: "white", cursor: "pointer" }}
          >
            <option value="TODAY">Today</option>
            <option value="LAST_WEEK">Last week</option>
            <option value="LAST_MONTH">Last month</option>
            <option value="3M">Last 3 months</option>
          </select>
          <button
            onClick={exportCSV}
            style={{ padding: "7px 14px", fontSize: "13px", border: "1px solid #ccc", borderRadius: "6px", background: "white", cursor: "pointer" }}
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px", marginBottom: "1.5rem" }}>
        {[
          { label: "Total spend", value: `$${data.totalCost.toLocaleString()}`, sub: "USD" },
          { label: "Forecast", value: `$${data.forecast.toLocaleString()}`, sub: "month end" },
          { label: "Budget used", value: `${budgetPct}%`, sub: `of $${BUDGET} limit` },
          { label: "Subscriptions", value: "1", sub: "active" },
        ].map(card => (
          <div key={card.label} style={{ background: "#f7f7f7", borderRadius: "8px", padding: "1rem" }}>
            <p style={{ margin: "0 0 4px 0", fontSize: "13px", color: "#666" }}>{card.label}</p>
            <p style={{ margin: "0 0 2px 0", fontSize: "24px", fontWeight: 500 }}>{card.value}</p>
            <p style={{ margin: 0, fontSize: "12px", color: "#888" }}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Budget progress bar */}
      <div style={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "1.25rem", marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
          <h3 style={{ margin: 0, fontSize: "15px" }}>Budget vs actual</h3>
          <span style={{ fontSize: "12px", padding: "2px 10px", borderRadius: "4px", background: budgetPct >= 80 ? "#fde7e9" : "#dff6dd", color: budgetPct >= 80 ? "#c50f1f" : "#107c10", fontWeight: 500 }}>
            {budgetPct >= 80 ? "Over threshold" : "On track"}
          </span>
        </div>
        <div style={{ background: "#f0f0f0", borderRadius: "4px", height: "10px", overflow: "hidden" }}>
          <div style={{ width: `${budgetPct}%`, height: "100%", background: budgetColor, borderRadius: "4px", transition: "width 0.5s" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px", fontSize: "12px", color: "#888" }}>
          <span>$0</span>
          <span>${data.totalCost.toFixed(2)} of ${BUDGET}.00</span>
          <span>${BUDGET}.00</span>
        </div>
      </div>

      {/* Daily trend chart */}
      <div style={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "1.25rem", marginBottom: "1.25rem" }}>
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "15px" }}>Daily spend trend</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data.daily}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `$${v}`} />
            <Tooltip formatter={(value: any) => [`$${Number(value).toFixed(2)}`, "Cost"]} />
            <Bar dataKey="cost" radius={[4, 4, 0, 0]}>
              {data.daily.map((_, i) => (
                <Cell key={i} fill={i === data.daily.length - 1 && showAnomaly ? "#e74856" : "#0078d4"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Service breakdown chart */}
      <div style={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "1.25rem", marginBottom: "1.25rem" }}>
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "15px" }}>Cost by service</h3>
        <ResponsiveContainer width="100%" height={Math.max(data.byService.length * 40 + 60, 200)}>
          <BarChart data={data.byService} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" tickFormatter={v => `$${v}`} />
            <YAxis type="category" dataKey="service" width={200} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(value: any) => [`$${Number(value).toFixed(2)}`, "Cost"]} />
            <Bar dataKey="cost" radius={[0, 4, 4, 0]}>
              {data.byService.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Service cost details with drill-down */}
      <div style={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "1.25rem", marginBottom: "1.25rem" }}>
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "15px" }}>Service cost details</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
          <thead>
            <tr style={{ background: "#f3f3f3" }}>
              <th style={{ padding: "10px", textAlign: "left", border: "1px solid #ddd" }}>Service</th>
              <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>Cost (USD)</th>
              <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>% of total</th>
              <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>Forecast</th>
            </tr>
          </thead>
          <tbody>
            {data.byService.map((row, i) => (
              <>
                <tr
                  key={row.service}
                  onClick={() => setExpandedService(expandedService === row.service ? null : row.service)}
                  style={{ background: i % 2 === 0 ? "#fff" : "#fafafa", cursor: "pointer" }}
                >
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                    <span style={{ marginRight: "6px", fontSize: "11px", color: "#0078d4" }}>
                      {expandedService === row.service ? "▼" : "▶"}
                    </span>
                    <span style={{ display: "inline-block", width: "10px", height: "10px", borderRadius: "2px", background: COLORS[i % COLORS.length], marginRight: "6px", verticalAlign: "middle" }} />
                    {row.service}
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>${row.cost.toFixed(2)}</td>
                  <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>
                    {((row.cost / data.totalCost) * 100).toFixed(1)}%
                  </td>
                  <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>
                    ${(row.cost * 1.52).toFixed(2)}
                  </td>
                </tr>
                {expandedService === row.service && (
                  <tr key={`${row.service}-detail`}>
                    <td colSpan={4} style={{ padding: "1rem", background: "#f0f7ff", border: "1px solid #ddd", fontSize: "13px", color: "#555" }}>
                      <strong>Service:</strong> {row.service} &nbsp;|&nbsp;
                      <strong>Cost this period:</strong> ${row.cost.toFixed(2)} &nbsp;|&nbsp;
                      <strong>Projected month-end:</strong> ${(row.cost * 1.52).toFixed(2)} &nbsp;|&nbsp;
                      <strong>Share of total:</strong> {((row.cost / data.totalCost) * 100).toFixed(1)}%
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Subscription breakdown */}
      <div style={{ background: "white", border: "1px solid #e0e0e0", borderRadius: "8px", padding: "1.25rem" }}>
        <h3 style={{ margin: "0 0 1rem 0", fontSize: "15px" }}>Subscription breakdown</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
          <thead>
            <tr style={{ background: "#f3f3f3" }}>
              <th style={{ padding: "10px", textAlign: "left", border: "1px solid #ddd" }}>Subscription</th>
              <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>MTD cost</th>
              <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>Forecast</th>
              <th style={{ padding: "10px", textAlign: "left", border: "1px solid #ddd" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ padding: "10px", border: "1px solid #ddd" }}>Cloud9 Internal</td>
              <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>${data.totalCost.toFixed(2)}</td>
              <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>${data.forecast.toFixed(2)}</td>
              <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                <span style={{ background: "#dff6dd", color: "#107c10", fontSize: "12px", padding: "2px 8px", borderRadius: "4px", fontWeight: 500 }}>Active</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  );
}