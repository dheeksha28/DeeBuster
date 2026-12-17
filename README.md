# DeeBuster – Online Classroom & Quiz Management System

DeeBuster is a web-based learning and classroom management platform designed to facilitate virtual education through integrated classroom management, real-time communication, attendance monitoring, and online assessments.

The platform provides dedicated dashboards for teachers and students, enabling teachers to manage classes and assessments while students can attend live sessions, participate in quizzes, monitor their attendance, and engage in coding practice.

## Live Application

**Live Demo:** https://dee-buster.vercel.app

## Features

### User Authentication and Access Management
- Separate authentication for teachers and students.
- Secure password-based authentication.
- Role-based access to platform functionalities.

### Classroom Management
- Create and manage virtual classrooms.
- Join classrooms using unique class codes.
- Dedicated classroom dashboards for teachers and students.

### Live Virtual Classroom
- Real-time video and audio communication powered by LiveKit.
- Waiting room functionality for classroom access management.
- In-class messaging and screen-sharing capabilities.
- Live session attendance tracking.
- Records student participation and time spent in live sessions.

### Quiz and Assessment Management
- Create and manage online quizzes.
- Enable students to attempt assessments.
- Review quiz submissions and results.
- Track quiz violations.
- Maintain a scoreboard to monitor student performance.

### Gamification
- Coin-based reward system.
- Avatar customization and in-platform avatar shop.

### Coding Practice
- Integrated LeetCode practice hub.
- Dedicated section for coding practice and skill development.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Authentication | JSON Web Tokens (JWT) |
| Real-Time Communication | LiveKit, WebRTC |
| Programming Languages | JavaScript, HTML5, CSS3 |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

## System Architecture

DeeBuster follows a client-server architecture.

- **Frontend:** React.js and Vite provide an interactive user interface with separate dashboards for teachers and students.
- **Backend:** Node.js and Express.js handle API requests, application logic, authentication, and data processing.
- **Database:** MongoDB Atlas stores application data, including user information, classroom details, quizzes, and attendance records.
- **Authentication:** JWT-based authentication manages secure user sessions and access control.
- **Real-Time Communication:** LiveKit facilitates real-time audio/video communication and classroom interactions.

## Deployment

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Video Infrastructure | LiveKit |

## Project Objective

The objective of DeeBuster is to develop a unified virtual learning environment that simplifies online classroom management and improves student engagement. By integrating live communication, attendance monitoring, online assessments, gamification, and coding practice, the platform aims to provide an organized and interactive digital learning experience.

---

**Project:** DeeBuster – Online Classroom & Quiz Management System  
**Category:** Full-Stack Web Application  
**Status:** Deployed
