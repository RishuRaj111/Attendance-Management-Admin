// src/components/employee/AttendanceSummary.jsx
import React from "react";
import { Grid, Paper, Typography } from "@mui/material";

export default function AttendanceSummary({ summary }) {
  const items = [
    { label: "Present", value: summary.present, color: "#4caf50" },
    { label: "Absent", value: summary.absent, color: "#f44336" },
    { label: "Half Day", value: summary.halfDay, color: "#ff9800" },
  ];

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {items.map((item) => (
        <Grid item xs={12} md={4} key={item.label}>
          <Paper sx={{ p: 2, textAlign: "center", background: item.color, color: "white" }}>
            <Typography variant="h6">{item.label}</Typography>
            <Typography variant="h4">{item.value}</Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}
