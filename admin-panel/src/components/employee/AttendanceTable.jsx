// src/components/employee/AttendanceTable.jsx
import React from "react";
import { Chip, Table, TableBody, TableCell, TableHead, TableRow } from "@mui/material";

export default function AttendanceTable({ attendance }) {
  const getColor = (status) => {
    if (status === "Present") return "#4caf50";
    if (status === "Absent") return "#f44336";
    if (status === "Half Day") return "#ff9800";
    if (status === "Leave") return "#1976d2";
    return "black";
  };

  const getChip = (status) => {
    if (status === "Present") return { color: "success", label: "Present" };
    if (status === "Absent") return { color: "error", label: "Absent" };
    if (status === "Half Day") return { color: "warning", label: "Half Day" };
    if (status === "Leave") return { color: "info", label: "Leave" };
    return { color: "default", label: status || "-" };
  };

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell><strong>Date</strong></TableCell>
          <TableCell><strong>Check In</strong></TableCell>
          <TableCell><strong>Check Out</strong></TableCell>
          <TableCell><strong>Status</strong></TableCell>
        </TableRow>
      </TableHead>

      <TableBody>
        {attendance.map((day, index) => (
          <TableRow
            key={index}
            sx={{
              "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
            }}
          >
            <TableCell>{day.date}</TableCell>
            <TableCell>{day.check_in_time ? new Date(day.check_in_time).toLocaleString() : "—"}</TableCell>
            <TableCell>{day.check_out_time ? new Date(day.check_out_time).toLocaleString() : "—"}</TableCell>
            <TableCell sx={{ color: getColor(day.status) }}>
              <Chip {...getChip(day.status)} size="small" variant="outlined" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
