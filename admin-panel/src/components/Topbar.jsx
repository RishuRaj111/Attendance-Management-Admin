import { Box, Button, Typography } from "@mui/material";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { useLocation } from "react-router-dom";

export default function Topbar() {
  const { logout } = useContext(AuthContext);
  const location = useLocation();

  // MAP ROUTES TO TITLES
  const TITLES = {
    "/dashboard": "Dashboard",
    "/employees": "Employees",
    "/attendance/present": "Present Today",
  };

  // DYNAMIC TITLE FALLBACK
  const title = TITLES[location.pathname] || "Admin Panel";
  const { user } = useContext(AuthContext);

  return (
    <Box
      sx={{
        height: 60,
        background: "#f5f5f5",
        px: 3,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid #ddd",
      }}
    >
      <Box display="flex" alignItems="center" gap={2}>
        <Typography variant="h6" color="black">
          {title}
        </Typography>
        {user?.role && (
          <Typography variant="caption" sx={{ bgcolor: user.role === 'admin' ? 'primary.main' : 'secondary.main', color: 'white', px: 1, py: 0.5, borderRadius: 1, textTransform: 'uppercase' }}>
            {user.role}
          </Typography>
        )}
      </Box>

      <Button variant="contained" color="error" onClick={logout}>
        Logout
      </Button>
    </Box>
  );
}
