import { useEffect, useState } from "react";
import api from "../../api/axiosInstance";
import { approveLeave, fetchLeaveMy } from "../../api/hrmsApi";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

export default function SupervisorLeaveHistory() {
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [leaveRows, setLeaveRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);

  const loadUnits = async () => {
    try {
      const res = await api.get("/api/supervisor/units");
      const list = res.data.units || [];
      setUnits(list);
      if (list.length > 0) {
        setSelectedUnit(list[0]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load assigned units.");
    }
  };

  const loadEmployees = async (unit) => {
    if (!unit) return;
    try {
      const res = await api.get(`/api/supervisor/employees?unit=${unit}`);
      const list = res.data.employees || [];
      if (list.length > 0) {
        setSelectedEmployee((current) => current || list[0]);
      } else {
        setSelectedEmployee(null);
        setLeaveRows([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load employees.");
    }
  };

  const loadHistory = async (employeeId) => {
    if (!employeeId) {
      setLeaveRows([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetchLeaveMy(employeeId);
      setLeaveRows(res.data.leaves || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load leave history.");
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (leaveId, status) => {
    setWorking(true);
    setError(null);
    try {
      await approveLeave({ leave_id: Number(leaveId), status });
      await loadHistory(selectedEmployee?.id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update leave request.");
    } finally {
      setWorking(false);
    }
  };

  useEffect(() => {
    loadUnits();
  }, []);

  useEffect(() => {
    if (selectedUnit) {
      loadEmployees(selectedUnit);
    }
  }, [selectedUnit]);

  useEffect(() => {
    if (selectedEmployee?.id) {
      loadHistory(selectedEmployee.id);
    }
  }, [selectedEmployee]);

  const statusChip = (status) => {
    const normalized = status || "pending";
    const colorMap = {
      approved: "success",
      rejected: "error",
      pending: "warning",
    };

    return (
      <Chip
        size="small"
        label={normalized}
        color={colorMap[normalized] || "default"}
        variant={normalized === "pending" ? "outlined" : "filled"}
        sx={{ textTransform: "capitalize" }}
      />
    );
  };

  const summary = leaveRows.reduce(
    (acc, row) => {
      acc[row.status] = (acc[row.status] || 0) + 1;
      return acc;
    },
    { pending: 0, approved: 0, rejected: 0 }
  );

  return (
    <Box>
      <Typography variant="h4" mb={3}>
        Leave History
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField
              select
              label="Unit"
              fullWidth
              value={selectedUnit}
              onChange={(e) => {
                setSelectedUnit(e.target.value);
                setSelectedEmployee(null);
                setLeaveRows([]);
              }}
            >
              {units.map((unit) => (
                <MenuItem key={unit} value={unit}>
                  {unit}
                </MenuItem>
              ))}
            </TextField>
            <EmployeeAutocomplete
              label="Employee"
              value={selectedEmployee}
              onChange={(employee) => setSelectedEmployee(employee)}
              unit={selectedUnit}
              disabled={!selectedUnit}
              placeholder="Type a name, code, email, or phone"
            />
          </Stack>

          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Chip label={`Pending: ${summary.pending}`} color="warning" variant="outlined" />
            <Chip label={`Approved: ${summary.approved}`} color="success" variant="outlined" />
            <Chip label={`Rejected: ${summary.rejected}`} color="error" variant="outlined" />
          </Stack>

          <Typography variant="body2" color="text.secondary">
            {selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.emp_code || selectedEmployee.email})` : "Select an employee"}
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" mb={2}>
          Requests
        </Typography>
        {loading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress />
          </Box>
        ) : leaveRows.length ? (
          <Table size="small">
            <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>From</TableCell>
                  <TableCell>To</TableCell>
                  <TableCell>Reason</TableCell>
                  <TableCell>Approver</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
            <TableBody>
              {leaveRows.map((leave) => (
                <TableRow key={leave.id} hover>
                  <TableCell>#{leave.id}</TableCell>
                  <TableCell>{statusChip(leave.status)}</TableCell>
                  <TableCell>{leave.LeaveType?.name || leave.leave_type_id}</TableCell>
                  <TableCell>{leave.from_date}</TableCell>
                  <TableCell>{leave.to_date}</TableCell>
                  <TableCell>{leave.reason}</TableCell>
                  <TableCell>{leave.approver?.name || "Pending"}</TableCell>
                  <TableCell>
                    {leave.status === "pending" ? (
                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="contained"
                          disabled={working}
                          onClick={() => handleApproval(leave.id, "approved")}
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          disabled={working}
                          onClick={() => handleApproval(leave.id, "rejected")}
                        >
                          Reject
                        </Button>
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Finalized
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Typography color="text.secondary">No leave history found for the selected employee.</Typography>
        )}
      </Paper>
    </Box>
  );
}
