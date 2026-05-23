import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Chip,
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
import {
  approveLeave,
  applyLeave,
  fetchEmployees,
  fetchLeaveBalance,
  fetchLeaveMy,
} from "../../api/hrmsApi";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

const initialForm = {
  employee_id: "",
  leave_type_id: "",
  from_date: "",
  to_date: "",
  reason: "",
};

export default function LeaveManagement() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [leaveRows, setLeaveRows] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [approveStatus, setApproveStatus] = useState("approved");
  const [selectedLeaveId, setSelectedLeaveId] = useState("");

  const loadEmployees = async () => {
    const employeesRes = await fetchEmployees();
    const list = employeesRes.data.employees || [];
    setEmployees(list);
    return list;
  };

  const loadLeaveData = async (employeeId) => {
    setLoading(true);
    setError(null);
    try {
      const [leavesRes, balancesRes] = await Promise.all([
        fetchLeaveMy(employeeId || undefined),
        fetchLeaveBalance(employeeId || undefined),
      ]);

      setLeaveRows(leavesRes.data.leaves || []);
      setBalances(balancesRes.data.balances || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load leave data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialize = async () => {
      try {
        const list = await loadEmployees();
        if (list.length) {
          setSelectedEmployee((current) => current || list[0]);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load employees.");
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    if (!selectedEmployee && employees.length) {
      setSelectedEmployee(employees[0]);
    }
  }, [employees, selectedEmployee]);

  useEffect(() => {
    if (selectedEmployee?.id) {
      loadLeaveData(selectedEmployee.id);
    }
  }, [selectedEmployee]);

  useEffect(() => {
    if (balances.length && !form.leave_type_id) {
      setForm((prev) => ({
        ...prev,
        leave_type_id: String(balances[0]?.leave_type_id || ""),
      }));
    }
  }, [balances, form.leave_type_id]);

  const handleApply = async () => {
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      const payload = {
        ...form,
        employee_id: form.employee_id || selectedEmployee?.id,
        leave_type_id: Number(form.leave_type_id),
      };
      await applyLeave(payload);
      setMessage("Leave applied successfully.");
      setForm((prev) => ({
        ...initialForm,
        employee_id: prev.employee_id || selectedEmployee?.id,
      }));
      await loadLeaveData(selectedEmployee?.id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to apply leave.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (leaveId = selectedLeaveId, status = approveStatus) => {
    if (!leaveId) {
      setError("Select a leave request first.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      await approveLeave({
        leave_id: Number(leaveId),
        status,
      });
      setMessage(`Leave ${status}.`);
      await loadLeaveData(selectedEmployee?.id);
      setSelectedLeaveId("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update leave.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentLeaveTypes = balances.map((balance) => ({
    id: balance.leave_type_id,
    name: balance.LeaveType?.name || `Type ${balance.leave_type_id}`,
  }));

  const pendingLeaves = leaveRows.filter((leave) => leave.status === "pending");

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

  return (
    <Box>
      <Typography variant="h4" mb={3}>
        Leave Management
      </Typography>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <EmployeeAutocomplete
            label="Employee"
            value={selectedEmployee}
            onChange={(employee) => setSelectedEmployee(employee)}
            placeholder="Type to search employees"
          />
          <TextField
            select
            label="Leave Type"
            fullWidth
            value={form.leave_type_id}
            onChange={(e) => setForm((prev) => ({ ...prev, leave_type_id: e.target.value }))}
          >
            {currentLeaveTypes.map((item) => (
              <MenuItem key={item.id} value={String(item.id)}>
                {item.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="From"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={form.from_date}
            onChange={(e) => setForm((prev) => ({ ...prev, from_date: e.target.value }))}
          />
          <TextField
            label="To"
            type="date"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={form.to_date}
            onChange={(e) => setForm((prev) => ({ ...prev, to_date: e.target.value }))}
          />
        </Stack>

        <TextField
          label="Reason"
          fullWidth
          multiline
          minRows={3}
          sx={{ mt: 2 }}
          value={form.reason}
          onChange={(e) => setForm((prev) => ({ ...prev, reason: e.target.value }))}
        />

        <Box mt={2}>
          <Button variant="contained" onClick={handleApply} disabled={submitting}>
            {submitting ? "Working..." : "Apply Leave"}
          </Button>
        </Box>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" mb={2}>
          Leave Balance
        </Typography>
        {loading ? (
          <Box textAlign="center" py={4}><CircularProgress /></Box>
        ) : balances.length ? (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Paid</TableCell>
                <TableCell>Annual Limit</TableCell>
                <TableCell>Remaining</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {balances.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.LeaveType?.name || row.leave_type_id}</TableCell>
                  <TableCell>{row.LeaveType?.is_paid ? "Yes" : "No"}</TableCell>
                  <TableCell>{row.LeaveType?.annual_limit ?? "-"}</TableCell>
                  <TableCell>{row.remaining_days}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Typography color="text.secondary">No balance data available.</Typography>
        )}
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" mb={2}>
          Leave Requests
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Click a row to inspect it, or use the action buttons on pending requests.
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>From</TableCell>
              <TableCell>To</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {leaveRows.map((leave) => (
              <TableRow
                key={leave.id}
                hover
                onClick={() => setSelectedLeaveId(String(leave.id))}
                sx={{
                  cursor: "pointer",
                  backgroundColor: selectedLeaveId === String(leave.id) ? "rgba(25, 118, 210, 0.08)" : "transparent",
                }}
              >
                <TableCell>{leave.id}</TableCell>
                <TableCell>{statusChip(leave.status)}</TableCell>
                <TableCell>{leave.from_date}</TableCell>
                <TableCell>{leave.to_date}</TableCell>
                <TableCell>{leave.reason}</TableCell>
                <TableCell>{leave.LeaveType?.name || leave.leave_type_id}</TableCell>
                <TableCell align="right">
                  {leave.status === "pending" ? (
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleApprove(String(leave.id), "approved");
                        }}
                        disabled={submitting}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleApprove(String(leave.id), "rejected");
                        }}
                        disabled={submitting}
                      >
                        Reject
                      </Button>
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Closed
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" mb={2}>
          Approve / Reject
        </Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <TextField
            select
            label="Pending Request"
            fullWidth
            value={selectedLeaveId}
            onChange={(e) => setSelectedLeaveId(e.target.value)}
          >
            {pendingLeaves.map((leave) => (
              <MenuItem key={leave.id} value={String(leave.id)}>
                #{leave.id} - {leave.reason}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Action"
            fullWidth
            value={approveStatus}
            onChange={(e) => setApproveStatus(e.target.value)}
          >
            <MenuItem value="approved">Approve</MenuItem>
            <MenuItem value="rejected">Reject</MenuItem>
          </TextField>
        </Stack>
        <Box mt={2}>
          <Button variant="contained" onClick={handleApprove} disabled={submitting}>
            {submitting ? "Working..." : "Submit Decision"}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
