import { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
  Tabs,
  Tab,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AttendanceAnalytics from "./analytics/AttendanceAnalytics";
import LeaveAnalytics from "./analytics/LeaveAnalytics";
import PayrollAnalytics from "./analytics/PayrollAnalytics";
import UnitPerformance from "./analytics/UnitPerformance";


export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const navigate = useNavigate();

  const loadSummary = async () => {
    try {
      const res = await api.get("/api/admin/attendance/today-summary");
      setSummary(res.data);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const summaryItems = summary ? Object.entries(summary) : [];
  const metricTone = (key) => {
    if (key.toLowerCase().includes("present")) return "success";
    if (key.toLowerCase().includes("absent")) return "error";
    if (key.toLowerCase().includes("late")) return "warning";
    if (key.toLowerCase().includes("leave")) return "info";
    return "primary";
  };

  if (loading)
    return (
      <Box textAlign="center" p={5}>
        <CircularProgress />
      </Box>
    );

  return (
    <Box>
      <Stack spacing={2} mb={3}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Dashboard & Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Comprehensive attendance, leave, payroll, and performance analytics for your organization.
          </Typography>
        </Box>

        {!summary && (
          <Alert severity="warning">
            Attendance summary is unavailable right now.
          </Alert>
        )}
      </Stack>

      {/* Previous Quick Actions - shown only in Overview tab */}
      {tabValue === 0 && (
        <>
          <Paper sx={{ p: 2, mb: 3 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
            >
              <Box>
                <Typography variant="h6">Quick Actions</Typography>
                <Typography variant="body2" color="text.secondary">
                  Jump straight to the most common admin tasks.
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Button variant="contained" onClick={() => navigate("/employees")}>
                  Employees
                </Button>
                <Button variant="outlined" onClick={() => navigate("/leaves")}>
                  Leaves
                </Button>
                <Button variant="outlined" onClick={() => navigate("/payroll")}>
                  Payroll
                </Button>
                <Button variant="outlined" onClick={() => navigate("/payslips")}>
                  Payslips
                </Button>
              </Stack>
            </Stack>
          </Paper>

          <Grid container spacing={3}>
            {summaryItems.map(([key, value]) => {
              const handleClick = () => {
                if (key === "presentToday") {
                  navigate("/attendance/present");
                }
              };

              return (
                <Grid item xs={12} md={3} key={key}>
                  <Paper
                    sx={{
                      p: 3,
                      cursor: key === "presentToday" ? "pointer" : "default",
                      transition: "0.2s",
                      border: "1px solid",
                      borderColor: "divider",
                      "&:hover": {
                        transform: key === "presentToday" ? "translateY(-3px)" : "none",
                        boxShadow: 2,
                      },
                    }}
                    onClick={handleClick}
                  >
                    <Stack spacing={1}>
                      <Chip
                        size="small"
                        label={key.replace(/([A-Z])/g, " $1").trim()}
                        color={metricTone(key)}
                        variant="outlined"
                        sx={{ alignSelf: "flex-start" }}
                      />
                      <Typography variant="h3">{value}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {key === "presentToday"
                          ? "Tap to open present employees"
                          : "Live attendance metric"}
                      </Typography>
                    </Stack>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>

          {!summaryItems.length && (
            <Paper sx={{ p: 3, mt: 3 }}>
              <Typography color="text.secondary">
                No summary data available yet.
              </Typography>
            </Paper>
          )}
        </>
      )}

      {/* Analytics Tabs */}
      <Paper sx={{ mt: 4 }}>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: "1px solid #eee",
            "& .MuiTab-root": {
              textTransform: "capitalize",
              fontWeight: 500,
            },
          }}
        >
          <Tab label="Overview" />
          <Tab label="Attendance Analytics" />
          <Tab label="Leave Analytics" />
          <Tab label="Payroll Analytics" />
          <Tab label="Unit Performance" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {tabValue === 1 && <AttendanceAnalytics unitCode={null} />}
          {tabValue === 2 && <LeaveAnalytics unitCode={null} />}
          {tabValue === 3 && <PayrollAnalytics unitCode={null} />}
          {tabValue === 4 && <UnitPerformance />}
        </Box>
      </Paper>
    </Box>
  );
}
