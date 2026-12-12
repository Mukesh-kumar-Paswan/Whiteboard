# ArchBoard — Sketchbook Collaborative Whiteboard

**ArchBoard** is a real-time collaborative system-design and architecture whiteboard built with React, Konva, Node.js, Express, Socket.io, and MongoDB. Designed with a tactile, hand-drawn sketchbook aesthetic and persistent Light/Dark mode across every screen, it combines freehand whiteboarding with animated architecture nodes, synchronized Data Flow mode, and host-governed room collaboration.

---

## Key Features

### Sketchbook Canvas & Drawing Tools
- **Core & Flowchart Tools:** Freehand Pencil, Rectangle, Diamond, Circle, Straight Line, and Smart Arrows with persistent node bindings (preserved during group moves) and interactive midpoint bend/angle handles.
- **Direct Inline Text Editing:** Click or double-click directly on the canvas to edit text in place with multiple font families (`Patrick Hand`, `Fredoka`, `Indie Flower`, `Inter`, `JetBrains Mono`), `S` / `M` / `L` / `XL` size presets, alignment, Bold/Italic/Underline styles, and proportional corner/side resizing.
- **Eraser, Image & Laser Pointer:** Click-or-drag Eraser, local/clipboard image insertion (`I` / `Ctrl+V`), and a fading Laser Pointer (`K` or **Right-Click + Drag** anytime, available to both Editors and Viewers).
- **Multi-Page Boards, History & Exports:** Multi-page tabs, Undo/Redo stacks, named **Version Snapshots** with one-click restore, and 2x resolution **PNG export**.
- **Hand-Drawn UI & Dual Theme:** Persistent Light ("Warm Sketchpad") and Dark ("Night Ink") modes across Auth, Dashboard, and Canvas pages, complete with sketchbook toast notifications, hover tooltips, and `(i)` feature explanations.

### System Architecture Nodes & Synced Data Flow
- **Vector System Components:** Realistic architectural symbols for **Database**, **Server**, **Client / Browser**, **Cache (Redis)**, **Message Queue**, **Cloud**, **Load Balancer**, and **Auth / Firewall** with proportional scaling, customizable color themes, labels, and tech-stack tags.
- **Live Data Flow Mode (`Space`):** Press **Spacebar** (or click **Flow**) to animate glowing data packets along Smart Arrows (including bidirectional streams on both-ended arrows) and per-node live activity animations, synchronized in real time across all connected users with `0.5x`, `1x`, and `2x` speed controls.
- **AI Custom Node (Roadmap Placeholder):** Dedicated `"Create Custom Node (AI • Soon)"` UI entry inside the Nodes picker for future custom node generation.

### Real-Time Collaboration & Room Governance
- **Slide-Out Team Drawer:** Clash of Clans-style left drawer with dual **`Team Chat`** (text + voice notes) and **`Members`** tabs, paired with color-coded top-right member avatars that jump straight to the `Members` tab.
- **Host-Only Governance (`Group Settings`):**
  - **Room Password** (set, update, or clear) and **Default Join Role** (`Editor` vs. `Viewer`).
  - **Close Group (`isClosed`)** with a 9-second host reconnect grace period (explicit host leave or timeout closes the session for all participants).
  - **Max Members Limit** (`Unlimited` or `2`–`20` cap) and **Pause Non-Owner Editing** to freeze canvas edits instantly.
- **Live Role Moderation & Kick/Ban:** Hosts can promote/demote members between `Editor` and `Viewer` in real time (without reconnecting sockets) or kick & ban users persistently (`bannedUsers` enforced on both REST and Socket.io joins).
- **Server-Authoritative Roles & Renaming:** Roles are resolved strictly on the server (no `?role=` URL bypass), and room renaming is restricted to the room host.

---

## System Architecture

