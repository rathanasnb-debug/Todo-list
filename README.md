# School Todo List Management System (ScholarFlow)

A full-stack **School Todo List Management System** built with **HTML5, CSS3, Vanilla JavaScript, Chart.js**, **Node.js, Express.js, MongoDB, Mongoose, JWT, and bcrypt.js**, designed for deployment on **AWS (EC2, S3/CloudFront, Nginx, PM2)** and **MongoDB Atlas**.

---

## Architecture Overview

- **Frontend (`frontend/`)**: Responsive multi-view web application (`index.html`, `login.html`, `register.html`, `dashboard.html`) with custom CSS animations and hover interactions, task CRUD modals, search/filter/sort controls, and Chart.js analytics. Includes a preview/demo fallback when disconnected from a live API and connects directly to the Express REST API when configured.
- **Backend (`backend/`)**: RESTful API following MVC architecture (`config/`, `models/`, `controllers/`, `routes/`, `middleware/`, `server.js`) with JWT authentication, `bcryptjs` password hashing, ownership checks (`userId`), and centralized error handling.
- **Database (`MongoDB Atlas`)**: `users` and `tasks` collections managed via Mongoose schemas and validation.
- **Deployment (`AWS`)**: Node.js API running under **PM2** on **AWS EC2**, proxied through **Nginx** (with HTTPS/SSL), and frontend hosted on **AWS S3 + CloudFront** (or EC2/Nginx).

---

## Project Folder Structure

```text
school-todo-list/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   └── app.js
│   └── assets/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Task.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── taskController.js
│   │   │   └── dashboardController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── taskRoutes.js
│   │   │   └── dashboardRoutes.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorMiddleware.js
│   │   └── server.js
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── .gitignore
└── README.md
```

---

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and set your MONGO_URI and JWT_SECRET
npm run dev
```

### 2. Frontend Setup
Open `frontend/index.html` (or `frontend/dashboard.html`) using a local static server such as VS Code Live Server or:
```bash
cd frontend
npx serve .
```
Set the API Base URL in the UI or `frontend/js/app.js` to `http://localhost:5000/api`.

---

## API Endpoints Summary

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account |
| `POST` | `/api/auth/login` | Public | Authenticate student & receive JWT |
| `GET` | `/api/auth/profile` | JWT | Get authenticated student profile |
| `POST` | `/api/tasks` | JWT | Create a new task for current user |
| `GET` | `/api/tasks` | JWT | List tasks (supports search, filter, sort) |
| `GET` | `/api/tasks/:id` | JWT | Get single task (owner only) |
| `PUT` | `/api/tasks/:id` | JWT | Update task details (owner only) |
| `PATCH` | `/api/tasks/:id/status` | JWT | Update task status (`Pending`, `In Progress`, `Completed`) |
| `DELETE` | `/api/tasks/:id` | JWT | Delete task (owner only) |
| `GET` | `/api/dashboard/stats` | JWT | Get task counts, completion %, recent & upcoming tasks |

---

## Deployment Checklist (AWS & MongoDB Atlas)

1. **MongoDB Atlas**: Create a cluster, add a database user, allow EC2 IP/CIDR in Network Access, and copy the connection string (`MONGO_URI`).
2. **AWS EC2**: Launch an Ubuntu instance, open ports `22`, `80`, and `443`, install Node.js LTS, Git, PM2, and Nginx.
3. **PM2 & Nginx**: Start `src/server.js` with PM2, configure Nginx reverse proxy to `http://127.0.0.1:5000`, and issue a TLS certificate with Certbot (`certbot --nginx`).
4. **Frontend Hosting**: Upload `frontend/` to an S3 bucket (with CloudFront distribution) or serve via Nginx, update the API base URL to your HTTPS backend domain, and configure `CLIENT_URL` / `CORS_ORIGIN` on the backend.
