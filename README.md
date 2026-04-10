# 🏆 ISC PointsBoard — Student Achievement Leaderboard

<div align="center">

![ISC PointsBoard](https://img.shields.io/badge/ISC-PointsBoard-6C63FF?style=for-the-badge&logo=react&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-4ECDC4?style=for-the-badge)

**A beautiful, feature-rich student achievement leaderboard & points management system built for the International Skills Club.**

Track student progress across multiple categories, manage scores in real-time, and celebrate top performers — all from a stunning, responsive dark-themed dashboard with **cloud sync and real-time updates**.

[🚀 Live Demo](https://isc-students-dashboard.vercel.app/) · [📖 Documentation](#features) · [🐛 Report Bug](../../issues) · [✨ Request Feature](../../issues)

</div>

---

## ✨ Features

### 🎯 Core

- **Multi-Category Points System** — Track scores across customizable categories (Academics, Sports, Creativity, Leadership, Participation, etc.)
-  **Live Leaderboard** — Beautiful animated podium for top 3 + full ranked list with progress bars
- **Faculty Dashboard** — Secure 2-step authentication with SHA-256 hashed passwords, session timeout & lockout protection
- **Student Board View** — Clean, public-facing leaderboard students can view on any device

### ☁️ Cloud Sync & Real-Time Updates

- **Firebase Firestore** — All data is stored in the cloud and synced across all devices instantly
- **Real-Time Student Board** — Students see score changes and leaderboard updates live without refreshing
- **Auto-Migration** — Existing localStorage data automatically migrates to Firestore on first load
- **Offline Fallback** — localStorage acts as a fast local cache when Firestore is temporarily unavailable

### 📊 Data Management

- **Bulk Import** — Upload Excel/CSV files to add students in bulk (automatic duplicate detection)
- **Bulk Marks Import** — Upload marks sheets with auto-matching columns to dashboard categories, with a full preview before applying
- **Bulk Remove** — Remove students in bulk via file upload or individually by mobile number
- **Excel Export** — Export the full leaderboard with category breakdowns + automatic duplicate detection sheet
- **Trash & Restore** — Deleted students are preserved in trash and can be restored anytime

### 🔔 Communication

- **Announcements** — Publish banner announcements visible to all students, with full history and re-publish support
- **Content Hub** — Share links, text notes, and file uploads (up to 5MB) with students
- **SMS Integration** — Compose and send bulk SMS via native SMS app or clipboard

### 📈 Analytics & Logging

- **Analytics Dashboard** — Category-wise point distribution, top performers chart, and visual score bars
- **Audit Log** — Tracks every action (points awarded, students added/removed, imports, exports, etc.)

### 🎨 Design & UX

- **Stunning Dark Theme** — Glassmorphism, gradient blobs, smooth animations, and micro-interactions
- **Fully Responsive** — Works beautifully on desktop, tablet, and mobile devices
- **Confetti Celebrations** — Animated confetti on leaderboard release 🎉
- **Animated Score Counters** — Points count up smoothly when the board goes live

### 🔐 Security

- **2-Step Faculty Login** — Primary + secondary password with SHA-256 hashing
- **Password-Gated Actions** — Sensitive operations (bulk remove, purge trash) require additional confirmation
- **Rate Limiting** — Max 5 login attempts with 15-minute lockout
- **Session Auto-Expire** — 30-minute inactivity timeout with activity-based renewal
- **Anti-Tamper** — Right-click disabled, DevTools shortcuts blocked, print disabled

---

## 🛠️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **React 19** | UI framework with hooks |
| **Vite 8** | Build tool & dev server |
| **Firebase Firestore** | Cloud database with real-time sync |
| **XLSX (SheetJS)** | Excel/CSV read & write |
| **Web Crypto API** | SHA-256 password hashing |
| **localStorage** | Fast local cache & offline fallback |
| **CSS-in-JS (Inline)** | Zero-dependency styling |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm (comes with Node.js)
- A [Firebase](https://console.firebase.google.com/) account (free tier is sufficient)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/JITHESH145/ISC--students-dashboard.git
   cd ISC--students-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Firebase** (if using your own project)

   - Go to [Firebase Console](https://console.firebase.google.com/) → Create a project
   - Enable **Firestore Database** (Build → Firestore → Create Database → Test mode)
   - Register a **Web App** (Project Settings → Add Web App)
   - Copy the config and update `src/firebase.js`:

   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT.firebaseapp.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT.appspot.com",
     messagingSenderId: "YOUR_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

   - Set Firestore security rules:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /boards/{document=**} {
         allow read: if true;
         allow write: if true;
       }
     }
   }
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   ```
   http://localhost:5173
   ```

### Build for Production

```bash
npm run build
```

The output will be in the `dist/` folder, ready to deploy to any static hosting service.

---

## 📖 Usage Guide

### Faculty Login

The dashboard uses a **2-step password** system:

1. **Step 1** — Enter the primary password
2. **Step 2** — Enter the secondary password to unlock the full dashboard

> ⚠️ **Default passwords are hashed in the source code.** To change them, update the `PW1_HASH` and `PW2_HASH` constants in `App.jsx` with the SHA-256 hash of your desired passwords.

### Managing Students

- **Add individually** — Enter name + mobile number (mobile acts as unique ID)
- **Bulk import** — Upload an Excel/CSV file with `Name` and `Mobile` columns
- **Award points** — Select a category, enter points, click `+` or `−`
- **Bulk marks** — Upload a marks sheet where column headers match category names

### Excel Import Format

```
Name,Mobile
Arjun Menon,9876543210
Priya Nair,9123456780
```

### Bulk Marks Format

```
Name,Mobile,Academics,Sports,Creativity
Arjun Menon,9876543210,15,20,10
Priya Nair,9123456780,18,12,22
```

### Releasing the Leaderboard

1. Add students and award points from the faculty dashboard
2. Optionally select a specific category to publish (or all)
3. Click **🚀 Release Board** to make the leaderboard visible
4. Students can now view rankings from the public board view — **updates appear in real-time!**

---

## 🌐 Deployment

This is a static site — deploy anywhere that serves HTML/JS/CSS. Firebase handles the backend automatically.

### Vercel (Recommended)

```bash
npm i -g vercel
vercel
```

Or connect your GitHub repository to Vercel for **automatic deployments on every push**.

### Netlify

```bash
npm run build
# Drag & drop the `dist` folder to netlify.com/drop
```

### GitHub Pages

1. Add `base: '/ISC--students-dashboard/'` to `vite.config.js`
2. Run:
   ```bash
   npm run build
   npx gh-pages -d dist
   ```

---

## 📁 Project Structure

```
isc-pointsboard/
├── public/               # Static assets (favicon, icons)
├── src/
│   ├── firebase.js       # 🔥 Firebase config & Firestore references
│   ├── App.jsx           # Main application (all components & logic)
│   ├── main.jsx          # React entry point
│   └── index.css         # Base CSS reset
├── index.html            # HTML template
├── package.json          # Dependencies & scripts
├── vite.config.js        # Vite configuration
└── README.md             # This file
```

---

## 🔥 Firebase Architecture

The app uses a simple single-document Firestore model:

| Firestore Path | Contains |
|---------------|----------|
| `boards/main` | All app state — students, categories, points, resources, settings |
| `boards/announcements` | Announcement history |

### Data Flow

```
┌──────────────────────┐
│   Faculty Dashboard  │
│   (authenticated)    │
└──────────┬───────────┘
           │ writes
           ▼
┌──────────────────────┐
│   Firebase Firestore │  ← Cloud Database
│   (boards/main)      │
└──────────┬───────────┘
           │ onSnapshot (real-time)
           ▼
┌──────────────────────┐
│   Student Board      │
│   (all browsers)     │  ← Live updates, no refresh needed
└──────────────────────┘
```

- **localStorage** is used as a fast cache and offline fallback
- On first load, existing localStorage data auto-migrates to Firestore
- Faculty writes go to both localStorage and Firestore
- Student board listens to Firestore for real-time updates

---

## ⚠️ Known Limitations

- **Single admin session** — Only one faculty session should manage data at a time to avoid conflicts
- **5MB file upload limit** — Resource uploads in the Content Hub are capped at 5MB (stored as base64 in Firestore)
- **Firestore free tier** — 1GB storage, 50K reads/day, 20K writes/day (more than enough for school use)
- **No multi-board support** — Currently designed for one board/camp at a time

---

## 🤝 Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **International Skills Club** — For inspiring this project
- **React** — For the component-based UI framework
- **Firebase** — For real-time cloud database
- **SheetJS** — For Excel file processing
- **Vite** — For the blazing-fast build tool

---

<div align="center">

**Made with ❤️ for the International Skills Club**

⭐ Star this repo if you found it useful!

</div>
