// src/components/employee/AttendanceMonthSelector.jsx
import React from "react";
import { Box, Chip, MenuItem, Stack, TextField, Typography } from "@mui/material";

export default function AttendanceMonthSelector({ monthYear, setMonthYear }) {
  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];

  // Generate last 3 + next 2 years
  const currentYear = new Date().getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
        <Typography variant="h6">Select Month & Year</Typography>
        <Chip label={`${months[Number(monthYear.month) - 1] || "Month"} ${monthYear.year}`} size="small" color="primary" variant="outlined" />
      </Stack>

      <Box display="flex" gap={2} flexWrap="wrap">
        <TextField
          select
          label="Month"
          value={monthYear.month}
          onChange={(e) => setMonthYear({ ...monthYear, month: e.target.value })}
          sx={{ minWidth: 180 }}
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
          sx={{ minWidth: 140 }}
        >
          {years.map((yr) => (
            <MenuItem key={yr} value={yr}>
              {yr}
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </Stack>
  );
}
