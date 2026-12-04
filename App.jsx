import React, { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, CheckCircle2, ChevronDown,
  CircleHelp, ClipboardList, Cloud, FolderKanban, LayoutDashboard, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles,
  SquareKanban, Trash2, Users, X, CalendarDays, Clock3, Pencil, ListTodo
} from "lucide-react";

const API = `${(import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "")}/api`;
const initialForm = { name: "", description: "", status: "Planning" };
const taskFormInitial = { projectId: "", title: "", description: "", assignee: "", priority: "Medium", status: "To Do", dueDate: "" };

function App() {
  const [token, setToken] = useState(localStorage.getItem("cloudsdlc_token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("cloudsdlc_user") || "null"));
  const [page, setPage] = useState("Overview");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [taskFilter, setTaskFilter] = useState("All");
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [projectForm, setProjectForm] = useState(initialForm);
  const [taskForm, setTaskForm] = useState(taskFormInitial);
  const [mobileNav, setMobileNav] = useState(false);

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong.");
    return data;
  }

  async function refresh() {
    if (!token) return;
    setLoading(true); setError("");
    try {
      const [p, t] = await Promise.all([api("/projects"), api("/tasks")]);
      setProjects(p); setTasks(t);
    } catch (e) {
      setError(e.message);
      if (e.message.toLowerCase().includes("session") || e.message.toLowerCase().includes("sign in")) logout();
    } finally { setLoading(false); }
  }

  useEffect(() => { if (token) refresh(); }, [token]);

  function logout() {
    localStorage.removeItem("cloudsdlc_token"); localStorage.removeItem("cloudsdlc_user");
    setToken(""); setUser(null); setProjects([]); setTasks([]);
  }

  async function login(email, password) {
    setError("");
    try {
      const result = await fetch(`${API}/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.message || "Unable to sign in.");
      localStorage.setItem("cloudsdlc_token", data.token);
      localStorage.setItem("cloudsdlc_user", JSON.stringify(data.user));
      setUser(data.user); setToken(data.token);
    } catch (e) { setError(e.message); }
  }

  async function saveProject(e) {
    e.preventDefault();
    try {
      if (editingProject) await api(`/projects/${editingProject.id}`, { method: "PUT", body: JSON.stringify(projectForm) });
      else await api("/projects", { method: "POST", body: JSON.stringify(projectForm) });
      setShowProjectModal(false); setEditingProject(null); setProjectForm(initialForm); setNotice(editingProject ? "Project updated." : "Project created."); refresh();
    } catch (e) { setError(e.message); }
  }

  function openProject(project = null) {
    setEditingProject(project);
    setProjectForm(project ? { name: project.name, description: project.description, status: project.status } : initialForm);
    setShowProjectModal(true);
  }

  async function deleteProject(id) {
    if (!confirm("Delete this project and all its tasks?")) return;
    try { await api(`/projects/${id}`, { method: "DELETE" }); setNotice("Project deleted."); refresh(); }
    catch (e) { setError(e.message); }
  }

  async function saveTask(e) {
    e.preventDefault();
    try {
      if (editingTask) await api(`/tasks/${editingTask.id}`, { method: "PUT", body: JSON.stringify(taskForm) });
      else await api("/tasks", { method: "POST", body: JSON.stringify(taskForm) });
      setShowTaskModal(false); setEditingTask(null); setTaskForm(taskFormInitial); setNotice(editingTask ? "Task updated." : "Task created."); refresh();
    } catch (e) { setError(e.message); }
  }

  function openTask(task = null) {
    setEditingTask(task);
    setTaskForm(task ? { projectId: task.projectId, title: task.title, description: task.description, assignee: task.assignee, priority: task.priority, status: task.status, dueDate: task.dueDate } : { ...taskFormInitial, projectId: projects[0]?.id || "" });
    setShowTaskModal(true);
  }

  async function changeTaskStatus(task, status) {
    try { await api(`/tasks/${task.id}`, { method: "PUT", body: JSON.stringify({ status }) }); refresh(); }
    catch (e) { setError(e.message); }
  }

  async function deleteTask(id) {
    if (!confirm("Delete this task?")) return;
    try { await api(`/tasks/${id}`, { method: "DELETE" }); setNotice("Task deleted."); refresh(); }
    catch (e) { setError(e.message); }
  }

  const projectMap = useMemo(() => Object.fromEntries(projects.map(p => [p.id, p.name])), [projects]);
  const done = tasks.filter(t => t.status === "Done").length;
  const inProgress = tasks.filter(t => t.status === "In Progress").length;
  const pending = tasks.filter(t => t.status === "To Do").length;
  const completion = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const visibleTasks = tasks.filter(t => {
    const matchText = `${t.title} ${t.assignee} ${projectMap[t.projectId] || ""}`.toLowerCase().includes(query.toLowerCase());
    return matchText && (taskFilter === "All" || t.status === taskFilter);
  });

  if (!token) return <Login onLogin={login} error={error} />;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><div className="brand-mark"><Cloud size={21}/></div><div><b>Cloud<span>SDLC</span></b><small>PROJECT WORKSPACE</small></div><button className="icon-btn mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        <button className={`nav-item ${page === "Overview" ? "active" : ""}`} onClick={() => {setPage("Overview");setMobileNav(false)}}><LayoutDashboard size={18}/>Overview</button>
        <button className={`nav-item ${page === "Projects" ? "active" : ""}`} onClick={() => {setPage("Projects");setMobileNav(false)}}><FolderKanban size={18}/>Projects<span className="nav-count">{projects.length}</span></button>
        <button className={`nav-item ${page === "Tasks" ? "active" : ""}`} onClick={() => {setPage("Tasks");setMobileNav(false)}}><ListTodo size={18}/>Tasks<span className="nav-count">{tasks.length}</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need a hand?</b><p>Keep your project moving with a clear plan.</p><span>SDLC WORKSPACE <ArrowUpRight size={13}/></span></div>
        <button className="nav-item muted"><Settings size={18}/>Settings <span className="soon">SOON</span></button>
        <div className="profile"><div className="avatar">{(user?.name || "U").split(" ").map(x=>x[0]).slice(0,2).join("")}</div><div className="profile-copy"><b>{user?.name}</b><small>{user?.role}</small></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div>
      </div>
    </aside>
    {mobileNav && <div className="scrim" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="icon-btn menu-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div></div><div className="top-actions"><div className="secure-pill"><ShieldCheck size={14}/> Secure workspace</div><button className="icon-btn notification" title="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">{(user?.name || "U").split(" ").map(x=>x[0]).slice(0,2).join("")}</div></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR PROJECT COMMAND CENTRE</div><h1>{page === "Overview" ? `Good to see you, ${user?.name?.split(" ")[0] || "there"}.` : page}</h1><p>{page === "Overview" ? "Here’s what’s happening across your workspace today." : page === "Projects" ? "Plan, organise and keep every project moving." : "Stay on top of the work that moves your projects forward."}</p></div><div className="welcome-actions"><button className="btn btn-light" onClick={() => openProject()}><Plus size={16}/> New project</button><button className="btn btn-primary" onClick={() => openTask()} disabled={!projects.length}><Plus size={16}/> Create task</button></div></div>

        {error && <div className="alert error"><span>{error}</span><button onClick={() => setError("")}><X size={15}/></button></div>}
        {notice && <div className="alert success"><CheckCircle2 size={16}/>{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {loading && <div className="loading-line">Syncing workspace…</div>}

        {page === "Overview" && <Overview projects={projects} tasks={tasks} projectMap={projectMap} done={done} inProgress={inProgress} pending={pending} completion={completion} openProject={openProject} openTask={openTask} setPage={setPage} changeTaskStatus={changeTaskStatus}/>}
        {page === "Projects" && <Projects projects={projects} tasks={tasks} openProject={openProject} deleteProject={deleteProject}/>}
        {page === "Tasks" && <Tasks tasks={visibleTasks} projectMap={projectMap} query={query} setQuery={setQuery} taskFilter={taskFilter} setTaskFilter={setTaskFilter} openTask={openTask} deleteTask={deleteTask} changeTaskStatus={changeTaskStatus}/>}
      </div>
    </main>

    {showProjectModal && <Modal title={editingProject ? "Edit project" : "Create a project"} onClose={() => setShowProjectModal(false)}><form onSubmit={saveProject} className="form-grid"><Field label="Project name"><input autoFocus required placeholder="e.g. Customer portal" value={projectForm.name} onChange={e=>setProjectForm({...projectForm,name:e.target.value})}/></Field><Field label="Description"><textarea rows="3" placeholder="What is this project about?" value={projectForm.description} onChange={e=>setProjectForm({...projectForm,description:e.target.value})}/></Field><Field label="Project status"><select value={projectForm.status} onChange={e=>setProjectForm({...projectForm,status:e.target.value})}><option>Planning</option><option>In Progress</option><option>On Hold</option><option>Completed</option></select></Field><div className="modal-actions"><button type="button" className="btn btn-light" onClick={()=>setShowProjectModal(false)}>Cancel</button><button className="btn btn-primary">{editingProject ? "Save changes" : "Create project"}</button></div></form></Modal>}
    {showTaskModal && <Modal title={editingTask ? "Edit task" : "Create a task"} onClose={() => setShowTaskModal(false)}><form onSubmit={saveTask} className="form-grid two-col"><Field label="Task title" wide><input autoFocus required placeholder="What needs to get done?" value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})}/></Field><Field label="Project"><select required value={taskForm.projectId} onChange={e=>setTaskForm({...taskForm,projectId:e.target.value})}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Assignee"><input placeholder="Team member" value={taskForm.assignee} onChange={e=>setTaskForm({...taskForm,assignee:e.target.value})}/></Field><Field label="Priority"><select value={taskForm.priority} onChange={e=>setTaskForm({...taskForm,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></Field><Field label="Status"><select value={taskForm.status} onChange={e=>setTaskForm({...taskForm,status:e.target.value})}><option>To Do</option><option>In Progress</option><option>Review</option><option>Done</option></select></Field><Field label="Due date"><input type="date" value={taskForm.dueDate} onChange={e=>setTaskForm({...taskForm,dueDate:e.target.value})}/></Field><Field label="Description" wide><textarea rows="3" placeholder="Add a few details…" value={taskForm.description} onChange={e=>setTaskForm({...taskForm,description:e.target.value})}/></Field><div className="modal-actions wide"><button type="button" className="btn btn-light" onClick={()=>setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary">{editingTask ? "Save changes" : "Create task"}</button></div></form></Modal>}
  </div>;
}

function Login({onLogin,error}) {
  const [email,setEmail]=useState("admin@cloudsdlc.demo");
  const [password,setPassword]=useState("CloudSDLC@123");
  const [show,setShow]=useState(false);
  return <div className="login-page"><div className="login-art"><div className="art-brand"><div className="brand-mark"><Cloud size={22}/></div><b>Cloud<span>SDLC</span></b></div><div className="art-content"><div className="art-chip"><Sparkles size={14}/> YOUR WORK, IN SYNC</div><h1>Build better<br/><em>software</em> together.</h1><p>One clear workspace for projects, tasks and the people who bring them to life.</p><div className="art-stats"><div><b>01</b><span>PLAN</span></div><div><b>02</b><span>BUILD</span></div><div><b>03</b><span>DELIVER</span></div></div></div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-foot">CLOUD-BASED SDLC MANAGEMENT PLATFORM</div></div><div className="login-panel"><div className="login-box"><div className="mobile-brand"><div className="brand-mark"><Cloud size={20}/></div><b>Cloud<span>SDLC</span></b></div><div className="login-eyebrow">WELCOME BACK</div><h2>Sign in to your workspace</h2><p className="login-sub">Enter your details to access your projects.</p>{error&&<div className="login-error">{error}</div>}<form onSubmit={e=>{e.preventDefault();onLogin(email,password)}}><label>Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/><label>Password</label><div className="password-wrap"><input type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} required/><button type="button" onClick={()=>setShow(!show)}>{show?"Hide":"Show"}</button></div><button className="btn btn-primary login-submit">Sign in <ArrowUpRight size={17}/></button></form><div className="demo-box"><div><ShieldCheck size={17}/><b>Demo account</b></div><span>admin@cloudsdlc.demo</span><span>CloudSDLC@123</span></div><div className="login-legal">By continuing, you agree to use this academic demo responsibly.</div></div></div></div>;
}

function Overview({projects,tasks,projectMap,done,inProgress,pending,completion,openProject,openTask,setPage,changeTaskStatus}) {
  const recent=[...tasks].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);
  const stats=[
    {label:"Total projects",value:projects.length,sub:"Across your workspace",icon:FolderKanban,tint:"violet"},
    {label:"Tasks in progress",value:inProgress,sub:"Currently being worked on",icon:Activity,tint:"blue"},
    {label:"Completed tasks",value:done,sub:"Successfully finished",icon:CheckCircle2,tint:"green"},
    {label:"To do",value:pending,sub:"Waiting to be started",icon:Clock3,tint:"amber"}
  ];
  return <>
    <div className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className={`stat-icon ${s.tint}`}><s.icon size={19}/></div><div className="stat-label">{s.label}</div><div className="stat-value">{s.value}</div><div className="stat-sub">{s.sub}</div></div>)}</div>
    <div className="dashboard-grid">
      <section className="panel project-panel"><div className="panel-head"><div><h3>Projects overview</h3><p>Your active work at a glance</p></div><button className="text-btn" onClick={()=>setPage("Projects")}>View all <ArrowUpRight size={14}/></button></div>
        {projects.length===0?<Empty title="No projects yet" text="Create your first project to get started." action="Create project" onClick={openProject}/>:<div className="project-list">{projects.slice(0,4).map((p,i)=>{const pt=tasks.filter(t=>t.projectId===p.id);const d=pt.filter(t=>t.status==="Done").length;const pct=pt.length?Math.round(d/pt.length*100):0;return <div className="project-row" key={p.id}><div className={`project-symbol symbol-${i%4}`}><FolderKanban size={18}/></div><div className="project-info"><div className="project-name-line"><b>{p.name}</b><span className={`status-pill ${p.status.toLowerCase().replace(" ","-")}`}>{p.status}</span></div><small>{pt.length} tasks · {d} completed</small><div className="progress-track"><div className="progress-fill" style={{width:`${pct}%`}}/></div></div><b className="progress-number">{pct}%</b></div>})}</div>}
        <button className="add-project-line" onClick={openProject}><Plus size={16}/> Add a new project</button>
      </section>
      <section className="panel progress-panel"><div className="panel-head"><div><h3>Workspace progress</h3><p>Overall task completion</p></div><div className="mini-icon"><Activity size={17}/></div></div><div className="ring-wrap"><div className="progress-ring" style={{"--progress":`${completion}%`}}><div><b>{completion}%</b><span>COMPLETE</span></div></div></div><div className="progress-legend"><div><i className="dot done-dot"/><span>Completed</span><b>{done}</b></div><div><i className="dot active-dot"/><span>In progress</span><b>{inProgress}</b></div><div><i className="dot todo-dot"/><span>To do</span><b>{pending}</b></div></div></section>
    </div>
    <section className="panel task-panel"><div className="panel-head"><div><h3>Recent tasks</h3><p>Latest updates from your projects</p></div><button className="text-btn" onClick={()=>setPage("Tasks")}>View all tasks <ArrowUpRight size={14}/></button></div>
      {recent.length===0?<Empty title="No tasks yet" text="Add tasks to start tracking progress." action="Create task" onClick={openTask}/>:<TaskTable tasks={recent} projectMap={projectMap} onEdit={openTask} onDelete={()=>{}} onStatus={changeTaskStatus} compact/>}
    </section>
  </>;
}

function Projects({projects,tasks,openProject,deleteProject}) {
  return <section className="panel full-panel"><div className="panel-head"><div><h3>All projects</h3><p>Manage your projects and track delivery progress.</p></div><button className="btn btn-primary" onClick={()=>openProject()}><Plus size={16}/> New project</button></div>{projects.length===0?<Empty title="Your workspace is ready" text="Create a project and start organising your work." action="Create project" onClick={()=>openProject()}/>:<div className="project-cards">{projects.map((p,i)=>{const ts=tasks.filter(t=>t.projectId===p.id);const complete=ts.filter(t=>t.status==="Done").length;const pct=ts.length?Math.round(complete/ts.length*100):0;return <article className="project-card" key={p.id}><div className="project-card-top"><div className={`project-symbol symbol-${i%4}`}><FolderKanban size={19}/></div><button className="icon-btn" onClick={()=>openProject(p)} title="Edit project"><Pencil size={16}/></button></div><h3>{p.name}</h3><p>{p.description||"No description added yet."}</p><div className="project-card-meta"><span className={`status-pill ${p.status.toLowerCase().replace(" ","-")}`}>{p.status}</span><span>{ts.length} tasks</span></div><div className="progress-track"><div className="progress-fill" style={{width:`${pct}%`}}/></div><div className="project-card-foot"><span>{pct}% complete</span><button className="danger-link" onClick={()=>deleteProject(p.id)}><Trash2 size={14}/> Delete</button></div></article>})}</div>}</section>;
}

function Tasks({tasks,projectMap,query,setQuery,taskFilter,setTaskFilter,openTask,deleteTask,changeTaskStatus}) {
  return <section className="panel full-panel"><div className="panel-head"><div><h3>All tasks</h3><p>Track assignments, priorities and due dates.</p></div><button className="btn btn-primary" onClick={()=>openTask()}><Plus size={16}/> New task</button></div><div className="task-toolbar"><div className="search-box"><Search size={16}/><input placeholder="Search tasks, assignees or projects…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={taskFilter} onChange={e=>setTaskFilter(e.target.value)}><option>All</option><option>To Do</option><option>In Progress</option><option>Review</option><option>Done</option></select></div>{tasks.length===0?<Empty title="No matching tasks" text="Try changing your search or create a new task." action="Create task" onClick={openTask}/>:<TaskTable tasks={tasks} projectMap={projectMap} onEdit={openTask} onDelete={deleteTask} onStatus={changeTaskStatus}/>}</section>;
}

function TaskTable({tasks,projectMap,onEdit,onDelete,onStatus,compact=false}) {
  return <div className="table-wrap"><table><thead><tr><th>TASK</th><th>PROJECT</th><th>ASSIGNEE</th><th>PRIORITY</th><th>STATUS</th><th>DUE DATE</th><th></th></tr></thead><tbody>{tasks.map(t=><tr key={t.id}><td><div className="task-title-cell"><span className="task-check"><CheckCircle2 size={15}/></span><div><b>{t.title}</b><small>{t.description}</small></div></div></td><td><span className="project-cell">{projectMap[t.projectId]||"—"}</span></td><td><span className="assignee"><i>{(t.assignee||"U").split(" ").map(x=>x[0]).slice(0,2).join("")}</i>{t.assignee||"Unassigned"}</span></td><td><span className={`priority ${t.priority.toLowerCase()}`}><i/>{t.priority}</span></td><td><select className={`status-select ${t.status.toLowerCase().replace(" ","-")}`} value={t.status} onChange={e=>onStatus(t,e.target.value)}><option>To Do</option><option>In Progress</option><option>Review</option><option>Done</option></select></td><td className="date-cell">{t.dueDate||"—"}</td><td><div className="row-actions"><button className="icon-btn" title="Edit task" onClick={()=>onEdit(t)}><Pencil size={15}/></button>{!compact&&<button className="icon-btn danger-icon" title="Delete task" onClick={()=>onDelete(t.id)}><Trash2 size={15}/></button>}</div></td></tr>)}</tbody></table></div>;
}

function Modal({title,onClose,children}) { return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X size={18}/></button></div>{children}</div></div>; }
function Field({label,children,wide=false}) { return <label className={`field ${wide?"wide":""}`}><span>{label}</span>{children}</label>; }
function Empty({title,text,action,onClick}) { return <div className="empty-state"><div className="empty-icon"><SquareKanban size={22}/></div><b>{title}</b><p>{text}</p><button className="btn btn-light" onClick={onClick}><Plus size={15}/>{action}</button></div>; }

export default App;
