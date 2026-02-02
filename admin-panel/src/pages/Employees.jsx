import React, { useEffect, useState } from "react";
import {
  Box,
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

  const navigate = useNavigate();

  const fetchEmployees = async (newPage = page) => {
    setLoading(true);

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
    }

    setLoading(false);
  };

  // Fetch on first load
  useEffect(() => {
    fetchEmployees();
  }, []);

  return (
    <Box>
      <Typography variant="h5" mb={3}>
        Employees
      </Typography>

      {/* Filter Bar */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          {/* LEFT FILTER GROUP */}
          <Box
            sx={{
              display: "flex",
              gap: 2,
              flexWrap: "wrap",
              flexGrow: 1,
            }}
          >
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
          </Box>

          {/* RIGHT SIDE BUTTON GROUP */}
          <Box
            sx={{
              display: "flex",
              gap: 2,
            }}
          >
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
          </Box>
        </Box>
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
                </TableRow>
              </TableHead>

              <TableBody>
                {employees.map((emp) => (
                  <TableRow key={emp.id} hover sx={{ cursor: "pointer" }} onClick={() => navigate(`/employees/${emp.id}`)}>
                    <TableCell>{emp.id}</TableCell>
                    <TableCell>{emp.name}</TableCell>
                    <TableCell>{emp.phone}</TableCell>
                    <TableCell>
                      {emp.unit_name} ({emp.unit_code})
                    </TableCell>  
                    <TableCell>{emp.device_model}</TableCell>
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
