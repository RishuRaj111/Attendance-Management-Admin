import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
  Divider,
} from "@mui/material";
import { fetchEmployees, fetchSalary, updateSalary } from "../../api/hrmsApi";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

const defaultForm = {
  basic: "",
  hra: "",
  allowances: "",
  bonus: "",
  tax_percent: "",
  pf_deduction: "",
  other_deductions: "",
};

export default function SalaryStructure() {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeMeta, setEmployeeMeta] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const loadEmployees = async () => {
    try {
      const res = await fetchEmployees();
      const list = res.data.employees || [];
      if (!selectedEmployee && list.length) {
        setSelectedEmployee(list[0]);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load employees.");
    }
  };

  const loadSalary = async (employeeId) => {
    if (!employeeId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSalary(employeeId);
      setEmployeeMeta(res.data.employee || null);
      setForm({
        basic: res.data.salary?.basic ?? "",
        hra: res.data.salary?.hra ?? "",
        allowances: res.data.salary?.allowances ?? "",
        bonus: res.data.salary?.bonus ?? "",
        tax_percent: res.data.salary?.tax_percent ?? "",
        pf_deduction: res.data.salary?.pf_deduction ?? "",
        other_deductions: res.data.salary?.other_deductions ?? "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load salary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedEmployee?.id) {
      loadSalary(selectedEmployee.id);
    }
  }, [selectedEmployee]);

  const handleSave = async () => {
    if (!selectedEmployee?.id) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await updateSalary(selectedEmployee.id, form);
      setMessage("Salary structure saved.");
      await loadSalary(selectedEmployee.id);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save salary.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h4">Salary Structure</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label="Per employee" color="primary" variant="outlined" />
          <Chip label="Admin editable" variant="outlined" />
          <Chip label="Payroll input" variant="outlined" />
        </Stack>
      </Stack>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            Select an employee and update the salary components that feed the payroll engine.
          </Typography>
          <EmployeeAutocomplete
            label="Employee"
            value={selectedEmployee}
            onChange={(employee) => setSelectedEmployee(employee)}
            placeholder="Type a name, code, email, or phone"
          />
          {employeeMeta && (
            <>
              <Divider />
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Chip label={`Editing: ${employeeMeta.name}`} size="small" color="primary" variant="outlined" />
                <Chip label={employeeMeta.email} size="small" variant="outlined" />
              </Stack>
            </>
          )}
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        {loading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={2}>
            <Typography variant="h6">Earning Components</Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField label="Basic" type="number" fullWidth value={form.basic} onChange={(e) => setForm({ ...form, basic: e.target.value })} />
              <TextField label="HRA" type="number" fullWidth value={form.hra} onChange={(e) => setForm({ ...form, hra: e.target.value })} />
              <TextField label="Allowances" type="number" fullWidth value={form.allowances} onChange={(e) => setForm({ ...form, allowances: e.target.value })} />
            </Stack>
            <Typography variant="h6">Deduction Components</Typography>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField label="Bonus" type="number" fullWidth value={form.bonus} onChange={(e) => setForm({ ...form, bonus: e.target.value })} />
              <TextField label="Tax %" type="number" fullWidth value={form.tax_percent} onChange={(e) => setForm({ ...form, tax_percent: e.target.value })} />
              <TextField label="PF Deduction" type="number" fullWidth value={form.pf_deduction} onChange={(e) => setForm({ ...form, pf_deduction: e.target.value })} />
            </Stack>
            <TextField
              label="Other Deductions"
              type="number"
              fullWidth
              value={form.other_deductions}
              onChange={(e) => setForm({ ...form, other_deductions: e.target.value })}
            />
            <Box>
              <Button variant="contained" onClick={handleSave} disabled={saving || !selectedEmployee}>
                {saving ? "Saving..." : "Save Salary Structure"}
              </Button>
            </Box>
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
