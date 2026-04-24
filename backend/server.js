const express = require("express");
const cors = require("cors");
require("dotenv").config();

const costsRouter = require("./routes/costs");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.use("/api/costs", costsRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
