# VaultBank — Full-Stack Digital Banking & AI Financial Assistant

**Live Demo:** [https://vaultbank-six.vercel.app](https://vaultbank-six.vercel.app)  
**Backend API & Swagger Docs:** [https://vaultbank-m4sr.onrender.com/swagger-ui/index.html](https://vaultbank-m4sr.onrender.com/swagger-ui/index.html)

> **Note on Cold Starts:** The backend API is hosted on Render's free tier and automatically spins down after 15 minutes of inactivity. The initial login or registration request after a period of inactivity may take **30–60 seconds** while the container wakes up; subsequent requests respond immediately.

---

## Overview

VaultBank is a full-stack digital banking web application built with **Spring Boot**, **React (Vite)**, **PostgreSQL**, and **Google Gemini AI**. Users can register securely, manage multiple bank accounts, execute atomic deposits, withdrawals, and transfers, inspect real-time transaction ledgers, and generate personalized spending insights using an integrated AI financial assistant.

---

## Key Features

* **Authentication & Security:** Stateless JWT authentication (`Spring Security` + `JJWT`) with BCrypt password hashing and route-level protection.
* **Account Management:** Create and view multiple bank accounts (`SAVINGS`, `CHECKING`, etc.) with live balance tracking.
* **Core Banking Operations:**
  * **Deposits & Withdrawals** with balance validation and post-transaction balance snapshots.
  * **Peer-to-Peer / Inter-Account Transfers** with idempotency protection (`IdempotencyRecord`) and transactional integrity (`@Transactional`).
* **Transaction History Ledger:** Real-time, account-specific transaction history displaying timestamps, transaction types (`DEPOSIT`, `WITHDRAWAL`, `TRANSFER_IN`, `TRANSFER_OUT`), descriptions, credit/debit indicators, and running post-transaction balances.
* **VaultBank AI Assistant (Gemini):**
  * **One-Click Spending Insights:** Analyzes user balances and recent transaction history to summarize cash flow, spending habits, and savings recommendations.
  * **Interactive Financial Q&A:** Ask natural-language questions grounded in your live account context.
* **Interactive API Documentation:** OpenAPI 3 / Swagger UI enabled for testing endpoints directly.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, React Router, Axios, Lucide Icons |
| **Backend** | Java, Spring Boot, Spring Security, Spring Data JPA / Hibernate |
| **Database** | PostgreSQL (Neon Serverless Postgres in production) |
| **AI Integration** | Google Gemini API |
| **Deployment & DevOps** | Docker, Vercel (Frontend), Render (Backend), GitHub |

---

## Architecture & Project Structure

```text
Banking-App/
├── banking-app/                 # Spring Boot REST API
│   ├── src/main/java/com/banking/banking_app/
│   │   ├── config/              # SecurityConfig & CORS configuration
│   │   ├── controller/          # Auth, Account, AI Assistant & Health controllers
│   │   ├── dto/                 # Request/Response records & validation DTOs
│   │   ├── entity/              # User, Account, Transaction & IdempotencyRecord JPA entities
│   │   ├── exception/           # GlobalExceptionHandler & domain exceptions
│   │   ├── repository/          # Spring Data JPA repositories
│   │   ├── security/            # JwtService, JwtAuthenticationFilter & UserDetailsService
│   │   └── service/             # AccountService, AuthService & AiAssistantService
│   └── Dockerfile               # Multi-stage container build for Render
│
└── vaultbank-frontend/          # React + Vite SPA
    └── src/
        ├── components/          # TransactionHistory, AiAssistant, reusable UI
        ├── pages/               # Login, Register, Dashboard, Deposit, Withdraw, Transfer
        └── services/            # Centralized Axios client (api.js) & domain services
```

---

## Local Development Setup

### Prerequisites
* **Java 17+** & **Maven**
* **Node.js 18+** & **npm**
* **PostgreSQL** (local instance or a free [Neon](https://neon.tech) database)
* **Google Gemini API Key**

### 1. Clone the Repository
```bash
git clone https://github.com/amritxars/vaultbank.git
cd vaultbank
```

### 2. Configure & Run the Backend (`banking-app`)
Set the required environment variables (or configure them in your IDE / `application.properties`):

```bash
export DB_URL="jdbc:postgresql://localhost:5432/vaultbank"
export DB_USERNAME="postgres"
export DB_PASSWORD="your_postgres_password"
export JWT_SECRET="your_256_bit_secret_key_at_least_32_characters_long"
export GEMINI_API_KEY="your_gemini_api_key"
export CORS_ALLOWED_ORIGINS="http://localhost:5173"
```

Run the Spring Boot server:
```bash
cd banking-app
./mvnw spring-boot:run
```
The API will start on `http://localhost:8081`.

### 3. Configure & Run the Frontend (`vaultbank-frontend`)
```bash
cd ../vaultbank-frontend
npm install
```

Create a `.env` file inside `vaultbank-frontend/`:
```env
VITE_API_URL=http://localhost:8081
```

Start the Vite dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Core API Endpoints

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register a new user and return JWT | No |
| `POST` | `/api/auth/login` | Authenticate user and return JWT | No |
| `GET` | `/accounts` | Retrieve all accounts owned by the authenticated user | Yes |
| `POST` | `/accounts` | Create a new bank account | Yes |
| `POST` | `/accounts/{id}/deposit` | Deposit funds into an account | Yes |
| `POST` | `/accounts/{id}/withdraw` | Withdraw funds from an account | Yes |
| `POST` | `/accounts/transfer` | Transfer funds between accounts | Yes |
| `GET` | `/accounts/{id}/transactions` | Fetch transaction history for an account | Yes |
| `GET` | `/ai/insights` | Generate AI spending insights from account activity | Yes |
| `POST` | `/ai/ask` | Ask a custom financial question to the AI assistant | Yes |

---

## License

This project was built for educational and portfolio demonstration purposes.
