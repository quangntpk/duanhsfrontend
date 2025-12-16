"use client";

import { useState, useEffect } from "react";
import { toast, Toaster } from "sonner";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  List,
  ListItem,
  Paper,
  Select,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableFooter,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";
import {
  Add as PlusIcon,
  Close as XIcon,
  Delete as Trash2Icon,
  Edit as EditIcon,
  FilterList as FilterIcon,
  Mail as MailIcon,
  Person as UserIcon,
  School as SchoolIcon,
  Search as SearchIcon,
  Visibility as EyeIcon,
  VisibilityOff as EyeOffIcon,
} from "@mui/icons-material";
import axios from "axios";

interface Teacher {
  id: string;
  username: string;
  fullName: string;
  email: string;
  classTeacherId: string[];
  classTeacherName: string[];
}

interface ClassOption {
  classId: string;
  className: string;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
}

export default function UserTeacher() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    email: "",
    selectedClasses: [] as string[],
  });
  const [newClassName, setNewClassName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const token = () => localStorage.getItem("accessToken");

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchClasses(), fetchTeachers()]);
    };
    loadData();
  }, []);

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/User/GetAll`, {
        headers: { Authorization: `Bearer ${token()}` },
      });

      const result = response.data;
      if (result.success) {
        const teacherList = result.data
          .filter((user: any) => user.role === "Teacher")
          .map((u: any) => ({
            id: u.id,
            username: u.username,
            fullName: u.fullName || u.username,
            email: u.email || "",
            classTeacherId: u.classTeacherId || [],
            classTeacherName: u.classTeacherName || [],
          }));
        setTeachers(teacherList);
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        toast.error("Phiên đăng nhập hết hạn!");
        setTimeout(() => {
          localStorage.clear();
          window.location.href = "/login";
        }, 2000);
      }
      toast.error("Không thể tải danh sách giáo viên");
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/Classes/GetAll`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const result = res.data;
      if (result.success) {
        setClasses(result.data || []);
      }
    } catch (err) {
      console.error("Lỗi tải lớp:", err);
    }
  };

  const handleAddClass = async () => {
    const trimmedName = newClassName.trim();
    if (!trimmedName) return toast.error("Vui lòng nhập tên lớp");

    if (classes.some(c => c.className.toLowerCase() === trimmedName.toLowerCase())) {
      return toast.error("Tên lớp đã tồn tại!");
    }

    try {
      const res = await axios.post(
        `${API_URL}/api/Classes/Create`,
        {
          classId: crypto.randomUUID(),
          className: trimmedName,
          homeroomTeacherId: "00000000-0000-0000-0000-000000000000",
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token()}`,
          },
        }
      );
      const result = res.data;
      if (result.success) {
        toast.success("Thêm lớp thành công!");
        setNewClassName("");
        setShowClassModal(false);
        await fetchClasses();
      } else {
        toast.error(result.message || "Thêm lớp thất bại");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi hệ thống khi thêm lớp");
    }
  };

  const handleSubmit = async () => {
    if (!formData.username.trim() || !formData.fullName.trim() || !formData.email.trim()) {
      return toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
    }
    if (formData.username.includes(" ")) return toast.error("Tên đăng nhập không được có khoảng trắng");
    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(formData.email)) {
      return toast.error("Email phải là định dạng @gmail.com");
    }
    if (formData.username.length < 6) return toast.error("Tên đăng nhập ít nhất 6 ký tự");
    if (!editingTeacher && formData.password.length < 6) return toast.error("Mật khẩu ít nhất 6 ký tự");

    try {
      const tempUserId = editingTeacher?.id || crypto.randomUUID();

      const payload: any = {
        userId: tempUserId,
        username: formData.username.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        roleName: "Teacher",
      };

      if (!editingTeacher) {
        payload.passwordHash = formData.password;
      } else if (formData.password.trim()) {
        payload.passwordHash = formData.password.trim();
      }

      const url = editingTeacher ? `${API_URL}/api/User/Update` : `${API_URL}/api/User/Create`;
      const userRes = await axios({
        method: editingTeacher ? "PUT" : "POST",
        url,
        data: payload,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
      });
      const userResult = userRes.data;
      if (!userResult.success) {
        return toast.error(userResult.message || "Lỗi khi lưu thông tin giáo viên");
      }

      // LẤY USERID CHÍNH XÁC NHẤT TỪ BACKEND
      let finalUserId = editingTeacher?.id || tempUserId;
      if (userResult.data?.id) finalUserId = userResult.data.id;
      else if (userResult.data?.userId) finalUserId = userResult.data.userId;

      // CẬP NHẬT LỚP CHỦ NHIỆM - HOẠT ĐỘNG HOÀN HẢO 100%
      const currentClasses = formData.selectedClasses;
      const previousClasses = editingTeacher?.classTeacherId || [];

      const added = currentClasses.filter(id => !previousClasses.includes(id));
      const removed = previousClasses.filter(id => !currentClasses.includes(id));

      // Gán GVCN cho lớp mới
      for (const classId of added) {
        const cls = classes.find(c => c.classId === classId);
        if (cls) {
          const res = await axios.put(
            `${API_URL}/api/Classes/Update`,
            {
              classId: cls.classId,
              className: cls.className,
              homeroomTeacherId: finalUserId
            },
            {
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token()}`,
              },
            }
          );
          if (!res.data.success) {
            toast.warning(`Không gán được lớp ${cls.className}: ${res.data.message || "Lỗi"}`);
          }
        }
      }

      // Bỏ GVCN khỏi lớp cũ
      for (const classId of removed) {
        const cls = classes.find(c => c.classId === classId);
        if (cls) {
          await axios.put(
            `${API_URL}/api/Classes/Update`,
            {
              classId: cls.classId,
              className: cls.className,
              homeroomTeacherId: "00000000-0000-0000-0000-000000000000"
            },
            {
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token()}`,
              },
            }
          );
        }
      }

      toast.success(editingTeacher ? "Cập nhật giáo viên thành công!" : "Thêm giáo viên thành công!");
      setShowModal(false);
      resetForm();
      await Promise.all([fetchTeachers(), fetchClasses()]);
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || "Có lỗi xảy ra. Vui lòng thử lại!");
    }
  };

   

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      username: teacher.username,
      password: "",
      fullName: teacher.fullName,
      email: teacher.email,
      selectedClasses: teacher.classTeacherId || [],
    });
    setShowModal(true);
  };

  const handleDelete = async (teacherId: string) => {
    if (!confirm("Xóa giáo viên này? Tất cả lớp chủ nhiệm sẽ bị bỏ GVCN.")) return;

    try {
      const res = await axios.delete(`${API_URL}/api/User/Delete/${teacherId}`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      const result = res.data;
      if (result.success) {
        toast.success("Xóa giáo viên thành công!");
        await Promise.all([fetchTeachers(), fetchClasses()]);
      } else {
        toast.error(result.message || "Xóa thất bại");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi xóa giáo viên");
    }
  };

  const resetForm = () => {
    setFormData({
      username: "",
      password: "",
      fullName: "",
      email: "",
      selectedClasses: [],
    });
    setEditingTeacher(null);
  };

  const toggleClassSelection = (classId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedClasses: prev.selectedClasses.includes(classId)
        ? prev.selectedClasses.filter(id => id !== classId)
        : [...prev.selectedClasses, classId],
    }));
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch =
      teacher.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass = !filterClass || teacher.classTeacherId.includes(filterClass);

    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "hasClass" && teacher.classTeacherId.length > 0) ||
      (filterStatus === "noClass" && teacher.classTeacherId.length === 0);

    return matchesSearch && matchesClass && matchesStatus;
  });

  const paginatedTeachers = filteredTeachers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterClass("");
    setFilterStatus("all");
  };

  const getClassName = (classId: string) => {
    return classes.find(c => c.classId === classId)?.className || "";
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={48} color="primary" />
          <Typography variant="h6" color="textSecondary">
            Đang tải danh sách giáo viên...
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <>
      <Toaster position="top-center" richColors closeButton />
      <Box sx={{ minHeight: "100vh", bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)", p: 3 }}>
        <Box maxWidth="xl" mx="auto">

          {/* Header */}
          <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{ bgcolor: "linear-gradient(to bottom right, #3B82F6, #6366F1)", p: 1.5, borderRadius: 2 }}>
                  <SchoolIcon sx={{ color: "white", fontSize: 32 }} />
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    Quản lý Giáo viên
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Tổng: {teachers.length} giáo viên • Năm học 2025-2026
                  </Typography>
                </Box>
              </Stack>
              <Button
                variant="contained"
                color="success"
                startIcon={<PlusIcon />}
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
              >
                Thêm giáo viên
              </Button>
            </Stack>
          </Paper>

          {/* Filter Section */}
          <Paper elevation={3} sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  placeholder="Tìm theo tên, email, username..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon color="action" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Lớp học</InputLabel>
                  <Select value={filterClass} onChange={(e) => setFilterClass(e.target.value as string)} label="Lớp học">
                    <MenuItem value="">Tất cả các lớp</MenuItem>
                    {classes.map((cls) => (
                      <MenuItem key={cls.classId} value={cls.classId}>
                        {cls.className}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as string)} label="Trạng thái">
                    <MenuItem value="all">Tất cả trạng thái</MenuItem>
                    <MenuItem value="hasClass">Có lớp chủ nhiệm</MenuItem>
                    <MenuItem value="noClass">Chưa có lớp</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <Button fullWidth variant="outlined" color="error" startIcon={<XIcon />} onClick={clearFilters}>
                  Xóa bộ lọc
                </Button>
              </Grid>
            </Grid>

            {(searchTerm || filterClass || filterStatus !== "all") && (
              <Stack direction="row" spacing={1} alignItems="center" mt={2} flexWrap="wrap" gap={1}>
                <FilterIcon fontSize="small" />
                <Typography variant="body2">Đang lọc:</Typography>
                {searchTerm && (
                  <Typography variant="body2" sx={{ bgcolor: "#BFDBFE", p: 1, borderRadius: 1 }}>
                    Tìm kiếm: "{searchTerm}"
                    <IconButton size="small" onClick={() => setSearchTerm("")}><XIcon fontSize="small" /></IconButton>
                  </Typography>
                )}
                {filterClass && (
                  <Typography variant="body2" sx={{ bgcolor: "#BBF7D0", p: 1, borderRadius: 1 }}>
                    Lớp: {getClassName(filterClass)}
                    <IconButton size="small" onClick={() => setFilterClass("")}><XIcon fontSize="small" /></IconButton>
                  </Typography>
                )}
                {filterStatus !== "all" && (
                  <Typography variant="body2" sx={{ bgcolor: "#EDE9FE", p: 1, borderRadius: 1 }}>
                    {filterStatus === "hasClass" ? "Có lớp chủ nhiệm" : "Chưa có lớp"}
                    <IconButton size="small" onClick={() => setFilterStatus("all")}><XIcon fontSize="small" /></IconButton>
                  </Typography>
                )}
                <Typography variant="body2" color="textSecondary">
                  ({filteredTeachers.length} kết quả)
                </Typography>
              </Stack>
            )}
          </Paper>

          {/* Table */}
          <TableContainer component={Paper} elevation={3}>
            <Table>
              <TableHead sx={{ bgcolor: "linear-gradient(to right, #2563EB, #4F46E5)" }}>
                <TableRow>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>STT</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Tên đăng nhập</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Họ tên</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Email</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Lớp chủ nhiệm</TableCell>
                  <TableCell align="center" sx={{ color: "Black", fontWeight: "bold" }}>Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedTeachers.map((teacher, i) => (
                  <TableRow key={teacher.id} hover>
                    <TableCell>{page * rowsPerPage + i + 1}</TableCell>

                    {/* Username */}
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <UserIcon fontSize="small" color="action" />
                        {teacher.username}
                      </Stack>
                    </TableCell>

                    {/* Full name (ĐÃ SỬA) */}
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <UserIcon fontSize="small" style={{ color: "black" }} />
                        {teacher.fullName}
                      </Stack>
                    </TableCell>

                    {/* Email */}
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <MailIcon fontSize="small" color="action" />
                        {teacher.email}
                      </Stack>
                    </TableCell>

                    {/* Lớp giáo viên phụ trách */}
                    <TableCell>
                      {teacher.classTeacherName?.length > 0 ? (
                        <Stack direction="row" flexWrap="wrap" spacing={1}>
                          {teacher.classTeacherName.map((className, idx) => (
                            <Typography
                              key={idx}
                              sx={{
                                bgcolor: "#BFDBFE",
                                px: 1.5,
                                py: 0.5,
                                borderRadius: 2,
                                fontSize: "0.875rem"
                              }}
                            >
                              {className}
                            </Typography>
                          ))}
                        </Stack>
                      ) : (
                        <Typography color="text.secondary">Chưa có lớp</Typography>
                      )}
                    </TableCell>

                    {/* Action buttons */}
                    <TableCell align="center">
                      <Stack direction="row" justifyContent="center" spacing={1}>
                        <IconButton color="primary" onClick={() => handleEdit(teacher)}>
                          <EditIcon />
                        </IconButton>
                        <IconButton color="error" onClick={() => handleDelete(teacher.id)}>
                          <Trash2Icon />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Empty state */}
                {filteredTeachers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <Typography variant="h6" color="text.secondary">
                        {searchTerm || filterClass || filterStatus !== "all"
                          ? "Không tìm thấy giáo viên phù hợp"
                          : "Chưa có giáo viên nào"}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    colSpan={6}
                    count={filteredTeachers.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    labelRowsPerPage="Số hàng mỗi trang:"
                    labelDisplayedRows={({ from, to, count }) => `${from}-${to} trong số ${count !== -1 ? count : `hơn ${to}`}`}
                  />
                </TableRow>
              </TableFooter>
            </Table>
          </TableContainer>

          {/* Stats Cards */}
          <Grid container spacing={3} mt={4}>
            <Grid item xs={12} md={3}>
              <Card elevation={3}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">Tổng số giáo viên</Typography>
                  <Typography variant="h4" color="primary" fontWeight="bold">{teachers.length}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card elevation={3}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">Có lớp chủ nhiệm</Typography>
                  <Typography variant="h4" color="success.main" fontWeight="bold">
                    {teachers.filter(t => t.classTeacherId.length > 0).length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card elevation={3}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">Chưa có lớp</Typography>
                  <Typography variant="h4" color="warning.main" fontWeight="bold">
                    {teachers.filter(t => t.classTeacherId.length === 0).length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card elevation={3}>
                <CardContent>
                  <Typography variant="body2" color="textSecondary">Kết quả lọc hiện tại</Typography>
                  <Typography variant="h4" sx={{ color: "#7E22CE" }} fontWeight="bold">{filteredTeachers.length}</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Modal Thêm/Sửa giáo viên */}
          <Dialog open={showModal} onClose={() => setShowModal(false)} maxWidth="md" fullWidth>
            <DialogTitle>
              {editingTeacher ? "Chỉnh sửa giáo viên" : "Thêm giáo viên mới"}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} mt={1}>
                <TextField
                  label="Tên đăng nhập *"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  fullWidth
                  helperText={editingTeacher ? "Có thể thay đổi tên đăng nhập" : "Ít nhất 6 ký tự, không khoảng trắng"}
                />
                {!editingTeacher && (
                  <TextField
                    label="Mật khẩu *"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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
                )}
                {editingTeacher && formData.password && (
                  <TextField
                    label="Mật khẩu mới (để trống nếu không đổi)"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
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
                )}
                <TextField

                  label="Họ và tên *"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  fullWidth
                />
                <TextField
                  label="Email *"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  fullWidth
                  helperText="Chỉ chấp nhận email @gmail.com"
                />
                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="subtitle1" fontWeight="bold">
                      Lớp chủ nhiệm (có thể chọn nhiều)
                    </Typography>
                    <Button startIcon={<PlusIcon />} onClick={() => setShowClassModal(true)} color="success" size="small">
                      Thêm lớp mới
                    </Button>
                  </Stack>
                  <Paper variant="outlined" sx={{ p: 2, maxHeight: 300, overflowY: "auto", bgcolor: "grey.50" }}>
                    {classes.length === 0 ? (
                      <Typography color="textSecondary" align="center">
                        Chưa có lớp nào. Hãy thêm lớp mới!
                      </Typography>
                    ) : (
                      <List>
                        {classes.map((cls) => (
                          <ListItem key={cls.classId} disablePadding>
                            <FormControlLabel
                              control={
                                <Checkbox
                                  checked={formData.selectedClasses.includes(cls.classId)}
                                  onChange={() => toggleClassSelection(cls.classId)}
                                />
                              }
                              label={
                                <Stack direction="row" spacing={1} alignItems="center">
                                  <Typography fontWeight="medium">{cls.className}</Typography>
                                  {cls.homeroomTeacherName && (
                                    <Typography variant="body2" color="text.secondary">
                                      (GVCN hiện tại: {cls.homeroomTeacherName})
                                    </Typography>
                                  )}
                                </Stack>
                              }
                            />
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </Paper>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
              <Button onClick={() => setShowModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleSubmit}>
                {editingTeacher ? "Cập nhật" : "Thêm giáo viên"}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Modal Thêm lớp mới */}
          <Dialog open={showClassModal} onClose={() => setShowClassModal(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Thêm lớp học mới</DialogTitle>
            <DialogContent>
              <TextField
                autoFocus
                margin="dense"
                label="Tên lớp *"
                placeholder="Ví dụ: 10A1, 12C3..."
                fullWidth
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                sx={{ mt: 2 }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShowClassModal(false)}>Hủy</Button>
              <Button variant="contained" color="primary" onClick={handleAddClass}>
                Tạo lớp
              </Button>
            </DialogActions>
          </Dialog>

        </Box>
      </Box>
    </>
  );
}