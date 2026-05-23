import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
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
import { generatePayroll, runPayroll } from "../../api/hrmsApi";
import EmployeeAutocomplete from "../../components/employee/EmployeeAutocomplete";
import { ALL_EMPLOYEES_OPTION } from "../../components/employee/employeeOptions";

const now = new Date();

export default function Payroll() {
  const [selectedEmployee, setSelectedEmployee] = useState(ALL_EMPLOYEES_OPTION);
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [latePenaltyPerDay, setLatePenaltyPerDay] = useState("0");
  const [lateStartTime, setLateStartTime] = useState("09:30");
  const [overtimeRateMultiplier, setOvertimeRateMultiplier] = useState("1");
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [results, setResults] = useState([]);
  const [selectedResult, setSelectedResult] = useState(null);

  const employeeId = selectedEmployee?.__all ? "" : selectedEmployee?.id ? String(selectedEmployee.id) : "";

  const runBatch = async (endpoint) => {
    setWorking(true);
    setMessage(null);
    setError(null);
    try {
      const payload = {
        employee_id: employeeId || undefined,
        month: Number(month),
        year: Number(year),
        late_penalty_per_day: Number(latePenaltyPerDay),
        late_start_time: lateStartTime,
        overtime_rate_multiplier: Number(overtimeRateMultiplier),
      };
      const res = await endpoint(payload);
      setResults(res.data.results || []);
      setSelectedResult(res.data.results?.[0] || null);
      setMessage(res.data.message || "Payroll processed.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to process payroll.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" mb={3}>
        Payroll
      </Typography>

      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Chip
              label={selectedEmployee?.__all ? "Batch mode" : "Single employee mode"}
              color="primary"
              variant="outlined"
            />
            <Chip label={`Month: ${month}`} variant="outlined" />
            <Chip label={`Year: ${year}`} variant="outlined" />
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <EmployeeAutocomplete
              label="Employee"
              value={selectedEmployee}
              onChange={(employee) => setSelectedEmployee(employee)}
              allowAllEmployees
              placeholder="Type a name, code, email, or phone"
            />
            <TextField label="Month" type="number" fullWidth value={month} onChange={(e) => setMonth(e.target.value)} />
            <TextField label="Year" type="number" fullWidth value={year} onChange={(e) => setYear(e.target.value)} />
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField label="Late Penalty / Day" type="number" fullWidth value={latePenaltyPerDay} onChange={(e) => setLatePenaltyPerDay(e.target.value)} />
            <TextField label="Late Start Time" fullWidth value={lateStartTime} onChange={(e) => setLateStartTime(e.target.value)} />
            <TextField label="Overtime Multiplier" type="number" fullWidth value={overtimeRateMultiplier} onChange={(e) => setOvertimeRateMultiplier(e.target.value)} />
          </Stack>

          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <Button
              variant="contained"
              onClick={() => runBatch(generatePayroll)}
              disabled={working}
            >
              {working ? "Working..." : "Generate Payroll"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => runBatch(runPayroll)}
              disabled={working}
            >
              Run Monthly Payroll
            </Button>
          </Stack>

          <Typography variant="body2" color="text.secondary">
            {selectedEmployee?.__all ? "Generating for all employees." : selectedEmployee ? `Selected employee: ${selectedEmployee.name}` : "Select an employee or keep batch mode."}
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" mb={2}>
          Payroll Results
        </Typography>
        {selectedResult && (
          <Paper variant="outlined" sx={{ p: 2, mb: 2, backgroundColor: "rgba(25, 118, 210, 0.04)" }}>
            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography variant="subtitle1" fontWeight={600}>
                  {selectedResult.employee?.name || "Selected employee"}
                </Typography>
                <Chip label="Generated" color="success" size="small" />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Gross {Number(selectedResult.payroll.gross_salary).toFixed(2)} | Deductions {Number(selectedResult.payroll.deductions).toFixed(2)} | Tax {Number(selectedResult.payroll.tax).toFixed(2)} | Net {Number(selectedResult.payroll.net_salary).toFixed(2)}
              </Typography>
            </Stack>
          </Paper>
        )}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Gross</TableCell>
              <TableCell>Deductions</TableCell>
              <TableCell>Tax</TableCell>
              <TableCell>Net</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {results.map((row) => (
              <TableRow
                key={`${row.employee.id}-${row.payroll.id}`}
                hover
                selected={selectedResult?.payroll?.id === row.payroll.id}
                onClick={() => setSelectedResult(row)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell>{row.employee.name}</TableCell>
                <TableCell>
                  <Chip label="Completed" size="small" color="success" variant="outlined" />
                </TableCell>
                <TableCell>{Number(row.payroll.gross_salary).toFixed(2)}</TableCell>
                <TableCell>{Number(row.payroll.deductions).toFixed(2)}</TableCell>
                <TableCell>{Number(row.payroll.tax).toFixed(2)}</TableCell>
                <TableCell>{Number(row.payroll.net_salary).toFixed(2)}</TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant={selectedResult?.payroll?.id === row.payroll.id ? "contained" : "outlined"}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedResult(row);
                    }}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!results.length && (
          <Typography color="text.secondary" sx={{ mt: 2 }}>
            No payroll generated yet.
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
