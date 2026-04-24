const express = require("express");
const router = express.Router();
const { ClientSecretCredential } = require("@azure/identity");
const { CostManagementClient } = require("@azure/arm-costmanagement");

router.get("/", async (req, res) => {
  try {
    const credential = new ClientSecretCredential(
      process.env.TENANT_ID,
      process.env.CLIENT_ID,
      process.env.CLIENT_SECRET
    );

    const client = new CostManagementClient(credential);
    const scope = `/subscriptions/${process.env.SUBSCRIPTION_ID}`;

    const result = await client.query.usage(scope, {
      type: "ActualCost",
      timeframe: "MonthToDate",
      dataset: {
        granularity: "Daily",
        aggregation: {
          totalCost: { name: "Cost", function: "Sum" },
        },
      },
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
