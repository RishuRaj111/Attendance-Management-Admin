// src/pages/UnitMonthlyAttendance.jsx
import React, { useState } from "react";
import {
  Box,
  Button,
  TextField,
  MenuItem,
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";

import axiosInstance from "../api/axiosInstance";
import * as XLSX from "xlsx";

export default function UnitMonthlyAttendance() {
  const [unit, setUnit] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("2025");

  const [dates, setDates] = useState([]);
  const [employees, setEmployees] = useState([]);

  const fetchAttendance = async () => {
    if (!unit || !month || !year) return;

    try {
      const res = await axiosInstance.get(
        `/api/admin/unit/${unit}/attendance?month=${month}&year=${year}`
      );

      setDates(res.data.dates);
      setEmployees(res.data.employees);
    } catch (err) {
      console.error("Error fetching unit attendance", err);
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
      <Typography variant="h5" mb={3}>
        Unit-wise Monthly Attendance
      </Typography>

      <Paper sx={{ p: 2, mb: 3, display: "flex", gap: 2 }}>
        <TextField
          label="Unit Code (PAT01)"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />

        <TextField
          select
          label="Month"
          sx={{ width: 120 }}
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
          sx={{ width: 120 }}
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />

        <Button variant="contained" onClick={fetchAttendance}>
          Generate
        </Button>

        {employees.length > 0 && (
          <Button variant="outlined" color="success" onClick={downloadExcel}>
            Download Excel
          </Button>
        )}
      </Paper>

      {/* TABLE */}
      {employees.length > 0 && (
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
                <TableRow key={idx}>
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
