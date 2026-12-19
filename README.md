# 🎭 THE IMPOSTER

### Equal Responsibility. Transparent Contribution. Fair Recognition.

> **“We don't just find the imposter. We make sure everyone plays their part.”**

THE IMPOSTER is a gamified, full-stack web application designed to solve one of the most common problems in college life — unequal contribution in group projects.

It promotes balanced task distribution, transparent accountability, proof-based verification and fair recognition through an interactive pixel-art gaming experience.

---

## 📌 Problem Statement

Group projects are meant to encourage teamwork, but often result in:

- Unequal distribution of workload.
- Lack of transparency in individual contributions.
- Last-minute participation by inactive members.
- Equal marks despite unequal effort.
- Difficulty in evaluating individual performance.
- Demotivation among hardworking students.

**One person does the work, while everyone says, “We did it!”**

But seriously... **WE?! AMRA KARA?!** 💀

---

## 💡 Our Solution

THE IMPOSTER transforms traditional group project management into an engaging, gamified experience.

Instead of simply identifying inactive members, our platform focuses on:

- ⚖️ Balanced workload distribution.
- 📋 Transparent task assignment.
- 📸 Proof-based work submission.
- ✅ Contribution verification.
- 🏆 Performance-based scoring.
- 📊 Individual contribution analytics.

Our goal is not to blame students but to build a system where everyone has a fair opportunity to contribute and receive recognition.

---

## 🚀 Key Features

### 🔐 Student Authentication
- Student registration and login.
- Google authentication.
- Personalized student profiles.

### 👥 Team Management
- Create new teams.
- Join teams using unique invite codes.
- Manage team members.
- Team leader and member roles.

### 📋 Smart Task Distribution
- Create and assign tasks.
- Set deadlines and difficulty levels.
- Distribute workload among team members.
- Track individual task progress.

### 📸 Proof of Work
- Upload evidence of completed tasks.
- Submit work descriptions.
- Maintain submission history.
- Reduce unsupported contribution claims.

### ✅ Contribution Verification
- Review submitted evidence.
- Approve or reject submissions.
- Verify contributions before awarding points.

### 🎮 Gamification
- Pixel-art-inspired interface.
- Contribution points.
- Interactive progress tracking.
- Performance-based rankings.
- Engaging team experience.

### 📊 Contribution Report
- Individual contribution scores.
- Team performance overview.
- Workload distribution analysis.
- Transparent contribution history.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | Pixel-art UI and styling |
| JavaScript | Interactive functionality |
| Supabase | Backend services |
| PostgreSQL | Database management |
| Supabase Auth | Authentication |
| Google OAuth | Google sign-in |
| Supabase Storage | Evidence uploads |
| Row Level Security | Data access control |

---

## ⚙️ System Workflow

1. Student registers or logs in.
2. Team leader creates a team.
3. Members join using an invite code.
4. Project and tasks are created.
5. Work is distributed among members.
6. Members complete their assigned tasks.
7. Members submit proof of work.
8. Contributions are reviewed and verified.
9. Verified points are calculated.
10. Contribution reports are generated.

---

## 🏗️ System Architecture

```text
          Student / Team Leader
                    |
                    v
        Pixel-Art Web Application
          (HTML, CSS, JavaScript)
                    |
                    v
             Supabase Backend
          /         |         \
         v          v          v
       Auth     PostgreSQL   Storage
                    |
                    v
           Task Verification
                    |
                    v
          Contribution Scoring
                    |
                    v
           Analytics & Reports
```

---

## 🗄️ Database Structure

| Table | Description |
|---|---|
| `profiles` | Student information |
| `teams` | Team details |
| `team_members` | Team membership and roles |
| `projects` | Project information |
| `tasks` | Assigned tasks and progress |
| `submissions` | Proof of completed work |
| `verifications` | Contribution approval records |
| `contributions` | Individual contribution scores |

---

## 📂 Project Structure

```text
THE-IMPOSTER/
│
├── index.html
│
├── css/
│   ├── components.css
│   ├── layout.css
│   ├── theme.css
│   └── views.css
│
├── js/
│   ├── app.js
│   ├── data.js
│   └── supabase.js
│
├── assets/
│   ├── images/
│   ├── icons/
│   └── characters/
│
└── README.md
```

---

## 🎯 Unique Selling Proposition (USP)

Unlike traditional task management platforms, THE IMPOSTER focuses specifically on fairness and individual accountability in student teams.

- Balanced workload distribution.
- Proof-based contribution tracking.
- Transparent verification.
- Gamified student engagement.
- Fair recognition of individual effort.

**We don't just manage projects. We make teamwork fair.**

---

## 👨‍🎓 Target Audience

- College students
- Hackathon participants
- Student clubs
- Project teams
- Educational institutions
- Faculty members

---

## 🔮 Future Scope

- AI-powered workload balancing.
- Automatic task difficulty estimation.
- Duplicate evidence detection.
- Faculty evaluation dashboard.
- Real-time team notifications.
- Automated contribution reports.
- Institutional integration.
- Achievement badges and reward systems.
- AI-assisted contribution analysis.

---

## 📈 Business Potential

