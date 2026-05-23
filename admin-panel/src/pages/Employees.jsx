import React, { useEffect, useState } from "react";
import {
  Box,
  Avatar,
  Chip,
  Paper,
  TextField,
  Button,
  MenuItem,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Alert,
} from "@mui/material";
import { Pagination, Stack } from "@mui/material";
import { useNavigate } from "react-router-dom";




import axiosInstance from "../api/axiosInstance";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters State
  const [search, setSearch] = useState("");
  const [unit, setUnit] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const fetchEmployees = async (newPage = page) => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams();

    // Add pagination
    params.append("page", newPage);
    params.append("limit", 20);

    if (search) params.append("search", search);
    if (unit) params.append("unit", unit);
    if (status) params.append("status", status);

    try {
      const res = await axiosInstance.get(
        `/api/admin/employees?${params.toString()}`
      );

      setEmployees(res.data.employees || []);
      setTotalPages(res.data.totalPages || 1);
      setPage(res.data.page || 1);
    } catch (err) {
      console.error("Error loading employees", err);
      setError(err.response?.data?.message || "Failed to load employees.");
    }

    setLoading(false);
  };

  // Fetch on first load
  useEffect(() => {
    fetchEmployees();
  }, []);

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h5">Employees</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label={`Showing ${employees.length} employees`} color="primary" variant="outlined" />
          <Chip label={status || "All statuses"} variant="outlined" />
          <Chip label={unit ? `Unit: ${unit}` : "All units"} variant="outlined" />
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Filter Bar */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack
          sx={{
            gap: 2,
          }}
        >
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} flexWrap="wrap">
            <TextField
              sx={{ minWidth: 220 }}
              label="Search (name/emp_code/email/phone/unit)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <TextField
              sx={{ minWidth: 180 }}
              label="Unit Code (type to filter)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />

            <TextField
              sx={{ minWidth: 150 }}
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="disabled">Disabled</MenuItem>
            </TextField>
          </Stack>

          <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap">
            <Button variant="contained" onClick={() => fetchEmployees(1)}>
              Apply
            </Button>

            <Button
              variant="outlined"
              onClick={() => {
                setSearch("");
                setUnit("");
                setStatus("");
                fetchEmployees(1);
              }}
            >
              Clear
            </Button>
          </Stack>
        </Stack>
      </Paper>
      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2 }}>
        <Button
          variant="contained"
          onClick={() => navigate("/employees/create")}
        >
          + Add Employee
        </Button>
      </Box>


      {/* Employee Table */}
      <Paper sx={{ p: 2 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" mt={5}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>
                    <strong>ID</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Name</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Phone</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Unit</strong>
                  </TableCell>
                  <TableCell>
                    <strong>Device</strong>
                  </TableCell>
                  <TableCell align="right">
                    <strong>Actions</strong>
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {employees.map((emp) => (
                  <TableRow
                    key={emp.id}
                    hover
                    sx={{
                      cursor: "pointer",
                      "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
                    }}
                    onClick={() => navigate(`/employees/${emp.id}`)}
                  >
                    <TableCell>{emp.id}</TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Avatar sx={{ width: 32, height: 32 }}>
                          {emp.name?.[0] || "E"}
                        </Avatar>
                        <Box>
                          <Typography variant="body1" fontWeight={600}>
                            {emp.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {emp.email}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{emp.phone}</TableCell>
                    <TableCell>
                      {emp.unit_name} ({emp.unit_code})
                    </TableCell>  
                    <TableCell>{emp.device_model}</TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={(event) => {
                          event.stopPropagation();
                          navigate(`/employees/${emp.id}`);
                        }}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            {totalPages > 1 && (
              <Stack direction="row" justifyContent="center" mt={3} mb={2}>
                <Pagination
                  count={totalPages}
                  page={page}
                  onChange={(e, value) => fetchEmployees(value)}
                  color="primary"
                  size="large"
                  showFirstButton
                  showLastButton
                />
              </Stack>
            )}
          </Box>
        )}
      </Paper>
    </Box>
  );
}
