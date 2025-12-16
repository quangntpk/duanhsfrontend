"use client";

import { useState, useEffect } from "react";
import { toast, Toaster } from "sonner";
import {
  BookOpen,
  Plus,
  Edit2,
  Trash2,
  Search,
  X,
  Save,
  RefreshCw,
  Library,
  GraduationCap,
} from "lucide-react";
import axios from "axios";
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
import Chip from "@mui/material/Chip";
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
import Alert from "@mui/material/Alert";
import Container from "@mui/material/Container";    
import Grid from "@mui/material/Grid";   
import {subjectsService } from "../../Service/subjectsService";           
import { randomUUID } from "crypto";

interface SubjectItem {
  subjectId: string;
  subjectName: string;
}

interface ConfirmDelete {
  id: string;
  name: string;
}

const SUBJECT_TEMPLATES = [
  "Toán học",
  "Vật lý",
  "Hóa học",
  "Sinh học",
  "Ngữ văn",
  "Tiếng Anh",
  "Lịch sử",
  "Địa lý",
  "Tin học",
  "Giáo dục công dân",
  "Thể dục",
  "Âm nhạc",
  "Mỹ thuật",
  "Công nghệ",
  "Giáo dục quốc phòng",
];

export default function SubjectManagement() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [formData, setFormData] = useState<SubjectItem>({
    subjectId: "",
    subjectName: "",
  });
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDelete | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

  useEffect(() => {
    fetchSubjects();
  }, []);

  const getToken = (): string | null => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      toast.error("Phiên đăng nhập đã hết hạn!");
      setTimeout(() => (window.location.href = "/login"), 2000);
      return null;
    }
    return token;
  };

  const fetchSubjects = async () => {
    setIsLoading(true);
    try {
      const token = getToken();
      if (!token) return;

      const res = await subjectsService.getAll();

      if (!res.data) throw new Error();

      const result = res.data;
      if (result.success) {
        setSubjects(result.data || []);
      } else {
        toast.error(result.message || "Lỗi tải dữ liệu");
      }
    } catch {
      toast.error("Không thể kết nối server!");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreate = async () => {
  if (!formData.subjectName.trim()) {
    toast.error("Vui lòng nhập tên môn học!");
    return;
  }

  try {
    const token = getToken();
    if (!token) return;

    const res = await subjectsService.create(
      {
        subjectId: crypto.randomUUID(),
        subjectName: formData.subjectName.trim(),
      },
    );

    const result = res.data;
    if (result && result.success) {
      toast.success(`Tạo thành công môn "${formData.subjectName}"!`);
      setOpenModal(false);
      setFormData({ subjectId: "", subjectName: "" });
      fetchSubjects();
    } else {
      toast.error(result.message || "Tạo thất bại!");
    }
  } catch (err) {
    toast.error("Lỗi kết nối khi tạo!");
  }
};


  const handleUpdate = async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await subjectsService.update({
        subjectId: formData.subjectId,
        subjectName: formData.subjectName.trim(),
      });

      const result = res.data;
      if (res.data && result.success) {
        toast.success("Cập nhật thành công!");
        setOpenModal(false);
        setFormData({ subjectId: "", subjectName: "" });
        fetchSubjects();
      } else {
        toast.error(result.message || "Cập nhật thất bại!");
      }
    } catch {
      toast.error("Lỗi khi cập nhật!");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;

    try {
      const token = getToken();
      if (!token) return;

      const res = await subjectsService.delete(confirmDelete.id);

      const result = res.data;
      if (res.data && result.success) {
        toast.success("Xóa thành công!");
        fetchSubjects();
      } else {
        toast.error(result.message || "Xóa thất bại!");
      }
    } catch {
      toast.error("Lỗi kết nối server!");
    } finally {
      setConfirmDelete(null);
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setFormData({ subjectId: "", subjectName: "" });
    setOpenModal(true);
  };

  const openEditModal = (subject: SubjectItem) => {
    setModalMode("edit");
    setFormData(subject);
    setOpenModal(true);
  };

  const closeModal = () => {
    setOpenModal(false);
    setFormData({ subjectId: "", subjectName: "" });
  };

  const handleSubmit = () => {
    if (!formData.subjectName.trim()) {
      toast.error("Vui lòng nhập tên môn học!");
      return;
    }
    modalMode === "create" ? handleCreate() : handleUpdate();
  };

  const filteredSubjects = subjects.filter((s) =>
    s.subjectName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const paginatedSubjects = filteredSubjects.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getSubjectColor = (i: number): string => {
    const colors = [
      "#3b82f6",
      "#8b5cf6",
      "#10b981",
      "#f59e0b",
      "#ec4899",
      "#6366f1",
      "#ef4444",
      "#14b8a6",
      "#f97316",
      "#06b6d4",
    ];
    return colors[i % colors.length];
  };

  if (isLoading) {
    return (
      <Box className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <Stack direction="column" spacing={4} alignItems="center">
          <CircularProgress size={80} thickness={5} color="primary" />
          <Typography variant="h5" fontWeight="bold" color="text.secondary">
            Đang tải dữ liệu...
          </Typography>
          <RefreshCw className="w-12 h-12 text-blue-600 animate-spin" />
        </Stack>
      </Box>
    );
  }

  return (
    <Box className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4 md:p-8">
      <Toaster position="top-center" richColors closeButton />

      {/* Confirm Delete Dialog */}
      <Dialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)}>
        <DialogTitle>Xác nhận xóa môn học?</DialogTitle>
        <DialogContent>
          <Alert severity="error" sx={{ mb: 2 }}>
            <Typography variant="h6" fontWeight="bold">
              "{confirmDelete?.name}"
            </Typography>
          </Alert>
          <Typography>
            Hành động này <strong>không thể hoàn tác</strong>.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(null)}>Hủy</Button>
          <Button onClick={handleDeleteConfirm} variant="contained" color="error">
            Xóa
          </Button>
        </DialogActions>
      </Dialog>

      <Container maxWidth="xl">
        {/* Header */}
        <Card elevation={12} sx={{ borderRadius: 4, mb: 6 }}>
          <CardContent sx={{ p: 6 }}>
            <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", md: "center" }} spacing={4}>
              <Stack direction="row" alignItems="center" spacing={4}>
                <Avatar sx={{ bgcolor: "linear-gradient(135deg, #8b5cf6, #6366f1)", width: 80, height: 80 }}>
                  <Library className="w-12 h-12 text-white" />
                </Avatar>
                <Box>
                  <Typography variant="h3" fontWeight="bold">
                    Quản Lý Môn Học
                  </Typography>
                  <Typography variant="h6" color="text.secondary" mt={1}>
                    Tổng số: {subjects.length} môn
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={2}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshCw />}
                  onClick={fetchSubjects}
                >
                  Tải lại
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Plus />}
                  onClick={openCreateModal}
                  sx={{ bgcolor: "#8b5cf6", "&:hover": { bgcolor: "#7c3aed" } }}
                >
                  Thêm môn học
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {/* Search */}
        <Card elevation={8} sx={{ borderRadius: 4, mb: 6 }}>
          <CardContent sx={{ p: 4 }}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm môn học..."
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
          </CardContent>
        </Card>

        {/* Table */}
        <Card elevation={16} sx={{ borderRadius: 4, overflow: "hidden" }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "linear-gradient(135deg, #8b5cf6, #6366f1)" }}>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>STT</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Icon</TableCell>
                  <TableCell sx={{ color: "Black", fontWeight: "bold" }}>Tên môn học</TableCell>
                  <TableCell align="center" sx={{ color: "Black", fontWeight: "bold" }}>Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedSubjects.map((subject, i) => (
                  <TableRow key={subject.subjectId} hover>
                    <TableCell sx={{ fontWeight: "medium" }}>{page * rowsPerPage + i + 1}</TableCell>
                    <TableCell>
                      <Avatar sx={{ bgcolor: getSubjectColor(i) }}>
                        <GraduationCap className="w-7 h-7 text-white" />
                      </Avatar>
                    </TableCell>
                    <TableCell>
                      <Typography variant="h6" fontWeight="bold">
                        {subject.subjectName}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={2} justifyContent="center">
                        <Button
                      
                          startIcon={<Edit2 className="w-4 h-4" />}
                          onClick={() => openEditModal(subject)}
                          color="primary"
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="outlined"
                          startIcon={<Trash2 className="w-4 h-4" />}
                          onClick={() => setConfirmDelete({ id: subject.subjectId, name: subject.subjectName })}
                          color="error"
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
                    count={filteredSubjects.length}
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

          {filteredSubjects.length === 0 && (
            <Box sx={{ py: 16, textAlign: "center" }}>
              <Library className="w-24 h-24 text-gray-300 mx-auto mb-4" />
              <Typography variant="h5" color="text.secondary">
                {searchTerm ? "Không tìm thấy môn học nào" : "Chưa có môn học nào"}
              </Typography>
              {!searchTerm && (
                <Button
                  variant="contained"
                  startIcon={<Plus />}
                  onClick={openCreateModal}
                  sx={{ mt: 4 }}
                >
                  Thêm môn học đầu tiên
                </Button>
              )}
            </Box>
          )}
        </Card>
      </Container>

      {/* Create/Edit Dialog */}
      <Dialog open={openModal} onClose={closeModal} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" fontWeight="bold">
              {modalMode === "create" ? "Thêm môn học mới" : "Chỉnh sửa môn học"}
            </Typography>
            <IconButton onClick={closeModal}>
              <X />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={4} mt={2}>
            <TextField
              autoFocus
              fullWidth
              label="Tên môn học"
              value={formData.subjectName}
              onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <BookOpen className="w-5 h-5 text-gray-400" />
                  </InputAdornment>
                ),
              }}
              helperText="Gợi ý: Chọn từ danh sách hoặc nhập tên tùy ý"
              inputProps={{ list: "subject-templates" }}
            />
            <datalist id="subject-templates">
              {SUBJECT_TEMPLATES.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={closeModal}>Hủy</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!formData.subjectName.trim()}
            startIcon={<Save />}
            sx={{ bgcolor: "#8b5cf6", "&:hover": { bgcolor: "#7c3aed" } }}
          >
            {modalMode === "create" ? "Tạo mới" : "Cập nhật"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}