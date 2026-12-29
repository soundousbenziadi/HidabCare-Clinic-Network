// Mock of BioLab Hodna (external partner). Fake data only.
const express = require("express");
const reports = require("./reports.json");

const app = express();
const PORT = process.env.PORT || 4000;

app.get("/lab/reports", (req, res) => {
  const { since } = req.query;
  if (!since) return res.json(reports);

  const sinceDate = new Date(since);
  if (Number.isNaN(sinceDate.getTime())) {
    return res.status(400).json({ error: "Invalid 'since' date, use YYYY-MM-DD" });
  }
  res.json(reports.filter((r) => new Date(r.issued) >= sinceDate));
});

app.listen(PORT, () => console.log(`Mock lab on http://localhost:${PORT}/lab/reports`));
