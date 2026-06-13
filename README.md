# CERTIFICATE
<img width="800" height="565" alt="1713810392235" src="https://github.com/user-attachments/assets/5784b40d-8dcc-41a6-948f-066d961d5ef8" />


# 🚀 ProjectHub — Full-Stack Project Management Portal

A complete **B.Tech internship-level** project management web application demonstrating secure authentication, responsive UI design, and database integration.

---

## 📌 Project Description

ProjectHub is a full-stack Project Management Portal that allows users to:
- Register and securely log in with JWT authentication
- Create, manage, and track multiple projects
- Add tasks inside projects with priority, status, and due dates
- View a real-time dashboard with summary statistics
- Update their profile and change their password securely

---

## 🛠️ Tech Stack

| Layer      | Technology |
|------------|-----------|
| Frontend   | HTML5, CSS3 (Flexbox + Grid), Vanilla JavaScript |
| Backend    | Node.js, Express.js |
| Database   | MongoDB (Mongoose ODM) |
| Auth       | JWT (jsonwebtoken), bcryptjs |
| Validation | express-validator |
| Dev Tools  | nodemon, dotenv |

---

## ✨ Features

### 🔐 Authentication
- User Registration with full validation
- Secure Login with JWT token
- "Remember Me" (30-day token) option
- Password hashing with bcrypt (12 rounds)
- Protected routes — redirect to login if unauthenticated
- Logout clears token from localStorage

### 📊 Dashboard
- Animated summary cards (Projects, Total Tasks, Pending, Completed)
- Recent projects list with status badges
- Real-time activity feed
- Welcome banner with date

### 📁 Projects Module
- Create, Edit, Delete projects
- Status badges: Active (green), Completed (blue), On Hold (yellow)
- Progress bar showing task completion percentage
- Task count per project
- Cascade-delete: deleting a project removes all its tasks

### ✅ Tasks Module
- Add tasks inside projects with all fields
- Edit and delete tasks
- Filter by Status and Priority
- Search by task title
- Overdue tasks highlighted in red with "OVERDUE" badge
- Quick checkbox to mark tasks complete
- Completion percentage bar per project

### 👤 User Profile
- View name, email, and join date
- Update full name
- Change password with old-password verification

### 🎨 UI/UX
- Dark glassmorphism design with vibrant purple/cyan accent
- Fully responsive (mobile, tablet, desktop)
- Hamburger menu on mobile
- Smooth animations and micro-interactions
- Toast notifications for all actions
- Loading spinners during API calls
- Empty state illustrations

---

## 📂 Folder Structure

```
project-management-portal/
├── frontend/
│   ├── index.html          ← Login page
│   ├── register.html       ← Registration page
│   ├── dashboard.html      ← Dashboard
│   ├── projects.html       ← Projects management
│   ├── tasks.html          ← Tasks management
│   ├── profile.html        ← User profile
│   ├── 404.html            ← Not found page
│   ├── css/
│   │   └── style.css       ← Complete design system
│   └── js/
│       ├── auth.js         ← Auth, API wrapper, shared utilities
│       ├── dashboard.js    ← Dashboard logic
│       ├── projects.js     ← Projects CRUD
│       ├── tasks.js        ← Tasks CRUD with filters
│       └── profile.js      ← Profile update logic
├── backend/
│   ├── server.js           ← Express app entry point
│   ├── config/
│   │   └── db.js           ← MongoDB connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── projectController.js
│   │   ├── taskController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── authMiddleware.js   ← JWT verify middleware
│   ├── models/
│   │   ├── userModel.js
│   │   ├── projectModel.js
│   │   └── taskModel.js
│   └── routes/
│       ├── authRoutes.js
│       ├── projectRoutes.js
│       ├── taskRoutes.js
│       └── userRoutes.js
├── .env                    ← Environment variables (not committed)
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- Node.js v18 or higher
- MongoDB — either:
  - **Local**: [Install MongoDB Community](https://www.mongodb.com/try/download/community)
  - **Cloud**: Free tier on [MongoDB Atlas](https://cloud.mongodb.com)

### Step 1: Clone / Navigate to Project

```bash
cd project-management-portal
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Edit the `.env` file in the root:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/project_management_portal
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
NODE_ENV=development
```

For **MongoDB Atlas**, replace `MONGO_URI` with your connection string:
```
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/project_management_portal?retryWrites=true&w=majority
```

### Step 4: Start the Server

```bash
# Development mode (auto-restarts on file changes)
npm run dev

# Production mode
npm start
```

### Step 5: Open the App

Open your browser and go to:
```
http://localhost:5000
```

Or open `frontend/index.html` directly if serving frontend separately.

---

## 🗄️ Database Setup

MongoDB creates collections automatically when data is first inserted. No manual schema setup needed.

**Collections created:**
- `users` — User accounts (email, hashed password, name)
- `projects` — Projects linked to users
- `tasks` — Tasks linked to projects and users

---

## 🔌 API Endpoints

### Auth Routes
| Method | Endpoint              | Description         | Auth |
|--------|-----------------------|---------------------|------|
| POST   | `/api/auth/register`  | Register new user   | No   |
| POST   | `/api/auth/login`     | Login               | No   |
| POST   | `/api/auth/logout`    | Logout              | Yes  |

### Project Routes
| Method | Endpoint              | Description           | Auth |
|--------|-----------------------|-----------------------|------|
| GET    | `/api/projects`       | Get all user projects | Yes  |
| POST   | `/api/projects`       | Create project        | Yes  |
| PUT    | `/api/projects/:id`   | Update project        | Yes  |
| DELETE | `/api/projects/:id`   | Delete project + tasks| Yes  |

### Task Routes
| Method | Endpoint              | Description           | Auth |
|--------|-----------------------|-----------------------|------|
| GET    | `/api/tasks/:projectId` | Get tasks by project | Yes  |
| POST   | `/api/tasks`          | Create task           | Yes  |
| PUT    | `/api/tasks/:id`      | Update task           | Yes  |
| DELETE | `/api/tasks/:id`      | Delete task           | Yes  |

### User Routes
| Method | Endpoint              | Description           | Auth |
|--------|-----------------------|-----------------------|------|
| GET    | `/api/user/profile`   | Get profile           | Yes  |
| PUT    | `/api/user/update`    | Update name/password  | Yes  |

---

## 🔐 .env Variables Explained

| Variable     | Description                                | Example |
|--------------|--------------------------------------------|---------|
| `PORT`       | Port the Express server listens on         | `5000`  |
| `MONGO_URI`  | MongoDB connection string                  | `mongodb://localhost:27017/pmp` |
| `JWT_SECRET` | Secret key used to sign JWT tokens         | A long random string |
| `JWT_EXPIRE` | Token expiry duration                      | `7d`, `24h`, `30d` |
| `NODE_ENV`   | Environment (`development` or `production`) | `development` |

---

## 🔒 Security Features

- Passwords hashed with **bcrypt** (12 salt rounds) — never stored in plain text
- **JWT authentication** on all protected routes
- User data isolation — users can only access their own projects/tasks
- Input validation with **express-validator** on all routes
- CORS configured for cross-origin requests
- HTTP status codes used correctly (200, 201, 400, 401, 404, 500)

---

## 📱 Responsive Design

- **Mobile** (< 768px): Sidebar collapses with hamburger menu, single-column layout
- **Tablet** (768–1024px): Two-column stats grid, optimized modals
- **Desktop** (> 1024px): Full sidebar, multi-column layouts

---

## 👨‍💻 Author

Developed as a B.Tech Web Development Internship Project.

---

## 📄 License

MIT License — Free to use and modify.
