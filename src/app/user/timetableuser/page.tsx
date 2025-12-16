"use client";

import { useState, useEffect, useMemo } from "react";
import { toast, Toaster } from "sonner";
import {
  Box,
  Button,
  Card,
  CircularProgress,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import {
  AccessTime as ClockIcon,
  AccountCircle as UserCircleIcon,
  CalendarMonth as CalendarIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Close as XIcon,
  FilterList as FilterIcon,
  Logout as LogOutIcon,
  MenuBook as BookOpenIcon,
  Person as UserIcon,
  Refresh as RefreshCwIcon,
  School as SchoolIcon,
} from "@mui/icons-material";

import { classService } from "../../Service/classesService";
import { userService } from "../../Service/userService";
import {subjectsService } from "../../Service/subjectsService";
import {timetableService} from "../../Service/timetableService"; 
interface TimetableItem {
  timetableId: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  dayOfWeek: string;
  period: number;
  startTime: string;
  endTime: string;
}

export default function Timetable() {
  const [timetableData, setTimetableData] = useState<TimetableItem[]>([]);
  const [allTimetableData, setAllTimetableData] = useState<TimetableItem[]>([]);
  const [filteredData, setFilteredData] = useState<TimetableItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [userClassId, setUserClassId] = useState<string | null>(null);
  const [userClassName, setUserClassName] = useState("");

  const [selectedWeek, setSelectedWeek] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);

  const daysOfWeek = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
  const periods = Array.from({ length: 10 }, (_, i) => ({
    period: i + 1,
    label: `Tiết ${i + 1}`,
  }));

  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  const getISOWeek = (date: Date): { year: number; week: number } => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { year: d.getUTCFullYear(), week };
  };

  const getWeekKey = (dateStr: string) => {
    const date = new Date(dateStr);
    const { year, week } = getISOWeek(date);
    return `${year}-W${week.toString().padStart(2, "0")}`;
  };

  const getStartOfISOWeek = (year: number, week: number): Date => {
    let jan1 = new Date(year, 0, 1);
    let day = jan1.getDay();
    let daysOffset = 4 - day;
    let firstThursday = new Date(jan1);
    firstThursday.setDate(firstThursday.getDate() + daysOffset);
    const { week: firstWeek } = getISOWeek(firstThursday);
    let weekNum = week;
    if (firstWeek === 1) {
      weekNum -= 1;
    }
    let result = new Date(firstThursday);
    result.setDate(result.getDate() + weekNum * 7 - 3);
    return result;
  };

  const uniqueWeeks = useMemo(() => {
    return Array.from(new Set(allTimetableData.map((i) => getWeekKey(i.dayOfWeek)))).sort();
  }, [allTimetableData]);

  const groupedData = useMemo(() => {
    const groups = new Map<string, TimetableItem[]>();
    filteredData.forEach((item) => {
      const key = getWeekKey(item.dayOfWeek);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredData]);

  useEffect(() => {
    const accessToken = localStorage.getItem("accessToken");
    const storedRole = localStorage.getItem("role");
    const storedFullName = localStorage.getItem("fullName");
    const storedUsername = localStorage.getItem("username");

    if (!accessToken) {
      window.location.href = "/login";
      return;
    }

    if (storedRole !== "Student") {
      toast.error("Chỉ học sinh mới được xem thời khóa biểu cá nhân!");
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
      return;
    }

    setRole(storedRole || "");
    setFullName(storedFullName || "");
    setUsername(storedUsername || "");

    const fetchUserInfo = async () => {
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
          throw new Error("Không tải được danh sách người dùng");
        }

        const result = res.data;
        if (!result.success) throw new Error(result.message || "Lỗi tải dữ liệu");

        const currentUser = result.data.find((u: any) => u.username === storedUsername);
        if (!currentUser) throw new Error("Không tìm thấy thông tin người dùng");

        setFullName(currentUser.fullName || storedFullName);

        const classId = currentUser.classId;
        const className = currentUser.classUserName;

        setUserClassId(classId);
        setUserClassName(className);

        if (classId && classId !== "00000000-0000-0000-0000-000000000000" && className) {
          await fetchTimetable(classId);
        } else {
          setError("Bạn chưa được phân lớp");
          setIsLoading(false);
        }
      } catch (err: any) {
        toast.error(err.message || "Lỗi tải thông tin người dùng");
        setIsLoading(false);
      }
    };

    fetchUserInfo();
  }, []);

  useEffect(() => {
    if (userClassId && selectedWeek !== "all") {
      fetchTimetable(userClassId);
    } else if (selectedWeek === "all" && allTimetableData.length > 0) {
      setTimetableData(allTimetableData);
      setError(allTimetableData.length === 0 ? "Chưa có thời khóa biểu cho lớp này" : "");
    }
  }, [selectedWeek, userClassId]);

  useEffect(() => {
    let data = timetableData;
    if (selectedDate !== "") {
      data = data.filter((i) => i.dayOfWeek === selectedDate);
    }
    setFilteredData(data);
    setCurrentPage(1);
  }, [timetableData, selectedDate]);

  useEffect(() => {
    if (groupedData.length > 0 && currentPage > groupedData.length) {
      setCurrentPage(groupedData.length);
    } else if (groupedData.length === 0) {
      setCurrentPage(1);
    }
  }, [groupedData.length, currentPage]);

  const fetchTimetable = async (classId: string) => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const params = new URLSearchParams();
      params.append("ClassId", classId);
      if (selectedWeek !== "all") {
        params.append("WeekKey", selectedWeek);
      }
      let url = `${API_URL}/api/Timetable/GetAll`;
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Phiên đăng nhập hết hạn!");
          setTimeout(() => {
            localStorage.clear();
            window.location.href = "/login";
          }, 2000);
        }
        throw new Error("Không tải được thời khóa biểu");
      }

      const result = await res.json();
      if (!result.success) throw new Error(result.message || "Lỗi tải dữ liệu");

      const data = result.data || [];
      if (selectedWeek === "all") {
        setAllTimetableData(data);
      }
      setTimetableData(data);

      if (data.length === 0) {
        setError("Chưa có thời khóa biểu cho lớp này");
      } else {
        setError("");
      }
    } catch (err: any) {
      toast.error(err.message || "Lỗi tải thời khóa biểu");
      setError(err.message || "Lỗi tải thời khóa biểu");
    } finally {
      setIsLoading(false);
    }
  };

  const totalPages = groupedData.length;

  const handleClearFilters = () => {
    setSelectedWeek("all");
    setSelectedDate("");
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const handleGoToProfile = () => {
    window.location.href = "/personal";
  };

  const getWeekDates = (weekKey: string) => {
    const parts = weekKey.split("-W");
    const year = parseInt(parts[0]);
    const weekNum = parseInt(parts[1]);
    const start = getStartOfISOWeek(year, weekNum);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    });
  };

  const getClassForDateAndPeriod = (items: TimetableItem[], date: string, period: number) => {
    return items.find((item) => item.dayOfWeek === date && item.period === period);
  };

  const getSubjectColor = (subjectName: string) => {
    const colors: Record<string, any> = {
      "Toán": { bgcolor: "#EFF6FF", borderColor: "#BFDBFE", color: "#1E40AF" },
      "Vật lý": { bgcolor: "#FEFCE8", borderColor: "#FEF08A", color: "#854D0E" },
      "Hóa": { bgcolor: "#FDF2F8", borderColor: "#FBCFE8", color: "#831843" },
      "Sinh": { bgcolor: "#F0FDFA", borderColor: "#CCFBF1", color: "#0F766E" },
      "Văn": { bgcolor: "#FAF5FF", borderColor: "#EDE9FE", color: "#6B21A8" },
      "Anh": { bgcolor: "#F0FDF4", borderColor: "#BBF7D0", color: "#15803D" },
      "Sử": { bgcolor: "#FFF7ED", borderColor: "#FFEDD5", color: "#9A3412" },
      "Địa": { bgcolor: "#EEF2FF", borderColor: "#C7D2FE", color: "#4338CA" },
      "Tin": { bgcolor: "#ECFEFF", borderColor: "#CFFAFE", color: "#155E75" },
      "Công dân": { bgcolor: "#FEF2F2", borderColor: "#FECACA", color: "#991B1B" },
      "Thể dục": { bgcolor: "#F7FEE7", borderColor: "#D9F99D", color: "#3F6212" },
      "Nhạc": { bgcolor: "#FAF5FF", borderColor: "#F3E8FF", color: "#6B21A8" },
      "Mỹ thuật": { bgcolor: "#FFF1F2", borderColor: "#FFE4E6", color: "#881337" },
    };
    for (const [key, value] of Object.entries(colors)) {
      if (subjectName?.includes(key)) return value;
    }
    return { bgcolor: "#F3F4F6", borderColor: "#D1D5DB", color: "#374151" };
  };

  if (isLoading) {
    return (
      <Box sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <Stack alignItems="center" spacing={3}>
          <CircularProgress size={56} sx={{ color: "white" }} />
          <Typography variant="h5" sx={{ color: "white", fontWeight: 500 }}>
            Đang tải thời khóa biểu của bạn...
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <>
      <Toaster position="top-center" richColors closeButton />
      <Box sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        py: 4,
        px: { xs: 2, sm: 3, md: 4 }
      }}>
        <Box maxWidth="xl" mx="auto">
          <Paper elevation={6} sx={{ p: { xs: 2, sm: 3, md: 4 }, mb: 3, borderRadius: 3 }}>
            <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={3}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{
                  background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                  p: 2,
                  borderRadius: 2,
                  boxShadow: "0 4px 12px rgba(102, 126, 234, 0.4)"
                }}>
                  <CalendarIcon sx={{ color: "white", fontSize: 36 }} />
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight="bold" sx={{
                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent"
                  }}>
                    Thời Khóa Biểu
                  </Typography>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 0.5, sm: 2 }} mt={1}>
                    <Typography variant="body1" color="textSecondary">
                      Xin chào <span style={{ fontWeight: "bold", color: "#667eea" }}>{fullName || username}</span>
                    </Typography>
                    {userClassName && (
                      <Typography variant="body1" color="textSecondary" sx={{ display: "flex", alignItems: "center" }}>
                        <SchoolIcon sx={{ fontSize: 18, mr: 0.5, color: "#764ba2" }} />
                        Lớp: <span style={{ fontWeight: "bold", color: "#764ba2", marginLeft: "4px" }}>{userClassName}</span>
                      </Typography>
                    )}
                  </Stack>
                </Box>
              </Stack>

              <Stack direction="row" spacing={1.5} flexWrap="wrap" justifyContent={{ xs: "flex-start", md: "flex-end" }}>
                <Button
                  variant="outlined"
                  sx={{
                    borderColor: "#667eea",
                    color: "#667eea",
                    "&:hover": {
                      borderColor: "#764ba2",
                      bgcolor: "rgba(102, 126, 234, 0.05)"
                    }
                  }}
                  startIcon={<UserCircleIcon />}
                  onClick={handleGoToProfile}
                >
                  Thông tin cá nhân
                </Button>
                <Button
                  variant="outlined"
                  sx={{
                    borderColor: "#667eea",
                    color: "#667eea",
                    "&:hover": {
                      borderColor: "#764ba2",
                      bgcolor: "rgba(102, 126, 234, 0.05)"
                    }
                  }}
                  startIcon={<RefreshCwIcon />}
                  onClick={() => window.location.reload()}
                >
                  Tải lại
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<LogOutIcon />}
                  onClick={handleLogout}
                  sx={{
                    "&:hover": {
                      bgcolor: "rgba(239, 68, 68, 0.05)"
                    }
                  }}
                >
                  Đăng xuất
                </Button>
              </Stack>
            </Stack>

            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              mt={4}
              alignItems={{ xs: "stretch", md: "center" }}
              sx={{
                p: 2,
                bgcolor: "rgba(102, 126, 234, 0.05)",
                borderRadius: 2
              }}
            >
              <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 200 } }}>
                <InputLabel>Chọn tuần</InputLabel>
                <Select
                  value={selectedWeek}
                  label="Chọn tuần"
                  onChange={(e) => setSelectedWeek(e.target.value)}
                  sx={{ bgcolor: "white" }}
                >
                  <MenuItem value="all">Tất cả các tuần</MenuItem>
                  {uniqueWeeks.map((w) => (
                    <MenuItem key={w} value={w}>Tuần {w.slice(6)}/{w.slice(0, 4)}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Chọn ngày"
                type="date"
                size="small"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  minWidth: { xs: "100%", md: 200 },
                  bgcolor: "white",
                  borderRadius: 1
                }}
              />

              <Button
                variant="contained"
                color="error"
                startIcon={<XIcon />}
                onClick={handleClearFilters}
                sx={{
                  minWidth: { xs: "100%", md: "auto" },
                  boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)"
                }}
              >
                Xóa lọc
              </Button>
            </Stack>
          </Paper>

          {error && (
            <Paper elevation={3} sx={{ p: 3, mb: 3, bgcolor: "#fef2f2", borderLeft: "4px solid #ef4444", borderRadius: 2 }}>
              <Typography color="error" sx={{ fontWeight: 500, display: "flex", alignItems: "center", gap: 1 }}>
                <XIcon />
                {error}
              </Typography>
            </Paper>
          )}

          {groupedData.length === 0 ? (
            <Paper elevation={3} sx={{ p: 8, textAlign: "center", borderRadius: 3 }}>
              <CalendarIcon sx={{ fontSize: 64, color: "#d1d5db", mb: 2 }} />
              <Typography color="textSecondary" variant="h5" fontWeight={500}>
                Không có lịch học trong khoảng thời gian này
              </Typography>
            </Paper>
          ) : (
            <>
              {(() => {
                const [weekKey, items] = groupedData[currentPage - 1];
                return (
                  <Box key={weekKey} mb={6}>
                    <Paper elevation={2} sx={{ p: 2, mb: 2, borderRadius: 2, background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }}>
                      <Typography variant="h5" fontWeight="bold" sx={{ color: "white" }}>
                        📅 Tuần {weekKey.slice(6)} năm {weekKey.slice(0, 4)}
                      </Typography>
                    </Paper>
                    <TableContainer component={Paper} elevation={6} sx={{ borderRadius: 2, overflow: "hidden" }}>
                      <Table>
                        <TableHead>
                          <TableRow sx={{ bgcolor: "#EFF6FF" }}>
                            <TableCell>Tiết</TableCell>
                            {daysOfWeek.map((day, i) => {
                              const dates = getWeekDates(weekKey);
                              return (
                                <TableCell key={i} align="center" sx={{ color: "black", fontWeight: "bold", py: 2 }}>
                                  <Typography variant="subtitle1" fontWeight="bold">
                                    {day}
                                  </Typography>
                                  <Typography variant="body2" sx={{ opacity: 0.95, mt: 0.5 }}>
                                    {dates[i] ? dates[i].split("-").reverse().join("/") : "--"}
                                  </Typography>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {periods.map((p) => (
                            <TableRow key={p.period} hover sx={{ "&:nth-of-type(odd)": { bgcolor: "#f8fafc" } }}>
                              <TableCell sx={{
                                fontWeight: "bold",
                                bgcolor: "#e0e7ff",
                                color: "#4338ca",
                                fontSize: "0.95rem",
                                borderRight: "2px solid #c7d2fe"
                              }}>
                                {p.label}
                              </TableCell>
                              {getWeekDates(weekKey).map((date, idx) => {
                                const lesson = getClassForDateAndPeriod(items, date, p.period);
                                const color = getSubjectColor(lesson?.subjectName || "");
                                return (
                                  <TableCell key={idx} sx={{ p: 1.5, minHeight: "100px" }}>
                                    {lesson ? (
                                      <Card
                                        elevation={2}
                                        sx={{
                                          p: 2,
                                          bgcolor: color.bgcolor,
                                          border: `2px solid ${color.borderColor}`,
                                          color: color.color,
                                          height: "100%",
                                          minHeight: "90px",
                                          borderRadius: 2,
                                          transition: "all 0.3s ease",
                                          "&:hover": {
                                            transform: "translateY(-2px)",
                                            boxShadow: "0 8px 16px rgba(0,0,0,0.1)"
                                          }
                                        }}
                                      >
                                        <Box sx={{ maxWidth: "100px" }}>
                                          <Typography variant="subtitle2" fontWeight="bold" sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                                            <BookOpenIcon sx={{ fontSize: 16, mr: 0.5 }} />
                                            {lesson.subjectName}
                                          </Typography>
                                          <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>
                                            <UserIcon sx={{ fontSize: 14, mr: 0.5, verticalAlign: "middle" }} />
                                            {lesson.teacherName}
                                          </Typography>
                                          <Typography variant="caption" sx={{ opacity: 0.8, display: "flex", alignItems: "center" }}>
                                            <ClockIcon sx={{ fontSize: 12, mr: 0.5 }} />
                                            {lesson.startTime.slice(0, 5)} - {lesson.endTime.slice(0, 5)}
                                          </Typography>
                                        </Box>
                                      </Card>
                                    ) : (
                                      <Box sx={{
                                        minHeight: "90px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        border: "2px dashed #e5e7eb",
                                        borderRadius: 2,
                                        bgcolor: "#fafafa"
                                      }}>
                                        <Typography color="text.disabled" variant="h6">-</Typography>
                                      </Box>
                                    )}
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                );
              })()}
              {totalPages > 1 && (
                <Stack direction="row" justifyContent="center" alignItems="center" spacing={2} mt={4}>
                  <IconButton
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                  <Typography variant="body1">
                    Trang {currentPage} / {totalPages}
                  </Typography>
                  <IconButton
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>
              )}
            </>
          )}
        </Box>
      </Box>
    </>
  );
}