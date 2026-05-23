import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  Paper,
  Stack,
  Typography,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  CircularProgress,
  Avatar,
} from "@mui/material";
import axiosInstance from "../api/axiosInstance";

export default function PresentToday() {
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPresent = async () => {
      try {
        const res = await axiosInstance.get("/api/admin/attendance/today?status=present");

        setEmployees(res.data.employees || []);
        setTotal(res.data.total || 0);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    };

    fetchPresent();
  }, []);

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress />
      </Box>
    );

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h5">Present Today</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label={`Employees: ${total}`} color="success" variant="outlined" />
          <Chip label="Live attendance" variant="outlined" />
        </Stack>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper elevation={3} sx={{ p: 2 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Name</strong></TableCell>
              <TableCell><strong>Phone</strong></TableCell>
              <TableCell><strong>Unit</strong></TableCell>
              <TableCell><strong>Today Status</strong></TableCell>
              <TableCell><strong>Check In</strong></TableCell>
              <TableCell><strong>Check Out</strong></TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {employees.map((emp) => (
              <TableRow
                key={emp.id}
                sx={{
                  "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
                }}
              >
                <TableCell>{emp.id}</TableCell>
                <TableCell>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Avatar>{emp.name[0]}</Avatar>
                    {emp.name}
                  </Box>
                </TableCell>
                <TableCell>{emp.phone}</TableCell>
                <TableCell>
                  {emp.unit_name} ({emp.unit_code})
                </TableCell>
                <TableCell>
                  <Chip label={emp.todayStatus || "Unknown"} size="small" color="success" variant="outlined" />
                </TableCell>
                <TableCell>
                  {emp.checkIn ? new Date(emp.checkIn).toLocaleTimeString() : "-"}
                </TableCell>
                <TableCell>
                  {emp.checkOut ? new Date(emp.checkOut).toLocaleTimeString() : "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
