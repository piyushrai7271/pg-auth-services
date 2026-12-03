# Auth Service

A basic authentication service built with **Node.js**, **Express**, and **PostgreSQL**.

## Tech Stack
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Auth:** JWT, bcrypt

## Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/piyushrai7271/pg-auth-services
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment variables**
   Create a `.env` file in the root directory:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://user:password@localhost:5432/dbname
   JWT_SECRET=your_secret_key
   ```

4. **Run the server**
   ```bash
   npm run dev
   npm run start
   ```

## API Endpoints

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user and return token
- `GET /api/auth/profile` - Get user profile (Protected)
- `POST /api/auth/logout` - logout user
- `POST /api/auth/refresh-token` - refresh token
- `GET  /api/auth/me` - get current user
- `PATCH /api/auth/change-password` - change password

## Status
🚧 Work in progress — more details coming soon.
