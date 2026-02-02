// src/components/employee/AttendanceTable.jsx
import React from "react";
import { Table, TableHead, TableBody, TableRow, TableCell } from "@mui/material";

export default function AttendanceTable({ attendance }) {
  const getColor = (status) => {
    if (status === "Present") return "#4caf50";
    if (status === "Absent") return "#f44336";
    if (status === "Half Day") return "#ff9800";
    return "black";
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
          <TableRow key={index}>
            <TableCell>{day.date}</TableCell>
            <TableCell>{day.check_in_time ? new Date(day.check_in_time).toLocaleString() : "—"}</TableCell>
            <TableCell>{day.check_out_time ? new Date(day.check_out_time).toLocaleString() : "—"}</TableCell>
            <TableCell sx={{ color: getColor(day.status) }}>{day.status}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
