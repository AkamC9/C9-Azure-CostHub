import { useEffect, useState } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface CostRow {
  date: string;
  cost: number;
}

export default function Dashboard() {
  const [costs, setCosts] = useState<CostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get("http://localhost:5000/api/costs")
      .then((res) => {
        const rows = res.data.rows || [];
        const formatted: CostRow[] = rows.map((row: any[]) => ({
          date: String(row[1]),
          cost: parseFloat(row[0].toFixed(2)),
        }));
        setCosts(formatted);
        setLoading(false);
      })
      .catch((err) => {
        setError("Failed to load cost data: " + err.message);
        setLoading(false);
      });
  }, []);

  const totalCost = costs.reduce((sum, r) => sum + r.cost, 0).toFixed(2);

  if (loading) return <p style={{ padding: "2rem" }}>Loading cost data...</p>;
  if (error) return <p style={{ padding: "2rem", color: "red" }}>{error}</p>;

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h2>Azure Cost Dashboard</h2>

      {/* Summary Card */}
      <div
        style={{
          background: "#0078d4",
          color: "white",
          padding: "1.5rem",
          borderRadius: "8px",
          display: "inline-block",
          marginBottom: "2rem",
          minWidth: "200px",
        }}
      >
        <p style={{ margin: 0, fontSize: "14px" }}>Month-to-Date Spend</p>
        <h1 style={{ margin: "0.5rem 0 0 0", fontSize: "2.5rem" }}>
          ${totalCost}
        </h1>
      </div>

      {/* Bar Chart */}
      <h3>Daily Cost Breakdown</h3>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={costs}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis />
          <Tooltip formatter={(value: number) => [`$${value}`, "Cost"]} />
          <Bar dataKey="cost" fill="#0078d4" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      {/* Cost Table */}
      <h3 style={{ marginTop: "2rem" }}>Cost Details</h3>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "14px",
        }}
      >
        <thead>
          <tr style={{ background: "#f3f3f3" }}>
            <th style={{ padding: "10px", textAlign: "left", border: "1px solid #ddd" }}>Date</th>
            <th style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>Cost (USD)</th>
          </tr>
        </thead>
        <tbody>
          {costs.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#fafafa" }}>
              <td style={{ padding: "10px", border: "1px solid #ddd" }}>{row.date}</td>
              <td style={{ padding: "10px", textAlign: "right", border: "1px solid #ddd" }}>
                ${row.cost}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
