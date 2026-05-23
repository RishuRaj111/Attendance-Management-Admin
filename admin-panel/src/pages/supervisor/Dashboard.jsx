import React, { useEffect, useState, useContext } from "react";
import api from "../../api/axiosInstance";
import { AuthContext } from "../../context/AuthContext";
import { Box, Grid, Paper, Typography, CircularProgress, Alert, FormControl, InputLabel, Select, MenuItem, Stack, Chip } from "@mui/material";

export default function SupervisorDashboard() {
    const { user } = useContext(AuthContext);
    const [units, setUnits] = useState([]);
    const [selectedUnit, setSelectedUnit] = useState("");
    const [attendance, setAttendance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Load Assigned Units
    useEffect(() => {
        const fetchUnits = async () => {
            try {
                const res = await api.get("/api/supervisor/units");
                const unitList = res.data.units || [];
                setUnits(unitList);
                if (unitList.length > 0) {
                    setSelectedUnit(unitList[0]);
                }
            } catch (err) {
                console.error("Failed to fetch units", err);
                setError("Failed to load assigned units");
            }
        };
        fetchUnits();
    }, []);

    // Load Dashboard Data (Attendance) when unit changes
    useEffect(() => {
        if (!selectedUnit) {
            setLoading(false);
            return;
        }

        const fetchAttendance = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/api/supervisor/attendance/today?unit=${selectedUnit}`);
                setAttendance(res.data);
            } catch (err) {
                console.error("Failed to fetch attendance", err);
                setError("Failed to load attendance data");
            } finally {
                setLoading(false);
            }
        };

        fetchAttendance();
    }, [selectedUnit]);

    if (loading && !selectedUnit) return <Box p={5} textAlign="center"><CircularProgress /></Box>;

    if (error) return <Alert severity="error">{error}</Alert>;

    if (units.length === 0) return <Alert severity="warning">No units assigned to you.</Alert>;

    // Calculate stats from attendance list
    let total = 0, present = 0, absent = 0, halfDay = 0;

    if (attendance && attendance.employees) {
        total = attendance.employees.length;
        present = attendance.employees.filter(e => e.todayStatus === 'Checked in' || e.todayStatus === 'Checked out').length;
        halfDay = attendance.employees.filter(e => e.todayStatus === 'Half-day').length;
        // Explicit absent or just not marked?
        // "Not Marked" is usually considered absent for today's stats if day is over, but for live dashboard it might just be "Not checked in yet".
        // Admin dashboard logic: Absent = Total - Present - HalfDay.
        absent = total - present - halfDay;
    }

    const statCards = [
        { label: 'Total Employees', value: total },
        { label: 'Present Today', value: present },
        { label: 'Absent/Not Marked', value: absent },
        // { label: 'Half Day', value: halfDay }
    ];

    return (
        <Box>
            <Stack spacing={1} mb={3}>
                <Typography variant="h4">Supervisor Dashboard</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip label={`Units: ${units.length}`} color="primary" variant="outlined" />
                    <Chip label={`Employee pool: ${total}`} variant="outlined" />
                    <Chip label={selectedUnit ? `Selected: ${selectedUnit}` : "No unit selected"} variant="outlined" />
                </Stack>
            </Stack>

            <Paper sx={{ p: 2, mb: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                    <Typography variant="body2" color="text.secondary">
                        Monitor attendance across your assigned unit and switch between locations when needed.
                    </Typography>

                    <FormControl sx={{ minWidth: 220 }}>
                        <InputLabel>Select Unit</InputLabel>
                        <Select
                            value={selectedUnit}
                            label="Select Unit"
                            onChange={(e) => setSelectedUnit(e.target.value)}
                        >
                            {units.map(u => (
                                <MenuItem key={u} value={u}>{u}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Box>
            </Paper>

            {loading ? (
                <Box textAlign="center"><CircularProgress /></Box>
            ) : (
                <Grid container spacing={3}>
                    {statCards.map((stat, index) => (
                        <Grid item xs={12} md={4} key={index}>
                            <Paper
                                variant="outlined"
                                sx={{
                                    p: 3,
                                    height: "100%",
                                    background:
                                        index === 1
                                            ? "linear-gradient(135deg, rgba(46,125,50,0.12), rgba(46,125,50,0.05))"
                                            : index === 2
                                                ? "linear-gradient(135deg, rgba(211,47,47,0.12), rgba(211,47,47,0.05))"
                                                : "linear-gradient(135deg, rgba(25,118,210,0.12), rgba(25,118,210,0.05))",
                                }}
                            >
                                <Stack spacing={1}>
                                    <Chip label={stat.label} size="small" variant="outlined" sx={{ alignSelf: "flex-start" }} />
                                    <Typography variant="h3">{stat.value}</Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Live supervisor overview
                                    </Typography>
                                </Stack>
                            </Paper>
                        </Grid>
                    ))}
                </Grid>
            )}

            {/* Recent Activity or List could go here, but separate page for employees */}

        </Box>
    );
}
