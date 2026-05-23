import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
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
  addLeaveCredit,
  fetchEmployees,
  fetchLeaveBreakdown,
  fetchLeavePolicies,
  fetchUnits,
  saveLeavePolicies,
} from "../../api/hrmsApi";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

export default function LeavePolicyOverrides() {
  const [units, setUnits] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [creditEmployee, setCreditEmployee] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [policyMap, setPolicyMap] = useState({});
  const [breakdown, setBreakdown] = useState(null);
  const [creditForm, setCreditForm] = useState({
    employee_id: "",
    leave_type_id: "",
    days: "",
    reason: "",
  });
  const [loading, setLoading] = useState(true);
  const [savingPolicies, setSavingPolicies] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const loadUnits = async () => {
    const res = await fetchUnits();
    const list = res.data.units || [];
    setUnits(list);
    if (list.length) {
      setSelectedUnit((current) => current || list[0].code);
    }
  };

  const loadPolicies = async (unitCode) => {
    if (!unitCode) return;
    const res = await fetchLeavePolicies(unitCode);
    const types = res.data.leaveTypes || [];
    const policies = res.data.policies || [];

    setLeaveTypes(types);
    setPolicyMap(
      types.reduce((acc, type) => {
        const policy = policies.find((item) => String(item.leave_type_id) === String(type.id));
        acc[type.id] = policy?.annual_limit ?? type.annual_limit ?? 0;
        return acc;
      }, {})
    );
    setCreditForm((prev) => ({
      ...prev,
      leave_type_id: prev.leave_type_id || String(types[0]?.id || ""),
    }));
  };

  const loadEmployees = async (unitCode) => {
    if (!unitCode) return [];
    const res = await fetchEmployees({ unit: unitCode });
    const list = res.data.employees || [];
    setEmployees(list);
    if (list.length) {
      setSelectedEmployee((current) => current || list[0]);
      setCreditEmployee((current) => current || list[0]);
      setCreditForm((prev) => ({
        ...prev,
        employee_id: prev.employee_id || String(list[0].id),
      }));
    } else {
      setSelectedEmployee(null);
      setCreditEmployee(null);
      setBreakdown(null);
    }
    return list;
  };

  const loadBreakdown = useCallback(async (employeeId) => {
    if (!employeeId) {
      setBreakdown(null);
      return;
    }
    const res = await fetchLeaveBreakdown(employeeId);
    setBreakdown(res.data);
    setCreditForm((prev) => ({
      ...prev,
      employee_id: prev.employee_id || String(employeeId),
      leave_type_id: prev.leave_type_id || String(res.data.rows?.[0]?.leave_type_id || leaveTypes[0]?.id || ""),
    }));
  }, [leaveTypes]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        await loadUnits();
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load units.");
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  useEffect(() => {
    if (!selectedUnit) return;

    const refreshUnitData = async () => {
      setLoading(true);
      setError(null);
      try {
        await Promise.all([
          loadPolicies(selectedUnit),
          loadEmployees(selectedUnit),
        ]);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load leave policy data.");
      } finally {
        setLoading(false);
      }
    };

    refreshUnitData();
  }, [selectedUnit]);

  useEffect(() => {
    if (selectedEmployee?.id) {
      loadBreakdown(selectedEmployee.id).catch((err) => {
        setError(err.response?.data?.message || "Failed to load breakdown.");
      });
    }
  }, [selectedEmployee, loadBreakdown]);

  const handleSavePolicies = async () => {
    if (!selectedUnit) return;
    setSavingPolicies(true);
    setMessage(null);
    setError(null);
    try {
      await saveLeavePolicies({
        unit_code: selectedUnit,
        policies: leaveTypes.map((type) => ({
          leave_type_id: type.id,
          annual_limit: Number(policyMap[type.id] ?? type.annual_limit ?? 0),
        })),
      });
      setMessage("Leave policies saved for the selected unit.");
      await loadBreakdown(selectedEmployee?.id || employees[0]?.id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save policies.");
    } finally {
      setSavingPolicies(false);
    }
  };

  const handleCredit = async () => {
    setCrediting(true);
    setMessage(null);
    setError(null);
    try {
      await addLeaveCredit({
        employee_id: Number(creditEmployee?.id || creditForm.employee_id || selectedEmployee?.id),
        leave_type_id: Number(creditForm.leave_type_id),
        days: Number(creditForm.days),
        reason: creditForm.reason,
      });
      setMessage("Leave credit added.");
      setCreditForm((prev) => ({
        ...prev,
        days: "",
        reason: "",
      }));
      await loadBreakdown(creditEmployee?.id || creditForm.employee_id || selectedEmployee?.id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add leave credit.");
    } finally {
      setCrediting(false);
    }
  };

  const breakdownRows = breakdown?.rows || [];
  const creditEntries = breakdown?.credits || [];

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h4">Leave Policy Overrides</Typography>
        <Typography variant="body2" color="text.secondary">
          Tune accrual rules per unit, add one-off leave credits, and review the live leave math.
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label="Unit-specific" color="primary" variant="outlined" />
          <Chip label="Manual credits" variant="outlined" />
          <Chip label="Live breakdown" variant="outlined" />
        </Stack>
      </Stack>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <TextField
            select
            label="Unit"
            fullWidth
            value={selectedUnit}
            onChange={(e) => {
              setSelectedUnit(e.target.value);
              setSelectedEmployee(null);
              setCreditEmployee(null);
              setBreakdown(null);
              setCreditForm((prev) => ({ ...prev, employee_id: "", leave_type_id: "" }));
            }}
          >
            {units.map((unit) => (
              <MenuItem key={unit.id} value={unit.code}>
                {unit.code} ({unit.name})
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h6">Policy Editor</Typography>
              <Typography variant="body2" color="text.secondary">
                Edit the annual leave allowance for this unit. Monthly accrual is derived from the annual limit.
              </Typography>
            </Box>
            <Button variant="contained" onClick={handleSavePolicies} disabled={savingPolicies || !selectedUnit}>
              {savingPolicies ? "Saving..." : "Save Policies"}
            </Button>
          </Stack>

          <Divider />

          <Stack spacing={2}>
            {leaveTypes.map((type) => (
              <Stack key={type.id} direction={{ xs: "column", md: "row" }} spacing={2} alignItems="center">
                <Chip label={type.name} color="primary" variant="outlined" />
                <TextField
                  label="Annual Limit"
                  type="number"
                  fullWidth
                  value={policyMap[type.id] ?? type.annual_limit ?? 0}
                  onChange={(e) =>
                    setPolicyMap((prev) => ({ ...prev, [type.id]: e.target.value }))
                  }
                  helperText={`Default: ${type.annual_limit} days/year`}
                />
                <Typography variant="body2" color="text.secondary" sx={{ minWidth: 180 }}>
                  Monthly accrual: {Number((Number(policyMap[type.id] ?? type.annual_limit ?? 0) / 12).toFixed(2))} days
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Manual Credit</Typography>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <EmployeeAutocomplete
              label="Employee"
              value={creditEmployee}
              onChange={(employee) => {
                setCreditEmployee(employee);
                setCreditForm((prev) => ({ ...prev, employee_id: employee?.id ? String(employee.id) : "" }));
              }}
              unit={selectedUnit}
              disabled={!selectedUnit}
              placeholder="Type a name, code, email, or phone"
            />
            <TextField
              select
              label="Leave Type"
              fullWidth
              value={creditForm.leave_type_id}
              onChange={(e) => setCreditForm((prev) => ({ ...prev, leave_type_id: e.target.value }))}
            >
              {leaveTypes.map((type) => (
                <MenuItem key={type.id} value={String(type.id)}>
                  {type.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Days"
              type="number"
              fullWidth
              value={creditForm.days}
              onChange={(e) => setCreditForm((prev) => ({ ...prev, days: e.target.value }))}
            />
          </Stack>
          <TextField
            label="Reason"
            fullWidth
            multiline
            minRows={3}
            value={creditForm.reason}
            onChange={(e) => setCreditForm((prev) => ({ ...prev, reason: e.target.value }))}
          />
          <Box>
            <Button variant="outlined" onClick={handleCredit} disabled={crediting || !selectedEmployee?.id || !creditEmployee?.id}>
              {crediting ? "Working..." : "Add Leave Credit"}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={1}>
          <Typography variant="h6">Live Breakdown</Typography>
          <Typography variant="body2" color="text.secondary">
            {selectedEmployee ? `${selectedEmployee.name} (${selectedEmployee.emp_code || selectedEmployee.email})` : "Select an employee"}
          </Typography>
          {breakdown?.employee && (
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={`Join date: ${breakdown.employee.join_date || "n/a"}`} variant="outlined" />
              <Chip label={`Service months: ${breakdown.employee.service_months}`} variant="outlined" />
            </Stack>
          )}
        </Stack>

        <Divider sx={{ my: 2 }} />

        {loading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress />
          </Box>
        ) : breakdownRows.length ? (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Annual Limit</TableCell>
                <TableCell>Monthly Accrual</TableCell>
                <TableCell>Earned</TableCell>
                <TableCell>Credited</TableCell>
                <TableCell>Used</TableCell>
                <TableCell>Remaining</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {breakdownRows.map((row) => (
                <TableRow key={row.leave_type_id}>
                  <TableCell>{row.leave_type_name}</TableCell>
                  <TableCell>{Number(row.annual_limit).toFixed(2)}</TableCell>
                  <TableCell>{Number(row.monthly_accrual).toFixed(2)}</TableCell>
                  <TableCell>{Number(row.earned).toFixed(2)}</TableCell>
                  <TableCell>{Number(row.credited).toFixed(2)}</TableCell>
                  <TableCell>{Number(row.used).toFixed(2)}</TableCell>
                  <TableCell>{Number(row.remaining).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <Typography color="text.secondary">Select an employee to view the breakdown.</Typography>
        )}

        {creditEntries.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" mb={1}>
              Recent manual credits
            </Typography>
            <Stack spacing={1}>
              {creditEntries.map((credit) => (
                <Paper key={credit.id} variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="body2">
                    {credit.LeaveType?.name || credit.leave_type_id}: +{Number(credit.days).toFixed(2)} days
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {credit.reason}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          </>
        )}
      </Paper>
    </Box>
  );
}
