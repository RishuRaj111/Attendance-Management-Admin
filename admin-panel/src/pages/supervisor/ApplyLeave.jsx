import React, { useEffect, useState } from "react";
import api from "../../api/axiosInstance";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

export default function SupervisorApplyLeave() {
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [selectedLeaveType, setSelectedLeaveType] = useState("");

  const [fromDate, setFromDate] = useState(new Date().toISOString().split("T")[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const res = await api.get("/api/supervisor/units");
        const list = res.data.units || [];
        setUnits(list);
        if (list.length > 0) setSelectedUnit(list[0]);
      } catch (err) {
        console.error("Error fetching units", err);
      }
    };
    fetchUnits();
  }, []);

  useEffect(() => {
    if (!selectedUnit) return;

    const fetchEmployees = async () => {
      try {
        const res = await api.get(`/api/supervisor/employees?unit=${selectedUnit}`);
        const list = res.data.employees || [];
        if (list.length > 0) setSelectedEmployee((current) => current || list[0]);
        else setSelectedEmployee(null);
      } catch (err) {
        console.error("Error loading employees", err);
      }
    };

    fetchEmployees();
  }, [selectedUnit]);

  useEffect(() => {
    if (!selectedEmployee?.id) {
      setLeaveBalances([]);
      setSelectedLeaveType("");
      return;
    }

    const fetchBalances = async () => {
      try {
        const res = await api.get(`/api/leave/balance?employee_id=${selectedEmployee.id}`);
        const balances = res.data.balances || [];
        setLeaveBalances(balances);
        if (balances.length > 0) {
          setSelectedLeaveType(String(balances[0].leave_type_id));
        }
      } catch (err) {
        console.error("Error loading leave balances", err);
        setLeaveBalances([]);
      }
    };

    fetchBalances();
  }, [selectedEmployee]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg(null);
    setError(null);

    if (!selectedEmployee?.id || !selectedLeaveType || !fromDate || !toDate || !reason) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    try {
      await api.post("/api/leave/apply", {
        employee_id: selectedEmployee.id,
        leave_type_id: Number(selectedLeaveType),
        from_date: fromDate,
        to_date: toDate,
        reason,
      });
      setMsg("Leave applied successfully and auto-approved.");
      setReason("");
      await api.get(`/api/leave/balance?employee_id=${selectedEmployee.id}`);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to apply leave");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box maxWidth={760} mx="auto">
      <Typography variant="h5" mb={3}>
        Apply Leave for Employee
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 2 }}>{msg}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              select
              label="Select Unit"
              fullWidth
              value={selectedUnit}
              onChange={(e) => {
                setSelectedUnit(e.target.value);
                setSelectedEmployee(null);
                setLeaveBalances([]);
                setSelectedLeaveType("");
              }}
            >
              {units.map((u) => (
                <MenuItem key={u} value={u}>
                  {u}
                </MenuItem>
              ))}
            </TextField>

            <EmployeeAutocomplete
              label="Select Employee"
              value={selectedEmployee}
              onChange={(employee) => setSelectedEmployee(employee)}
              unit={selectedUnit}
              disabled={!selectedUnit}
              placeholder="Type a name, code, email, or phone"
            />

            <TextField
              select
              label="Leave Type"
              fullWidth
              disabled={!selectedEmployee?.id}
              value={selectedLeaveType}
              onChange={(e) => setSelectedLeaveType(e.target.value)}
            >
              {leaveBalances.map((balance) => (
                <MenuItem key={balance.leave_type_id} value={String(balance.leave_type_id)}>
                  {balance.LeaveType?.name || balance.leave_type_id} - Remaining {balance.remaining_days}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField
                label="From"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <TextField
                label="To"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </Stack>

            <TextField
              label="Reason"
              multiline
              rows={3}
              fullWidth
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                {selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.emp_code || selectedEmployee.email})` : ""}
              </Typography>
              <Button type="submit" variant="contained" size="large" disabled={loading}>
                {loading ? <CircularProgress size={24} /> : "Apply & Approve Leave"}
              </Button>
            </Box>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
