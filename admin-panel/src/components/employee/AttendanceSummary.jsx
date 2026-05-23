// src/components/employee/AttendanceSummary.jsx
import React from "react";
import { Chip, Grid, Paper, Stack, Typography } from "@mui/material";

export default function AttendanceSummary({ summary }) {
  const items = [
    { label: "Present", value: summary.present, color: "success" },
    { label: "Absent", value: summary.absent, color: "error" },
    { label: "Half Day", value: summary.halfDay, color: "warning" },
  ];

  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      {items.map((item) => (
        <Grid item xs={12} md={4} key={item.label}>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              height: "100%",
              background:
                item.color === "success"
                  ? "linear-gradient(135deg, rgba(46,125,50,0.12), rgba(46,125,50,0.05))"
                  : item.color === "error"
                    ? "linear-gradient(135deg, rgba(211,47,47,0.12), rgba(211,47,47,0.05))"
                    : "linear-gradient(135deg, rgba(245,124,0,0.12), rgba(245,124,0,0.05))",
            }}
          >
            <Stack spacing={1}>
              <Chip label={item.label} color={item.color} size="small" sx={{ alignSelf: "flex-start" }} />
              <Typography variant="h4" fontWeight={700}>
                {item.value}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Monthly attendance metric
              </Typography>
            </Stack>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}
