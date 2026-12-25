# WhatsApp — Real-Time Messaging Application

A backend-focused WhatsApp clone built to explore real-world backend engineering, system design, real-time communication, containerization, and cloud deployment.

This project focuses on understanding **WHY a feature is needed, HOW it works internally, and HOW to implement it using maintainable code.**

## Project Highlights

- REST API development using Node.js and Express.
- JWT-based authentication and authorization.
- Real-time messaging using Socket.IO.
- MongoDB schema design and indexing.
- Cursor-based message pagination.
- File and document sharing using Cloudinary.
- Firebase phone authentication.
- Docker and Docker Compose containerization.
- AWS cloud deployment.
- GitHub Actions CI/CD automation.
- Nginx reverse proxy and HTTPS configuration.

## Tech Stack

### Backend
- Node.js
- Express.js 5
- MongoDB Atlas
- Mongoose
- bcryptjs
- JSON Web Token (JWT)
- Socket.IO
- Multer
- Cloudinary
- Nodemailer
- Firebase Admin SDK

### Frontend
- React
- Vite
- Socket.IO Client
- Axios
- Firebase Authentication

### Cloud & DevOps
- AWS EC2
- Amazon S3
- Amazon CloudFront
- AWS IAM
- Docker
- Docker Compose
- Docker Hub
- GitHub Actions
- Amazon Linux 2023
- Nginx
- Let's Encrypt
- Certbot

### External Services
- MongoDB Atlas
- Cloudinary
- Firebase

---

## Application Screenshots

### Login Page

![Login Page](docs/images/LoginPage.png)

### Chat Interface

![Chat Interface](docs/images/Chatinterface.png)

### Application Overview

![Application Interface](docs/images/Interface.png)

---

## Implemented Features

### 1. Authentication and Authorization

- User registration and login.
- Password hashing and verification using bcryptjs.
- JWT-based authentication.
- Protected API routes using authentication middleware.
- Authenticated Socket.IO connections.
- Firebase phone authentication with server-side token verification.
- Email verification workflow using Nodemailer and Gmail SMTP — currently undergoing further improvements.

### 2. Chats and Messaging

- Create and retrieve one-to-one conversations.
- Send and persist messages in MongoDB.
- Track the latest message in a chat.
- Restrict chat and message access to authorized participants.
- Support text and attachment messages.
- Populate sender information when retrieving messages.
- Delete chats for the current user.

### 3. Real-Time Communication

- JWT-authenticated Socket.IO connections.
- Personal user rooms for event delivery.
- Real-time `newMessage` events.
- Read receipts using `readBy`.
- `messagesRead` events for read-receipt updates.
- `userOnline` and `userOffline` presence events.
- Support for multiple socket connections per user.
- Synchronization of online presence across connected clients.
- Real-time message deletion synchronization using `messageDeleted`.

### 4. File and Media Sharing

- Image and document sharing.
- Cloudinary integration for media storage.
- File upload handling through Multer.
- File type and file size validation.
- 10 MB upload size limit.
- Upload progress feedback on the frontend.
- Attachment metadata stored with messages.
- Cloudinary asset cleanup when messages are deleted for everyone.

### 5. Message Pagination

- Cursor-based message pagination.
- Load the latest 30 messages when opening a conversation.
- Load older messages when scrolling upward.
- Use `createdAt` and `_id` as pagination cursor fields.
- Prevent duplicate messages when combining pages.
- Preserve scroll position while loading older messages.
- Compound MongoDB index for efficient message retrieval.

### 6. Message Deletion

- Delete messages for the current user.
- Delete messages for everyone with sender-only authorization.
- Soft deletion using `deletedFor` and `isDeletedForEveryone` metadata.
- Preserve message records instead of physically removing them.
- Display a deleted-message placeholder.
- Hide original text and attachment content after global deletion.
- Synchronize deletion events between chat participants.
- Best-effort Cloudinary cleanup for globally deleted attachments.

### 7. Chat User Experience

- Automatically scroll to the latest message when appropriate.
- Preserve reading position when older messages are loaded.
- Display a new-message indicator when messages arrive while reading older messages.
- Show the number of unread-in-view new messages.
- Jump to the latest messages using the new-message indicator.

---

## System Architecture

The application uses separate Docker containers for the frontend and backend.

