"use client";
import { classService } from "../../Service/classesService";
import { userService } from "../../Service/userService";
import { useState, useEffect } from "react";
import { toast, Toaster } from "sonner";
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  Search,
  X,
  Save,
  RefreshCw,
  User,
  BookOpen,
  Eye,
  EyeOff,
} from "lucide-react";

// MUI Imports
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import Avatar from "@mui/material/Avatar";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableFooter from "@mui/material/TableFooter";
import TablePagination from "@mui/material/TablePagination";
import Paper from "@mui/material/Paper";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import axios from "axios";

interface ClassItem {
  classId: string;
  className: string;
  homeroomTeacherId: string;
  homeroomTeacherName?: string;
}

interface Teacher {
  teacherId: string;
  teacherName: string;
  username?: string;
  email?: string;
}

export default function ClassManagement() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTeacherId, setFilterTeacherId] = useState("");
  const [openClassModal, setOpenClassModal] = useState(false);
  const [openTeacherModal, setOpenTeacherModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");

  const [formData, setFormData] = useState({
    classId: "",
    className: "",
    homeroomTeacherId: "",
  });

  const [teacherFormData, setTeacherFormData] = useState({
    username: "",
    passwordHash: "",
    fullName: "",
    email: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
  }, []);

  const getToken = () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Phiên đăng nhập hết hạn!");
      setTimeout(() => (window.location.href = "/login"), 2000);
      return null;
    }
    return token;
  };

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const token = getToken();
      if (!token) return;

      const res = await classService.getAll();
      if (res.data.success) {
        setClasses(res.data.data || []);
      }
    } catch {
      toast.error("Không thể tải danh sách lớp học");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await userService.getAll(); 

      if (res.data.success) {
        const teachersOnly = res.data.data
          .filter((u: any) => u.role === "Teacher")
          .map((u: any) => ({
            teacherId: u.id,
            teacherName: u.fullName || u.username,
          }));
        setTeachers(teachersOnly);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateClass = async () => {
    if (!formData.className.trim() || !formData.homeroomTeacherId) {
      toast.warning("Vui lòng nhập đầy đủ tên lớp và chọn GVCN!");
      return;
    }

    try {
      const token = getToken();
      if (!token) return;

      const res = await classService.create({
        id: crypto.randomUUID(),
        className: formData.className,
        homeroomTeacherId: formData.homeroomTeacherId,
      });

      if (res.data.success) {
        toast.success("Tạo lớp thành công!");
        setOpenClassModal(false);
        fetchClasses();
      } else {
        toast.error(res.data.message || "Tạo lớp thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi tạo lớp!");
    }
  };

  const handleUpdateClass = async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await classService.update({
        classId: formData.classId,
        className: formData.className,
        homeroomTeacherId: formData.homeroomTeacherId,
      });

      if (res.data.success) {
        toast.success("Cập nhật lớp thành công!");
        setOpenClassModal(false);
        fetchClasses();
      } else {
        toast.error(res.data.message || "Cập nhật thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi cập nhật!");
    }
  };

  const handleDeleteClass = async (classId: string, className: string) => {
    if (!confirm(`Xóa lớp "${className}"? Hành động này không thể hoàn tác.`)) return;

    try {
      const token = getToken();
      if (!token) return;

      await classService.delete(classId);

      toast.success("Xóa lớp thành công!");
      fetchClasses();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Xóa thất bại!");
    }
  };

  const handleCreateTeacher = async () => {
    if (teacherFormData.username.includes(" ")) return toast.error("Tên đăng nhập không được có khoảng trắng!");
    if (teacherFormData.username.length < 6) return toast.error("Tên đăng nhập ít nhất 6 ký tự!");
    if (teacherFormData.passwordHash.length < 6) return toast.error("Mật khẩu ít nhất 6 ký tự!");
    if (!/^[\w.-]+@gmail\.com$/.test(teacherFormData.email)) return toast.error("Email phải là @gmail.com!");

    try {
      const token = getToken();
      if (!token) return;

      const res = await userService.create(
        {
          userId: crypto.randomUUID(),
          username: teacherFormData.username,
          passwordHash: teacherFormData.passwordHash,
          fullName: teacherFormData.fullName,
          email: teacherFormData.email,
          roleName: "Teacher",
          classId: "00000000-0000-0000-0000-000000000000",
        }
      );
      

      if (res.data.success) {
        toast.success("Thêm giáo viên thành công!");
        setOpenTeacherModal(false);
        fetchTeachers();
      } else {
        toast.error(res.data.message || "Thêm giáo viên thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi thêm giáo viên!");
    }
  };

  const openCreateClass = () => {
    setModalMode("create");
    setFormData({ classId: "", className: "", homeroomTeacherId: "" });
    setOpenClassModal(true);
  };

  const openEditClass = (cls: ClassItem) => {
    setModalMode("edit");
    setFormData({
      classId: cls.classId,
      className: cls.className,
      homeroomTeacherId: cls.homeroomTeacherId,
    });
    setOpenClassModal(true);
  };

  const filteredClasses = classes.filter((c) => {
    const matchSearch = c.className.toLowerCase().includes(searchTerm.toLowerCase());
    const matchTeacher = !filterTeacherId || c.homeroomTeacherId === filterTeacherId;
    return matchSearch && matchTeacher;
  });

  const paginatedClasses = filteredClasses.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getTeacherName = (id: string) => {
    const t = teachers.find((t) => t.teacherId === id);
    return t ? t.teacherName : "Chưa có GVCN";
  };

  if (isLoading) {
    return (
      <Box className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <Stack spacing={4} alignItems="center">
          <CircularProgress size={80} thickness={5} color="primary" />
          <Typography variant="h5" fontWeight="bold" color="text.secondary">
            Đang tải danh sách lớp học...
          </Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <Toaster position="top-center" richColors closeButton />

      <Container maxWidth="xl">

        {/* Header */}
        <Card elevation={12} sx={{ borderRadius: 4, mb: 6 }}>
          <CardContent sx={{ p: 6 }}>
            <Stack direction="row" alignItems="center" spacing={4}>
              <Avatar sx={{ bgcolor: "linear-gradient(135deg, #3b82f6, #6366f1)", width: 80, height: 80 }}>
                <Users className="w-12 h-12 text-white" />
              </Avatar>

              <Box>
                <Typography variant="h3" fontWeight="bold">
                  Quản Lý Lớp Học
                </Typography>
                <Typography variant="h6" color="text.secondary" mt={1}>
                  Tổng: <strong>{classes.length}</strong> lớp học
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={2}>
              <Button variant="outlined" startIcon={<RefreshCw />} onClick={fetchClasses}>
                Tải lại
              </Button>
              <Button
                variant="contained"
                startIcon={<Plus />}
                onClick={openCreateClass}
                sx={{ bgcolor: "#6366f1", "&:hover": { bgcolor: "#4f46e5" } }}
              >
                Thêm lớp mới
              </Button>
            </Stack>

          </CardContent>
        </Card>

        {/* Search & Filter */}
        <Card elevation={8} sx={{ borderRadius: 4, mb: 6 }}>
          <CardContent sx={{ p: 4 }}>
            <Grid container spacing={3}>
              <Grid xs={12} md={5}>
                <TextField
                  fullWidth
                  placeholder="Tìm tên lớp..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search className="w-5 h-5 text-gray-400" />
                      </InputAdornment>
                    ),
                  }}
                  variant="outlined"
                  sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3, bgcolor: "grey.50" } }}
                />
              </Grid>

              <Grid xs={12} md={5}>
                <FormControl fullWidth>
                  <InputLabel>GVCN</InputLabel>
                  <Select
                    value={filterTeacherId}
                    onChange={(e) => setFilterTeacherId(e.target.value)}
                    label="GVCN"
                    sx={{ borderRadius: 3, bgcolor: "grey.50" }}
                  >
                    <MenuItem value="">Tất cả giáo viên</MenuItem>
                    {teachers.map((t) => (
                      <MenuItem key={t.teacherId} value={t.teacherId}>
                        {t.teacherName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid xs={12} md={2}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<X />}
                  onClick={() => {
                    setSearchTerm("");
                    setFilterTeacherId("");
                  }}
                  sx={{ height: 56 }}
                >
                  Xóa lọc
                </Button>
              </Grid>
            </Grid>

            {(searchTerm || filterTeacherId) && (
              <Stack direction="row" spacing={1} mt={3} flexWrap="wrap" gap={1}>
                <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center" }}>
                  Đang lọc:
                </Typography>
                {searchTerm && (
                  <Chip label={`Lớp: "${searchTerm}"`} onDelete={() => setSearchTerm("")} color="primary" />
                )}
                {filterTeacherId && (
                  <Chip label={`GVCN: ${getTeacherName(filterTeacherId)}`} onDelete={() => setFilterTeacherId("")} color="success" />
                )}
                <Typography variant="body2" color="text.secondary">
                  ({filteredClasses.length} kết quả)
                </Typography>
              </Stack>
            )}
          </CardContent>
        </Card>

        {/* Table */}
        <Card elevation={16} sx={{ borderRadius: 4, overflow: "hidden" }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "linear-gradient(135deg, #3b82f6, #6366f1)" }}>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>STT</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Tên lớp</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>GVCN</TableCell>
                  <TableCell align="center" sx={{ color: "Black", fontWeight: "bold" }}>Hành động</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedClasses.map((cls, i) => (
                  <TableRow key={cls.classId} hover sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                    <TableCell sx={{ fontWeight: "medium" }}>{page * rowsPerPage + i + 1}</TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Avatar sx={{ bgcolor: "#6366f1" }}>
                          <BookOpen className="w-5 h-5 text-white" />
                        </Avatar>
                        <Typography variant="h6" fontWeight="bold">
                          {cls.className}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <User className="w-4 h-4 text-gray-500" />
                        <Typography color={cls.homeroomTeacherId ? "text.primary" : "text.secondary"}>
                          {getTeacherName(cls.homeroomTeacherId)}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={2} justifyContent="center">
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Edit2 className="w-4 h-4" />}
                          onClick={() => openEditClass(cls)}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          color="error"
                          startIcon={<Trash2 className="w-4 h-4" />}
                          onClick={() => handleDeleteClass(cls.classId, cls.className)}
                        >
                          Xóa
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    colSpan={4}
                    count={filteredClasses.length}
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

          {filteredClasses.length === 0 && (
            <Box sx={{ py: 12, textAlign: "center" }}>
              <Users className="w-20 h-20 text-gray-300 mx-auto mb-4" />
              <Typography variant="h6" color="text.secondary">
                {searchTerm || filterTeacherId ? "Không tìm thấy lớp nào" : ""}
              </Typography>
            </Box>
          )}
        </Card>
      </Container>

      {/* Modal Thêm/Sửa Lớp */}
      <Dialog open={openClassModal} onClose={() => setOpenClassModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" fontWeight="bold">
              {modalMode === "create" ? "Thêm lớp học mới" : "Chỉnh sửa lớp"}
            </Typography>
            <IconButton onClick={() => setOpenClassModal(false)}>
              <X />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} mt={2}>
            <TextField
              label="Tên lớp"
              placeholder="Ví dụ: 10A1, 11B2..."
              value={formData.className}
              onChange={(e) => setFormData({ ...formData, className: e.target.value })}
              fullWidth
              autoFocus
              required
            />
            <FormControl fullWidth>
              <InputLabel>Giáo viên chủ nhiệm</InputLabel>
              <Select
                value={formData.homeroomTeacherId}
                onChange={(e) => setFormData({ ...formData, homeroomTeacherId: e.target.value })}
                label="Giáo viên chủ nhiệm"
              >
                <MenuItem value="">-- Chọn giáo viên --</MenuItem>
                {teachers.map((t) => (
                  <MenuItem key={t.teacherId} value={t.teacherId}>
                    {t.teacherName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              variant="contained"
              color="success"
              startIcon={<Plus />}
              onClick={() => setOpenTeacherModal(true)}
              sx={{ alignSelf: "flex-start" }}
            >
              Thêm giáo viên mới
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenClassModal(false)}>Hủy</Button>
          <Button
            variant="contained"
            onClick={modalMode === "create" ? handleCreateClass : handleUpdateClass}
            disabled={!formData.className || !formData.homeroomTeacherId}
            sx={{ bgcolor: "#6366f1", "&:hover": { bgcolor: "#4f46e5" } }}
          >
            {modalMode === "create" ? "Tạo lớp" : "Cập nhật"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modal Thêm Giáo Viên */}
      <Dialog open={openTeacherModal} onClose={() => setOpenTeacherModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" fontWeight="bold">Thêm giáo viên mới</Typography>
            <IconButton onClick={() => setOpenTeacherModal(false)}>
              <X />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} mt={2}>
            <TextField
              label="Tên đăng nhập"
              placeholder="Ít nhất 6 ký tự, không khoảng trắng"
              value={teacherFormData.username}
              onChange={(e) => setTeacherFormData({ ...teacherFormData, username: e.target.value })}
              fullWidth
            />
            <TextField
              label="Mật khẩu"
              type={showPassword ? "text" : "password"}
              placeholder="Ít nhất 6 ký tự"
              value={teacherFormData.passwordHash}
              onChange={(e) => setTeacherFormData({ ...teacherFormData, passwordHash: e.target.value })}
              fullWidth
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <EyeOff /> : <Eye />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="Họ và tên"
              value={teacherFormData.fullName}
              onChange={(e) => setTeacherFormData({ ...teacherFormData, fullName: e.target.value })}
              fullWidth
            />
            <TextField
              label="Email"
              placeholder="example@gmail.com"
              value={teacherFormData.email}
              onChange={(e) => setTeacherFormData({ ...teacherFormData, email: e.target.value })}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpenTeacherModal(false)}>Hủy</Button>
          <Button
            variant="contained"
            onClick={handleCreateTeacher}
            sx={{ bgcolor: "#10b981", "&:hover": { bgcolor: "#059669" } }}
          >
            Thêm giáo viên
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}