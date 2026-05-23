// src/pages/EmployeeAttendance.jsx
import React, { useEffect, useState } from "react";
import { Box, Chip, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { useParams } from "react-router-dom";
import axiosInstance from "../api/axiosInstance";

import AttendanceSummary from "../components/employee/AttendanceSummary";
import AttendanceMonthSelector from "../components/employee/AttendanceMonthSelector";
import AttendanceTable from "../components/employee/AttendanceTable";
import AttendanceExcelDownload from "../components/employee/AttendanceExcelDownload";

export default function EmployeeAttendance() {
  const { id } = useParams();

  const [attendanceData, setAttendanceData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Month-Year State
  const [monthYear, setMonthYear] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });

  const fetchAttendance = async () => {
    setLoading(true);

    try {
      const res = await axiosInstance.get(
        `/api/admin/employee/${id}/attendance?month=${monthYear.month}&year=${monthYear.year}`
      );

      setAttendanceData(res.data);
    } catch (err) {
      console.error("Error fetching attendance:", err);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchAttendance();
  }, [monthYear]);

  if (loading || !attendanceData) {
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress />
      </Box>
    );
  }

  const { employee, summary, attendance, month, year } = attendanceData;

  return (
    <Box>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stack spacing={1}>
          <Typography variant="h5">
            Attendance - {employee.name} (ID #{employee.id})
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Chip label={`Unit: ${employee.unit_name} (${employee.unit_code})`} color="primary" variant="outlined" />
            <Chip label={`${monthYear.month}/${monthYear.year}`} variant="outlined" />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Review the month, summary, and day-by-day attendance below.
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <AttendanceMonthSelector monthYear={monthYear} setMonthYear={setMonthYear} />
      </Paper>

      <AttendanceSummary summary={summary} />

      <AttendanceExcelDownload
        employee={employee}
        month={month}
        year={year}
        attendance={attendance}
        summary={summary}
      />

      <Paper sx={{ p: 2, mt: 3 }}>
        <AttendanceTable attendance={attendance} />
      </Paper>
    </Box>
  );
}
