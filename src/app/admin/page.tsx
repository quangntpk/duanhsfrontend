"use client";
import { useState, useEffect, useRef } from "react";
import { toast, Toaster } from "sonner";
import {
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  TrendingUp,
  RefreshCw,
  School,
  UserCheck,
  UserX,
  BarChart3,
  Clock,
  TrendingDown
} from "lucide-react";
import Chart from "chart.js/auto";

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
  
  // Bộ lọc ngày tùy ý (người dùng chọn chính xác ngày/tháng/tuần/năm nào cũng được)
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
        fetch(`${API_URL}/api/User/GetAll`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/Classes/GetAll`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/Subjects/GetAll`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/Timetable/GetAll`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const allUsers = usersRes.ok ? (await usersRes.json()).data || [] : [];
      const allClassesData = classesRes.ok ? (await classesRes.json()).data || [] : [];
      const allSubjects = subjectsRes.ok ? (await subjectsRes.json()).data || [] : [];
      const allTimetableData = timetableRes.ok ? (await timetableRes.json()).data || [] : [];

      const students = allUsers.filter((u: any) => u.role === 3);
      const teachers = allUsers.filter((u: any) => u.role === 2);

      const studentsWithClass = students.filter((s: any) => s.classId && s.classId !== "");
      const studentsWithoutClass = students.filter((s: any) => !s.classId || s.classId === "");

      const teachersWithClass = teachers.filter((t: any) => t.classTeacherId && t.classTeacherId.length > 0);
      const teachersWithoutClass = teachers.filter((t: any) => !t.classTeacherId || t.classTeacherId.length === 0);

      const classDistribution = allClassesData.map((cls: any) => ({
        className: cls.className,
        studentCount: students.filter((s: any) => s.classId === cls.classId).length,
      }));

      setAllClasses(allClassesData);
      setRawTimetable(allTimetableData);

      setStats(prev => ({
        ...prev,
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalClasses: allClassesData.length,
        totalSubjects: allSubjects.length,
        studentsWithClass: studentsWithClass.length,
        studentsWithoutClass: studentsWithoutClass.length,
        teachersWithClass: teachersWithClass.length,
        teachersWithoutClass: teachersWithoutClass.length,
        classDistribution,
      }));

      // Ban đầu là toàn bộ dữ liệu
      calculateStats(allTimetableData, allClassesData);

    } catch (err) {
      toast.error("Không thể tải dữ liệu thống kê");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateStats = (timetable: any[], classes: any[]) => {
    // Phân bố môn học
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
      .sort(([,a], [,b]) => b - a)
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

    setStats(prev => ({
      ...prev,
      totalLessons: timetable.length,
      lessonsWithoutTeacher,
      averageLessonsPerClass,
      classLessonDistribution,
      subjectDistribution,
      topBusyTeachers,
      lessonsPerDay,
      lessonsPerMonth,
    }));
  };

  // LỌC THEO KHOẢNG NGÀY TÙY Ý (người chọn
  useEffect(() => {
    if (!rawTimetable.length || !allClasses.length) return;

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

    calculateStats(filtered, allClasses);
  }, [startDate, endDate, rawTimetable, allClasses]);

  useEffect(() => {
    fetchData();
  }, []);

  // ==================== CHARTS ====================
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

    // Student Status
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

    // Teacher Status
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

    // Lesson Status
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

    // Subject Distribution
    if (subjectChartRef.current && stats.subjectDistribution.length > 0) {
      const ctx = subjectChartRef.current.getContext("2d");
      if (ctx) {
        subjectChartInstance.current = new Chart(ctx, {
          type: "doughnut",
          data: {
            labels: stats.subjectDistribution.map(s => s.subjectName),
            datasets: [{
              data: stats.subjectDistribution.map(s => s.count),
              backgroundColor: ["#FF6384","#36A2EB","#FFCE56","#4BC0C0","#9966FF","#FF9F40","#FFCD56","#C9CBCF","#00FF7F","#FF4500","#DA70D6","#32CD32"],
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

    // Top Busy Teachers - Horizontal Bar (đẹp hơn)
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

    // Lessons Per Month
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

    // Class Student Distribution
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

    // Class Lesson Distribution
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

    // Lessons Per Day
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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Đang tải dữ liệu thống kê...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <Toaster position="top-center" richColors closeButton />

      {/* Header + Bộ lọc ngày tùy ý */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 flex items-center gap-3">
              <BarChart3 className="w-10 h-10 text-blue-600" />
              Thống kê tổng quan
            </h1>
            <p className="text-gray-600 mt-2">Dashboard quản trị • Năm học 2025-2026</p>
          </div>

          {/* Bộ lọc ngày tùy ý - siêu linh hoạt */}
          <div className="flex flex-wrap items-center gap-4 bg-white rounded-2xl shadow-lg p-4">
            <span className="font-medium text-gray-700 whitespace-nowrap">Lọc theo thời gian:</span>
            
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Từ ngày</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Đến ngày</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="px-5 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-medium"
            >
              Xóa lọc (Toàn bộ)
            </button>

            <p className="text-xs text-gray-500 mt-1">
              Để trống cả hai ô → xem toàn bộ thời gian
            </p>
          </div>

          {/* <button
            onClick={fetchData}
            className="flex items-center gap-2 px-6 py-3 bg-white text-gray-700 rounded-xl hover:bg-gray-50 transition shadow-md font-medium"
          >
            <RefreshCw className="w-5 h-5" />
            Tải lại
          </button> */}
        </div>
      </div>

      {/* 5 Card thống kê chính */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng học sinh</p>
              <p className="text-4xl font-bold text-blue-600 mt-2">{stats.totalStudents}</p>
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1 text-green-600 text-sm">
                  <UserCheck className="w-4 h-4" />
                  <span>{stats.studentsWithClass}</span>
                </div>
                <div className="flex items-center gap-1 text-orange-600 text-sm">
                  <UserX className="w-4 h-4" />
                  <span>{stats.studentsWithoutClass}</span>
                </div>
              </div>
            </div>
            <div className="bg-blue-100 p-4 rounded-xl">
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-indigo-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng giáo viên</p>
              <p className="text-4xl font-bold text-indigo-600 mt-2">{stats.totalTeachers}</p>
              <div className="flex items-center gap-4 mt-3">
                <div className="flex items-center gap-1 text-blue-600 text-sm">
                  <UserCheck className="w-4 h-4" />
                  <span>{stats.teachersWithClass}</span>
                </div>
                <div className="flex items-center gap-1 text-red-600 text-sm">
                  <UserX className="w-4 h-4" />
                  <span>{stats.teachersWithoutClass}</span>
                </div>
              </div>
            </div>
            <div className="bg-indigo-100 p-4 rounded-xl">
              <GraduationCap className="w-8 h-8 text-indigo-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng lớp học</p>
              <p className="text-4xl font-bold text-green-600 mt-2">{stats.totalClasses}</p>
              <p className="text-sm text-gray-500 mt-3">Năm học 2025-2026</p>
            </div>
            <div className="bg-green-100 p-4 rounded-xl">
              <School className="w-8 h-8 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng môn học</p>
              <p className="text-4xl font-bold text-purple-600 mt-2">{stats.totalSubjects}</p>
              <p className="text-sm text-gray-500 mt-3">Đang giảng dạy</p>
            </div>
            <div className="bg-purple-100 p-4 rounded-xl">
              <BookOpen className="w-8 h-8 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-orange-500 hover:shadow-xl transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-medium">Tổng tiết học</p>
              <p className="text-4xl font-bold text-orange-600 mt-2">{stats.totalLessons}</p>
              <p className="text-sm text-gray-500 mt-3">Trong thời khóa biểu</p>
            </div>
            <div className="bg-orange-100 p-4 rounded-xl">
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* 3 CỘT TRẠNG THÁI - 1 HÀNG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Trạng thái học sinh */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Trạng thái học sinh
          </h3>
          <div className="h-64">
            <canvas ref={studentChartRef} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Đã có lớp</p>
              <p className="text-2xl font-bold text-green-600">{stats.studentsWithClass}</p>
            </div>
            <div className="bg-orange-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Chưa có lớp</p>
              <p className="text-2xl font-bold text-orange-600">{stats.studentsWithoutClass}</p>
            </div>
          </div>
        </div>

        {/* Trạng thái giáo viên */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-indigo-600" />
            Trạng thái giáo viên
          </h3>
          <div className="h-64">
            <canvas ref={teacherChartRef} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="bg-blue-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Có lớp CN</p>
              <p className="text-2xl font-bold text-blue-600">{stats.teachersWithClass}</p>
            </div>
            <div className="bg-red-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Chưa có lớp</p>
              <p className="text-2xl font-bold text-red-600">{stats.teachersWithoutClass}</p>
            </div>
          </div>
        </div>

        {/* Trạng thái tiết học */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="w-6 h-6 text-orange-600" />
            Trạng thái tiết học
          </h3>
          <div className="h-64">
            <canvas ref={lessonStatusChartRef} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Đã có GV</p>
              <p className="text-2xl font-bold text-green-600">{stats.totalLessons - stats.lessonsWithoutTeacher}</p>
            </div>
            <div className="bg-red-50 rounded-xl p-3 text-center">
              <p className="text-sm text-gray-600">Chưa có GV</p>
              <p className="text-2xl font-bold text-red-600">{stats.lessonsWithoutTeacher}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3 CỘT THỐNG KÊ CHI TIẾT - 1 HÀNG ĐẸP NHẤT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Phân bố môn học */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-purple-600" />
            Phân bố môn học ({stats.totalLessons} tiết)
          </h3>
          <div className="h-64">
            <canvas ref={subjectChartRef} />
          </div>
        </div>

        {/* Top 5 GV dạy nhiều nhất */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-purple-600" />
            Top 5 GV dạy nhiều nhất
          </h3>
          <div className="h-64">
            <canvas ref={topBusyChartRef} />
          </div>
        </div>

        {/* Tiết học theo tháng/năm */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-teal-600" />
            Tiết học theo tháng/năm
          </h3>
          {stats.lessonsPerMonth.length > 0 ? (
            <div className="h-64">
              <canvas ref={monthChartRef} />
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              Không có dữ liệu (chọn khoảng thời gian để xem)
            </div>
          )}
        </div>
      </div>

      {/* Phân bố học sinh & tiết theo lớp */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <School className="w-6 h-6 text-green-600" />
            Phân bố học sinh theo lớp
          </h3>
          <div className="h-80">
            <canvas ref={classStudentChartRef} />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            Phân bố tiết học theo lớp
          </h3>
          <div className="h-80">
            <canvas ref={classLessonChartRef} />
          </div>
        </div>
      </div>

      {/* Phân bổ tiết theo ngày trong tuần */}
      <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Calendar className="w-6 h-6 text-violet-600" />
          Phân bổ tiết học theo ngày trong tuần
        </h3>
        <div className="h-80">
          <canvas ref={dayChartRef} />
        </div>
      </div>

      {/* Summary Stats - 5 ô đẹp */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-6 h-6" />
            <h4 className="font-bold text-lg">Tỷ lệ HS có lớp</h4>
          </div>
          <p className="text-4xl font-bold">
            {stats.totalStudents > 0 ? ((stats.studentsWithClass / stats.totalStudents) * 100).toFixed(1) : 0}%
          </p>
          <p className="text-blue-100 text-sm mt-2">{stats.studentsWithClass} / {stats.totalStudents} HS</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-6 h-6" />
            <h4 className="font-bold text-lg">Tỷ lệ GV có lớp CN</h4>
          </div>
          <p className="text-4xl font-bold">
            {stats.totalTeachers > 0 ? ((stats.teachersWithClass / stats.totalTeachers) * 100).toFixed(1) : 0}%
          </p>
          <p className="text-indigo-100 text-sm mt-2">{stats.teachersWithClass} / {stats.totalTeachers} GV</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <Calendar className="w-6 h-6" />
            <h4 className="font-bold text-lg">TB học sinh/lớp</h4>
          </div>
          <p className="text-4xl font-bold">
            {stats.totalClasses > 0 ? (stats.totalStudents / stats.totalClasses).toFixed(1) : 0}
          </p>
          <p className="text-green-100 text-sm mt-2">Trung bình toàn trường</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <TrendingDown className="w-6 h-6" />
            <h4 className="font-bold text-lg">Tỷ lệ tiết chưa có GV</h4>
          </div>
          <p className="text-4xl font-bold">
            {stats.totalLessons > 0 ? ((stats.lessonsWithoutTeacher / stats.totalLessons) * 100).toFixed(1) : 0}%
          </p>
          <p className="text-orange-100 text-sm mt-2">{stats.lessonsWithoutTeacher} / {stats.totalLessons} tiết</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-6 h-6" />
            <h4 className="font-bold text-lg">TB tiết/lớp</h4>
          </div>
          <p className="text-4xl font-bold">{stats.averageLessonsPerClass.toFixed(1)}</p>
          <p className="text-purple-100 text-sm mt-2">Tổng {stats.totalLessons} tiết</p>
        </div>
      </div>
    </div>
  );
}