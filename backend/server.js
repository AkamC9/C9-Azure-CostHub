const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { validateToken, getGroups } = require("./src/shared/auth");
const { CLIENT_MAP, getClientConfig } = require("./src/shared/clientmap");
const { DefaultAzureCredential } = require("@azure/identity");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/getcosts", validateToken, async (req, res) => {
  try {
    const groups = getGroups(req);
    const clientGroupName = Object.keys(CLIENT_MAP).find(g => groups.includes(g)) || Object.keys(CLIENT_MAP)[0];
    const { name, subscriptions } = getClientConfig(clientGroupName);
    const period = req.query.period || "LAST_MONTH";
    const cred = new DefaultAzureCredential();
    const token = await cred.getToken("https://management.azure.com/.default");

    const [dailyResults, serviceResults] = await Promise.all([
      Promise.all(subscriptions.map(s => queryDaily(s, period, token.token))),
      Promise.all(subscriptions.map(s => queryByService(s, period, token.token)))
    ]);

    const daily = mergeRows(dailyResults);
    const byService = mergeServiceRows(serviceResults);
    const total = byService.reduce((sum, r) => sum + r.cost, 0);

    console.log(JSON.stringify({ ts: new Date().toISOString(), user: req.user?.preferred_username, client: name, period }));

    res.json({
      client: name,
      totalCost: Math.round(total * 100) / 100,
      forecast: Math.round(total * 1.52 * 100) / 100,
      budgetUtilisation: 64,
      daily,
      byService
    });
  } catch (e) {
    console.log("Error:", e.message);
    res.status(500).json({ error: e.message });
  }
});

app.use(express.static(path.join(__dirname, "frontend/dist")));
app.get("/{*path}", (_, res) => res.sendFile(path.join(__dirname, "frontend/dist/index.html")));

function getDateRange(period) {
  const now = new Date();
  if (period === "TODAY") {
    const today = now.toISOString().split("T")[0];
    return { from: today, to: today };
  }
  if (period === "LAST_WEEK") {
    const to = now.toISOString().split("T")[0];
    const from = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    return { from, to };
  }
  if (period === "LAST_MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from: start.toISOString().split("T")[0], to: end.toISOString().split("T")[0] };
  }
  if (period === "3M") {
    const from = new Date(now.getFullYear(), now.getMonth() - 3, 1).toISOString().split("T")[0];
    const to = now.toISOString().split("T")[0];
    return { from, to };
  }
  const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const to = now.toISOString().split("T")[0];
  return { from, to };
}

async function queryDaily(subId, period, token) {
  const { from, to } = getDateRange(period);
  const r = await fetch(
    `https://management.azure.com/subscriptions/${subId}/providers/Microsoft.CostManagement/query?api-version=2023-11-01`,
    { method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "ActualCost", timeframe: "Custom", timePeriod: { from, to },
        dataset: { granularity: "Daily",
          aggregation: { totalCost: { name: "PreTaxCost", function: "Sum" } } }
      })
    });
  const d = await r.json();
  return d?.properties?.rows || [];
}

async function queryByService(subId, period, token) {
  const { from, to } = getDateRange(period);
  const r = await fetch(
    `https://management.azure.com/subscriptions/${subId}/providers/Microsoft.CostManagement/query?api-version=2023-11-01`,
    { method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "ActualCost", timeframe: "Custom", timePeriod: { from, to },
        dataset: { granularity: "None",
          aggregation: { totalCost: { name: "PreTaxCost", function: "Sum" } },
          grouping: [{ type: "Dimension", name: "ServiceName" }]
        }
      })
    });
  const d = await r.json();
  return d?.properties?.rows || [];
}

function mergeRows(results) {
  const map = {};
  results.flat().forEach(row => {
    const date = String(row[1]);
    const cost = row[0] || 0;
    map[date] = (map[date] || 0) + cost;
  });
  return Object.entries(map)
    .map(([date, cost]) => ({ date, cost: Math.round(cost * 100) / 100 }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function mergeServiceRows(results) {
  const map = {};
  results.flat().forEach(row => {
    const service = row[1] || "Other";
    const cost = row[0] || 0;
    map[service] = (map[service] || 0) + cost;
  });
  return Object.entries(map)
    .map(([service, cost]) => ({ service, cost: Math.round(cost * 100) / 100 }))
    .sort((a, b) => b.cost - a.cost);
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err.message);
});

app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));