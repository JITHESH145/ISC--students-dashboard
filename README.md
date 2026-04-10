# 🏆 ISC PointsBoard — Student Achievement Leaderboard

<div align="center">

![ISC PointsBoard](https://img.shields.io/badge/ISC-PointsBoard-6C63FF?style=for-the-badge&logo=react&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-4ECDC4?style=for-the-badge)

**A beautiful, feature-rich student achievement leaderboard & points management system built for the International Skills Club.**

Track student progress across multiple categories, manage scores in real-time, and celebrate top performers — all from a stunning, responsive dark-themed dashboard.

[🚀 Live Demo](#https://isc-students-dashboard.vercel.app/) · [📖 Documentation](#features) · [🐛 Report Bug](../../issues) · [✨ Request Feature](../../issues)

</div>

---

## ✨ Features

### 🎯 Core

- **Multi-Category Points System** — Track scores across customizable categories (Academics, Sports, Creativity, Leadership, Participation, etc.)
-  **Live Leaderboard** — Beautiful animated podium for top 3 + full ranked list with progress bars
- **Faculty Dashboard** — Secure 2-step authentication with SHA-256 hashed passwords, session timeout & lockout protection
- **Student Board View** — Clean, public-facing leaderboard students can view on any device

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
| **XLSX (SheetJS)** | Excel/CSV read & write |
| **Web Crypto API** | SHA-256 password hashing |
| **localStorage** | Client-side data persistence |
| **CSS-in-JS (Inline)** | Zero-dependency styling |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm (comes with Node.js)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/isc-pointsboard.git
   cd isc-pointsboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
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
4. Students can now view rankings from the public board view

---

## 🌐 Deployment

This is a static site — deploy anywhere that serves HTML/JS/CSS.

### Vercel (Recommended)

```bash
npm i -g vercel
vercel
```

### Netlify

```bash
npm run build
# Drag & drop the `dist` folder to netlify.com/drop
```

### GitHub Pages

1. Install the plugin:
   ```bash
   npm install --save-dev vite-plugin-gh-pages
   ```
2. Add `base: '/your-repo-name/'` to `vite.config.js`
3. Run:
   ```bash
   npm run build
   npx gh-pages -d dist
   ```

---

## 📁 Project Structure

```
isc-pointsboard/
├── public/               # Static assets
├── src/
│   ├── App.jsx           # Main application (all components & logic)
│   ├── main.jsx          # React entry point
│   └── index.css         # Base CSS reset
├── index.html            # HTML template
├── package.json          # Dependencies & scripts
├── vite.config.js        # Vite configuration
└── README.md             # This file
```

---

## ⚠️ Known Limitations

- **Client-side storage only** — All data is stored in the browser's `localStorage`. Data is not synced across devices. For multi-device access, a backend (e.g., Firebase, Supabase) would be needed.
- **Single admin session** — Only one browser session manages the data at a time.
- **5MB file upload limit** — Resource uploads in the Content Hub are capped at 5MB (stored as base64 in localStorage).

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
- **SheetJS** — For Excel file processing
- **Vite** — For the blazing-fast build tool

---

<div align="center">

**Made with ❤️ for the International Skills Club**

⭐ Star this repo if you found it useful!

</div>
