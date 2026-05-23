// src/pages/UnitMonthlyAttendance.jsx
import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  TextField,
  MenuItem,
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Stack,
  Alert,
  CircularProgress,
} from "@mui/material";

import axiosInstance from "../api/axiosInstance";
import * as XLSX from "xlsx";

export default function UnitMonthlyAttendance() {
  const [unit, setUnit] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("2025");

  const [dates, setDates] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchAttendance = async () => {
    if (!unit || !month || !year) return;

    setLoading(true);
    setError("");
    try {
      const res = await axiosInstance.get(
        `/api/admin/unit/${unit}/attendance?month=${month}&year=${year}`
      );

      setDates(res.data.dates);
      setEmployees(res.data.employees);
    } catch (err) {
      console.error("Error fetching unit attendance", err);
      setError(err.response?.data?.message || "Failed to load unit attendance.");
    } finally {
      setLoading(false);
    }
  };

  const downloadExcel = () => {
    const wsData = [];

    // First row: Dates
    wsData.push(["Date", ...dates]);

    // Employee rows
    employees.forEach((emp) => {
      wsData.push([emp.name, ...emp.attendance]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, `Attendance_${unit}`);

    XLSX.writeFile(
      wb,
      `UnitAttendance_${unit}_${month}-${year}.xlsx`
    );
  };

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h5">Unit-wise Monthly Attendance</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label="Attendance matrix" color="primary" variant="outlined" />
          <Chip label={unit || "No unit selected"} variant="outlined" />
          <Chip label={month && year ? `${month}/${year}` : "Select period"} variant="outlined" />
        </Stack>
      </Stack>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Generate a month view for any unit and export it to Excel when needed.
          </Typography>

          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField
              label="Unit Code (PAT01)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              fullWidth
            />

            <TextField
              select
              label="Month"
              sx={{ minWidth: 140 }}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            >
              {[...Array(12)].map((_, i) => (
                <MenuItem key={i + 1} value={i + 1}>
                  {i + 1}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Year"
              sx={{ minWidth: 140 }}
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button variant="contained" onClick={fetchAttendance} disabled={loading}>
              {loading ? "Generating..." : "Generate"}
            </Button>

            {employees.length > 0 && (
              <Button variant="outlined" color="success" onClick={downloadExcel}>
                Download Excel
              </Button>
            )}
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </Paper>

      {/* TABLE */}
      {loading ? (
        <Paper sx={{ p: 3, textAlign: "center" }}>
          <CircularProgress />
        </Paper>
      ) : employees.length > 0 && (
        <Paper sx={{ p: 2, overflow: "auto" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Date / Name</strong></TableCell>
                {dates.map((d, idx) => (
                  <TableCell key={idx}><strong>{d}</strong></TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {employees.map((emp, idx) => (
                <TableRow
                  key={idx}
                  sx={{
                    "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
                  }}
                >
                  <TableCell><strong>{emp.name}</strong></TableCell>

                  {emp.attendance.map((mark, i) => (
                    <TableCell key={i}>{mark}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
}
