# WhatsApp Backend

A backend-focused WhatsApp clone built to understand real-world backend engineering concepts, including REST API design, authentication, database modeling, file uploads, pagination, and real-time communication.

The project focuses on understanding **WHY a feature is needed, HOW it works internally, and HOW to implement it using maintainable code.**

## Tech Stack

- Node.js
- Express.js 5
- MongoDB Atlas
- Mongoose
- bcryptjs
- JSON Web Token (JWT)
- Socket.IO
- Cloudinary
- Multer
- dotenv
- cookie-parser
- CORS
- AWS EC2
- AWS Amplify
- Nginx

## Implemented Features

### 1. Authentication and Authorization

- User registration and login
- Password hashing and verification using bcryptjs
- JWT-based authentication
- Protected API routes using authentication middleware
- Authenticated Socket.IO connections

### 2. Chats and Messaging

- Create and retrieve one-to-one conversations
- Send and persist messages in MongoDB
- Track the latest message in a chat
- Restrict chat and message access to authorized participants
- Support text and attachment messages
- Populate sender information when retrieving messages
- Delete chats for the current user

### 3. Real-Time Communication

- JWT-authenticated Socket.IO connections
- Personal user rooms for event delivery
- Real-time `newMessage` events
- Read receipts using `readBy`
- `messagesRead` events for read-receipt updates
- `userOnline` and `userOffline` presence events
- Support for multiple socket connections per user
- Synchronization of online presence across connected clients
- Real-time message deletion synchronization using `messageDeleted`

### 4. File and Media Sharing

- Image and PDF document sharing
- Cloudinary integration for media storage
- File upload handling through Multer
- File type validation
- File size validation (10 MB limit)
- Upload progress feedback on the frontend
- Attachment metadata stored with messages
- Cloudinary asset cleanup when messages are deleted for everyone

### 5. Message Pagination

- Cursor-based message pagination
- Load the latest 30 messages when opening a conversation
- Load older messages when scrolling upward
- Use `createdAt` and `_id` as pagination cursor fields
- Prevent duplicate messages when combining pages
- Preserve scroll position while loading older messages
- Compound MongoDB index for efficient message retrieval

### 6. Message Deletion

- Delete messages for the current user
- Delete messages for everyone (sender-only authorization)
- Soft deletion using `deletedFor` and `isDeletedForEveryone` metadata
- Preserve message records instead of physically removing them
- Display a deleted-message placeholder
- Hide original text and attachment content after global deletion
- Synchronize deletion events between chat participants
- Best-effort Cloudinary cleanup for globally deleted attachments

### 7. Chat User Experience

- Automatically scroll to the latest message when appropriate
- Preserve reading position when older messages are loaded
- Display a new-message indicator when messages arrive while reading older messages
- Show the number of unread-in-view new messages
- Jump to the latest messages using the new-message indicator

## Project Structure

```text
whatsapp/
├── README.md
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── chat.controller.js
│   │   │   └── message.controller.js
│   │   ├── database/
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js
│   │   │   └── upload.middleware.js
│   │   ├── models/
│   │   │   ├── user.model.js
│   │   │   ├── chat.model.js
│   │   │   └── message.model.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── chat.routes.js
│   │   │   └── message.routes.js
│   │   ├── services/
│   │   └── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
└── frontend/
```

*Note: The structure above highlights the main project directories. Additional files and modules may exist in the actual implementation.*

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or another MongoDB instance
- Cloudinary account for attachment uploads

### Installation

```bash
git clone https://github.com/Harshjadhav003/WhatsApp.git
cd whatsapp/backend
npm install
```

### Environment Variables

Create a `.env` file inside the `backend/` directory.

Configure the environment variables required by your application, such as:

- MongoDB connection string
- JWT secret
- Server port
- Cloudinary credentials
- Email or authentication provider credentials, if enabled

Check your application configuration for the exact variable names.

**Never commit `.env` files, credentials, access tokens, or secret values to GitHub.**

### Run the Backend

Development mode:

```bash
npm run dev
```

Normal startup:

```bash
npm start
```

The backend runs on the configured port (default: `5000`).

## Deployment Status

The application has been deployed using AWS cloud infrastructure.

### Backend — AWS EC2

The backend is deployed on an AWS EC2 instance running Amazon Linux.

Infrastructure and deployment work includes:

- EC2 instance provisioning and configuration
- Node.js backend deployment
- Nginx reverse proxy configuration
- PM2 process management
- HTTPS configuration using Certbot
- Environment variable configuration
- MongoDB Atlas connectivity
- Production API health checks

Production backend:

https://whatsappx.ddns.net

### Frontend — AWS Amplify

The React frontend is deployed using AWS Amplify.

Deployment setup includes:

- GitHub repository integration
- Automated builds and deployments
- Vite production build configuration
- Frontend environment variable configuration
- Integration with the deployed backend API
- Production hosting through AWS Amplify

Production frontend:

https://whatsapp-tkx0ec.amplify.app

### Supporting Services

- MongoDB Atlas — database hosting
- Cloudinary — attachment and media storage
- AWS EC2 — backend hosting
- AWS Amplify — frontend hosting

## Testing

Use Thunder Client or Postman to test:

- User registration and login
- Protected API endpoints
- Chat creation and retrieval
- Chat deletion
- Message sending and retrieval
- Cursor-based message pagination
- Image and PDF uploads
- File validation and size limits
- Delete message for me
- Delete message for everyone
- Read receipts

Use two authenticated accounts or browser sessions to test real-time messaging, online presence, read-receipt synchronization, and message deletion synchronization.

## Roadmap

Potential future improvements:

- Typing indicators
- Reliable message delivery and acknowledgment
- Duplicate-message prevention and retry handling
- Redis caching and Socket.IO scaling
- Rate limiting and structured logging
- Automated unit and integration tests
- Docker and Docker Compose improvements
- Production monitoring and error tracking

## Learning Goals

This project is an ongoing practical learning experience focused on backend engineering.

Key learning areas:

- REST API architecture and request lifecycle
- Authentication and authorization
- MongoDB schema design and indexing
- Real-time communication using WebSockets
- File upload architecture and cloud storage
- Cursor-based pagination
- Efficient database queries
- Soft deletion and data consistency
- Error handling and validation
- Cloud infrastructure and deployment
- Scalable backend design

## Author

**Harsh Jadhav**

Learning backend engineering one concept at a time — **WHY before HOW.**