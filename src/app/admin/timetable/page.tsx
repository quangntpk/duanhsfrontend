"use client";
import { useState, useEffect, useMemo } from "react";
import { toast, Toaster } from "sonner";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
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
  Add as PlusIcon,
  Book as BookOpenIcon,
  CalendarMonth as CalendarIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Close as XIcon,
  Delete as Trash2Icon,
  Edit as EditIcon,
  FilterList as FilterIcon,
  Visibility as EyeIcon,
  VisibilityOff as EyeOffIcon,
} from "@mui/icons-material";
import axios from "axios";

import { timetableService } from "../../Service/timetableService";
import { classService } from "../../Service/classesService";
import { userService } from "../../Service/userService";
import { subjectsService } from "../../Service/subjectsService";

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
interface ClassOption {
  classId: string;
  className: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
}
interface SubjectOption {
  subjectId: string;
  subjectName: string;
}
interface TeacherOption {
  userId: string;
  fullName: string;
  username?: string;
  email?: string;
  role?: number;
}
interface CurrentUser {
  username: string;
  role: string;
  userId: string;
  classIds: string[];
}
function parseJwt(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}
const NO_TEACHER_ID = "00000000-0000-0000-0000-000000000000";

export default function TimetableAdmin() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  const [timetableData, setTimetableData] = useState<TimetableItem[]>([]);
  const [filteredData, setFilteredData] = useState<TimetableItem[]>([]);
  const [classList, setClassList] = useState<ClassOption[]>([]);
  const [subjectList, setSubjectList] = useState<SubjectOption[]>([]);
  const [teacherList, setTeacherList] = useState<TeacherOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [selectedWeek, setSelectedWeek] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  // Modal states
  const [showTkbModal, setShowTkbModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [currentItem, setCurrentItem] = useState<Partial<TimetableItem>>({});
  const [originalItem, setOriginalItem] = useState<Partial<TimetableItem>>({});
  const [newClassName, setNewClassName] = useState("");
  const [newClassTeacherId, setNewClassTeacherId] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [teacherFormData, setTeacherFormData] = useState({
    username: "", password: "", fullName: "", email: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const daysOfWeek = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
  const periods = Array.from({ length: 10 }, (_, i) => ({
    period: i + 1,
    label: `Tiết ${i + 1}`,
  }));
  const token = () => localStorage.getItem("accessToken");
  const getISOWeek = (date: Date): { year: number; week: number } => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return { year: d.getUTCFullYear(), week };
  };
  const getWeekKey = (dateStr: string) => {
    const { year, week } = getISOWeek(new Date(dateStr));
    return `${year}-W${week.toString().padStart(2, "0")}`;
  };
  const uniqueWeeks = useMemo(() => {
    return Array.from(new Set(timetableData.map((i) => getWeekKey(i.dayOfWeek)))).sort();
  }, [timetableData]);
  const groupedData = useMemo(() => {
    const groups = new Map<string, TimetableItem[]>();
    filteredData.forEach((item) => {
      const key = getWeekKey(item.dayOfWeek);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredData]);
  const DEFAULT_SCHEDULE = [
    { period: 1, start: "07:00:00", end: "07:45:00" },
    { period: 2, start: "08:00:00", end: "08:45:00" },
    { period: 3, start: "09:00:00", end: "09:45:00" },
    { period: 4, start: "10:00:00", end: "10:45:00" },
    { period: 5, start: "11:00:00", end: "11:45:00" },
    { period: 6, start: "12:00:00", end: "12:45:00" },
    { period: 7, start: "13:00:00", end: "13:45:00" },
    { period: 8, start: "14:00:00", end: "14:45:00" },
    { period: 9, start: "15:00:00", end: "15:45:00" },
    { period: 10, start: "16:00:00", end: "16:45:00" },
  ];
  const totalPages = groupedData.length;
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const userData = await fetchCurrentUser();
        if (!userData) return;
        await Promise.all([
          fetchSubjects(),
          fetchTeachers(),
        ]);
        const classesRes = await classService.getAll();
        const classesResult = classesRes.data;
        let classes = classesResult.data || [];
        let classIds: string[] = [];
        setClassList(classes);
        setCurrentUser(prev => ({ ...prev!, classIds }));
        await fetchTimetable();
      } catch (err) {
        console.error(err);
        toast.error("Lỗi tải dữ liệu");
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);
  useEffect(() => {
    if (currentUser) {
      fetchTimetable();
    }
  }, [selectedClassId, selectedWeek, currentUser]);
  useEffect(() => {
    let data = timetableData;
    if (selectedDate !== "") {
      data = data.filter((i) => i.dayOfWeek === selectedDate);
    }
    setFilteredData(data);
  }, [selectedDate, timetableData]);
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedClassId, selectedWeek, selectedDate]);
  useEffect(() => {
    if (groupedData.length > 0 && currentPage > groupedData.length) {
      setCurrentPage(groupedData.length);
    } else if (groupedData.length === 0) {
      setCurrentPage(1);
    }
  }, [groupedData.length, currentPage]);
  const handleClearFilters = () => {
    setSelectedClassId("all");
    setSelectedWeek("all");
    setSelectedDate("");
  };
  const fetchCurrentUser = async () => {
    try {
      const accessToken = token();
      if (!accessToken) {
        throw new Error("No token");
      }
      const res = await axios.post(
        `${API_URL}/api/Token/get-username`,
        { accessToken },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      const result = res.data;
      if (result.success) {
        const data = result.data;
        setCurrentUser({
          username: data.username,
          role: data.role,
          userId: data.id,
          classIds: [],
        });
        return data;
      } else {
        throw new Error(result.message || "Failed");
      }
    } catch (err) {
      console.error(err);
      toast.error("Lỗi lấy thông tin user");
    }
  };
  const fetchTeachers = async () => {
    try {
      const res = await userService.getAll();
      const result = res.data;
      const teachers = result.data
        .filter((u: any) => u.role === "Teacher")
        .map((u: any) => ({
          userId: u.id,
          fullName: u.fullName,
          username: u.username,
          email: u.email,
          role: u.role
        }));
      setTeacherList(teachers);
    } catch (err) {
      console.error("Lỗi tải giáo viên:", err);
    }
  };
  const fetchSubjects = async () => {
    try {
      const res = await subjectsService.getAll();
      const result = res.data;
      setSubjectList(result.data || []);
    } catch (err) {
      console.error("Lỗi tải môn học:", err);
    }
  };
  const fetchTimetable = async () => {
    setIsLoading(true);
    try {
      let url = `${API_URL}/api/Timetable/GetAll`;
      const params = new URLSearchParams();
      if (selectedWeek !== "all") {
        params.append("WeekKey", selectedWeek);
      }
      if (selectedClassId !== "all") {
        params.append("ClassId", selectedClassId);
      }
      if (params.size > 0) {
        url += `?${params.toString()}`;
      }
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      let data = res.data.data || [];
      setTimetableData(data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        toast.error("Phiên đăng nhập hết hạn!");
        setTimeout(() => {
          localStorage.clear();
          window.location.href = "/login";
        }, 2000);
        return;
      }
      toast.error(err.response?.data?.message || "Không thể tải thời khóa biểu");
    } finally {
      setIsLoading(false);
    }
  };
  const handleOpenCreateTkb = () => {
    const defaultPeriod = 1;
    const schedule = DEFAULT_SCHEDULE.find(s => s.period === defaultPeriod) || DEFAULT_SCHEDULE[0];
    setModalMode("create");
    setCurrentItem({
      period: defaultPeriod,
      dayOfWeek: new Date().toISOString().split("T")[0],
      startTime: schedule.start,
      endTime: schedule.end,
      teacherId: NO_TEACHER_ID,
    });
    setOriginalItem({});
    setShowTkbModal(true);
  };
  const handleEdit = (item: TimetableItem) => {
    const schedule = DEFAULT_SCHEDULE.find(s => s.period === item.period);
    const normalizedItem = {
      ...item,
      dayOfWeek: item.dayOfWeek.split("T")[0] || "",
      teacherId: item.teacherId || NO_TEACHER_ID,
      startTime: item.startTime || schedule?.start || "07:00:00",
      endTime: item.endTime || schedule?.end || "07:45:00",
    };
    setModalMode("edit");
    setCurrentItem(normalizedItem);
    setOriginalItem(normalizedItem);
    setShowTkbModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!confirm("Xóa tiết học này?")) return;
    try {
      await timetableService.delete(id);
      toast.success("Xóa thành công!");
      fetchTimetable();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Xóa thất bại");
    }
  };
  const handleSaveTkb = async () => {
    const isEdit = modalMode === "edit";
    const payload = {
      classId: currentItem.classId,
      subjectId: currentItem.subjectId,
      teacherId: currentItem.teacherId || NO_TEACHER_ID,
      dayOfWeek: currentItem.dayOfWeek,
      period: currentItem.period,
      startTime: currentItem.startTime,
      endTime: currentItem.endTime,
    };
    if (isEdit) {
      const hasChanges =
        currentItem.classId !== originalItem.classId ||
        currentItem.subjectId !== originalItem.subjectId ||
        (currentItem.teacherId || NO_TEACHER_ID) !== (originalItem.teacherId || NO_TEACHER_ID) ||
        currentItem.dayOfWeek !== originalItem.dayOfWeek ||
        currentItem.period !== originalItem.period ||
        currentItem.startTime !== originalItem.startTime ||
        currentItem.endTime !== originalItem.endTime;
      if (!hasChanges) {
        toast.success("Cập nhật tiết học thành công!");
        setShowTkbModal(false);
        return;
      }
    }
    // Proceed with validations only if creating or if there are changes in edit mode
    if (!payload.classId || !payload.subjectId) {
      toast.error("Vui lòng chọn lớp và môn học!");
      return;
    }
    if (!payload.dayOfWeek) {
      toast.error("Vui lòng chọn ngày học!");
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    if (payload.dayOfWeek < today) {
      toast.error("Ngày học phải từ hôm nay trở đi!");
      return;
    }
    if (!payload.startTime || !payload.endTime) {
      toast.error("Vui lòng chọn giờ bắt đầu và kết thúc!");
      return;
    }
    if (payload.startTime >= payload.endTime) {
      toast.error("Giờ kết thúc phải sau giờ bắt đầu!");
      return;
    }
    // === FIX CHÍNH TẠI ĐÂY: Loại trừ chính tiết đang sửa khỏi kiểm tra trùng ===
    const existingItems = timetableData.filter(item =>
      item.classId === payload.classId &&
      item.dayOfWeek === payload.dayOfWeek &&
      item.timetableId !== currentItem.timetableId // <<< DÒNG QUAN TRỌNG NHẤT!!!
    );
    const hasOverlap = existingItems.some(item =>
      payload.startTime && payload.endTime &&
      payload.startTime < item.endTime && item.startTime < payload.endTime
    );
    if (hasOverlap) {
      toast.error("Đã có tiết học chồng chéo giờ trong ngày này cho lớp này!");
      return;
    }
    const hasDuplicatePeriod = existingItems.some(item => item.period === payload.period);
    if (hasDuplicatePeriod) {
      toast.error("Đã tồn tại tiết học khác cùng số tiết trong ngày cho lớp này!");
      return;
    }

    const url = isEdit
      ? timetableService.update
      : timetableService.create;
    const body = isEdit
      ? { timetableId: currentItem.timetableId, ...payload }
      : payload;
    try {
      const res = await url(body);
      const result = res.data;
      if (result.success) {
        toast.success(isEdit ? "Cập nhật tiết học thành công!" : "Thêm tiết học thành công!");
        setShowTkbModal(false);
        await fetchTimetable(); // reload để thấy thay đổi ngay
      } else {
        toast.error(result.message || "Lưu thất bại");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Lỗi kết nối server");
    }
  };
  const handleCreateClass = async () => {
    const trimmedName = newClassName.trim();
    if (!trimmedName || !newClassTeacherId) {
      toast.error("Vui lòng nhập tên lớp và chọn GVCN!");
      return;
    }
    if (classList.some(c => c.className.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error("Tên lớp đã tồn tại!");
      return;
    }
    try {
      const res = await classService.create(
        {
          classId: crypto.randomUUID(),
          className: trimmedName,
          homeroomTeacherId: newClassTeacherId,
        },
       
      );
      if (res.status >= 200 && res.status < 300) {
        toast.success("Tạo lớp thành công!");
        setShowClassModal(false);
        setNewClassName("");
        setNewClassTeacherId("");
        const classesRes = await classService.getAll();
        const classesResult = classesRes.data;
        let classes = classesResult.data || [];
        let classIds: string[] = currentUser?.classIds || [];
        setClassList(classes);
        setCurrentUser(prev => ({ ...prev!, classIds }));
      } else {
        const err = res.data;
        toast.error(err.message || "Tạo lớp thất bại");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi kết nối");
    }
  };
  const handleCreateSubject = async () => {
    const trimmedName = newSubjectName.trim();
    if (!trimmedName) {
      toast.error("Vui lòng nhập tên môn!");
      return;
    }
    if (subjectList.some(s => s.subjectName.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error("Môn học này đã tồn tại!");
      return;
    }
    try {
      const res = await subjectsService.create(
        { subjectId: crypto.randomUUID(), subjectName: trimmedName },
       
      );
      if (res.status >= 200 && res.status < 300) {
        toast.success("Tạo môn học thành công!");
        setShowSubjectModal(false);
        setNewSubjectName("");
        fetchSubjects();
      } else {
        toast.error("Tạo môn thất bại");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi kết nối");
    }
  };
  const handleCreateTeacher = async () => {
    if (teacherFormData.username.includes(" ")) {
      toast.error("Tên đăng nhập không được chứa khoảng trống!");
      return;
    }
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    if (!gmailRegex.test(teacherFormData.email)) {
      toast.error("Email phải đúng định dạng @gmail.com!");
      return;
    }
    if (!teacherFormData.username || !teacherFormData.password || !teacherFormData.fullName || !teacherFormData.email) {
      toast.error("Vui lòng điền đầy đủ thông tin giáo viên!");
      return;
    }
    if (teacherFormData.username.length < 6 || teacherFormData.password.length < 6) {
      toast.error("Username và mật khẩu phải có ít nhất 6 ký tự!");
      return;
    }
    try {
      const res = await userService.create(
        {
          userId: crypto.randomUUID(),
          username: teacherFormData.username,
          passwordHash: teacherFormData.password,
          fullName: teacherFormData.fullName,
          email: teacherFormData.email,
          roleName: "Teacher",
          classId: "00000000-0000-0000-0000-000000000000",
        },
      );
      if (res.status >= 200 && res.status < 300) {
        toast.success("Thêm giáo viên thành công!");
        setShowTeacherModal(false);
        setTeacherFormData({ username: "", password: "", fullName: "", email: "" });
        fetchTeachers();
      } else {
        const err = res.data;
        toast.error(err.message || "Thêm giáo viên thất bại");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi kết nối");
    }
  };
  const getWeekDates = (items: TimetableItem[]) => {
    if (items.length === 0) return [];
    const sampleDate = new Date(items[0].dayOfWeek);
    const sampleDay = sampleDate.getDay() || 7;
    const monday = new Date(sampleDate);
    monday.setDate(monday.getDate() - (sampleDay - 1));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(d.getDate() + i);
      return d.toISOString().split("T")[0];
    });
  };
  const getClassForDateAndPeriod = (items: TimetableItem[], date: string, period: number) => {
    return items.find((item) => item.dayOfWeek === date && item.period === period);
  };
  const getSubjectColor = (name: string) => {
    const map: Record<string, string> = {
      "Toán học": "#BFDBFE",
      "Vật lý": "#FEF08A",
      "Hóa học": "#FBCFE8",
      "Sinh học": "#CCFBF1",
      "Ngữ văn": "#EDE9FE",
      "Tiếng Anh": "#BBF7D0",
      "Lịch sử": "#FFEDD5",
      "Địa lý": "#C7D2FE",
      "Tin học": "#CFFAFE",
      "Giáo dục công dân": "#FECACA",
      "Thể dục": "#D9F99D",
      "Âm nhạc": "#F3E8FF",
      "Mỹ thuật": "#FFE4E6"
    };
    return Object.entries(map).find(([k]) => name.includes(k))?.[1] || "#F3F4F6";
  };
  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={48} color="primary" />
          <Typography variant="h6" color="textSecondary">
            Đang tải thời khóa biểu...
          </Typography>
        </Stack>
      </Box>
    );
  }
  return (
    <>
      <Toaster position="top-center" richColors closeButton />
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)",
          p: 3,
        }}
      >
        <Box maxWidth="xl" mx="auto">
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{ bgcolor: "linear-gradient(to bottom right, #3B82F6, #6366F1)", p: 1.5, borderRadius: 2 }}>
                  <CalendarIcon sx={{ color: "white", fontSize: 32 }} />
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    Quản Lý Thời Khóa Biểu
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Toàn trường • Năm học 2025-2026
                  </Typography>
                </Box>
              </Stack>
              {currentUser?.role === "Admin" && (
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<PlusIcon />}
                  onClick={handleOpenCreateTkb}
                >
                  Thêm tiết học
                </Button>
              )}
              
            </Stack>
            <Stack direction={{ xs: "column", md: "row" }} spacing={2} mt={3} alignItems="center">
              <Stack direction="row" alignItems="center" spacing={1}>
                <FilterIcon />
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel>Lớp học</InputLabel>
                  <Select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value as string)}
                    label="Lớp học"
                  >
                    <MenuItem value="all">Tất cả lớp</MenuItem>
                    {classList.map((c) => (
                      <MenuItem key={c.classId} value={c.classId}>
                        {c.className}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1}>
                <FilterIcon />
                <FormControl size="small" sx={{ minWidth: 200 }}>
                  <InputLabel>Tuần</InputLabel>
                  <Select
                    value={selectedWeek}
                    onChange={(e) => setSelectedWeek(e.target.value as string)}
                    label="Tuần"
                  >
                    <MenuItem value="all">Tất cả tuần</MenuItem>
                    {uniqueWeeks.map((w) => (
                      <MenuItem key={w} value={w}>
                        Tuần {w.slice(6)} năm {w.slice(0, 4)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1}>
                <FilterIcon />
                <TextField
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  size="small"
                  sx={{ minWidth: 200 }}
                />
              </Stack>
              <Button
                variant="contained"
                color="error"
                startIcon={<XIcon />}
                onClick={handleClearFilters}
              >
                Xóa bộ lọc
              </Button>
            </Stack>
          </Paper>
          {groupedData.length === 0 ? (
            <Paper elevation={3} sx={{ p: 3, textAlign: "center" }}>
              <Typography color="textSecondary">
                Không có dữ liệu thời khóa biểu cho bộ lọc hiện tại.
              </Typography>
            </Paper>
          ) : (
            <>
              {groupedData.length > 0 && (() => {
                const [weekKey, items] = groupedData[currentPage - 1];
                const weekDates = getWeekDates(items);
                return (
                  <Box key={weekKey} mb={4}>
                    <Typography variant="h5" fontWeight="bold" mb={2}>
                      Tuần {weekKey.slice(6)} năm {weekKey.slice(0, 4)}
                    </Typography>
                    <TableContainer component={Paper} elevation={3}>
                      <Table>
                        <TableHead>
                          <TableRow sx={{ bgcolor: "linear-gradient(to right, #2563EB, #4F46E5)" }}>
                            <TableCell sx={{ color: "black", fontWeight: "bold" }}>Tiết</TableCell>
                            {daysOfWeek.map((d, idx) => (
                              <TableCell key={idx} align="center" sx={{ color: "black", fontWeight: "bold", minWidth: 120 }}>
                                {d} ({weekDates[idx]?.split("-").reverse().join("/") || "—"})
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {periods.map((p) => (
                            <TableRow key={p.period} hover>
                              <TableCell sx={{ bgcolor: "#F3F4F6", borderRight: 1, fontWeight: "bold" }}>
                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                  <ClockIcon fontSize="small" color="action" />
                                  {p.label}
                                </Stack>
                              </TableCell>
                              {weekDates.map((date, idx) => {
                                const item = getClassForDateAndPeriod(items, date, p.period);
                                return (
                                  <TableCell key={idx}>
                                    {item ? (
                                      <Card
                                        sx={{
                                          p: 1,
                                          bgcolor: getSubjectColor(item.subjectName),
                                          border: 1,
                                          borderColor: "divider",
                                          position: "relative",
                                        }}
                                      >
                                        <Stack direction="row" justifyContent="flex-end" sx={{ position: "absolute", top: 4, right: 4, opacity: 0, "&:hover": { opacity: 1 } }}>
                                          {currentUser?.role === "Admin" && (
                                            <>
                                              <IconButton size="small" color="primary" onClick={() => handleEdit(item)}>
                                                <EditIcon fontSize="small" />
                                              </IconButton>
                                              <IconButton size="small" color="error" onClick={() => handleDelete(item.timetableId)}>
                                                <Trash2Icon fontSize="small" />
                                              </IconButton>
                                            </>
                                          )}
                                        </Stack>
                                        <Typography variant="body2" fontWeight="bold">
                                          <BookOpenIcon sx={{ fontSize: 16, mr: 0.5 }} />
                                          {item.subjectName}
                                        </Typography>
                                        <Typography variant="body2" color="textSecondary">
                                          Lớp {item.className}
                                        </Typography>
                                        <Typography variant="body2" color="textSecondary">
                                          GV: {item.teacherName === "Chưa có giáo viên" || !item.teacherName
                                            ? "Chưa có giáo viên"
                                            : item.teacherName}
                                        </Typography>
                                        <Typography variant="body2" color="textSecondary">
                                          {item.startTime.slice(0, 5)} - {item.endTime.slice(0, 5)}
                                        </Typography>
                                      </Card>
                                    ) : (
                                      <Typography align="center" color="textSecondary">
                                        —
                                      </Typography>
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
          <Grid container spacing={3} mt={4}>
            <Grid item xs={12} md={4}>
              <Card elevation={3} sx={{ textAlign: "center" }}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">
                    Tổng số tiết học
                  </Typography>
                  <Typography variant="h4" color="primary">
                    {filteredData.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card elevation={3} sx={{ textAlign: "center" }}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">
                    Số môn học
                  </Typography>
                  <Typography variant="h4" color="secondary">
                    {new Set(filteredData.map((i) => i.subjectId)).size}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card elevation={3} sx={{ textAlign: "center" }}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">
                    Số giáo viên tham gia dạy
                  </Typography>
                  <Typography variant="h4" sx={{ color: "#7E22CE" }}>
                    {new Set(filteredData.filter(i => i.teacherId !== NO_TEACHER_ID).map((i) => i.teacherId)).size}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          <Dialog open={showTkbModal} onClose={() => setShowTkbModal(false)} maxWidth="md" fullWidth>
            <DialogTitle>
              {modalMode === "create" ? "Thêm tiết học mới" : "Chỉnh sửa tiết học"}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} mt={1}>
                <FormControl fullWidth>
                  <InputLabel>Lớp học *</InputLabel>
                  <Select
                    value={currentItem.classId || ""}
                    onChange={(e) => setCurrentItem({ ...currentItem, classId: e.target.value as string })}
                    label="Lớp học *"
                  >
                    <MenuItem value="">-- Chọn lớp --</MenuItem>
                    {classList.map((c) => (
                      <MenuItem key={c.classId} value={c.classId}>
                        {c.className} {c.homeroomTeacherName && `(GVCN: ${c.homeroomTeacherName})`}
                      </MenuItem>
                    ))}
                  </Select>
               
                  {currentUser?.role === "Admin" && (
                    <Button startIcon={<PlusIcon />} onClick={() => setShowClassModal(true)} sx={{ mt: 1 }}>
                      Thêm lớp mới
                    </Button>
                  )}
             
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Môn học *</InputLabel>
                  <Select
                    value={currentItem.subjectId || ""}
                    onChange={(e) => setCurrentItem({ ...currentItem, subjectId: e.target.value as string })}
                    label="Môn học *"
                  >
                    <MenuItem value="">-- Chọn môn --</MenuItem>
                    {subjectList.map((s) => (
                      <MenuItem key={s.subjectId} value={s.subjectId}>
                        {s.subjectName}
                      </MenuItem>
                    ))}
                  </Select>
                
                  {currentUser?.role === "Admin" && (
                    <Button startIcon={<PlusIcon />} onClick={() => setShowSubjectModal(true)} sx={{ mt: 1 }}>
                      Thêm môn mới
                    </Button>
                  )}
                
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Giáo viên giảng dạy</InputLabel>
                  <Select
                    value={currentItem.teacherId || NO_TEACHER_ID}
                    onChange={(e) => setCurrentItem({ ...currentItem, teacherId: e.target.value as string })}
                    label="Giáo viên giảng dạy"
                  >
                    <MenuItem value={NO_TEACHER_ID}>Chưa có giáo viên</MenuItem>
                    {teacherList.map((t) => (
                      <MenuItem key={t.userId} value={t.userId}>
                        {t.fullName}
                      </MenuItem>
                    ))}
                  </Select>
                 
                  {currentUser?.role === "Admin" && (
                    <Button startIcon={<PlusIcon />} onClick={() => setShowTeacherModal(true)} sx={{ mt: 1 }}>
                      Thêm giáo viên mới
                    </Button>
                  )}
                
                </FormControl>
                <TextField
                  label="Ngày học"
                  type="date"
                  value={currentItem.dayOfWeek || ""}
                  onChange={(e) => setCurrentItem({ ...currentItem, dayOfWeek: e.target.value })}
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>Tiết học</InputLabel>
                  <Select
                    value={currentItem.period || 1}
                    onChange={(e) => {
                      const newPeriod = Number(e.target.value);
                      const schedule = DEFAULT_SCHEDULE.find(s => s.period === newPeriod);
                      setCurrentItem({
                        ...currentItem,
                        period: newPeriod,
                        startTime: schedule?.start || currentItem.startTime || "07:00:00",
                        endTime: schedule?.end || currentItem.endTime || "07:45:00",
                      });
                    }}
                    label="Tiết học"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => (
                      <MenuItem key={p} value={p}>Tiết {p}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Giờ bắt đầu"
                  type="time"
                  value={(currentItem.startTime || "").slice(0, 5)}
                  onChange={(e) => setCurrentItem({ ...currentItem, startTime: e.target.value + ":00" })}
                  fullWidth
                />
                <TextField
                  label="Giờ kết thúc"
                  type="time"
                  value={(currentItem.endTime || "").slice(0, 5)}
                  onChange={(e) => setCurrentItem({ ...currentItem, endTime: e.target.value + ":00" })}
                  fullWidth
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowTkbModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleSaveTkb}>
                {modalMode === "create" ? "Thêm mới" : "Cập nhật"}
              </Button>
            </DialogActions>
          </Dialog>
          <Dialog open={showClassModal} onClose={() => setShowClassModal(false)} maxWidth="sm" fullWidth>
            <DialogTitle>
              Thêm lớp học mới
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} mt={1}>
                <TextField
                  label="Tên lớp *"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>GVCN *</InputLabel>
                  <Select
                    value={newClassTeacherId}
                    onChange={(e) => setNewClassTeacherId(e.target.value as string)}
                    label="GVCN *"
                  >
                    <MenuItem value="">-- Chọn GVCN --</MenuItem>
                    {teacherList.map((t) => (
                      <MenuItem key={t.userId} value={t.userId}>
                        {t.fullName}
                      </MenuItem>
                    ))}
                  </Select>
                
                    <Button startIcon={<PlusIcon />} onClick={() => setShowTeacherModal(true)} sx={{ mt: 1 }}>
                      Thêm giáo viên mới
                    </Button>
                
                </FormControl>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowClassModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleCreateClass}>
                Tạo lớp
              </Button>
            </DialogActions>
          </Dialog>
          {/* Modal Thêm môn mới */}
          <Dialog open={showSubjectModal} onClose={() => setShowSubjectModal(false)} maxWidth="sm" fullWidth>
            <DialogTitle>
              Thêm môn học mới
            </DialogTitle>
            <DialogContent>
              <TextField
                label="Tên môn *"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                fullWidth
                sx={{ mt: 2 }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowSubjectModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleCreateSubject}>
                Tạo môn
              </Button>
            </DialogActions>
          </Dialog>
          {/* Modal Thêm giáo viên mới */}
          <Dialog open={showTeacherModal} onClose={() => setShowTeacherModal(false)} maxWidth="sm" fullWidth>
            <DialogTitle>
              Thêm giáo viên mới
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} mt={1}>
                <TextField
                  label="Tên đăng nhập *"
                  value={teacherFormData.username}
                  onChange={(e) => setTeacherFormData({ ...teacherFormData, username: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Mật khẩu *"
                  type={showPassword ? "text" : "password"}
                  value={teacherFormData.password}
                  onChange={(e) => setTeacherFormData({ ...teacherFormData, password: e.target.value })}
                  fullWidth
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  label="Họ và tên *"
                  value={teacherFormData.fullName}
                  onChange={(e) => setTeacherFormData({ ...teacherFormData, fullName: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Email *"
                  type="email"
                  value={teacherFormData.email}
                  onChange={(e) => setTeacherFormData({ ...teacherFormData, email: e.target.value })}
                  fullWidth
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowTeacherModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleCreateTeacher}>
                Thêm giáo viên
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      </Box>
    </>
  );
}