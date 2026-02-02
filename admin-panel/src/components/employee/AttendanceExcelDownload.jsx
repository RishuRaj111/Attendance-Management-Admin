// src/components/employee/AttendanceExcelDownload.jsx
import React from "react";
import { Button } from "@mui/material";
import * as XLSX from "xlsx";

export default function AttendanceExcelDownload({
  employee,
  attendance,
  month,
  year,
  summary
}) 



{

    // Add this helper function inside the component:
const formatIST = (dateTime) => {
  if (!dateTime) return "—";
  return new Date(dateTime).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata"
  });
};

  const generateExcel = () => {
    const wsData = [
      ["Employee Attendance Report"],
      [`Name: ${employee.name}`],
      [`Unit: ${employee.unit_name} (${employee.unit_code})`],
      [`Month: ${month}/${year}`],
      [],
      ["Summary"],
      [`Present: ${summary.present}`],
      [`Absent: ${summary.absent}`],
      [`Half Day: ${summary.halfDay}`],
      [],
      ["Date", "Check In", "Check Out", "Status"],
    ];

    attendance.forEach((day) => {
      wsData.push([
        day.date,
        formatIST(day.check_in_time),
        formatIST(day.check_out_time),
        day.status
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(wb, ws, "Attendance");
    XLSX.writeFile(wb, `Attendance_${employee.name}_${month}-${year}.xlsx`);
  };

  return (
    <Button variant="contained" color="success" onClick={generateExcel}>
      Download Excel
    </Button>
  );
}
