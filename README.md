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
- dotenv
- cookie-parser
- CORS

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

### 3. Real-Time Communication

- JWT-authenticated Socket.IO connections
- Personal user rooms for event delivery
- Real-time `newMessage` events
- Read receipts using `readBy`
- `messagesRead` events for read-receipt updates
- `userOnline` and `userOffline` presence events
- Support for multiple socket connections per user
- Synchronization of online presence across connected clients

### 4. File and Media Sharing

- Image and PDF document sharing
- Cloudinary integration for media storage
- File upload handling through Multer
- File type validation
- File size validation (10 MB limit)
- Upload progress feedback on the frontend
- Attachment metadata stored with messages

### 5. Message Pagination

- Cursor-based message pagination
- Load the latest 30 messages when opening a conversation
- Load older messages when scrolling upward
- Use `createdAt` and `_id` as pagination cursor fields
- Prevent duplicate messages when combining pages
- Preserve scroll position while loading older messages
- Compound MongoDB index for efficient message retrieval

### 6. Chat User Experience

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
git clone <your-repository-url>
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

## Testing

Use Thunder Client or Postman to test:

- User registration and login
- Protected API endpoints
- Chat creation and retrieval
- Message sending and retrieval
- Cursor-based message pagination
- Image and PDF uploads
- File validation and size limits
- Read receipts

Use two authenticated accounts or browser sessions to test real-time messaging, online presence, and read-receipt synchronization.

## Roadmap

Potential future improvements:

- Typing indicators
- Reliable message delivery and acknowledgment
- Duplicate-message prevention and retry handling
- Redis caching and Socket.IO scaling
- Rate limiting and structured logging
- Automated unit and integration tests
- Docker and Docker Compose improvements
- AWS deployment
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
- Error handling and validation
- Scalable backend design

## Author

**Harsh Jadhav**

Learning backend engineering one concept at a time — **WHY before HOW.**
