"use client";
import { classService } from "../../Service/classesService";
import { userService } from "../../Service/userService";
import {subjectsService } from "../../Service/subjectsService";
import {timetableService} from "../../Service/timetableService";  
import { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "sonner";
import Chart from "chart.js/auto";
import {
  Box,
  Grid,
  Typography,
  Paper,
  Button,
  TextField,
  CircularProgress,
  Stack,
  Card,
  CardContent,
} from "@mui/material";
import axios from "axios";
import {
  People as UsersIcon,
  School as GraduationCapIcon,
  Book as BookOpenIcon,
  CalendarMonth as CalendarIcon,
  TrendingUp as TrendingUpIcon,
  Apartment as SchoolIcon,
  CheckCircle as UserCheckIcon,
  Cancel as UserXIcon,
  BarChart as BarChart3Icon,
  AccessTime as ClockIcon,
  TrendingDown as TrendingDownIcon,
} from "@mui/icons-material";

interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  totalSubjects: number;
  totalLessons: number;
  studentsWithClass: number;
  studentsWithoutClass: number;
  teachersWithClass: number;
  teachersWithoutClass: number;
  lessonsWithoutTeacher: number;
  averageLessonsPerClass: number;
  classDistribution: { className: string; studentCount: number }[];
  classLessonDistribution: { className: string; lessonCount: number }[];
  subjectDistribution: { subjectName: string; count: number }[];
  topBusyTeachers: { teacherName: string; lessonCount: number }[];
  lessonsPerDay: number[];
  lessonsPerMonth: { month: string; count: number }[];
}

