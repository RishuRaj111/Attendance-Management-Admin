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
      <Typography variant="h6" color="black">
        {title}
      </Typography>

      <Button variant="contained" color="error" onClick={logout}>
        Logout
      </Button>
    </Box>
  );
}
