# 🏭 Photolithography Tool Dashboard

A full-stack **manufacturing tool monitoring dashboard** for tracking machine status, logs, and **24-hour uptime / downtime metrics**, inspired by real-world photolithography / semiconductor fab equipment workflows.

This project demonstrates **backend-driven metrics computation**, **operator-style state transitions**, and a clean **Angular dashboard UI**.

---

## ✨ Features

- 📋 Machine list with real-time status
- 🔍 Machine detail page:
  - Current status
  - Last updated timestamp
  - 24h uptime / downtime / maintenance metrics
  - Recent status change logs
- 🧮 Backend-calculated uptime metrics (not mocked)
- 🧾 Operator-style log input (RUNNING / DOWN / MAINTENANCE)
- 🟢🟡🔴 Visual status badges
- 🔗 RESTful API with Swagger UI
- ⚙️ SQLite + Entity Framework Core
- 🧩 Angular standalone components + routing

---

## 📸 Screenshots

### Machine List
![Machine List](docs/screenshots/ui-list.png)

### Machine Detail
![Machine Detail](docs/screenshots/ui-detail.png)

### Swagger API
![Swagger](docs/screenshots/swagger.png)


## 🧱 System Architecture

┌──────────────────────┐
│ Angular UI │
│ http://localhost:4200
│ │
│ • Machine List │
│ • Machine Detail │
│ • Add Log │
└──────────┬───────────┘
│ REST API
▼
┌──────────────────────┐
│ ASP.NET Core API │
│ http://localhost:5236
│ │
│ • Machines API │
│ • Logs API │
│ • Metrics API │
│ │
│ 24h uptime logic │
└──────────┬───────────┘
│ EF Core
▼
┌──────────────────────┐
│ SQLite DB │
│ tools.db │
│ │
│ • Machines │
│ • MachineLogs │
└──────────────────────┘


---

## 🛠 Tech Stack

### Backend
- ASP.NET Core
- Entity Framework Core
- SQLite
- Swagger / OpenAPI
- C#

### Frontend
- Angular (standalone components)
- TypeScript
- HTML / CSS

---

## 🚀 Local Development (One-Click Run)

### 1️⃣ Start Backend

```bash
cd ToolDashboard.Api
dotnet restore
dotnet ef database update
dotnet run
API: http://localhost:5236

Swagger UI: http://localhost:5236/swagger

2️⃣ Start Frontend
cd tool-dashboard-ui
npm install
ng serve
UI: http://localhost:4200

🔌 API Examples
Create Machine
POST /api/machines
Content-Type: application/json

{
  "name": "PH-T01",
  "initialStatus": "RUNNING"
}
Add Status Log
POST /api/machines/{id}/logs
Content-Type: application/json

{
  "status": "DOWN"
}
Get 24h Metrics
GET /api/machines/{id}/metrics?hours=24
Response:

{
  "uptimePercent": 95.83,
  "uptimeMinutes": 1380,
  "downtimeMinutes": 60
}
🧠 Design Notes
Uptime is calculated server-side, not on the frontend

Time windows correctly handle:

Logs before window start

Gaps between logs

Machine status behaves like a state machine, similar to real manufacturing tools

Frontend focuses on clarity and correctness, not heavy UI frameworks

👤 Author
Zixi Zhao
Computer Science Graduate
Interested in Full-Stack Development and Manufacturing Systems

📄 License
MIT