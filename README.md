# HabitFlow

> A modern, responsive habit-tracking web application inspired by high-density productivity spreadsheets and transformed into a sleek, SaaS-grade experience.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-v12-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)

---

## 🔗 Live Demo & Screenshots

### Live Demo
> **Live URL:** _[Insert Live Demo Link Here — e.g., Vercel / Netlify / Firebase Hosting]_  
> *Note: HabitFlow runs out-of-the-box locally with a built-in **Instant Demo Mode** that requires zero Firebase setup or external credentials.*

### Screenshots
| Habit Matrix View | Dashboard & Analytics |
|:---:|:---:|
| _[Add Screenshot: Spreadsheet Habit Matrix]_ | _[Add Screenshot: Dashboard Overview & Charts]_ |

| Friends & Accountability | Profile & Privacy Settings |
|:---:|:---:|
| _[Add Screenshot: Friends System & Social Search]_ | _[Add Screenshot: Privacy Controls & Theme]_ |

---

## 🌟 Key Features

### 📅 Habit Tracking & Matrix
- **Spreadsheet-Style Habit Matrix**: A month-by-month spreadsheet layout split into weekly blocks (Weeks 1 to 5) with quick-toggle checkboxes, daily volume bars, and real-time completion percentages.
- **Flexible Scheduling**: Configure habits to repeat daily, weekdays, weekends, or specific custom days of the week.
- **Dual Target Modes**: Supports both standard boolean habits (done/not done) and numeric target counters with custom units (e.g., liters, pages, reps).
- **Categorization & Personalization**: Organize habits across categories (Health, Fitness, Productivity, Study, Finance, Mindfulness, Personal, or Custom) with custom emoji icons, accent colors, priority levels, and daily reminder times.
- **Habit Lifecycle**: Seamlessly edit, archive, restore, and delete habits with safety confirmation modals.
- **Detailed Habit View**: Inspect individual habit performance, frequency settings, full history, and milestone streak records.

### 📊 Dashboard & Progress Tracking
- **Today's Focus Checklist**: Fast daily checklist for 1-tap logging without navigating across different pages.
- **Intelligent Streak Engine**: Accurate streak tracking (current streak and all-time best) that respects custom schedules without penalizing off-schedule days.
- **Milestone Celebrations**: Visual confetti celebrations on milestone achievements and full-day completions.
- **Calendar View**: High-level monthly calendar displaying daily aggregate progress and habit consistency.

### 📈 Visual Analytics Suite
- **Daily Progress Trend**: Interactive area chart tracking daily completion percentages across the selected month.
- **Monthly Overview Donut**: Visual breakdown of completed versus remaining targets.
- **90-Day Activity Heatmap**: GitHub-style contribution grid reflecting multi-month consistency.
- **Top Habits Leaderboard**: Ranked consistency ranking showing your highest-performing habits and streaks.
- **Weekday Consistency**: Comparative analysis showing which days of the week you are most consistent.
- **Category Breakdown**: Distribution charts visualizing where you dedicate your time and effort.

### 👥 Friends & Social Accountability
- **User Search**: Discover and connect with other users by display name.
- **Friend Requests**: Send, accept, decline, or cancel outgoing friend requests in real time.
- **Accountability Profiles**: View friends' profile cards displaying aggregated stats (active habit counts, best streak, and overall completion rate).
- **Privacy-First Design**: Habits remain private—friends only see high-level consistency statistics if permission is granted; private habit names and daily schedules are never shared.
- **Friend Management**: Manage your friends list and remove connections whenever desired.

### 🔒 Profile & Privacy Settings
- **Profile Customization**: Update your display name, upload custom avatar images with automated client-side compression, or choose from built-in avatar presets.
- **Granular Privacy Toggles**:
  - Profile visibility options: **Private**, **Friends Only**, or **Public**.
  - Toggle incoming friend requests on or off.
  - Allow or restrict friends from viewing your progress metrics.
  - Opt in or out of public leaderboards.
- **Theme Engine**: Seamless toggle between Light, Dark, and System-adaptive modes.
- **Data Portability**: Full data export to JSON (complete backup) and CSV (spreadsheet-compatible), plus sample data loading and account reset tools.

### ⚡ Dual Operational Modes
- **Instant Demo Mode**: Evaluates the full application locally using browser storage pre-seeded with sample data—no cloud configuration required.
- **Cloud Firebase Mode**: Google OAuth authentication and real-time Cloud Firestore synchronization across devices with strict per-user data isolation.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | [React 19](https://react.dev/) |
| **Language** | [TypeScript](https://www.typescriptlang.org/) |
| **Bundler & Tooling** | [Vite 8](https://vitejs.dev/) |
| **Routing** | [React Router v7](https://reactrouter.com/) |
| **Cloud Backend** | [Firebase v12](https://firebase.google.com/) (Authentication & Cloud Firestore) |
| **Data Visualization** | [Recharts](https://recharts.org/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Visual Effects** | [Canvas Confetti](https://www.npmjs.com/package/canvas-confetti) |
| **Styling** | Vanilla CSS Design System (CSS Custom Properties, Glassmorphism, Responsive Mobile Navigation) |
| **Testing & Quality** | [Vitest](https://vitest.dev/), [Oxlint](https://oxc.rs/) |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/) (included with Node.js)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/productivityx007-coder/Habit_Tracker.git
   cd Habit_Tracker
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:5173`. HabitFlow will start in **Instant Demo Mode**, allowing you to test all features immediately without setting up external services.

---

## 🔐 Environment Variables

HabitFlow uses Vite environment variables for Firebase connectivity. The following environment variable names are required for cloud sync:

| Variable Name | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | Google Cloud / Firebase project identifier |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket domain |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase cloud messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web application identifier |

> ⚠️ **Note:** Never commit your actual `.env` file to version control. Use `.env.example` as a template.

---

## 🔥 Firebase Setup (Optional for Cloud Sync)

If you wish to use Google Sign-In and cloud synchronization:

1. **Create a Firebase Project:**
   - Go to the [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. **Enable Google Authentication:**
   - Navigate to **Build > Authentication > Sign-in method**.
   - Enable the **Google** provider and configure your support email.
   - Under **Settings > Authorized domains**, verify that `localhost` is listed.
3. **Create Cloud Firestore Database:**
   - Navigate to **Build > Firestore Database** and click **Create database**.
   - Choose production or test rules to begin.
4. **Register a Web App:**
   - In **Project Settings > General > Your apps**, add a Web application to obtain your config credentials.
5. **Set Up Local Environment Variables:**
   - Copy `.env.example` to create your local `.env`:
     ```bash
     cp .env.example .env
     ```
   - Populate the variable names listed above with your project's credentials.
6. **Deploy Security Rules:**
   - Deploy the rules defined in `firestore.rules` using the Firebase CLI or by copying them into the Firebase Console rules tab.

---

## 🧪 Available Scripts

| Command | Action |
|---|---|
| `npm run dev` | Runs the development server at `http://localhost:5173` |
| `npm run build` | Compiles TypeScript and creates an optimized production bundle in `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm test` | Runs unit tests using Vitest |
| `npm run lint` | Lints the codebase using Oxlint |

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) (or your preferred open-source license).
