import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { fetchEmployees, fetchPayslip, sendPayslip } from "../../api/hrmsApi";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";

const now = new Date();

export default function Payslips() {
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [payslip, setPayslip] = useState(null);

  useEffect(() => {
    const loadEmployees = async () => {
      setLoading(true);
      try {
        const res = await fetchEmployees();
        const list = res.data.employees || [];
        if (list.length) {
          setSelectedEmployee((current) => current || list[0]);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load employees.");
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, []);

  const handlePreview = async () => {
    if (!selectedEmployee?.id) return;
    setWorking(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetchPayslip(selectedEmployee.id, month, year);
      setPayslip(res.data);
      setMessage("Payslip loaded.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load payslip.");
    } finally {
      setWorking(false);
    }
  };

  const handleSend = async () => {
    if (!selectedEmployee) return;
    setWorking(true);
    setMessage(null);
    setError(null);
    try {
      const res = await sendPayslip({
        employee_id: Number(selectedEmployee.id),
        month: Number(month),
        year: Number(year),
        email: selectedEmployee.email,
      });
      setMessage(res.data.message || "Payslip sent.");
      setPayslip((prev) => prev || res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send payslip.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <Box>
      <Stack spacing={1} mb={3}>
        <Typography variant="h4">Payslips</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip label="PDF preview" color="primary" variant="outlined" />
          <Chip label="Email delivery" variant="outlined" />
          <Chip label="Payroll-linked" variant="outlined" />
        </Stack>
      </Stack>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        {loading ? (
          <Box textAlign="center" py={4}><CircularProgress /></Box>
        ) : (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Load a payslip to preview the stored PDF or send it directly to the employee.
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label={selectedEmployee ? selectedEmployee.name : "No employee"} color="primary" variant="outlined" />
              <Chip label={`${month}/${year}`} variant="outlined" />
              <Chip label={payslip ? "Loaded" : "Not loaded"} color={payslip ? "success" : "default"} variant="outlined" />
            </Stack>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <EmployeeAutocomplete
                label="Employee"
                value={selectedEmployee}
                onChange={(employee) => setSelectedEmployee(employee)}
                placeholder="Type a name, code, email, or phone"
              />
              <TextField label="Month" type="number" fullWidth value={month} onChange={(e) => setMonth(e.target.value)} />
              <TextField label="Year" type="number" fullWidth value={year} onChange={(e) => setYear(e.target.value)} />
            </Stack>

            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <Button variant="contained" onClick={handlePreview} disabled={working}>
                {working ? "Working..." : "Load Payslip"}
              </Button>
              <Button variant="outlined" onClick={handleSend} disabled={working || !selectedEmployee}>
                Send Payslip
              </Button>
            </Stack>
          </Stack>
        )}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Stack spacing={1} mb={2}>
          <Typography variant="h6">Preview</Typography>
          <Typography variant="body2" color="text.secondary">
            PDF and delivery status for the selected employee and period.
          </Typography>
        </Stack>
        {payslip ? (
          <Box>
            <Stack direction="row" spacing={1} mb={2} flexWrap="wrap">
              <Chip label="Ready" color="success" size="small" />
              <Chip label={payslip.summary?.month && payslip.summary?.year ? `${payslip.summary.month}/${payslip.summary.year}` : "Current period"} size="small" variant="outlined" />
            </Stack>
            <Stack spacing={0.75}>
              <Typography variant="body2">Employee: {payslip.employee?.name}</Typography>
              <Typography variant="body2">Period: {payslip.summary?.month}/{payslip.summary?.year}</Typography>
              <Typography variant="body2">Net Salary: {Number(payslip.payroll?.net_salary || 0).toFixed(2)}</Typography>
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button
                variant="contained"
                component="a"
                href={`http://localhost:5000${payslip.file_url}`}
                target="_blank"
                rel="noreferrer"
              >
                Open PDF
              </Button>
              <Button
                variant="outlined"
                component="a"
                href={`http://localhost:5000${payslip.file_url}`}
                target="_blank"
                rel="noreferrer"
              >
                Download
              </Button>
            </Stack>
          </Box>
        ) : (
          <Typography color="text.secondary">No payslip loaded yet.</Typography>
        )}
      </Paper>
    </Box>
  );
}
