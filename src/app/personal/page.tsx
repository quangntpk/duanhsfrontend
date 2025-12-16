"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  Paper,
  Avatar,
  Stack,
  IconButton,
  InputAdornment,
} from "@mui/material";
import Grid from "@mui/material/Unstable_Grid2";
import PersonIcon from "@mui/icons-material/Person";
import MailIcon from "@mui/icons-material/Mail";
import SaveIcon from "@mui/icons-material/Save";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import RefreshIcon from "@mui/icons-material/Refresh";
import CloseIcon from "@mui/icons-material/Close";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SchoolIcon from "@mui/icons-material/School";
import { toast, Toaster } from "sonner";
import axios from "axios";
import { userService } from "../Service/userService";


interface UserData {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  role: string;
  classId?: string | null;
  className?: string | null;
  homeroomClasses?: string[];
}
type ApiResult<T = any> = {
  success: boolean;
  data?: T;
  message?: string;
};
function parseJwt(token: string | null) {
  if (!token) return null;
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}
export default function PersonalPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [formData, setFormData] = useState({
    username: "",
    fullName: "",
    email: "",
  });
  const [passwordData, setPasswordData] = useState({
    resetCode: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const getToken = () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Vui lòng đăng nhập lại!");
      setTimeout(() => (window.location.href = "/login"), 2000);
      return null;
    }
    return token;
  };
  const fetchUserData = async () => {
    setIsLoading(true);
    const token = getToken();
    if (!token) return setIsLoading(false);
    try {
      const res = await userService.getAll();
      if (!res.data) {
        if (res.status === 401) {
          toast.error("Phiên đăng nhập hết hạn!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "/login";
          }, 2000);
        }
        throw new Error("Không lấy được dữ liệu người dùng");
      }
      const result: ApiResult<any[]> = res.data;
      if (!result.success) {
        toast.error(result.message || "Lỗi khi lấy dữ liệu người dùng");
        return;
      }
      const users = result.data || [];
      setAllUsers(users);
      const storedUsername = localStorage.getItem("username");
      const user = users.find((u: any) => u.username === storedUsername);
      if (!user) {
        toast.error("Không tìm thấy thông tin tài khoản");
        return;
      }
      setUserData({
        userId: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        classId: user.classId ?? null,
        className: user.classUserName ?? null,
        homeroomClasses: user.classTeacherName ?? [],
      });
      setFormData({
        username: user.username,
        fullName: user.fullName,
        email: user.email,
      });
    } catch (err) {
      console.error(err);
      toast.error("Không thể kết nối đến server");
    } finally {
      setIsLoading(false);
    }
  };
  useEffect(() => {
    fetchUserData();
  }, []);
  const validateEmailGmail = (email: string) => {
    return /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(email);
  };
  const handleUpdateProfile = async () => {
    if (!userData) return;
    const trimmedUsername = formData.username.trim();
    const trimmedFullName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    if (!trimmedUsername || !trimmedFullName || !trimmedEmail) {
      toast.warning("Vui lòng điền đầy đủ thông tin!");
      return;
    }
    if (trimmedUsername.includes(" ")) {
      toast.error("Username không được chứa khoảng trắng!");
      return;
    }
    if (trimmedUsername.length < 6) {
      toast.error("Username phải ≥ 6 ký tự!");
      return;
    }
    if (!validateEmailGmail(trimmedEmail)) {
      toast.error("Email phải đúng định dạng @gmail.com!");
      return;
    }
    if (trimmedUsername !== userData.username) {
      const exists = allUsers.some((u) => u.username === trimmedUsername && u.id !== userData.userId);
      if (exists) {
        toast.error("Username đã tồn tại!");
        return;
      }
    }
    const token = getToken();
    if (!token) return;
    try {
      const body = {
        userId: userData.userId,
        username: trimmedUsername,
        fullName: trimmedFullName,
        email: trimmedEmail,
        roleName: userData.role,
        classId: userData.classId ?? "00000000-0000-0000-0000-000000000000",
        passwordHash: "",
      };
      const res = await userService.update(body);
      if (!res.data) {
        if (res.status === 401) {
          toast.error("Phiên đăng nhập hết hạn!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "/login";
          }, 2000);
        }
        throw new Error("Cập nhật thất bại");
      }
      const result = res.data;
      if (result.success) {
        toast.success("Cập nhật thông tin thành công! Nếu đổi username, vui lòng đăng nhập lại.");
        if (trimmedUsername !== userData.username) {
          localStorage.removeItem("accessToken");
          setTimeout(() => (window.location.href = "/login"), 800);
        } else {
          await fetchUserData();
        }
      } else {
        toast.error(result.message || "Cập nhật thất bại");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi cập nhật thông tin");
    }
  };
  const handleSendResetCode = async () => {
    if (!userData?.email) return;
    try {
      const res = await axios.post(`${API_URL}/forgotPassword`, { email: userData.email }, {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.data) {
        if (res.status === 401) {
          toast.error("Phiên đăng nhập hết hạn!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "/login";
          }, 2000);
        }
        throw new Error("Gửi mã thất bại");
      }
      const result = res.data;
      if (result.success) {
        toast.success("Mã xác thực đã gửi đến email của bạn!");
      } else {
        toast.error(result.message || "Gửi mã thất bại");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi gửi mã xác thực");
    }
  };
  const handleChangePassword = async () => {
    if (!userData) return;
    const trimmedResetCode = passwordData.resetCode.trim();
    const trimmedNewPassword = passwordData.newPassword.trim();
    const trimmedConfirmPassword = passwordData.confirmPassword.trim();
    if (!trimmedResetCode || !trimmedNewPassword || !trimmedConfirmPassword) {
      toast.warning("Vui lòng điền đầy đủ thông tin!");
      return;
    }
    if (trimmedNewPassword !== trimmedConfirmPassword) {
      toast.error("Mật khẩu mới không khớp!");
      return;
    }
    if (trimmedNewPassword.length < 6) {
      toast.error("Mật khẩu mới phải ≥ 6 ký tự!");
      return;
    }
    const token = getToken();
    if (!token) return;
    try {
      const body = {
        email: userData.email,
        resetCode: trimmedResetCode,
        newPassword: trimmedNewPassword,
      };
      const res = await axios.post(`${API_URL}/resetPassword`, body, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "*/*",
          "Content-Type": "application/json",
        },
      });
      if (!res.data) {
        if (res.status === 401) {
          toast.error("Phiên đăng nhập hết hạn!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "/login";
          }, 2000);
        }
        throw new Error("Đổi mật khẩu thất bại");
      }
      const result = res.data;
      if (result.success) {
        setPasswordData({ resetCode: "", newPassword: "", confirmPassword: "" });
        setSuccessDialogOpen(true);
      } else {
        toast.error(result.message || "Đổi mật khẩu thất bại");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi đổi mật khẩu");
    }
  };
  const handleSuccessOk = () => {
    setSuccessDialogOpen(false);
    localStorage.removeItem("accessToken");
    window.location.href = "/login";
  };
  const handleBack = () => {
    window.history.back();
  };
  const getRoleName = (r: string) => {
    switch (r) {
      case "Admin":
        return "Admin";
      case "Teacher":
        return "Giáo viên";
      case "Student":
        return "Học sinh";
      default:
        return "Không xác định";
    }
  };
  if (isLoading) {
    return (
      <Box minHeight="100vh" display="flex" alignItems="center" justifyContent="center" sx={{ background: "linear-gradient(180deg,#EFF6FF,#F8FAFF)" }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress color="primary" />
          <Typography>Đang tải thông tin...</Typography>
        </Stack>
      </Box>
    );
  }
  if (!userData) {
    return (
      <Box minHeight="100vh" display="flex" alignItems="center" justifyContent="center" sx={{ background: "linear-gradient(180deg,#EFF6FF,#F8FAFF)" }}>
        <Typography>Không tìm thấy thông tin người dùng.</Typography>
      </Box>
    );
  }
  return (
    <>
      <Toaster position="top-center" richColors closeButton />
      <Box sx={{ minHeight: "100vh", py: 6, background: "linear-gradient(180deg,#EFF6FF,#F8FAFF)" }}>
        <Box maxWidth="1100px" mx="auto" px={2}>
          <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 4 }}>
            <Button startIcon={<ArrowBackIcon />} onClick={handleBack} sx={{ mb: 2 }}>
              Quay về
            </Button>
            <Box display="flex" gap={2} alignItems="center" mb={2}>
              <Avatar sx={{ bgcolor: "primary.main", width: 64, height: 64 }}>
                <PersonIcon />
              </Avatar>
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  Thông Tin Cá Nhân
                </Typography>
                <Typography color="text.secondary">Quản lý thông tin tài khoản của bạn</Typography>
              </Box>
            </Box>
            <Grid container spacing={2}>
              <Grid xs={12} md={6}>
                <Box sx={{ mb: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <PersonIcon color="primary" />
                        <Typography fontWeight={600}>Username</Typography>
                      </Box>
                      <Typography>{userData.username}</Typography>
                    </Stack>
                  </Paper>
                </Box>
                <Box sx={{ mb: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <PersonIcon color="secondary" />
                        <Typography fontWeight={600}>Full name</Typography>
                      </Box>
                      <Typography>{userData.fullName}</Typography>
                    </Stack>
                  </Paper>
                </Box>
                <Box sx={{ mb: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <MailIcon color="success" />
                        <Typography fontWeight={600}>Email</Typography>
                      </Box>
                      <Typography>{userData.email}</Typography>
                    </Stack>
                  </Paper>
                </Box>
                <Box sx={{ mb: 2 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <VpnKeyIcon color="warning" />
                        <Typography fontWeight={600}>Vai trò</Typography>
                      </Box>
                      <Typography>{getRoleName(userData.role)}</Typography>
                    </Stack>
                  </Paper>
                </Box>
                {userData.role === "Student" && userData.className && (
                  <Box sx={{ mb: 2 }}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Stack spacing={1}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <SchoolIcon color="info" />
                          <Typography fontWeight={600}>Lớp học</Typography>
                        </Box>
                        <Typography>{userData.className}</Typography>
                      </Stack>
                    </Paper>
                  </Box>
                )}
                {userData.role === "Teacher" && userData.homeroomClasses && userData.homeroomClasses.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Stack spacing={1}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <SchoolIcon color="info" />
                          <Typography fontWeight={600}>Lớp chủ nhiệm</Typography>
                        </Box>
                        <Typography>{userData.homeroomClasses.join(", ")}</Typography>
                      </Stack>
                    </Paper>
                  </Box>
                )}
              </Grid>
              {/* Edit profile and change password */}
              <Grid xs={12} md={6}>
                <Paper sx={{ p: 2, borderRadius: 2 }}>
                  <Typography variant="h6" fontWeight={700} mb={2}>
                    Sửa Thông Tin
                  </Typography>
                  <Stack spacing={2}>
                    <TextField
                      label="Username"
                      value={formData.username}
                      onChange={(e) => setFormData((s) => ({ ...s, username: e.target.value }))}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="Họ và tên"
                      value={formData.fullName}
                      onChange={(e) => setFormData((s) => ({ ...s, fullName: e.target.value }))}
                      fullWidth
                    />
                    <TextField
                      label="Email"
                      value={formData.email}
                      onChange={(e) => setFormData((s) => ({ ...s, email: e.target.value }))}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <MailIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <Button startIcon={<SaveIcon />} variant="contained" color="primary" onClick={handleUpdateProfile}>
                      Cập nhật thông tin
                    </Button>
                  </Stack>
                </Paper>
                <Paper sx={{ p: 2, borderRadius: 2, mt: 2 }}>
                  <Typography variant="h6" fontWeight={700} mb={2}>
                    Đổi Mật Khẩu
                  </Typography>
                  <Stack spacing={2}>
                    <Button variant="outlined" color="primary" onClick={handleSendResetCode}>
                      Gửi mã xác thực đến email
                    </Button>
                    <TextField
                      label="Mã xác thực"
                      value={passwordData.resetCode}
                      onChange={(e) => setPasswordData((s) => ({ ...s, resetCode: e.target.value }))}
                      fullWidth
                    />
                    <TextField
                      label="Mật khẩu mới"
                      type={showNewPassword ? "text" : "password"}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData((s) => ({ ...s, newPassword: e.target.value }))}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <VpnKeyIcon />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowNewPassword((s) => !s)} edge="end">
                              {showNewPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <TextField
                      label="Xác nhận mật khẩu mới"
                      type={showConfirmPassword ? "text" : "password"}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData((s) => ({ ...s, confirmPassword: e.target.value }))}
                      fullWidth
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <VpnKeyIcon />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowConfirmPassword((s) => !s)} edge="end">
                              {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <Button startIcon={<VpnKeyIcon />} variant="contained" color="secondary" onClick={handleChangePassword}>
                      Đổi mật khẩu
                    </Button>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Box>
      </Box>
      {/* Success Dialog */}
      <Dialog open={successDialogOpen} onClose={() => setSuccessDialogOpen(false)}>
        <DialogTitle>Thành công</DialogTitle>
        <DialogContent>
          <Stack spacing={2} alignItems="center" sx={{ minWidth: 300, py: 1 }}>
            <Avatar sx={{ bgcolor: "success.light", width: 56, height: 56 }}>
              <SaveIcon color="success" />
            </Avatar>
            <Typography>Đổi mật khẩu thành công! Vui lòng đăng nhập lại.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleSuccessOk} variant="contained" color="success">
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}