import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import {
    Box, Paper, Typography, Table, TableHead, TableRow, TableCell, TableBody,
    CircularProgress, FormControl, InputLabel, Select, MenuItem, TextField, Stack, Chip, Avatar, Alert, Button
} from "@mui/material";

export default function SupervisorEmployees() {
    const [units, setUnits] = useState([]);
    const [selectedUnit, setSelectedUnit] = useState("");
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");

    // Load Units
    useEffect(() => {
        const fetchUnits = async () => {
            try {
                const res = await api.get("/api/supervisor/units");
                const list = res.data.units || [];
                setUnits(list);
                if (list.length > 0) setSelectedUnit(list[0]);
            } catch (err) {
                console.error("Error fetching units", err);
                setError("Failed to load assigned units.");
            }
        };
        fetchUnits();
    }, []);

    // Load Employees
    useEffect(() => {
        if (!selectedUnit) return;
        const fetchEmployees = async () => {
            setLoading(true);
            setError("");
            try {
                const res = await api.get(`/api/supervisor/employees?unit=${selectedUnit}`);
                setEmployees(res.data.employees || []);
            } catch (err) {
                console.error("Error fetching employees", err);
                setError("Failed to load employees for this unit.");
            } finally {
                setLoading(false);
            }
        };
        fetchEmployees();
    }, [selectedUnit]);

    // Client-side search filtering
    const filteredEmployees = employees.filter(e =>
        e.name?.toLowerCase().includes(search.toLowerCase()) ||
        e.phone?.includes(search) ||
        e.emp_code?.toLowerCase().includes(search.toLowerCase())
    );

    const navigate = useNavigate();

    return (
        <Box>
            <Stack spacing={1} mb={3}>
                <Typography variant="h5">My Employees</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip label={`Employees: ${employees.length}`} color="primary" variant="outlined" />
                    <Chip label={selectedUnit || "Select a unit"} variant="outlined" />
                    <Chip label="Supervisor view" variant="outlined" />
                </Stack>
            </Stack>

            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Typography variant="body2" color="text.secondary">
                    Browse your assigned employees and jump to their profile or attendance view.
                </Typography>

                <FormControl sx={{ minWidth: 220 }}>
                    <InputLabel>Unit</InputLabel>
                    <Select
                        value={selectedUnit}
                        label="Unit"
                        onChange={(e) => setSelectedUnit(e.target.value)}
                    >
                        {units.map(u => (
                            <MenuItem key={u} value={u}>{u}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            <Paper sx={{ p: 2, mb: 3 }}>
                <TextField
                    fullWidth
                    label="Search by Name, Phone, or Code"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </Paper>

            <Paper sx={{ p: 2 }}>
                {loading ? (
                    <Box display="flex" justifyContent="center"><CircularProgress /></Box>
                ) : (
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>ID</TableCell>
                                <TableCell>Name</TableCell>
                                <TableCell>Phone</TableCell>
                                <TableCell>Unit Code</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredEmployees.map((emp) => (
                                <TableRow
                                    key={emp.id}
                                    hover
                                    sx={{
                                        cursor: "pointer",
                                        "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
                                    }}
                                    onClick={() => navigate(`/employees/${emp.id}`)}
                                >
                                    <TableCell>{emp.id}</TableCell>
                                    <TableCell>
                                        <Stack direction="row" spacing={1.5} alignItems="center">
                                            <Avatar sx={{ width: 32, height: 32 }}>
                                                {emp.name?.[0] || "E"}
                                            </Avatar>
                                            <Box>
                                                <Typography variant="body1" fontWeight={600}>
                                                    {emp.name}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    {emp.emp_code || emp.email}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    </TableCell>
                                    <TableCell>{emp.phone}</TableCell>
                                    <TableCell>{emp.unit_code}</TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            label={emp.status ? "Active" : "Disabled"}
                                            color={emp.status ? "success" : "default"}
                                            variant="outlined"
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                navigate(`/employees/${emp.id}`);
                                            }}
                                        >
                                            View
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredEmployees.length === 0 && (
                                <TableRow><TableCell colSpan={6} align="center">No employees found</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </Paper>
        </Box>
    );
}