```text
                  Users / Browsers
                         |
                       HTTPS
                         |
                  AWS EC2 Instance
                         |
                  Host Nginx + SSL
                         |
                         v
               Docker Frontend Container
                    Nginx + React
                         |
                  /api and /socket.io
                         |
                         v
               Docker Backend Container
                 Node.js + Express
                    + Socket.IO
                         |
            +------------+------------+
            |            |            |
            v            v            v
       MongoDB Atlas  Cloudinary   Firebase
        Database     File Storage  Phone Auth
```

### Docker Architecture

| Component | Responsibility |
|---|---|
| Backend container | Runs Express API and Socket.IO |
| Frontend container | Serves the React production build using Nginx |
| Docker Compose | Manages frontend and backend containers |
| Frontend Nginx | Routes API and Socket.IO requests to backend |
| Host Nginx | Handles HTTPS and reverse proxy on EC2 |
| Docker Hub | Stores and distributes Docker images |

### Request Flow

1. Users access the application through HTTPS.
2. Host Nginx receives incoming requests.
3. Requests are forwarded to the Docker frontend container.
4. Frontend Nginx serves the React application.
5. API requests are forwarded to the backend container.
6. Socket.IO requests are proxied to the backend container.
7. The backend communicates with MongoDB Atlas, Cloudinary, and Firebase.

---

## Project Structure

```text
WhatsApp/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   └── utils/
│   │
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── Dockerfile
│   └── .dockerignore
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
│
├── docs/
│   └── images/
│       ├── LoginPage.png
│       ├── Chatinterface.png
│       ├── Interface.png
│       ├── EC2.png
│       ├── S3.png
│       ├── CloudFront.png
│       ├── IAM.png
│       ├── Amplify.png
│       └── DockerHub.png
│
├── .github/
│   └── workflows/
│       └── ci-cd.yml
│
├── docker-compose.yml
└── README.md
```

*Note: The structure highlights the main application and deployment files. Additional modules and configuration files may exist.*

---

## Getting Started — Local Development

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or another MongoDB instance
- Cloudinary account
- Firebase project (if using phone authentication)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Harshjadhav003/WhatsApp.git

cd WhatsApp
```

### 2. Configure Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory.

Configure the required variables, such as:

- MongoDB connection string
- JWT secret
- Server port
- Cloudinary credentials
- Email SMTP credentials
- Firebase Admin configuration

Refer to the application's configuration files for the exact variable names.

### 3. Start Backend

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The backend uses port `5000` by default.

### 4. Start Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Use the Vite development URL displayed in the terminal.

---

## Docker Setup

The application supports containerized deployment using Docker and Docker Compose.

### Prerequisites

- Docker Desktop or Docker Engine
- Docker Compose v2 or later
- Required backend environment variables
- Firebase Admin service account credentials

### Build and Start Containers

From the project root:

```bash
docker compose build
```

Start the application:

```bash
docker compose up -d
```

Check running containers:

```bash
docker compose ps
```

View backend logs:

```bash
docker compose logs -f backend
```

View frontend logs:

```bash
docker compose logs -f frontend
```

Stop containers:

```bash
docker compose down
```

### Docker Images

Published Docker Hub images:

- Backend: https://hub.docker.com/r/harshjadhav003/whatsapp-backend
- Frontend: https://hub.docker.com/r/harshjadhav003/whatsapp-frontend

Current image tag:

`1.0`

Pull images:

```bash
docker pull harshjadhav003/whatsapp-backend:1.0

