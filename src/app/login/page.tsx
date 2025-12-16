"use client";

import { useState, useEffect } from "react";
import { toast, Toaster } from "sonner";
import { useRouter } from "next/navigation";
import axios from "axios";

import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  Person as PersonIcon,
  Lock as LockIcon,
  School as GraduationCapIcon,
  Visibility as EyeIcon,
  VisibilityOff as EyeOffIcon,
} from "@mui/icons-material";
import Link from "@mui/material/Link";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState(""); // người dùng nhập tài khoản (dùng làm email cho API mới)
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  useEffect(() => {
    const savedUsername = localStorage.getItem("rememberedUsername");
    if (savedUsername) {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Bước 1: Đăng nhập → lấy accessToken
      const loginRes = await axios.post(
        "https://localhost:7150/login",
        {
          email: username,
          password: password,
          twoFactorCode: "",
          twoFactorRecoveryCode: "",
        },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        }
      );

      const loginData = loginRes.data;
      if (!loginData || !loginData.accessToken) {
        throw new Error(loginData.message || "Đăng nhập thất bại!");
      }

      const accessToken = loginData.accessToken;
      const expiresIn = loginData.expiresIn || 3600;

      // Lưu token tạm thời
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("tokenExpires", String(Date.now() + expiresIn * 1000));
      localStorage.setItem("refreshToken", loginData.refreshToken || "");

      // Bước 2: Lấy thông tin user từ token (username, fullName, role...)
      const userInfoRes = await axios.post(
        "https://localhost:7150/api/Token/get-username",
        {
          accessToken: accessToken,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            // Gửi cả header Authorization để chắc chắn backend nhận được token
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const userInfoData = userInfoRes.data;
      if (!userInfoData.success || !userInfoData.data) {
        throw new Error(userInfoData.message || "Token không hợp lệ");
      }

      const user = userInfoData.data;

      // Lưu thông tin user vào localStorage
      localStorage.setItem("username", user.username || username);
      localStorage.setItem("fullName", user.fullName || "");
      localStorage.setItem("role", user.role || ""); // role hoặc RoleName đều được

      // Remember me
      if (rememberMe) {
        localStorage.setItem("rememberedUsername", username);
      } else {
        localStorage.removeItem("rememberedUsername");
      }

      toast.success("Đăng nhập thành công!");

      // Redirect theo role (giống logic cũ)
      if (user.role === "Student") {
        router.push("/user/timetableuser");
      } else if (user.role === "Admin" || user.role === "Teacher") {
        router.push("/admin");
      } else {
        router.push("/");
      }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      let msg = err.response?.data?.message || err.message || "Đã có lỗi xảy ra!";

      if (err.code === "ERR_NETWORK") {
        msg = "Không thể kết nối đến server. Backend đang tắt?";
      }

      setError(msg);
      toast.error(msg);

      // Nếu lỗi thì xóa token khỏi localStorage để tránh trạng thái nửa vời
      localStorage.removeItem("accessToken");
      localStorage.removeItem("tokenExpires");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("username");
      localStorage.removeItem("fullName");
      localStorage.removeItem("role");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background blobs giữ nguyên */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: "80px",
            left: "40px",
            width: "288px",
            height: "288px",
            bgcolor: "#93C5FD",
            borderRadius: "50%",
            filter: "blur(96px)",
            opacity: 0.4,
            animation: "blob 7s infinite",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            top: "160px",
            right: "40px",
            width: "320px",
            height: "320px",
            bgcolor: "#D8B4FE",
            borderRadius: "50%",
            filter: "blur(96px)",
            opacity: 0.4,
            animation: "blob 7s infinite 2s",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            bottom: "40px",
            left: "33%",
            width: "288px",
            height: "288px",
            bgcolor: "#A5B4FC",
            borderRadius: "50%",
            filter: "blur(96px)",
            opacity: 0.4,
            animation: "blob 7s infinite 4s",
          }}
        />
      </Box>

      <Box
        sx={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          maxWidth: "sm",
        }}
      >
        <Paper
          elevation={6}
          sx={{
            bgcolor: "white",
            opacity: 0.95,
            backdropFilter: "blur(24px)",
            borderRadius: 4,
            p: 4,
            border: "1px solid rgba(255, 255, 255, 0.2)",
          }}
        >
          <Stack alignItems="center" mb={4}>
            <Box
              sx={{
                bgcolor: "linear-gradient(to bottom right, #3B82F6, #6366F1)",
                p: 2.5,
                borderRadius: 3,
                boxShadow: 3,
                mb: 2,
              }}
            >
              <GraduationCapIcon sx={{ fontSize: 44, color: "white" }} />
            </Box>
            <Typography variant="h3" fontWeight="bold" color="textPrimary" mb={1}>
              Đăng Nhập
            </Typography>
            <Typography variant="body1" color="textSecondary">
              Yootek Education Admin
            </Typography>
          </Stack>

          <form onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                label="Tài khoản"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                fullWidth
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                label="Mật khẩu"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                fullWidth
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockIcon color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    color="primary"
                  />
                }
                label="Ghi nhớ đăng nhập"
              />

              {error && (
                <Typography color="error" variant="body2" align="center">
                  {error}
                </Typography>
              )}

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={isLoading}
                fullWidth
                size="large"
              >
                {isLoading ? <CircularProgress size={24} color="inherit" /> : "Đăng nhập ngay"}
              </Button>
            </Stack>
          </form>

          <Typography variant="body2" align="center" mt={4}>
            <Link href="/" sx={{ color: "textSecondary", textDecoration: "none", "&:hover": { color: "textPrimary" } }}>
              ← Quay lại trang chủ
            </Link>
          </Typography>
        </Paper>
      </Box>

      <Toaster position="top-center" richColors />
    </Box>
  );
}