```mermaid
flowchart LR
    Client["React 19 + Konva Canvas (Vite + Tailwind CSS)"]
    REST["Express 5 REST API (/api/auth, /api/boards)"]
    Socket["Socket.io Real-Time Engine (Rooms, Cursors, Flow, Chat, Roles)"]
    Mongo["MongoDB + Mongoose (Users, Boards, Snapshots, Bans)"]

    Client -- "HTTPS / Axios + JWT" --> REST
    Client <-- "WebSocket / Polling" --> Socket
    REST -- "Mongoose ODM" --> Mongo
    Socket -- "Auto-save & Governance Checks" --> Mongo
    REST -- "app.get('io') Broadcasts" --> Socket
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS 4, Lucide React |
| **Canvas & Graphics** | Konva, React-Konva (custom vector nodes, marquee select, curved arrows, live cursors) |
| **Real-Time** | Socket.io (`socket.io` + `socket.io-client` v4.8) |
| **Backend** | Node.js, Express 5, CORS, dotenv |
| **Database & Auth** | MongoDB, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |

---

## Project Structure

```text
whiteboard/
├── README.md
├── client/
│   ├── package.json
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── assets/
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── SocketContext.jsx
│       │   ├── ThemeContext.jsx
│       │   └── ToastContext.jsx
│       ├── utils/
│       │   └── api.js
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── Dashboard.jsx
│       │   └── WhiteboardRoom.jsx
│       └── components/
│           ├── canvas/
│           │   ├── CanvasBoard.jsx
│           │   ├── LiveCursors.jsx
│           │   └── TechNode.jsx
│           ├── common/
│           │   ├── AnimatedAnimals.jsx
│           │   ├── SketchTooltip.jsx
│           │   └── ThemeToggle.jsx
│           ├── modals/
│           │   ├── ChatDrawer.jsx
│           │   ├── GroupSettingsModal.jsx
│           │   ├── ShareModal.jsx
│           │   └── SnapshotsModal.jsx
│           └── toolbar/
│               ├── BottomBar.jsx
│               ├── LeftToolbar.jsx
│               └── TopBar.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── middleware/
    │   └── authMiddleware.js
    ├── models/
    │   ├── Board.js
    │   └── User.js
    ├── routes/
    │   ├── authRoutes.js
    │   └── boardRoutes.js
    └── socket/
        └── socketHandler.js
```

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 2. Install Dependencies
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Configure Environment Variables

Create `server/.env` based on `server/.env.example`:

| Variable | Location | Description | Example |
| --- | --- | --- | --- |
| `PORT` | `server/.env` | Port for the Express & Socket.io server | `5000` |
| `MONGO_URI` | `server/.env` | MongoDB connection string | `your_mongodb_connection_string` |
| `JWT_SECRET` | `server/.env` | Secret key used to sign JWT auth tokens | `your_jwt_secret_key` |
| `CLIENT_URL` | `server/.env` | Allowed frontend origin for CORS & Socket.io | `http://localhost:5173` |
| `VITE_SERVER_URL` | `client/.env` | *(Optional)* Backend URL used by Axios & Socket.io (defaults to `http://localhost:5000`) | `http://localhost:5000` |

### 4. Run Locally
Start both the backend and frontend servers in separate terminals:

```bash
# Terminal 1 — Start Backend (from server/)
cd server
npm run dev
# Or for production start: npm start
```

```bash
# Terminal 2 — Start Frontend (from client/)
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API & Socket.io Overview

### REST Endpoints
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`
- **Boards (`/api/boards`):** `GET /my-boards`, `POST /`, `POST /:roomId/join`, `PUT /:roomId`, `DELETE /:roomId`
- **Snapshots (`/api/boards/:roomId/snapshots`):** `POST /`, `POST /:snapshotId/restore`, `DELETE /:snapshotId`
- **Health:** `GET /api/health`

### Socket.io Events
- **Room & Governance:** `join-room`, `room:joined`, `room:settings-updated`, `room:closed-by-host`, `member:role-updated`, `member:kick`, `member:kicked`, `leave-room`
- **Canvas & Flow:** `canvas-update`, `canvas-sync`, `snapshot-restored`, `flow-toggle`, `flow-sync`, `cursor-move`, `cursor-update`, `laser-pointer`, `laser-pointer-sync`
- **Team Chat:** `send-message`, `receive-message`

---

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Select / Move | `V` or `1` |
| Hand / Pan | `H` or `2` |
| Freehand Pencil | `P` or `3` |
| Rectangle | `R` or `4` |
| Diamond | `D` or `5` |
| Circle | `C` or `6` |
| Smart Arrow | `A` or `7` |
| Straight Line | `L` or `8` |
| Text | `T` or `9` |
| Eraser | `E` or `0` |
| Insert Image | `I` or `Ctrl + V` |
| Laser Pointer | `K` or **Right-Click + Drag** |
| Play / Stop Data Flow *(Editors)* | `Space` |
| Duplicate Selected | `Ctrl + D` |
| Undo | `Ctrl + Z` |
| Redo | `Ctrl + Y` or `Ctrl + Shift + Z` |
| Delete Selected | `Del` / `Backspace` |