docker pull harshjadhav003/whatsapp-frontend:1.0
```

### Containerization Approach

**Backend Dockerfile**

- Uses a Node.js Alpine base image.
- Installs production dependencies.
- Runs the application using a non-root user.
- Exposes the backend port internally.

**Frontend Dockerfile**

- Uses a multi-stage Docker build.
- Builds the React application using Node.js.
- Serves static production assets using Nginx.
- Uses Nginx reverse proxy rules for API and Socket.IO communication.

**Docker Compose**

- Manages frontend and backend services.
- Configures environment variables.
- Connects services through an internal Docker network.
- Uses restart policies for container recovery.

---

## Production Deployment — AWS & Docker

The application has been deployed using AWS infrastructure and Docker-based containerization.

### AWS Services

| AWS Service | Implementation |
|---|---|
| Amazon EC2 | Hosts the Dockerized application |
| Amazon S3 | Static frontend asset storage |
| Amazon CloudFront | Content delivery for frontend assets |
| AWS IAM | Identity and access management for AWS resources |

### AWS Infrastructure Screenshots

#### 1. Amazon EC2

![AWS EC2](docs/images/EC2.png)

EC2 provides the cloud compute environment used for backend and container deployment.

#### 2. Amazon S3

![Amazon S3](docs/images/S3.png)

S3 provides object storage for static frontend assets.

#### 3. Amazon CloudFront

![Amazon CloudFront](docs/images/CloudFront.png)

CloudFront provides content delivery for frontend assets.

#### 4. AWS IAM

![AWS IAM](docs/images/IAM.png)

IAM manages permissions and access to AWS resources.

### Docker Hub

![Docker Hub](docs/images/DockerHub.png)

Docker Hub stores the published frontend and backend container images.

### Additional AWS Exploration

![AWS Amplify](docs/images/Amplify.png)

AWS Amplify was also explored during frontend deployment experimentation. It is not listed as a core production dependency.

### Production Deployment Flow

1. Build backend and frontend Docker images.
2. Push images to Docker Hub.
3. Install Docker Engine and Docker Compose on EC2.
4. Pull the required Docker images.
5. Configure production environment variables.
6. Mount Firebase Admin credentials securely.
7. Start containers using Docker Compose.
8. Configure host Nginx to forward HTTPS traffic to the Docker frontend.
9. Verify backend API, authentication, messaging, and uploads.

### Deployment Reliability

The production deployment has been tested for:

- Docker service automatic startup.
- Container restart policies using `unless-stopped`.
- Nginx automatic startup.
- Application recovery after an EC2 reboot.
- HTTPS availability after reboot.
- Successful frontend and backend container startup.

---

### GitHub Actions CI/CD

![GitHub Actions CI/CD](docs/images/CICD.png)

GitHub Actions is used to automate parts of the application deployment workflow.

The deployment workflow focuses on:

- Automated workflow execution on repository changes.
- Building and publishing Docker images.
- Secure AWS deployment access.
- Remote deployment execution.
- Updating application containers on the EC2 instance.

The deployment setup uses AWS permissions and remote execution mechanisms rather than relying on manually copying application files to the server for every deployment.

---

## Security Considerations

- Environment files are excluded from Docker build contexts.
- Secrets are not committed to GitHub.
- Firebase Admin credentials are mounted into the backend container as read-only files.
- Backend container runs as a non-root user.
- HTTPS is enabled through Nginx and Let's Encrypt.
- Protected API routes require authentication.
- Socket.IO connections use JWT authentication.
- File uploads undergo type and size validation.
- AWS access is managed through IAM permissions.

**Never commit `.env` files, Firebase service account JSON files, private keys, or other credentials to GitHub or Docker Hub.**

---

## Testing

The application has been tested using multiple authenticated accounts and browser sessions.

| Test | Result |
|---|---|
| User registration and login | Passed |
| Firebase phone authentication | Passed |
| Two-way real-time messaging | Passed |
| Online/offline presence | Passed |
| Read receipts | Passed |
| Image upload and download | Passed |
| PDF upload and download | Passed |
| DOCX upload and download | Passed |
| Message deletion synchronization | Passed |
| Docker production deployment | Passed |
| EC2 reboot recovery | Passed |
| Email verification workflow | Under improvement |

---

## Roadmap

Potential future improvements:

- Complete and polish the email verification workflow.
- Typing indicators.
- Reliable message delivery and acknowledgment.
- Duplicate-message prevention and retry handling.
- Redis caching and Socket.IO scaling.
- Rate limiting and structured logging.
- Automated unit and integration testing.
- Docker health checks and monitoring.
- Production metrics and error tracking.

---

## Learning Goals

This project is an ongoing practical learning experience focused on backend and cloud engineering.

Key learning areas:

- REST API architecture and request lifecycle.
- Authentication and authorization.
- MongoDB schema design and indexing.
- Real-time communication using WebSockets.
- File upload architecture and cloud storage.
- Cursor-based pagination.
- Efficient database queries.
- Soft deletion and data consistency.
- Error handling and validation.
- Docker images and containerization.
- Docker Compose orchestration.
- GitHub Actions CI/CD.
- Nginx reverse proxy configuration.
- AWS infrastructure and deployment.
- Production troubleshooting and reliability.

---

## Author

**Harsh Jadhav**

Computer Engineering Student | Backend-Focused Developer | Cloud & DevOps Enthusiast

Learning backend engineering one concept at a time — **WHY before HOW.**

- GitHub: https://github.com/Harshjadhav003
- LinkedIn: https://www.linkedin.com/in/harsh-jadhav-dev/

