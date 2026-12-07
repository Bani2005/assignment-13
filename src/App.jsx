import React, { useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  configureStore,
  createSlice,
  createAsyncThunk
} from "@reduxjs/toolkit";
import { Provider, useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard, Users, CalendarCheck, ChartNoAxesCombined,
  ClipboardList, Search, Plus, Pencil, Trash2, Download,
  GraduationCap, Bell, Menu, X, CheckCircle2, Clock,
  TrendingUp, BookOpen, Filter, ChevronDown, Sparkles,
  UserRound, CalendarDays, FileSpreadsheet, CircleAlert,
  Check, LogOut, Activity
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

/* REDUX TOOLKIT */

const initialStudents = [
  { id: "ST001", name: "Aarav Sharma", department: "BCA", semester: "7th", section: "A", email: "aarav@example.com" },
  { id: "ST002", name: "Priya Das", department: "BCA", semester: "7th", section: "A", email: "priya@example.com" },
  { id: "ST003", name: "Rahul Roy", department: "BCA", semester: "7th", section: "A", email: "rahul@example.com" },
  { id: "ST004", name: "Sneha Pal", department: "BCA", semester: "7th", section: "B", email: "sneha@example.com" },
  { id: "ST005", name: "Arjun Sen", department: "BCA", semester: "7th", section: "B", email: "arjun@example.com" },
  { id: "ST006", name: "Ananya Bose", department: "BBA", semester: "5th", section: "A", email: "ananya@example.com" },
  { id: "ST007", name: "Rohan Ghosh", department: "BCA", semester: "7th", section: "A", email: "rohan@example.com" },
  { id: "ST008", name: "Isha Dutta", department: "BBA", semester: "5th", section: "B", email: "isha@example.com" }
];

const load = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

const studentsSlice = createSlice({
  name: "students",
  initialState: load("assign13_students", initialStudents),
  reducers: {
    addStudent: (state, action) => {
      state.push(action.payload);
    },
    editStudent: (state, action) => {
      const index = state.findIndex(s => s.id === action.payload.id);
      if (index !== -1) state[index] = action.payload;
    },
    deleteStudent: (state, action) =>
      state.filter(s => s.id !== action.payload)
  }
});

const saveAttendance = createAsyncThunk(
  "attendance/save",
  async (records) => {
    await new Promise(resolve => setTimeout(resolve, 400));
    return records;
  }
);

const attendanceSlice = createSlice({
  name: "attendance",
  initialState: {
    records: load("assign13_attendance", []),
    status: "idle",
    error: null
  },
  reducers: {
    updateRecord: (state, action) => {
      const { studentId, date, subject, status } = action.payload;
      const existing = state.records.find(
        r => r.studentId === studentId &&
        r.date === date && r.subject === subject
      );

      if (existing) {
        existing.status = status;
      } else {
        state.records.push({
          studentId, date, subject, status
        });
      }
    }
  },
  extraReducers: builder => {
    builder
      .addCase(saveAttendance.pending, state => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(saveAttendance.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.records = action.payload;
      })
      .addCase(saveAttendance.rejected, state => {
        state.status = "failed";
        state.error = "Could not save attendance";
      });
  }
});

const filtersSlice = createSlice({
  name: "filters",
  initialState: {
    search: "",
    department: "All",
    semester: "All",
    section: "All"
  },
  reducers: {
    setFilters: (state, action) => {
      Object.assign(state, action.payload);
    }
  }
});

const store = configureStore({
  reducer: {
    students: studentsSlice.reducer,
    attendance: attendanceSlice.reducer,
    filters: filtersSlice.reducer
  },
  middleware: getDefault =>
    getDefault().concat(() => next => action => {
      console.log("Redux Action:", action.type);
      return next(action);
    })
});

store.subscribe(() => {
  const state = store.getState();
  localStorage.setItem("assign13_students", JSON.stringify(state.students));
  localStorage.setItem("assign13_attendance", JSON.stringify(state.attendance.records));
});

const { addStudent, editStudent, deleteStudent } = studentsSlice.actions;
const { updateRecord } = attendanceSlice.actions;
const { setFilters } = filtersSlice.actions;

const today = () => new Date().toISOString().slice(0, 10);

/* MAIN APPLICATION */

function Dashboard() {
  const dispatch = useDispatch();
  const students = useSelector(s => s.students);
  const records = useSelector(s => s.attendance.records);
  const saveStatus = useSelector(s => s.attendance.status);
  const filters = useSelector(s => s.filters);

  const [page, setPage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [date, setDate] = useState(today());
  const [subject, setSubject] = useState("Web Development");
  const [threshold, setThreshold] = useState(45);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState("");
  const [form, setForm] = useState({
    id: "", name: "", department: "BCA",
    semester: "7th", section: "A", email: ""
  });

  const notify = message => {
    setToast(message);
    setTimeout(() => setToast(""), 2500);
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s =>
      (s.name.toLowerCase().includes(filters.search.toLowerCase()) ||
       s.id.toLowerCase().includes(filters.search.toLowerCase())) &&
      (filters.department === "All" || s.department === filters.department) &&
      (filters.semester === "All" || s.semester === filters.semester) &&
      (filters.section === "All" || s.section === filters.section)
    );
  }, [students, filters]);

  const classStudents = filteredStudents.filter(
    s => s.semester === "7th" || page !== "Attendance"
  );

  const dailyRecords = records.filter(
    r => r.date === date && r.subject === subject
  );

  const getStatus = id =>
    dailyRecords.find(r => r.studentId === id)?.status || "P";

  const getPercentage = id => {
    const studentRecords = records.filter(r => r.studentId === id);
    if (!studentRecords.length) return 0;
    const attended = studentRecords.filter(
      r => ["P", "PL", "E"].includes(r.status)
    ).length;
    return Math.round(attended / studentRecords.length * 100);
  };

  const stats = {
    total: students.length,
    present: dailyRecords.filter(r => r.status === "P").length,
    absent: dailyRecords.filter(r => r.status === "A").length,
    other: dailyRecords.filter(r => ["PL", "E"].includes(r.status)).length
  };

  const chartData = [
    { name: "Present", value: stats.present, color: "#4F7DF3" },
    { name: "Absent", value: stats.absent, color: "#EF6B83" },
    { name: "Other", value: stats.other, color: "#9B78E8" },
    {
      name: "Not marked",
      value: Math.max(0, students.length - dailyRecords.length),
      color: "#E6E9F2"
    }
  ];

  const attendanceData = students.map(s => ({
    name: s.name.split(" ")[0],
    percentage: getPercentage(s.id)
  }));

  const lowAttendance = students.filter(
    s => records.some(r => r.studentId === s.id) &&
    getPercentage(s.id) < threshold
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      id: "ST" + String(Date.now()).slice(-5),
      name: "", department: "BCA",
      semester: "7th", section: "A", email: ""
    });
    setModal(true);
  };

  const openEdit = student => {
    setEditing(student.id);
    setForm({ ...student });
    setModal(true);
  };

  const submitStudent = e => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      notify("Please fill all required fields");
      return;
    }

    if (editing) {
      dispatch(editStudent(form));
      notify("Student updated successfully!");
    } else {
      if (students.some(s => s.id === form.id)) {
        notify("Student ID already exists!");
        return;
      }
      dispatch(addStudent(form));
      notify("New student added!");
    }
    setModal(false);
  };

  const mark = (studentId, status) => {
    dispatch(updateRecord({ studentId, date, subject, status }));
  };

  const saveAll = async () => {
    await dispatch(saveAttendance([...records]));
    notify("Attendance saved successfully!");
  };

  const exportCSV = () => {
    const rows = [
      ["Student ID", "Name", "Subject", "Date", "Status", "Attendance %"],
      ...students.map(s => {
        const record = records.find(
          r => r.studentId === s.id && r.date === date && r.subject === subject
        );
        return [
          s.id, s.name, subject, date,
          record?.status || "Not marked", getPercentage(s.id) + "%"
        ];
      })
    ];
    const csv = rows.map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
    ).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    link.download = "attendance-report.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    notify("CSV report exported!");
  };

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Students", icon: Users },
    { name: "Attendance", icon: CalendarCheck },
    { name: "Reports", icon: ChartNoAxesCombined }
  ];

  const pageIcon = {
    Dashboard: LayoutDashboard,
    Students: Users,
    Attendance: CalendarCheck,
    Reports: ChartNoAxesCombined
  };

  const PageIcon = pageIcon[page];

  return (
    <div className="app">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box}
        body{margin:0;background:#f7f8fc;font-family:'DM Sans',sans-serif;color:#222b45}
        button,input,select{font:inherit}
        button{cursor:pointer}
        .app{min-height:100vh;background:#f7f8fc}
        .layout{display:flex;min-height:100vh}
        .sidebar{width:250px;background:#172442;color:white;padding:27px 18px;position:fixed;inset:0 auto 0 0;z-index:10;display:flex;flex-direction:column;transition:.3s}
        .brand{display:flex;align-items:center;gap:12px;padding:0 8px 38px}
        .brand-icon{width:43px;height:43px;border-radius:13px;background:linear-gradient(135deg,#5689fa,#9270e8);display:grid;place-items:center}
        .brand h2{font-size:18px;margin:0;font-family:'Plus Jakarta Sans'}
        .brand small{color:#aab6d0;font-size:11px}
        .nav-label{font-size:10px;letter-spacing:1.5px;color:#8795b2;padding:0 12px;margin:5px 0 13px;font-weight:700}
        .nav{display:flex;align-items:center;gap:13px;padding:13px 14px;border:0;background:transparent;color:#abb7d0;border-radius:11px;width:100%;text-align:left;margin-bottom:6px;font-size:13px;font-weight:600;transition:.2s}
        .nav:hover,.nav.active{background:linear-gradient(100deg,#456de0,#7856cf);color:white;transform:translateX(3px)}
        .sidebar-bottom{margin-top:auto;background:#243455;padding:17px;border-radius:14px}
        .sidebar-bottom p{font-size:12px;line-height:1.6;color:#c5cde0}
        .sidebar-bottom small{color:#aab6d0}
        .main{margin-left:250px;width:calc(100% - 250px);padding:0 34px 40px}
        .topbar{height:83px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e9ebf3;margin-bottom:30px}
        .topbar h2{font-size:19px;margin:0;font-family:'Plus Jakarta Sans'}
        .topbar p{font-size:11px;color:#929bb0;margin:5px 0 0}
        .top-actions{display:flex;align-items:center;gap:17px}
        .icon-btn{width:37px;height:37px;border:1px solid #e9eaf2;background:white;border-radius:11px;color:#63708c;display:grid;place-items:center}
        .avatar{width:38px;height:38px;border-radius:50%;background:#e7eaff;color:#526ee0;display:grid;place-items:center;font-weight:800}
        .welcome{display:flex;justify-content:space-between;align-items:center;margin-bottom:25px;gap:12px}
        .welcome h1{font-size:25px;font-family:'Plus Jakarta Sans';margin:0 0 7px}
        .welcome p{font-size:13px;color:#929bb0;margin:0}
        .primary{background:linear-gradient(110deg,#527df0,#8263dc);color:white;border:0;border-radius:10px;padding:12px 17px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:8px;box-shadow:0 5px 13px #627de52b;transition:.2s}
        .primary:hover{transform:translateY(-2px);box-shadow:0 8px 18px #627de540}
        .secondary{background:white;border:1px solid #e7eaf2;color:#66718a;border-radius:9px;padding:10px 13px;font-size:12px;display:inline-flex;gap:7px;align-items:center}
        .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:17px;margin-bottom:22px}
        .stat-card,.panel{background:white;border:1px solid #edf0f6;border-radius:15px;padding:20px;box-shadow:0 4px 18px #24375a08;transition:.25s}
        .stat-card:hover,.panel:hover{box-shadow:0 8px 24px #24375a10;transform:translateY(-2px)}
        .stat-top{display:flex;justify-content:space-between;align-items:center}
        .stat-icon{width:40px;height:40px;border-radius:12px;display:grid;place-items:center}
        .stat-card h3{font-size:26px;margin:17px 0 5px;font-family:'Plus Jakarta Sans'}
        .stat-card p{font-size:12px;color:#929bb0;margin:0}
        .stat-note{font-size:10px;color:#5cba94;margin-top:12px}
        .content-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:19px;margin-bottom:20px}
        .panel-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;gap:10px}
        .panel-head h3{font-size:14px;margin:0;font-family:'Plus Jakarta Sans'}
        .panel-head p{font-size:11px;color:#9aa2b5;margin:5px 0 0}
        .chart{height:230px;width:100%}
        .legend{display:flex;flex-wrap:wrap;gap:15px;margin-top:13px}
        .legend span{font-size:10px;color:#8993a9;display:flex;align-items:center;gap:5px}
        .dot{width:8px;height:8px;border-radius:50%;display:inline-block}
        .filters{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:17px}
        .search-box{position:relative;flex:1;min-width:180px}
        .search-box svg{position:absolute;left:12px;top:11px;color:#9ca5b9}
        .search-box input{padding-left:37px;width:100%}
        input,.select{border:1px solid #e8ebf2;border-radius:9px;padding:10px 12px;font-size:12px;color:#3c4964;background:white;outline:none;min-width:0}
        input:focus,.select:focus{border-color:#7792ee;box-shadow:0 0 0 3px #7792ee17}
        .filters .select{min-width:110px}
        .table-wrap{overflow-x:auto}
        table{width:100%;border-collapse:collapse;white-space:nowrap}
        th{text-align:left;padding:13px 12px;background:#f8f9fc;color:#929bb0;font-size:10px;font-weight:700}
        td{padding:14px 12px;border-bottom:1px solid #f0f1f6;font-size:11px;color:#53607a}
        tr:last-child td{border-bottom:0}
        .student-name{display:flex;align-items:center;gap:9px;color:#303b56;font-weight:700}
        .mini-avatar{width:31px;height:31px;border-radius:10px;background:#edf0ff;color:#6278db;display:grid;place-items:center;font-size:11px;font-weight:800}
        .status{border-radius:6px;padding:6px 9px;font-size:10px;font-weight:700;display:inline-block}
        .good{background:#e6f7ef;color:#35a579}
        .bad{background:#ffedf0;color:#df667a}
        .purple{background:#f0eaff;color:#8962cf}
        .neutral{background:#eff1f6;color:#8791a7}
        .action-btn{background:white;border:0;color:#8994aa;padding:6px}
        .action-btn:hover{color:#5579e8}
        .attendance-actions{display:flex;gap:5px}
        .attendance-actions button{border:1px solid #e9ebf3;background:white;border-radius:6px;padding:7px 9px;font-size:10px;color:#8992a7}
        .attendance-actions button.selected{background:#e8edff;color:#476ce0;border-color:#9caef8;font-weight:800}
        .attendance-actions button.absent.selected{background:#ffedf0;color:#df667a;border-color:#f3a4b2}
        .attendance-actions button.engage.selected{background:#f0eaff;color:#8962cf;border-color:#c5a9ef}
        .progress{height:6px;background:#edf0f6;border-radius:8px;overflow:hidden;width:95px}
        .progress div{height:100%;border-radius:8px;background:linear-gradient(90deg,#5687f3,#9b75e5)}
        .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}
        .field{display:flex;flex-direction:column;gap:7px}
        .field label{font-size:11px;font-weight:700;color:#596680}
        .field input,.field select{width:100%}
        .modal-bg{position:fixed;inset:0;background:#14203c77;z-index:30;display:grid;place-items:center;padding:18px;animation:fade .2s}
        .modal{background:white;border-radius:17px;padding:25px;width:min(480px,100%);box-shadow:0 20px 70px #18244335;animation:rise .25s}
        .modal-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:22px}
        .modal-head h3{margin:0;font-size:17px}
        .modal-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:22px}
        .empty{text-align:center;padding:40px;color:#9aa2b5;font-size:12px}
        .report-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:20px}
        .report-box{padding:17px;background:#f8f9ff;border-radius:12px}
        .report-box strong{font-size:23px;display:block;margin-bottom:5px}
        .report-box span{font-size:11px;color:#8993a9}
        .date-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
        .toast{position:fixed;bottom:25px;right:25px;background:#172442;color:white;padding:14px 19px;border-radius:11px;font-size:12px;z-index:50;box-shadow:0 8px 25px #15203d30;animation:rise .25s}
        .mobile-toggle{display:none}
        @keyframes fade{from{opacity:0}to{opacity:1}}
        @keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @media(max-width:1050px){.stats-grid{grid-template-columns:repeat(2,1fr)}.main{padding:0 22px 30px}.content-grid{grid-template-columns:1fr}}
        @media(max-width:700px){.sidebar{transform:translateX(-100%)}.sidebar.open{transform:translateX(0)}.main{margin-left:0;width:100%;padding:0 14px 25px}.mobile-toggle{display:grid}.topbar{height:70px;margin-bottom:23px}.topbar h2{font-size:16px}.welcome h1{font-size:20px}.stats-grid{gap:10px}.stat-card{padding:14px}.stat-card h3{font-size:22px}.stat-icon{width:34px;height:34px}.panel{padding:14px}.report-summary{grid-template-columns:1fr 1fr}.form-grid{grid-template-columns:1fr}.welcome{align-items:flex-start}.welcome .primary{padding:10px;font-size:10px}}
      `}</style>

      <div className="layout">
        <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
          <div className="brand">
            <div className="brand-icon"><GraduationCap size={25}/></div>
            <div><h2>Attendify</h2><small>STUDENT MANAGEMENT</small></div>
          </div>
          <div className="nav-label">MAIN MENU</div>
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.name}
                className={`nav ${page === item.name ? "active" : ""}`}
                onClick={() => {setPage(item.name);setMobileMenu(false);}}>
                <Icon size={18}/>{item.name}
              </button>
            );
          })}
          <div className="sidebar-bottom">
            <Sparkles size={20} color="#a58af5"/>
            <p>Keep your attendance organized and your academic journey on track.</p>
            <small>Attendify · 2026</small>
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <button className="icon-btn mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)}>
                <Menu size={18}/>
              </button>
              <div>
                <h2>{page}</h2>
                <p>Student Attendance Management System</p>
              </div>
            </div>
            <div className="top-actions">
              <button className="icon-btn" title="Notifications"><Bell size={17}/></button>
              <div className="avatar">AD</div>
              <div style={{display:"none"}}>Admin</div>
            </div>
          </header>

          <section className="welcome">
            <div>
              <h1>{page === "Dashboard" ? "Welcome back, Admin! 👋" : page}</h1>
              <p>Here's what's happening with your students today.</p>
            </div>
            {page === "Students" &&
              <button className="primary" onClick={openAdd}><Plus size={16}/> Add Student</button>}
            {page === "Reports" &&
              <button className="primary" onClick={exportCSV}><Download size={16}/> Export CSV</button>}
          </section>

          {page === "Dashboard" && <>
            <div className="stats-grid">
              {[
                {label:"Total Students",value:stats.total,icon:Users,bg:"#edf1ff",color:"#5679e8",note:"Registered students"},
                {label:"Present Today",value:stats.present,icon:CheckCircle2,bg:"#e8f7f0",color:"#39ac80",note:"Today's attendance"},
                {label:"Absent Today",value:stats.absent,icon:CircleAlert,bg:"#fff0f2",color:"#e27687",note:"Needs attention"},
                {label:"Other Status",value:stats.other,icon:Clock,bg:"#f2ecff",color:"#9874dc",note:"PL and Engagement"}
              ].map((s,i) => {
                const Icon = s.icon;
                return <div className="stat-card" key={s.label}>
                  <div className="stat-top">
                    <p>{s.label}</p>
                    <div className="stat-icon" style={{background:s.bg,color:s.color}}><Icon size={20}/></div>
                  </div>
                  <h3>{s.value}</h3>
                  <div className="stat-note">{s.note}</div>
                </div>;
              })}
            </div>

            <div className="content-grid">
              <div className="panel">
                <div className="panel-head">
                  <div><h3>Attendance Overview</h3><p>Daily class attendance distribution</p></div>
                  <CalendarDays size={19} color="#8492b0"/>
                </div>
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[
                      {name:"Present",count:stats.present},
                      {name:"Absent",count:stats.absent},
                      {name:"Other",count:stats.other},
                      {name:"Unmarked",count:Math.max(0,students.length-dailyRecords.length)}
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f6"/>
                      <XAxis dataKey="name" tick={{fontSize:10,fill:"#929bb0"}} axisLine={false} tickLine={false}/>
                      <YAxis allowDecimals={false} tick={{fontSize:10,fill:"#929bb0"}} axisLine={false} tickLine={false}/>
                      <Tooltip/>
                      <Bar dataKey="count" fill="#6385ee" radius={[6,6,0,0]} barSize={37}/>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <div><h3>Today's Summary</h3><p>Attendance status breakdown</p></div>
                  <Activity size={19} color="#8492b0"/>
                </div>
                <div className="chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={chartData} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" innerRadius={57} outerRadius={85}
                        paddingAngle={3}>
                        {chartData.map((d,i)=><Cell key={i} fill={d.color}/>)}
                      </Pie>
                      <Tooltip/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="legend">
                  {chartData.map(d=><span key={d.name}><i className="dot" style={{background:d.color}}/>{d.name}</span>)}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <div><h3>Recent Students</h3><p>Quick overview of registered students</p></div>
                <button className="secondary" onClick={()=>setPage("Students")}>View All <ChevronDown size={13}/></button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>STUDENT</th><th>ID</th><th>DEPARTMENT</th><th>SEMESTER</th><th>ATTENDANCE</th></tr></thead>
                  <tbody>
                    {students.slice(0,5).map(s=><tr key={s.id}>
                      <td><div className="student-name"><div className="mini-avatar">{s.name.charAt(0)}</div>{s.name}</div></td>
                      <td>{s.id}</td><td>{s.department}</td><td>{s.semester}</td>
                      <td><div style={{display:"flex",alignItems:"center",gap:9}}><div className="progress"><div style={{width:getPercentage(s.id)+"%"}}/></div>{getPercentage(s.id)}%</div></td>
                    </tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </>}

          {page === "Students" && <>
            <div className="panel">
              <div className="panel-head">
                <div><h3>Student Directory</h3><p>Manage all student records in one place</p></div>
                <span className="status purple">{students.length} Students</span>
              </div>
              <div className="filters">
                <div className="search-box"><Search size={16}/><input placeholder="Search by name or student ID..." value={filters.search} onChange={e=>dispatch(setFilters({search:e.target.value}))}/></div>
                <select className="select" value={filters.department} onChange={e=>dispatch(setFilters({department:e.target.value}))}>
                  <option>All</option><option>BCA</option><option>BBA</option><option>MCA</option><option>MBA</option>
                </select>
                <select className="select" value={filters.semester} onChange={e=>dispatch(setFilters({semester:e.target.value}))}>
                  <option>All</option>{["1st","2nd","3rd","4th","5th","6th","7th","8th"].map(x=><option key={x}>{x}</option>)}
                </select>
                <select className="select" value={filters.section} onChange={e=>dispatch(setFilters({section:e.target.value}))}>
                  <option>All</option><option>A</option><option>B</option><option>C</option>
                </select>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>STUDENT</th><th>ID</th><th>DEPARTMENT</th><th>SEMESTER</th><th>SECTION</th><th>EMAIL</th><th>ACTIONS</th></tr></thead>
                  <tbody>
                    {filteredStudents.map(s=><tr key={s.id}>
                      <td><div className="student-name"><div className="mini-avatar">{s.name.charAt(0)}</div>{s.name}</div></td>
                      <td>{s.id}</td><td>{s.department}</td><td>{s.semester}</td><td>{s.section}</td><td>{s.email}</td>
                      <td>
                        <button className="action-btn" onClick={()=>openEdit(s)} title="Edit"><Pencil size={15}/></button>
                        <button className="action-btn" onClick={()=>{if(window.confirm("Delete this student?")){dispatch(deleteStudent(s.id));notify("Student deleted");}}} title="Delete"><Trash2 size={15}/></button>
                      </td>
                    </tr>)}
                  </tbody>
                </table>
                {!filteredStudents.length && <div className="empty">No students found. Try changing your filters.</div>}
              </div>
            </div>
          </>}

          {page === "Attendance" && <>
            <div className="panel" style={{marginBottom:19}}>
              <div className="panel-head"><div><h3>Class Attendance</h3><p>Select class details before marking attendance</p></div><CalendarCheck color="#6b82e7"/></div>
              <div className="filters">
                <div className="field"><label>DATE</label><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
                <div className="field"><label>SUBJECT</label><select className="select" value={subject} onChange={e=>setSubject(e.target.value)}><option>Web Development</option><option>Database Management</option><option>Software Engineering</option><option>Computer Networks</option><option>Operating Systems</option></select></div>
                <div className="field"><label>SEMESTER</label><select className="select" value={filters.semester} onChange={e=>dispatch(setFilters({semester:e.target.value}))}><option>All</option>{["1st","2nd","3rd","4th","5th","6th","7th","8th"].map(x=><option key={x}>{x}</option>)}</select></div>
                <div className="field"><label>SECTION</label><select className="select" value={filters.section} onChange={e=>dispatch(setFilters({section:e.target.value}))}><option>All</option><option>A</option><option>B</option><option>C</option></select></div>
              </div>
              <div className="report-summary">
                <div className="report-box"><strong>{filteredStudents.length}</strong><span>Total students</span></div>
                <div className="report-box"><strong style={{color:"#39ac80"}}>{dailyRecords.filter(r=>r.status==="P").length}</strong><span>Present</span></div>
                <div className="report-box"><strong style={{color:"#df667a"}}>{dailyRecords.filter(r=>r.status==="A").length}</strong><span>Absent</span></div>
              </div>
              <div className="panel-head"><div><h3>Mark Student Attendance</h3><p>Choose a status for each student</p></div><span className="status purple">{subject}</span></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>ATTENDANCE STATUS</th></tr></thead>
                  <tbody>
                    {filteredStudents.map(s=><tr key={s.id}>
                      <td><div className="student-name"><div className="mini-avatar">{s.name.charAt(0)}</div>{s.name}</div></td>
                      <td>{s.id}</td>
                      <td><div className="attendance-actions">
                        {[
                          ["P","Present"],["A","Absent"],["PL","Internship"],["E","Engagement"]
                        ].map(([code,label])=><button key={code}
                          title={label}
                          className={`${getStatus(s.id)===code?"selected":""} ${code==="A"?"absent":code==="PL"||code==="E"?"engage":""}`}
                          onClick={()=>mark(s.id,code)}>{code}</button>)}
                      </div></td>
                    </tr>)}
                  </tbody>
                </table>
                {!filteredStudents.length && <div className="empty">No students registered for this filter.</div>}
              </div>
              <div style={{display:"flex",justifyContent:"flex-end",marginTop:20}}>
                <button className="primary" onClick={saveAll} disabled={saveStatus==="loading"}>
                  <Check size={16}/>{saveStatus==="loading"?"Saving...":"Save Attendance"}
                </button>
              </div>
            </div>
          </>}

          {page === "Reports" && <>
            <div className="panel" style={{marginBottom:20}}>
              <div className="panel-head"><div><h3>Attendance Reports</h3><p>Student-wise attendance performance</p></div><FileSpreadsheet color="#7286e8"/></div>
              <div className="filters">
                <div className="field"><label>REPORT DATE</label><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>
                <div className="field"><label>LOW ATTENDANCE THRESHOLD</label><input type="number" min="1" max="100" value={threshold} onChange={e=>setThreshold(Math.min(100,Math.max(1,Number(e.target.value))))}/></div>
                <div className="field"><label>SEARCH</label><input placeholder="Search students..." value={filters.search} onChange={e=>dispatch(setFilters({search:e.target.value}))}/></div>
              </div>
              <div className="report-summary">
                <div className="report-box"><strong>{students.length}</strong><span>Total students</span></div>
                <div className="report-box"><strong style={{color:"#39ac80"}}>{students.length-lowAttendance.length}</strong><span>Above threshold</span></div>
                <div className="report-box"><strong style={{color:"#df667a"}}>{lowAttendance.length}</strong><span>Below {threshold}%</span></div>
              </div>
              <div className="panel-head"><div><h3>Individual Attendance Report</h3><p>Calculated from saved attendance records</p></div><button className="secondary" onClick={exportCSV}><Download size={14}/> CSV</button></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>STUDENT</th><th>ID</th><th>TOTAL CLASSES</th><th>ATTENDANCE</th><th>STATUS</th></tr></thead>
                  <tbody>
                    {filteredStudents.map(s=>{
                      const count=records.filter(r=>r.studentId===s.id).length;
                      const pct=getPercentage(s.id);
                      return <tr key={s.id}>
                        <td><div className="student-name"><div className="mini-avatar">{s.name.charAt(0)}</div>{s.name}</div></td>
                        <td>{s.id}</td><td>{count}</td>
                        <td><div style={{display:"flex",alignItems:"center",gap:9}}><div className="progress"><div style={{width:pct+"%"}}/></div>{pct}%</div></td>
                        <td><span className={`status ${count===0?"neutral":pct<threshold?"bad":"good"}`}>{count===0?"No data":pct<threshold?"Low attendance":"Good"}</span></td>
                      </tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel" style={{marginBottom:20}}>
              <div className="panel-head"><div><h3>Attendance Performance Chart</h3><p>Attendance percentage by student</p></div><TrendingUp color="#7286e8"/></div>
              <div className="chart" style={{height:270}}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={attendanceData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f6"/>
                    <XAxis dataKey="name" tick={{fontSize:10,fill:"#929bb0"}} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,100]} tick={{fontSize:10,fill:"#929bb0"}} axisLine={false} tickLine={false}/>
                    <Tooltip formatter={value=>value+"%"}/>
                    <Bar dataKey="percentage" fill="#8069df" radius={[6,6,0,0]} barSize={27}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>}
        </main>
      </div>

      {modal && <div className="modal-bg" onClick={()=>setModal(false)}>
        <div className="modal" onClick={e=>e.stopPropagation()}>
          <div className="modal-head"><h3>{editing?"Edit Student":"Add New Student"}</h3><button className="action-btn" onClick={()=>setModal(false)}><X size={20}/></button></div>
          <form onSubmit={submitStudent}>
            <div className="form-grid">
              <div className="field"><label>STUDENT ID</label><input value={form.id} disabled/></div>
              <div className="field"><label>FULL NAME *</label><input required placeholder="Enter full name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div>
              <div className="field"><label>DEPARTMENT</label><select className="select" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}><option>BCA</option><option>BBA</option><option>MCA</option><option>MBA</option></select></div>
              <div className="field"><label>SEMESTER</label><select className="select" value={form.semester} onChange={e=>setForm({...form,semester:e.target.value})}>{["1st","2nd","3rd","4th","5th","6th","7th","8th"].map(x=><option key={x}>{x}</option>)}</select></div>
              <div className="field"><label>SECTION</label><select className="select" value={form.section} onChange={e=>setForm({...form,section:e.target.value})}><option>A</option><option>B</option><option>C</option></select></div>
              <div className="field"><label>EMAIL *</label><input type="email" required placeholder="student@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary" onClick={()=>setModal(false)}>Cancel</button>
              <button type="submit" className="primary">{editing?"Update Student":"Add Student"}</button>
            </div>
          </form>
        </div>
      </div>}

      {toast && <div className="toast"><CheckCircle2 size={16} style={{verticalAlign:"middle",marginRight:8}}/>{toast}</div>}
    </div>
  );
}

export default function App() {
  return <Provider store={store}><Dashboard/></Provider>;
}