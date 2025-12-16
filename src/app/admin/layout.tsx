"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Typography,
  Menu,
  MenuItem,
  Divider,
  IconButton,
  CircularProgress,
  Toolbar,
  AppBar,
  Badge,
  Tooltip,
} from "@mui/material";

import {
  Home,
  BookOpen,
  Calendar,
  Users,
  School,
  LogOut,
  User,
  ChevronDown,
  Bell,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { Toaster } from "sonner";
import { Logout } from "@mui/icons-material";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const [userInfo, setUserInfo] = useState({
    fullName: "",
    username: "",
    email: "",
    role: "",
  });

  const openMenu = Boolean(anchorEl);

  useEffect(() => {
    const userRole = localStorage.getItem("role");
    const fullName = localStorage.getItem("fullName") || "Người dùng";
    const username = localStorage.getItem("username") || "";
    const email = localStorage.getItem("email") || "";

    setRole(userRole);
    setUserInfo({
      fullName,
      username,
      email,
      role:
        userRole === "Admin"
          ? "Quản trị viên"
          : userRole === "Teacher"
          ? "Giáo viên"
          : "Học sinh",
    });

    setIsLoading(false);

    if (!userRole || !["Admin", "Teacher"].includes(userRole)) {
      router.replace("/");
      return;
    }

    // Quyền Teacher
    if (userRole === "Teacher") {
      if (pathname === "/admin" || pathname === "/admin/") {
        router.replace("/admin/timetable");
        return;
      }

      const allowedPaths = ["/admin/timetable", "/admin/users"];
      const isAllowed = allowedPaths.some((p) => pathname.startsWith(p));

      if (!isAllowed) router.replace("/admin/timetable");
    }
  }, [pathname, router]);

  const navItems = [
    { href: "/admin/dashboard", icon: <Home size={20} />, label: "Thống kê", roles: ["Admin"] },
    { href: "/admin/classes", icon: <School size={20} />, label: "Quản lý lớp học", roles: ["Admin"] },
    { href: "/admin/subjects", icon: <BookOpen size={20} />, label: "Quản lý môn học", roles: ["Admin"] },
    { href: "/admin/timetable", icon: <Calendar size={20} />, label: "Thời khóa biểu", roles: ["Admin", "Teacher"] },
    { href: "/admin/userTeacher", icon: <Users size={20} />, label: "Quản lý giáo viên", roles: ["Admin"] },
    { href: "/admin/users", icon: <Users size={20} />, label: "Quản lý học sinh", roles: ["Admin", "Teacher"] },
  ].filter((item) => role && item.roles.includes(role));

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    router.replace("/");
  };

  if (isLoading) {
    return (
      <Box 
        display="flex" 
        height="100vh" 
        alignItems="center" 
        justifyContent="center"
        sx={{
          background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
        }}
      >
        <CircularProgress sx={{ color: "white" }} size={60} />
      </Box>
    );
  }

  return (
    <>
      {/* AppBar - Thanh top hiện đại */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: `calc(100% - 280px)`,
          ml: "280px",
          background: "white",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between", py: 1.5 }}>
          <Box>
            <Typography variant="h5" fontWeight="700" color="#1e40af">
              {pathname === "/admin/dashboard" ? "Bảng điều khiển" :
               pathname.includes("/classes") ? "Quản lý lớp học" :
               pathname.includes("/subjects") ? "Quản lý môn học" :
               pathname.includes("/timetable") ? "Thời khóa biểu" :
               pathname.includes("/userTeacher") ? "Quản lý giáo viên" :
               pathname.includes("/users") ? "Quản lý học sinh" : 
               pathname.includes("/personal") ? "Thông tin cá nhân" : "Hệ thống" } 
            </Typography>
            <Typography variant="caption" color="#6b7280">
              Chào mừng trở lại, {userInfo.fullName}
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={2}>
            {/* Notification Bell */}
            <Tooltip title="Thông báo" arrow>
              <IconButton 
                sx={{ 
                  bgcolor: "#eff6ff",
                  width: 44,
                  height: 44,
                  "&:hover": { 
                    bgcolor: "#dbeafe",
                    transform: "scale(1.05)",
                  },
                  transition: "all 0.2s",
                }}
              >
                <Badge badgeContent={3} color="error">
                  <Bell size={20} color="#1e40af" />
                </Badge>
              </IconButton>
            </Tooltip>

            {/* Settings */}
            <Tooltip title="Cài đặt" arrow>
              <IconButton 
                sx={{ 
                  bgcolor: "#eff6ff",
                  width: 44,
                  height: 44,
                  "&:hover": { 
                    bgcolor: "#dbeafe",
                    transform: "rotate(90deg)",
                  },
                  transition: "all 0.3s",
                }}
              >
                <Settings size={20} color="#1e40af" />
              </IconButton>
            </Tooltip>

            <Divider orientation="vertical" flexItem sx={{ mx: 1, bgcolor: "#e5e7eb" }} />

            {/* User Info */}
            <Box 
              display="flex" 
              alignItems="center" 
              gap={1.5}
              onClick={(e) => setAnchorEl(e.currentTarget)}
              sx={{ 
                cursor: "pointer",
                padding: "8px 16px",
                borderRadius: 3,
                "&:hover": { bgcolor: "#f9fafb" },
                transition: "all 0.2s",
              }}
            >
              <Avatar 
                sx={{ 
                  background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
                  width: 44,
                  height: 44,
                  fontWeight: "bold",
                  fontSize: "1.1rem",
                }}
              >
                {userInfo.fullName.charAt(0).toUpperCase()}
              </Avatar>
              <Box textAlign="left">
                <Typography variant="body2" fontWeight="600" color="#111827">
                  {userInfo.fullName}
                </Typography>
                <Typography variant="caption" color="#6b7280">
                  {userInfo.role}
                </Typography>
              </Box>
              <ChevronDown size={18} color="#9ca3af" />
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Menu User */}
      <Menu 
        anchorEl={anchorEl} 
        open={openMenu} 
        onClose={() => setAnchorEl(null)}
        PaperProps={{
          sx: {
            mt: 1.5,
            borderRadius: 3,
            boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
            minWidth: 240,
            border: "1px solid #e5e7eb",
          }
        }}
      >
        <Box px={2.5} py={2} bgcolor="#eff6ff">
          <Typography variant="subtitle2" fontWeight="600" color="#1e40af">
            {userInfo.fullName}
          </Typography>
          <Typography variant="caption" color="#6b7280">
            {userInfo.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem 
          component={Link} 
          href="/personal"
          sx={{ 
            py: 1.5, 
            px: 2.5,
            gap: 1.5,
            "&:hover": {
              bgcolor: "#eff6ff",
            }
          }}
        >
          <User size={18} color="#6b7280" /> 
          <Typography variant="body2">Thông tin cá nhân</Typography>
        </MenuItem>
        <Divider />
        <MenuItem 
          onClick={handleLogout} 
          sx={{ 
            py: 1.5,
            px: 2.5, 
            gap: 1.5, 
            color: "#ef4444",
            "&:hover": {
              bgcolor: "#fef2f2",
            }
          }}
        >
          <LogOut size={18} /> 
          <Typography variant="body2" fontWeight="500">Đăng xuất</Typography>
        </MenuItem>
      </Menu>

      {/* Sidebar với nền trắng hiện đại */}
      <Drawer
        variant="permanent"
        sx={{
          width: 280,
          "& .MuiDrawer-paper": {
            width: 280,
            background: "white",
            border: "none",
            borderRight: "1px solid #e5e7eb",
            boxShadow: "none",
          },
        }}
      >
        {/* Logo Section */}
        <Box 
          height={180} 
          display="flex" 
          alignItems="center" 
          justifyContent="center"
          flexDirection="column"
          sx={{
            background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: -50,
              right: -50,
              width: 200,
              height: 200,
              background: "rgba(255, 255, 255, 0.1)",
              borderRadius: "50%",
            },
            "&::after": {
              content: '""',
              position: "absolute",
              bottom: -30,
              left: -30,
              width: 150,
              height: 150,
              background: "rgba(255, 255, 255, 0.1)",
              borderRadius: "50%",
            },
          }}
        >
          {/* Logo đẹp với typography */}
          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              textAlign: "center",
            }}
          >
            <Box
              sx={{
                width: "80px",
                height: "80px",
                background: "white",
                borderRadius: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
                margin: "0 auto",
                mb: 2,
              }}
            >
              <School size={40} color="#3b82f6" strokeWidth={2.5} />
            </Box>
            <Typography
              variant="h5"
              fontWeight="800"
              color="white"
              sx={{
                letterSpacing: 0.5,
                textShadow: "0 2px 10px rgba(0, 0, 0, 0.2)",
              }}
            >
              YOOTEK
            </Typography>
            <Typography
              variant="body2"
              fontWeight="300"
              color="rgba(255, 255, 255, 0.9)"
              sx={{
                letterSpacing: 2,
                fontSize: "0.7rem",
              }}
            >
          
            </Typography>
          </Box>
          
          <Box
            sx={{
              mt: 2.5,
              px: 3,
              py: 1,
              background: "rgba(255, 255, 255, 0.2)",
              backdropFilter: "blur(10px)",
              borderRadius: 2,
              position: "relative",
              zIndex: 1,
            }}
          >
            <Typography 
              variant="subtitle2" 
              fontWeight="700" 
              color="white"
              sx={{ 
                letterSpacing: 1.5,
                textTransform: "uppercase",
                fontSize: "0.75rem",
                textAlign: "center",
              }}
            >
              {role === "Admin" ? "Quản trị viên" : "Giáo viên"}
            </Typography>
          </Box>
        </Box>

        {/* Sidebar Menu */}
        <List sx={{ px: 2, py: 3 }}>
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);

            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                sx={{
                  mb: 1,
                  borderRadius: 2.5,
                  py: 1.5,
                  px: 2,
                  background: active 
                    ? "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)" 
                    : "transparent",
                  color: active ? "white" : "#4b5563",
                  position: "relative",
                  overflow: "hidden",
                  boxShadow: active ? "0 4px 12px rgba(59, 130, 246, 0.3)" : "none",
                  "&:hover": {
                    background: active
                      ? "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)"
                      : "#eff6ff",
                    color: active ? "white" : "#1e40af",
                    transform: "translateX(4px)",
                  },
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    left: 0,
                    top: "50%",
                    transform: "translateY(-50%)",
                    height: "60%",
                    width: active ? "4px" : "0",
                    background: "white",
                    borderRadius: "0 4px 4px 0",
                    transition: "width 0.3s",
                  },
                  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                <ListItemIcon 
                  sx={{ 
                    color: active ? "white" : "#6b7280",
                    minWidth: 40,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ 
                    fontWeight: active ? 600 : 500,
                    fontSize: "0.9rem",
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Box flexGrow={1} />

        {/* Footer */}
        <Box 
          textAlign="center" 
          p={3}
          sx={{
            borderTop: "1px solid #e5e7eb",
            background: "#f9fafb",
          }}
        >
          <Typography variant="caption" color="#6b7280" fontWeight="600">
            © 2025 Yootek Education
          </Typography>
          <Typography variant="caption" display="block" color="#9ca3af" sx={{ mt: 0.5 }}>
            All rights reserved
          </Typography>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box 
        ml="280px" 
        mt="80px" 
        p={4}
        sx={{
          minHeight: "calc(100vh - 80px)",

        }}
      >
        {children}
      </Box>

      <Toaster position="top-center" richColors />
    </>
  );
}