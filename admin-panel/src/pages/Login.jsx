import { useState, useContext, useEffect } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  IconButton,
  InputAdornment,
  Alert,
  Fade
} from "@mui/material";

import { Visibility, VisibilityOff } from "@mui/icons-material";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login, admin } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (admin) {
      if (admin.role === 'supervisor') {
        navigate("/supervisor/dashboard");
      } else {
        navigate("/dashboard");
      }
    }
  }, [admin, navigate]);

  const handleLogin = async () => {
    setError("");

    if (!email || !password) {
      setError("Email and password are required.");
      return;
    }

    const res = await login(email, password);

    if (!res.success) {
      setError(res.message);
    }
  };

  return (
    <Box
      sx={{
        height: "100vh",
        background: "linear-gradient(135deg, #0072ff, #00c6ff)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        p: 2,
      }}
    >
      <Fade in timeout={600}>
        <Paper
          elevation={6}
          sx={{
            width: 400,
            p: 5,
            borderRadius: 3,
            textAlign: "center",
            backdropFilter: "blur(6px)",
          }}
        >
          <Typography variant="h4" fontWeight={700} mb={2}>
            Login
          </Typography>

          <Typography variant="body2" color="text.secondary" mb={3}>
            Sign in to access the admin dashboard
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TextField
            label="Email Address"
            fullWidth
            variant="outlined"
            sx={{ mb: 2 }}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            label="Password"
            fullWidth
            variant="outlined"
            type={showPass ? "text" : "password"}
            sx={{ mb: 3 }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowPass(!showPass)}>
                    {showPass ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Button
            fullWidth
            variant="contained"
            size="large"
            sx={{
              py: 1.4,
              background: "#007bff",
              fontSize: "16px",
              fontWeight: 600,
              ":hover": { background: "#0063cc" },
            }}
            onClick={handleLogin}
          >
            Login
          </Button>
        </Paper>
      </Fade>
    </Box>
  );
}
