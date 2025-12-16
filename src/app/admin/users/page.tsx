"use client";
import { userService } from "@/app/Service/userService";
import { classService } from "@/app/Service/classesService";
import { useState, useEffect } from "react";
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
  TableFooter,
  TablePagination,
  TextField,
  Typography,
} from "@mui/material";
import {
  Add as PlusIcon,
  Delete as Trash2Icon,
  Edit as Edit2Icon,
  People as UsersIcon,
  Refresh as RefreshCwIcon,
  Search as SearchIcon,
  Visibility as EyeIcon,
  VisibilityOff as EyeOffIcon,
  Close as XIcon,
} from "@mui/icons-material";
import { FilterIcon } from "lucide-react";
import axios from "axios";

interface Student {
  id: string;
  username: string;
  fullName: string;
  email: string;
  classUserName: string | null;
  classId: string;
}

interface ClassOption {
  classId: string;
  className: string;
  homeroomTeacherId: string;
}

interface CurrentUser {
  username: string;
  role: string;
  userId: string;
  classIds: string[];
}

export default function UserHocSinh() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    id: "",
    username: "",
    password: "",
    fullName: "",
    email: "",
    classId: "",
  });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  const getToken = () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Vui lòng đăng nhập lại!");
      setTimeout(() => window.location.href = "/login", 2000);
      return null;
    }
    return token;
  };

  const fetchCurrentUser = async (token: string) => {
    try {
      const res = await axios.post(
        `${API_URL}/api/Token/get-username`,
        { accessToken: token },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "*/*",
          },
        }
      );

      const result = res.data;
      if (result.success) {
        return result.data;
      }
      return null;
    } catch {
      return null;
    }
  };

  const fetchAllData = async () => {
    setIsLoading(true);
    const token = getToken();
    if (!token) return;

    const currUserData = await fetchCurrentUser(token);
    if (!currUserData) {
      toast.error("Không thể lấy thông tin người dùng");
      setIsLoading(false);
      return;
    }

    try {
      const classesRes = await classService.getAll();

      let allUsers: any[] = [];
      let pageNumber = 1;
      const pageSize = 50; 
      let totalCount = 0;

      do {
        const usersRes = await userService.getAll();
        const usersResult = usersRes.data;
        if (usersResult.success) {
          allUsers = [...allUsers, ...(usersResult.data || [])];
          totalCount = usersResult.totalCount || 0;
        } else {
          throw new Error("Failed to fetch users data");
        }

        pageNumber++;
      } while ((pageNumber - 1) * pageSize < totalCount);

      let studentList: Student[] = [];
      let fullCurrentUser: any = null;

      fullCurrentUser = allUsers.find((u: any) => u.username === currUserData.username);

      if (!fullCurrentUser) {
        toast.error("Không tìm thấy thông tin người dùng trong hệ thống");
        setIsLoading(false);
        return;
      }

      studentList = allUsers
        .filter((u: any) => u.role === "Student")
        .map((u: any) => ({
          id: u.id,
          username: u.username,
          fullName: u.fullName,
          email: u.email,
          classUserName: u.classUserName || null,
          classId: u.classId || "",
        }));

      const classesResult = classesRes.data;
      if (classesResult.success) {
        const classList = classesResult.data || [];
        setClasses(classList);
      }

      const currUser: CurrentUser = {
        username: fullCurrentUser.username,
        role: fullCurrentUser.role,
        userId: fullCurrentUser.id,
        classIds: fullCurrentUser.classTeacherId || [],
      };

      if (currUser.role === "Teacher") {
        studentList = studentList.filter((s) => currUser.classIds.includes(s.classId));
      }

      setStudents(studentList);
      setCurrentUser(currUser);
    } catch (err) {
      toast.error("Không thể kết nối đến server");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const validateStudent = (mode: "create" | "edit") => {
    const trimmedUsername = formData.username.trim();
    const trimmedFullName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPassword = formData.password.trim();

    if (!trimmedUsername || !trimmedFullName || !trimmedEmail) {
      toast.warning("Vui lòng điền đầy đủ thông tin bắt buộc!");
      return false;
    }

    if (!formData.classId) {
      toast.error("Vui lòng chọn lớp cho học sinh!");
      return false;
    }

    if (formData.username.includes(" ")) {
      toast.error("Tên đăng nhập không được chứa khoảng trống!");
      return false;
    }
    if (trimmedUsername.length < 6) {
      toast.error("Tên đăng nhập phải ≥ 6 ký tự!");
      return false;
    }
    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(trimmedEmail)) {
      toast.error("Email phải đúng định dạng @gmail.com!");
      return false;
    }

    if (mode === "create" && (!trimmedPassword || trimmedPassword.length < 6)) {
      toast.error("Mật khẩu phải ≥ 6 ký tự!");
      return false;
    }

    if (mode === "edit" && trimmedPassword && trimmedPassword.length < 6) {
      toast.error("Mật khẩu mới phải ≥ 6 ký tự nếu thay đổi!");
      return false;
    }

    return true;
  };

  const handleCreateStudent = async () => {
    if (!validateStudent("create")) return;

    const token = getToken();
    if (!token) return;

    try {
      const res = await userService.create(
        {
          userId: crypto.randomUUID(),
          username: formData.username.trim(),
          passwordHash: formData.password.trim(),
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          roleName: "Student",
          classId: formData.classId || null,
        },
       
      );

      const result = res.data;

      if (result.success) {
        toast.success("Tạo học sinh thành công!");
        setShowModal(false);
        resetStudentForm();
        fetchAllData();
      } else {
        toast.error(result.message || "Tạo học sinh thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi tạo học sinh!");
      console.error(err);
    }
  };

  const handleUpdateStudent = async () => {
    if (!validateStudent("edit")) return;

    const token = getToken();
    if (!token) return;

    try {
      const body: any = {
        userId: formData.id,
        username: formData.username.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        classId: formData.classId || null,
      };

      const trimmedPassword = formData.password.trim();
      if (trimmedPassword) {
        body.passwordHash = trimmedPassword;
      }

      const res = await userService.update(body);

      const result = res.data;

      if (result.success) {
        toast.success("Cập nhật học sinh thành công!");
        setShowModal(false);
        resetStudentForm();
        fetchAllData();
      } else {
        toast.error(result.message || "Cập nhật thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi cập nhật!");
    }
  };

  const handleDeleteStudent = async (id: string, fullName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa học sinh "${fullName}"?`)) return;

    const token = getToken();
    if (!token) return;

    try {
      const res = await userService.delete(id);
      const result = res.data;

      if (result.success) {
        toast.success("Xóa học sinh thành công!");
        fetchAllData();
      } else {
        toast.error(result.message || "Xóa thất bại!");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Lỗi khi xóa!");
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    resetStudentForm();
    if (availableClasses.length > 0) {
      setFormData(prev => ({ ...prev, classId: availableClasses[0].classId }));
    }
    setShowModal(true);
  };

  const openEditModal = (student: Student) => {
    setModalMode("edit");
    let classId = student.classId || "";
    if (!classId && availableClasses.length > 0) {
      classId = availableClasses[0].classId;
    }
    setFormData({
      id: student.id,
      username: student.username,
      password: "",
      fullName: student.fullName,
      email: student.email,
      classId: classId,
    });
    setShowModal(true);
  };

  const resetStudentForm = () => {
    setFormData({
      id: "",
      username: "",
      password: "",
      fullName: "",
      email: "",
      classId: "",
    });
  };

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass = !filterClass || student.classId === filterClass;

    let matchesStatus = true;
    if (filterStatus === "hasClass") {
      matchesStatus = student.classUserName !== null;
    } else if (filterStatus === "noClass") {
      matchesStatus = student.classUserName === null;
    }

    return matchesSearch && matchesClass && matchesStatus;
  });

  const paginatedStudents = filteredStudents.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const clearFilters = () => {
    setSearchTerm("");
    setFilterClass("");
    setFilterStatus("all");
  };

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.classId === classId);
    return cls?.className || "Chưa có lớp";
  };

  const availableClasses = currentUser?.role === "Teacher"
    ? classes.filter(c => currentUser.classIds.includes(c.classId))
    : classes;

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  if (isLoading) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stack alignItems="center" spacing={2}>
          <CircularProgress size={48} color="primary" />
          <Typography variant="h6" color="textSecondary">Đang tải dữ liệu...</Typography>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "linear-gradient(to bottom right, #EFF6FF, #F3E8FF, #FAE8FF)", p: 3 }}>
      <Toaster position="top-center" richColors closeButton />

      <Box maxWidth="xl" mx="auto">

        {/* Header */}
        <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Box sx={{ bgcolor: "linear-gradient(to bottom right, #3B82F6, #6366F1)", p: 1.5, borderRadius: 2 }}>
                <UsersIcon sx={{ color: "white", fontSize: 32 }} />
              </Box>
              <Box>
                <Typography variant="h4" fontWeight="bold">Quản Lý Học Sinh</Typography>
                <Typography variant="body2" color="textSecondary" mt={1}>
                  Tổng số: {students.length} học sinh
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={2}>
              <Button variant="outlined" startIcon={<RefreshCwIcon />} onClick={fetchAllData}>
                Tải lại
              </Button>
              <Button variant="contained" color="primary" startIcon={<PlusIcon />} onClick={openCreateModal}>
                Thêm học sinh mới
              </Button>
            </Stack>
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
                  startAdornment: <InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Lớp học</InputLabel>
                <Select
                  value={filterClass}
                  onChange={(e) => setFilterClass(e.target.value as string)}
                  label="Lớp học"
                >
                  <MenuItem value="">Tất cả các lớp</MenuItem>
                  {availableClasses.map((cls) => (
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
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as string)}
                  label="Trạng thái"
                >
                  <MenuItem value="all">Tất cả trạng thái</MenuItem>
                  <MenuItem value="hasClass">Đã có lớp</MenuItem>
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
            <Stack direction="row" spacing={1} alignItems="center" mt={2}>
              <FilterIcon fontSize="small" />
              <Typography variant="body2">Đang lọc:</Typography>
              {searchTerm && (
                <Typography variant="body2" sx={{ bgcolor: "#BFDBFE", p: 1, borderRadius: 1 }}>
                  Tìm kiếm: "{searchTerm}"
                  <IconButton size="small" onClick={() => setSearchTerm("")}>
                    <XIcon fontSize="small" />
                  </IconButton>
                </Typography>
              )}
              {filterClass && (
                <Typography variant="body2" sx={{ bgcolor: "#BBF7D0", p: 1, borderRadius: 1 }}>
                  Lớp: {getClassName(filterClass)}
                  <IconButton size="small" onClick={() => setFilterClass("")}>
                    <XIcon fontSize="small" />
                  </IconButton>
                </Typography>
              )}
              {filterStatus !== "all" && (
                <Typography variant="body2" sx={{ bgcolor: "#EDE9FE", p: 1, borderRadius: 1 }}>
                  {filterStatus === "hasClass" ? "Đã có lớp" : "Chưa có lớp"}
                  <IconButton size="small" onClick={() => setFilterStatus("all")}>
                    <XIcon fontSize="small" />
                  </IconButton>
                </Typography>
              )}
              <Typography variant="body2" color="textSecondary">
                ({filteredStudents.length} kết quả)
              </Typography>
            </Stack>
          )}
        </Paper>

        {/* Students Table */}
        <TableContainer component={Paper} elevation={3}>
          <Table>
            <TableHead sx={{ bgcolor: "#EFF6FF" }}>
              <TableRow>
                <TableCell>STT</TableCell>
                <TableCell>Tên đăng nhập</TableCell>
                <TableCell>Họ và tên</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Lớp</TableCell>
                <TableCell align="center">Hành động</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedStudents.map((student, index) => (
                <TableRow key={student.id} hover>
                  <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                  <TableCell>{student.username}</TableCell>
                  <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Box sx={{ bgcolor: "linear-gradient(to bottom right, #3B82F6, #6366F1)", p: 1, borderRadius: 1 }}>
                        <UsersIcon sx={{ color: "black", fontSize: 20 }} />
                      </Box>
                      {student.fullName}
                    </Stack>
                  </TableCell>
                  <TableCell>{student.email}</TableCell>
                  <TableCell>
                    {student.classUserName ? (
                      <Typography sx={{ bgcolor: "#BFDBFE", p: 1, borderRadius: 1, display: "inline" }}>
                        {student.classUserName}
                      </Typography>
                    ) : (
                      "Chưa có lớp"
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} justifyContent="center">
                      <Button
                        startIcon={<Edit2Icon />}
                        onClick={() => openEditModal(student)}
                        sx={{ minWidth: 32, px: 1 }}
                      />
                      <Button
                        color="error"
                        startIcon={<Trash2Icon />}
                        onClick={() => handleDeleteStudent(student.id, student.fullName)}
                        sx={{ minWidth: 32, px: 1 }}
                      />
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {filteredStudents.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                    <Typography variant="h6" color="text.secondary">
                      {searchTerm || filterClass || filterStatus !== "all"
                        ? "Không tìm thấy học sinh phù hợp"
                        : "Không tìm thấy học sinh nào"}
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
                  count={filteredStudents.length}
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

        {/* Stats Dashboard */}
        <Grid container spacing={3} mt={4}>
          <Grid item xs={12} md={3}>
            <Card elevation={3} sx={{ textAlign: "center" }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary">Tổng số học sinh</Typography>
                <Typography variant="h4" color="primary">{students.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card elevation={3} sx={{ textAlign: "center" }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary">Đã có lớp</Typography>
                <Typography variant="h4" color="success">
                  {students.filter(s => s.classUserName !== null).length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card elevation={3} sx={{ textAlign: "center" }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary">Chưa có lớp</Typography>
                <Typography variant="h4" color="warning">
                  {students.filter(s => s.classUserName === null).length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={3}>
            <Card elevation={3} sx={{ textAlign: "center" }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary">Kết quả lọc</Typography>
                <Typography variant="h4" sx={{ color: "#7E22CE" }}>{filteredStudents.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Modal Thêm / Sửa học sinh */}
        <Dialog open={showModal} onClose={() => setShowModal(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            {modalMode === "create" ? "Thêm học sinh mới" : "Chỉnh sửa học sinh"}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={3} mt={1}>
              <TextField
                label="Tên đăng nhập *"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                fullWidth
                autoFocus
              />
              {modalMode === "create" && (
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
              {modalMode === "edit" && (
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
              />

              {/* PHẦN QUAN TRỌNG NHẤT: Không cho Teacher chọn rỗng */}
              <FormControl fullWidth>
                <InputLabel>
                  Lớp học *
                </InputLabel>
                <Select
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value as string })}
                  label="Lớp học *"
                >
                  {availableClasses.map((cls) => (
                    <MenuItem key={cls.classId} value={cls.classId}>
                      {cls.className}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowModal(false)}>Hủy</Button>
            <Button
              variant="contained"
              color="primary"
              onClick={modalMode === "create" ? handleCreateStudent : handleUpdateStudent}
            >
              {modalMode === "create" ? "Tạo học sinh" : "Cập nhật"}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
}