export default function AdminPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalSubjects: 0,
    totalLessons: 0,
    studentsWithClass: 0,
    studentsWithoutClass: 0,
    teachersWithClass: 0,
    teachersWithoutClass: 0,
    lessonsWithoutTeacher: 0,
    averageLessonsPerClass: 0,
    classDistribution: [],
    classLessonDistribution: [],
    subjectDistribution: [],
    topBusyTeachers: [],
    lessonsPerDay: Array(7).fill(0),
    lessonsPerMonth: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [rawTimetable, setRawTimetable] = useState<any[]>([]);
  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allSubjects, setAllSubjects] = useState<any[]>([]);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  // Canvas refs
  const studentChartRef = useRef<HTMLCanvasElement>(null);
  const teacherChartRef = useRef<HTMLCanvasElement>(null);
  const lessonStatusChartRef = useRef<HTMLCanvasElement>(null);
  const subjectChartRef = useRef<HTMLCanvasElement>(null);
  const topBusyChartRef = useRef<HTMLCanvasElement>(null);
  const monthChartRef = useRef<HTMLCanvasElement>(null);
  const classStudentChartRef = useRef<HTMLCanvasElement>(null);
  const classLessonChartRef = useRef<HTMLCanvasElement>(null);
  const dayChartRef = useRef<HTMLCanvasElement>(null);
  // Chart instances
  const studentChartInstance = useRef<Chart | null>(null);
  const teacherChartInstance = useRef<Chart | null>(null);
  const lessonStatusChartInstance = useRef<Chart | null>(null);
  const subjectChartInstance = useRef<Chart | null>(null);
  const topBusyChartInstance = useRef<Chart | null>(null);
  const monthChartInstance = useRef<Chart | null>(null);
  const classStudentChartInstance = useRef<Chart | null>(null);
  const classLessonChartInstance = useRef<Chart | null>(null);
  const dayChartInstance = useRef<Chart | null>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  const getToken = () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Vui lòng đăng nhập lại!");
      setTimeout(() => (window.location.href = "/login"), 2000);
      return null;
    }
    return token;
  };
  const fetchData = async () => {
    setIsLoading(true);
    const token = getToken();
    if (!token) return;
    try {
      const [usersRes, classesRes, subjectsRes, timetableRes] = await Promise.all([
        userService.getAll(),
        classService.getAll(),
        subjectsService.getAll(),
        timetableService.getAll(),
      ]);
      const usersData = usersRes.data?.data || [];

      const classesData = classesRes.data?.data || [];
      const subjectsData = subjectsRes.data?.data || [];
      const timetableData = timetableRes.data?.data || [];
      setAllUsers(usersData);
      setAllClasses(classesData);
      setAllSubjects(subjectsData);
      setRawTimetable(timetableData);
      calculateAndSetStats(usersData, classesData, subjectsData, timetableData);
    } catch (err) {
      toast.error("Không thể tải dữ liệu thống kê");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  const calculateAndSetStats = (users: any[], classes: any[], subjects: any[], timetable: any[]) => {
    const students = users.filter((u: any) => u.role === "Student");
    const teachers = users.filter((u: any) => u.role === "Teacher");
    const studentsWithClass = students.filter((s: any) => s.classUserName !== null).length;
    const studentsWithoutClass = students.length - studentsWithClass;
    const teachersWithClass = teachers.filter((t: any) => t.classTeacherId && t.classTeacherId.length > 0).length;
    const teachersWithoutClass = teachers.length - teachersWithClass;
    const classDistribution = classes.map((cls: any) => ({
      className: cls.className,
      studentCount: students.filter((s: any) => s.classId === cls.classId).length,
    }));
    const subjectCount: Record<string, number> = {};
    timetable.forEach(t => t.subjectName && (subjectCount[t.subjectName] = (subjectCount[t.subjectName] || 0) + 1));
    const subjectDistribution = Object.entries(subjectCount)
      .map(([k, v]) => ({ subjectName: k, count: v }))
      .sort((a, b) => b.count - a.count);
    const lessonsWithoutTeacher = timetable.filter(t => t.teacherId === "00000000-0000-0000-0000-000000000000").length;
    const averageLessonsPerClass = classes.length > 0 ? timetable.length / classes.length : 0;
    const classLessonDistribution = classes.map(cls => ({
      className: cls.className,
      lessonCount: timetable.filter(t => t.classId === cls.classId).length,
    }));
    const teacherLessonCount: Record<string, number> = {};
    timetable.forEach(t => {
      if (t.teacherId !== "00000000-0000-0000-0000-000000000000" && t.teacherName) {
        teacherLessonCount[t.teacherName] = (teacherLessonCount[t.teacherName] || 0) + 1;
      }
    });
    const topBusyTeachers = Object.entries(teacherLessonCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([teacherName, lessonCount]) => ({ teacherName, lessonCount }));
    const lessonsPerDay = Array(7).fill(0);
    timetable.forEach(t => {
      const d = new Date(t.dayOfWeek);
      if (!isNaN(d.getTime())) {
        const day = d.getDay();
        lessonsPerDay[day === 0 ? 6 : day - 1]++;
      }
    });
    const monthMap: Record<string, number> = {};
    timetable.forEach(t => {
      const d = new Date(t.dayOfWeek);
      if (!isNaN(d.getTime())) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        monthMap[key] = (monthMap[key] || 0) + 1;
      }
    });
    const lessonsPerMonth = Object.keys(monthMap)
      .sort()
      .map(key => ({
        month: new Date(key + "-01").toLocaleString("vi-VN", { month: "long", year: "numeric" }),
        count: monthMap[key],
      }));
    setStats({
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalClasses: classes.length,
      totalSubjects: subjects.length,
      totalLessons: timetable.length,
      studentsWithClass,
      studentsWithoutClass,
      teachersWithClass,
      teachersWithoutClass,
      lessonsWithoutTeacher,
      averageLessonsPerClass,
      classDistribution,
      classLessonDistribution,
      subjectDistribution,
      topBusyTeachers,
      lessonsPerDay,
      lessonsPerMonth,
    });
  };
  useEffect(() => {
    if (!rawTimetable.length || !allClasses.length || !allUsers.length || !allSubjects.length) return;
    let filtered = rawTimetable;
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate + "T00:00:00") : null;
      const end = endDate ? new Date(endDate + "T23:59:59.999") : null;
      filtered = rawTimetable.filter(t => {
        const d = new Date(t.dayOfWeek);
        if (isNaN(d.getTime())) return false;
        if (start && end) return d >= start && d <= end;
        if (start) return d >= start;
        if (end) return d <= end;
        return true;
      });
    }
    calculateAndSetStats(allUsers, allClasses, allSubjects, filtered);
  }, [startDate, endDate, rawTimetable, allClasses, allUsers, allSubjects]);
  useEffect(() => {
    fetchData();
  }, []);
  useEffect(() => {
    if (isLoading) return;
    const destroyAll = () => {
      [
        studentChartInstance,
        teacherChartInstance,
        lessonStatusChartInstance,
        subjectChartInstance,
        topBusyChartInstance,
        monthChartInstance,
        classStudentChartInstance,
        classLessonChartInstance,
        dayChartInstance,
      ].forEach(inst => inst.current?.destroy());
    };
    destroyAll();
    if (studentChartRef.current) {
      const ctx = studentChartRef.current.getContext("2d");
      if (ctx) {
        studentChartInstance.current = new Chart(ctx, {
          type: "doughnut",
          data: {
            labels: ["Đã có lớp", "Chưa có lớp"],
            datasets: [{ data: [stats.studentsWithClass, stats.studentsWithoutClass], backgroundColor: ["#10b981", "#f59e0b"], borderWidth: 0 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } },
        });
      }
    }
    if (teacherChartRef.current) {
      const ctx = teacherChartRef.current.getContext("2d");
      if (ctx) {
        teacherChartInstance.current = new Chart(ctx, {
          type: "pie",
          data: {
            labels: ["Có lớp CN", "Chưa có lớp"],
            datasets: [{ data: [stats.teachersWithClass, stats.teachersWithoutClass], backgroundColor: ["#3b82f6", "#ef4444"], borderWidth: 0 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } },
        });
      }
    }
    if (lessonStatusChartRef.current) {
      const ctx = lessonStatusChartRef.current.getContext("2d");
      if (ctx) {
        lessonStatusChartInstance.current = new Chart(ctx, {
          type: "doughnut",
          data: {
            labels: ["Đã có GV", "Chưa có GV"],
            datasets: [{ data: [stats.totalLessons - stats.lessonsWithoutTeacher, stats.lessonsWithoutTeacher], backgroundColor: ["#10b981", "#ef4444"], borderWidth: 0 }],
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } },
        });
      }
    }
    if (subjectChartRef.current && stats.subjectDistribution.length > 0) {
      const ctx = subjectChartRef.current.getContext("2d");
      if (ctx) {
        subjectChartInstance.current = new Chart(ctx, {
          type: "doughnut",
          data: {
            labels: stats.subjectDistribution.map(s => s.subjectName),
            datasets: [{
              data: stats.subjectDistribution.map(s => s.count),
              backgroundColor: [
                "#FF6384", 
                "#36A2EB", 
                "#FFCE56", 
                "#4BC0C0", 
                "#9966FF", 
                "#FF9F40", 
                "#FFCD56", 
                "#C9CBCF", 
                "#00FF7F", 
                "#FF4500", 
                "#DA70D6", 
                "#32CD32"],
              borderWidth: 0,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "right" } },
          },
        });
      }
    }
    if (topBusyChartRef.current && stats.topBusyTeachers.length > 0) {
      const ctx = topBusyChartRef.current.getContext("2d");
      if (ctx) {
        topBusyChartInstance.current = new Chart(ctx, {
          type: "bar",
          data: {
            labels: stats.topBusyTeachers.map(t => t.teacherName),
            datasets: [{
              label: "Số tiết",
              data: stats.topBusyTeachers.map(t => t.lessonCount),
              backgroundColor: "#8b5cf6",
              borderRadius: 8,
            }],
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
          },
        });
      }
    }
    if (monthChartRef.current && stats.lessonsPerMonth.length > 0) {
      const ctx = monthChartRef.current.getContext("2d");
      if (ctx) {
        monthChartInstance.current = new Chart(ctx, {
          type: "line",
          data: {
            labels: stats.lessonsPerMonth.map(m => m.month),
            datasets: [{
              label: "Tiết học",
              data: stats.lessonsPerMonth.map(m => m.count),
              borderColor: "#14b8a6",
              backgroundColor: "rgba(20, 184, 166, 0.15)",
              tension: 0.4,
              fill: true,
              pointRadius: 6,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          },
        });
      }
    }
    if (classStudentChartRef.current && stats.classDistribution.length > 0) {
      const ctx = classStudentChartRef.current.getContext("2d");
      if (ctx) {
        classStudentChartInstance.current = new Chart(ctx, {
          type: "bar",
          data: {
            labels: stats.classDistribution.map(c => c.className),
            datasets: [{
              label: "Số HS",
              data: stats.classDistribution.map(c => c.studentCount),
              backgroundColor: "rgba(59, 130, 246, 0.8)",
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
          },
        });
      }
    }
    if (classLessonChartRef.current && stats.classLessonDistribution.length > 0) {
      const ctx = classLessonChartRef.current.getContext("2d");
      if (ctx) {
        classLessonChartInstance.current = new Chart(ctx, {
          type: "bar",
          data: {
            labels: stats.classLessonDistribution.map(c => c.className),
            datasets: [{
              label: "Số tiết",
              data: stats.classLessonDistribution.map(c => c.lessonCount),
              backgroundColor: "rgba(16, 185, 129, 0.8)",
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          },
        });
      }
    }
    if (dayChartRef.current) {
      const ctx = dayChartRef.current.getContext("2d");
      if (ctx) {
        dayChartInstance.current = new Chart(ctx, {
          type: "bar",
          data: {
            labels: ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"],
            datasets: [{
              label: "Số tiết",
              data: stats.lessonsPerDay,
              backgroundColor: "rgba(139, 92, 246, 0.8)",
              borderRadius: 8,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          },
        });
      }
    }
    return destroyAll;
  }, [stats, isLoading]);
  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          background: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={48} color="primary" />
          <Typography variant="h6" color="textSecondary">
            Đang tải dữ liệu thống kê...
          </Typography>
        </Stack>
      </Box>
    );
  }
  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)",
        p: { xs: 2, sm: 4, md: 6 },
      }}
    >
      <Toaster position="top-center" richColors closeButton />
      <Box mb={4}>
        <Grid container spacing={2} alignItems="center" justifyContent="space-between">
          <Grid item xs={12} md={4}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <BarChart3Icon sx={{ fontSize: 40, color: "#2563EB" }} />
              <Typography variant="h4" fontWeight="bold" color="textPrimary">
                Thống kê tổng quan
              </Typography>
            </Stack>
            <Typography variant="body2" color="textSecondary" mt={1}>
              Dashboard quản trị • Năm học 2025-2026
            </Typography>
          </Grid>
          <Grid item xs={12} md={8}>
            <Paper
              elevation={3}
              sx={{
                p: 2,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Typography variant="subtitle1" fontWeight="medium" color="textPrimary">
                Lọc theo thời gian:
              </Typography>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="body2" fontWeight="medium">
                  Từ ngày
                </Typography>
                <TextField
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  size="small"
                  variant="outlined"
                />
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="body2" fontWeight="medium">
                  Đến ngày
                </Typography>
                <TextField
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  size="small"
                  variant="outlined"
                />
              </Stack>
              <Button
                variant="contained"
                color="error"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
              >
                Xóa lọc (Toàn bộ)
              </Button>
              <Typography variant="caption" color="textSecondary">
                Để trống cả hai ô → xem toàn bộ thời gian
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <Card
            elevation={3}
            sx={{
              borderLeft: "4px solid #3B82F6",
              p: 2,
              height: "100%",
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" color="textSecondary" fontWeight="medium">
                    Tổng học sinh
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" color="#2563EB">
                    {stats.totalStudents}
                  </Typography>
                  <Stack direction="row" spacing={2} mt={1}>
                    <Stack direction="row" alignItems="center" spacing={0.5} color="#10B981">
                      <UserCheckIcon fontSize="small" />
                      <Typography variant="body2">{stats.studentsWithClass}</Typography>
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={0.5} color="#F59E0B">
                      <UserXIcon fontSize="small" />
                      <Typography variant="body2">{stats.studentsWithoutClass}</Typography>
                    </Stack>
                  </Stack>
                </Box>
                <Box sx={{ bgcolor: "#EFF6FF", p: 2, borderRadius: 2 }}>
                  <UsersIcon sx={{ fontSize: 32, color: "#2563EB" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <Card
            elevation={3}
            sx={{
              borderLeft: "4px solid #6366F1",
              p: 2,
              height: "100%",
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" color="textSecondary" fontWeight="medium">
                    Tổng giáo viên
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" color="#4F46E5">
                    {stats.totalTeachers}
                  </Typography>
                  <Stack direction="row" spacing={2} mt={1}>
                    <Stack direction="row" alignItems="center" spacing={0.5} color="#3B82F6">
                      <UserCheckIcon fontSize="small" />
                      <Typography variant="body2">{stats.teachersWithClass}</Typography>
                    </Stack>
                    <Stack direction="row" alignItems="center" spacing={0.5} color="#EF4444">
                      <UserXIcon fontSize="small" />
                      <Typography variant="body2">{stats.teachersWithoutClass}</Typography>
                    </Stack>
                  </Stack>
                </Box>
                <Box sx={{ bgcolor: "#EEF2FF", p: 2, borderRadius: 2 }}>
                  <GraduationCapIcon sx={{ fontSize: 32, color: "#4F46E5" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <Card
            elevation={3}
            sx={{
              borderLeft: "4px solid #10B981",
              p: 2,
              height: "100%",
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" color="textSecondary" fontWeight="medium">
                    Tổng lớp học
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" color="#059669">
                    {stats.totalClasses}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" mt={1}>
                    Năm học 2025-2026
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: "#F0FDF4", p: 2, borderRadius: 2 }}>
                  <SchoolIcon sx={{ fontSize: 32, color: "#059669" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <Card
            elevation={3}
            sx={{
              borderLeft: "4px solid #A855F7",
              p: 2,
              height: "100%",
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" color="textSecondary" fontWeight="medium">
                    Tổng môn học
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" color="#7E22CE">
                    {stats.totalSubjects}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" mt={1}>
                    Đang giảng dạy
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: "#FAF5FF", p: 2, borderRadius: 2 }}>
                  <BookOpenIcon sx={{ fontSize: 32, color: "#7E22CE" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <Card
            elevation={3}
            sx={{
              borderLeft: "4px solid #F59E0B",
              p: 2,
              height: "100%",
            }}
          >
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" color="textSecondary" fontWeight="medium">
                    Tổng tiết học
                  </Typography>
                  <Typography variant="h3" fontWeight="bold" color="#D97706">
                    {stats.totalLessons}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" mt={1}>
                    Trong thời khóa biểu
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: "#FFF7ED", p: 2, borderRadius: 2 }}>
                  <ClockIcon sx={{ fontSize: 32, color: "#D97706" }} />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3, height: "100%" }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <UsersIcon sx={{ fontSize: 24, color: "#2563EB" }} />
              <Typography variant="h6" fontWeight="bold">
                Trạng thái học sinh
              </Typography>
            </Stack>
            <Box sx={{ height: 300 }}>
              <canvas ref={studentChartRef} />
            </Box>
            <Grid container spacing={2} mt={2}>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#F0FDF4", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Đã có lớp
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#059669">
                    {stats.studentsWithClass}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#FFFAF0", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Chưa có lớp
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#D97706">
                    {stats.studentsWithoutClass}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3, height: "100%" }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <GraduationCapIcon sx={{ fontSize: 24, color: "#4F46E5" }} />
              <Typography variant="h6" fontWeight="bold">
                Trạng thái giáo viên
              </Typography>
            </Stack>
            <Box sx={{ height: 300 }}>
              <canvas ref={teacherChartRef} />
            </Box>
            <Grid container spacing={2} mt={2}>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#EFF6FF", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Có lớp CN
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#2563EB">
                    {stats.teachersWithClass}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#FEF2F2", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Chưa có lớp
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#EF4444">
                    {stats.teachersWithoutClass}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3, height: "100%" }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <ClockIcon sx={{ fontSize: 24, color: "#D97706" }} />
              <Typography variant="h6" fontWeight="bold">
                Trạng thái tiết học
              </Typography>
            </Stack>
            <Box sx={{ height: 300 }}>
              <canvas ref={lessonStatusChartRef} />
            </Box>
            <Grid container spacing={2} mt={2}>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#F0FDF4", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Đã có GV
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#059669">
                    {stats.totalLessons - stats.lessonsWithoutTeacher}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={6}>
                <Paper elevation={1} sx={{ bgcolor: "#FEF2F2", p: 2, textAlign: "center" }}>
                  <Typography variant="body2" color="textSecondary">
                    Chưa có GV
                  </Typography>
                  <Typography variant="h5" fontWeight="bold" color="#EF4444">
                    {stats.lessonsWithoutTeacher}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <BookOpenIcon sx={{ fontSize: 24, color: "#7E22CE" }} />
              <Typography variant="h6" fontWeight="bold">
                Phân bố môn học ({stats.totalLessons} tiết)
              </Typography>
            </Stack>
            <Box sx={{ height: 300 }}>
              <canvas ref={subjectChartRef} />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <TrendingUpIcon sx={{ fontSize: 24, color: "#7E22CE" }} />
              <Typography variant="h6" fontWeight="bold">
                Top 5 GV dạy nhiều nhất
              </Typography>
            </Stack>
            <Box sx={{ height: 300 }}>
              <canvas ref={topBusyChartRef} />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <CalendarIcon sx={{ fontSize: 24, color: "#0D9488" }} />
              <Typography variant="h6" fontWeight="bold">
                Tiết học theo tháng/năm
              </Typography>
            </Stack>
            {stats.lessonsPerMonth.length > 0 ? (
              <Box sx={{ height: 300 }}>
                <canvas ref={monthChartRef} />
              </Box>
            ) : (
              <Box sx={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Typography color="textSecondary">Không có dữ liệu (chọn khoảng thời gian để xem)</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <SchoolIcon sx={{ fontSize: 24, color: "#059669" }} />
              <Typography variant="h6" fontWeight="bold">
                Phân bố học sinh theo lớp
              </Typography>
            </Stack>
            <Box sx={{ height: 400 }}>
              <canvas ref={classStudentChartRef} />
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <BookOpenIcon sx={{ fontSize: 24, color: "#047857" }} />
              <Typography variant="h6" fontWeight="bold">
                Phân bố tiết học theo lớp
              </Typography>
            </Stack>
            <Box sx={{ height: 400 }}>
              <canvas ref={classLessonChartRef} />
            </Box>
          </Paper>
        </Grid>
      </Grid>
      <Paper elevation={3} sx={{ p: 3, mb: 4 }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={2}>
          <CalendarIcon sx={{ fontSize: 24, color: "#6D28D9" }} />
          <Typography variant="h6" fontWeight="bold">
            Phân bổ tiết học theo ngày trong tuần
          </Typography>
        </Stack>
        <Box sx={{ height: 400 }}>
          <canvas ref={dayChartRef} />
        </Box>
      </Paper>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4} lg={2.4}>
          <Card
            sx={{
              bgcolor: "linear-gradient(to bottom right, #BFDBFE, #C7D2FE)",
              p: 3,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                <TrendingUpIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight="bold">
                  Tỷ lệ HS có lớp
                </Typography>
              </Stack>
              <Typography variant="h3" fontWeight="bold">
                {stats.totalStudents > 0 ? ((stats.studentsWithClass / stats.totalStudents) * 100).toFixed(1) : 0}%
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                {stats.studentsWithClass} / {stats.totalStudents} HS
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4} lg={2.4}>
          <Card
            sx={{
              bgcolor: "linear-gradient(to bottom right, #C7D2FE, #DDD6FE)",
              p: 3,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                <TrendingUpIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight="bold">
                  Tỷ lệ GV có lớp CN
                </Typography>
              </Stack>
              <Typography variant="h3" fontWeight="bold">
                {stats.totalTeachers > 0 ? ((stats.teachersWithClass / stats.totalTeachers) * 100).toFixed(1) : 0}%
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                {stats.teachersWithClass} / {stats.totalTeachers} GV
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4} lg={2.4}>
          <Card
            sx={{
              bgcolor: "linear-gradient(to bottom right, #BBF7D0, #A7F3D0)",
              p: 3,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                <CalendarIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight="bold">
                  TB học sinh/lớp
                </Typography>
              </Stack>
              <Typography variant="h3" fontWeight="bold">
                {stats.totalClasses > 0 ? (stats.totalStudents / stats.totalClasses).toFixed(1) : 0}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Trung bình toàn trường
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4} lg={2.4}>
          <Card
            sx={{
              bgcolor: "linear-gradient(to bottom right, #FDE68A, #FECACA)",
              p: 3,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                <TrendingDownIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight="bold">
                  Tỷ lệ tiết chưa có GV
                </Typography>
              </Stack>
              <Typography variant="h3" fontWeight="bold">
                {stats.totalLessons > 0 ? ((stats.lessonsWithoutTeacher / stats.totalLessons) * 100).toFixed(1) : 0}%
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                {stats.lessonsWithoutTeacher} / {stats.totalLessons} tiết
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4} lg={2.4}>
          <Card
            sx={{
              bgcolor: "linear-gradient(to bottom right, #E9D5FF, #FBCFE8)",
              p: 3,
              borderRadius: 2,
              boxShadow: 3,
            }}
          >
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                <TrendingUpIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight="bold">
                  TB tiết/lớp
                </Typography>
              </Stack>
              <Typography variant="h3" fontWeight="bold">
                {stats.averageLessonsPerClass.toFixed(1)}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Tổng {stats.totalLessons} tiết
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}