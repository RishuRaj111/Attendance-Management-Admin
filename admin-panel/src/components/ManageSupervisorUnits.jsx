import React, { useState, useEffect } from "react";
import api from "../api/axiosInstance";
import {
    Box, Typography, List, ListItem, ListItemText, ListItemSecondaryAction,
    IconButton, Button, Dialog, DialogTitle, DialogContent,
    DialogActions, Select, MenuItem, FormControl, InputLabel, Alert
} from "@mui/material";
import { Delete, Add } from "@mui/icons-material";

export default function ManageSupervisorUnits({ supervisorId }) {
    const [assignedUnits, setAssignedUnits] = useState([]);
    const [availableUnits, setAvailableUnits] = useState([]);
    const [open, setOpen] = useState(false);
    const [selectedUnit, setSelectedUnit] = useState("");
    const [error, setError] = useState(null);

    const fetchAssigned = async () => {
        try {
            const res = await api.get(`/api/admin/supervisors/${supervisorId}/units`);
            setAssignedUnits(res.data.units || []);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchAvailable = async () => {
        try {
            const res = await api.get("/api/admin/units");
            setAvailableUnits(res.data.units || []);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        if (supervisorId) {
            fetchAssigned();
            fetchAvailable();
        }
    }, [supervisorId]);

    const handleAdd = async () => {
        setError(null);
        if (!selectedUnit) return;
        try {
            await api.post(`/api/admin/supervisors/${supervisorId}/units`, { unit_code: selectedUnit });
            fetchAssigned();
            setOpen(false);
            setSelectedUnit("");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add unit");
        }
    };

    const handleRemove = async (unitCode) => {
        if (!window.confirm(`Remove access to ${unitCode}?`)) return;
        try {
            await api.delete(`/api/admin/supervisors/${supervisorId}/units/${unitCode}`);
            fetchAssigned();
        } catch (err) {
            alert("Failed to remove unit");
        }
    };

    return (
        <Box mt={4} p={2} border="1px solid #ddd" borderRadius={2}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Assigned Units (Supervisor)</Typography>
                <Button startIcon={<Add />} variant="outlined" size="small" onClick={() => setOpen(true)}>Assign Unit</Button>
            </Box>

            {assignedUnits.length === 0 ? (
                <Typography color="text.secondary">No additional units assigned.</Typography>
            ) : (
                <List dense>
                    {assignedUnits.map((u) => (
                        <ListItem key={u.id} divider>
                            <ListItemText primary={u.unit_code} />
                            <ListItemSecondaryAction>
                                <IconButton edge="end" color="error" onClick={() => handleRemove(u.unit_code)}>
                                    <Delete />
                                </IconButton>
                            </ListItemSecondaryAction>
                        </ListItem>
                    ))}
                </List>
            )}

            {/* DIALOG */}
            <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Assign Unit</DialogTitle>
                <DialogContent>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    <FormControl fullWidth sx={{ mt: 1 }}>
                        <InputLabel>Select Unit</InputLabel>
                        <Select value={selectedUnit} label="Select Unit" onChange={(e) => setSelectedUnit(e.target.value)}>
                            {availableUnits.map(unit => (
                                <MenuItem key={unit.id} value={unit.code}>
                                    {unit.code} ({unit.name})
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>Cancel</Button>
                    <Button onClick={handleAdd} variant="contained">Assign</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
