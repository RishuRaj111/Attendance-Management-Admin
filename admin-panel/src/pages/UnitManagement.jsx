import React, { useEffect, useState } from "react";
import api from "../api/axiosInstance";
import {
    Box, Paper, Typography, Button, Table, TableHead, TableRow, TableCell, TableBody,
    Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton, Alert, CircularProgress, Grid, Stack, Chip
} from "@mui/material";
import { Edit, Delete, Add } from "@mui/icons-material";

export default function UnitManagement() {
    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editingUnit, setEditingUnit] = useState(null);
    const [formData, setFormData] = useState({ name: "", code: "", latitude: "", longitude: "", address: "" });
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchUnits();
    }, []);

    const fetchUnits = async () => {
        setLoading(true);
        try {
            const res = await api.get("/api/admin/units");
            setUnits(res.data.units || []);
        } catch (err) {
            console.error("Failed to load units", err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenObj = (unit = null) => {
        setError(null);
        if (unit) {
            setEditingUnit(unit);
            setFormData({ name: unit.name, code: unit.code, latitude: unit.latitude, longitude: unit.longitude, address: unit.address || "" });
        } else {
            setEditingUnit(null);
            setFormData({ name: "", code: "", latitude: "", longitude: "", address: "" });
        }
        setOpen(true);
    };

    const handleClose = () => setOpen(false);

    const handleSubmit = async () => {
        setError(null);
        if (!formData.name || !formData.code || !formData.latitude || !formData.longitude) {
            setError("Name, Code, Latitude, and Longitude are required.");
            return;
        }

        try {
            if (editingUnit) {
                await api.put(`/api/admin/units/${editingUnit.id}`, formData);
            } else {
                await api.post("/api/admin/units", formData);
            }
            fetchUnits();
            handleClose();
        } catch (err) {
            setError(err.response?.data?.message || "Operation failed.");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this unit?")) return;
        try {
            await api.delete(`/api/admin/units/${id}`);
            fetchUnits();
        } catch (err) {
            alert("Failed to delete unit");
        }
    };

    return (
        <Box>
            <Stack spacing={1} mb={3}>
                <Typography variant="h5">Unit Management</Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip label={`Units: ${units.length}`} color="primary" variant="outlined" />
                    <Chip label="Manage geofenced locations" variant="outlined" />
                </Stack>
            </Stack>

            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Typography variant="body2" color="text.secondary">
                    Create, edit, and remove office units used by attendance and supervisor access.
                </Typography>
                <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenObj()}>Add Unit</Button>
            </Box>

            <Paper sx={{ overflow: "hidden" }}>
                {loading ? (
                    <Box p={3} textAlign="center"><CircularProgress /></Box>
                ) : (
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Name</TableCell>
                                <TableCell>Code</TableCell>
                                <TableCell>Location (Lat, Lng)</TableCell>
                                <TableCell>Address</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {units.map((u) => (
                                <TableRow
                                    key={u.id}
                                    sx={{
                                        "&:nth-of-type(odd)": { backgroundColor: "rgba(0, 0, 0, 0.015)" },
                                    }}
                                >
                                    <TableCell>{u.name}</TableCell>
                                    <TableCell>
                                        <Chip label={u.code} size="small" variant="outlined" />
                                    </TableCell>
                                    <TableCell>{u.latitude}, {u.longitude}</TableCell>
                                    <TableCell>{u.address}</TableCell>
                                    <TableCell align="right">
                                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                                            <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => handleOpenObj(u)}>
                                                Edit
                                            </Button>
                                            <Button size="small" variant="outlined" color="error" startIcon={<Delete />} onClick={() => handleDelete(u.id)}>
                                                Delete
                                            </Button>
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {units.length === 0 && (
                                <TableRow><TableCell colSpan={5} align="center">No units found.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </Paper>

            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>{editingUnit ? "Edit Unit" : "Add Unit"}</DialogTitle>
                <DialogContent>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    <Grid container spacing={2} mt={0.5}>
                        <Grid item xs={6}>
                            <TextField label="Unit Name" fullWidth value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField label="Unit Code" fullWidth value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField label="Latitude" type="number" fullWidth value={formData.latitude} onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField label="Longitude" type="number" fullWidth value={formData.longitude} onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField label="Address (Optional)" fullWidth multiline rows={2} value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Cancel</Button>
                    <Button onClick={handleSubmit} variant="contained">{editingUnit ? "Update" : "Create"}</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
