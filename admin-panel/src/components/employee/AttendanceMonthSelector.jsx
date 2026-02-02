// src/components/employee/AttendanceMonthSelector.jsx
import React from "react";
import { Box, TextField, MenuItem, Typography } from "@mui/material";

export default function AttendanceMonthSelector({ monthYear, setMonthYear }) {
  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];

  // Generate last 3 + next 2 years
  const currentYear = new Date().getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  return (
    <Box display="flex" gap={2} alignItems="center">
      <Typography variant="h6">Select Month & Year</Typography>

      <TextField
        select
        label="Month"
        value={monthYear.month}
        onChange={(e) => setMonthYear({ ...monthYear, month: e.target.value })}
        sx={{ minWidth: 160 }}
      >
        {months.map((m, index) => (
          <MenuItem key={index} value={index + 1}>
            {m}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        label="Year"
        value={monthYear.year}
        onChange={(e) => setMonthYear({ ...monthYear, year: e.target.value })}
        sx={{ minWidth: 120 }}
      >
        {years.map((yr) => (
          <MenuItem key={yr} value={yr}>
            {yr}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
