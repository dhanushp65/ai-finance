# Welth AI Finance Platform - Data Flow Diagram (DFD)

## System Overview
Welth is an AI-powered personal finance management platform built with Next.js 15, 
featuring AI chat assistance, receipt scanning, automated financial insights, and budget tracking.

## Level 1 DFD - Complete System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        EXTERNAL ENTITIES                                │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐            │
│  │  USER   │   │  ADMIN  │   │  Clerk  │   │ External │            │
│  │         │   │         │   │  Auth   │   │   APIs   │            │
│  └────┬────┘   └────┬────┘   └────┬────┘   └────┬────┘            │
└───────┼─────────────┼─────────────┼─────────────┼──────────────────┘
        │             │             │             │
        │             │             │             │
        ▼             ▼             ▼             ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    PROCESSES (P1 - P10)                              │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │ P1: User     │  │ P2: Account │  │ P3: Trans-  │                │
│  │ Auth/Login  │  │ Management  │  │   action    │                │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                │
│         │                │                │                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │ P4: Budget  │  │ P5: AI Chat │  │ P6:Receipt │                │
│  │ Tracking   │  │  Assistant │  │  Scanner   │                │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                │
│         │                │                │                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │ P7: Reports │  │ P8: Email   │  │ P9: Rate   │                │
│  │ Generation │  │    Alerts  │  │  Limiting  │                │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                │
│         │                │                │                          │
│  ┌─────────────┐                                                   │
│  │P10: Inngest│                                                   │
│  │  Jobs      │                                                   │
│  └──────┬──────┘                                                   │
└─────────┼─────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    DATA STORES (D1 - D6)                             │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │ D1: Users   │  │ D2:Accounts│  │D3:Transact- │                │
│  │  (Clerk)    │  │             │  │   ions      │                │
│  └─────────────┘  └─────────────┘  └─────────────┘                │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                │
│  │ D4: Budgets │  │ D5: Inngest │  │ D6: Arcjet  │                │
│  │             │  │   Queue    │  │   Logs     │                │
│  └─────────────┘  └─────────────┘  └─────────────┘                │
└───────────────────────────────────────────────────────────────────┘

```

## Level 2 DFD - Core Processes Detail

### P1: User Authentication & Authorization
```
┌──────────────────────┐
│  P1: AUTHENTICATION │
│                      │
│  ┌────────────────┐  │
│  │  Clerk Middle- │──┼──► D1: Users (Clerk)
│  │     ware       │  │
│  └───────┬────────┘  │
│          │          │
│          ▼          │
│  ┌────────────────┐  │
│  │ Session Check  │  │
│  └───────┬────────┘  │
└─────────┼───────────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
┌───────┐  ┌───────┐
│ Allow │  │ Deny  │
│ Access│  │Access│
└───────┘  └───────┘
```

### P2: Account Management
```
┌─────────────────────────┐
│  P2: ACCOUNT MANAGEMENT │
│                         │
│  ┌─────────────────────┐│
│  │ createAccount()     ││
│  └──────────┬──────────┘│
│             │           │
│  ┌──────────┴──────────┐│
│  │ getUserAccounts()   ││
│  └──────────┬──────────┘│
│             │           │
│  ┌──────────┴──────────┐│
│  │ updateAccount()     ││
│  └──────────┬──────────┘│
│             │           │
└��────────────┼───────────┘
              │
              ▼
┌─────────────────────────────────┐
│      D2: Accounts (Prisma)     │
│  ─────────────────────────     │
│  • id (UUID)                   │
│  • name                       │
│  • balance (Decimal)          │
│  • type (CURRENT/SAVINGS)      │
│  • userId                     │
│  • isDefault                  │
└────────────────────────────────┘
```

### P3: Transaction Processing
```
┌──────────────────────────────┐
│ P3: TRANSACTION PROCESSING   │
│                            │
│  ┌──────────────────────┐  │
│  │ createTransaction() │  │
│  │ • Amount            │  │
│  │ • Type (INCOME/     │  │
│  │   EXPENSE)          │  │
│  │ • Category         │  │
│  │ • Date             │  │
│  └──────────┬─────────┘  │
│             │           │
│  ┌──────────┴─────────┐  │
│  │ updateTransaction()│  │
│  └──────────┬─────────┘  │
│             │           │
│  ┌──────────┴─────────┐  │
│  │ getTransactions() │  │
│  └────────────────────┘  │
└─────────────┬────────────┘
            │
            ▼
┌─────────────────────────────────┐
│     D3: Transactions (Prisma)   │
│  ─────────────────────────────   │
│  • id (UUID)                    │
│  • amount (Decimal)             │
│  • type (ENUM)                  │
│  • category                    │
│  • description                 │
│  • date                        │
│  • accountId                   │
│  • userId                      │
│  • isRecurring                 │
│  • recurringInterval          │
└────────────────────────────────┘
```

### P5: AI Chat Assistant (Welth AI)
```
┌──────────────────────────────┐
│   P5: AI CHAT ASSISTANT       │
│                              │
│  ┌────────────────────┐      │
│  │ User Message      │      │
│  └────────┬─────────┘      │
│           │                 │
│  ┌────────┴────────┐      │
│  │  Fetch Context   │      │
│  │  • Accounts     │      │
│  │  • Transactions │      │
│  │  • Budgets      │      │
│  └────────┬─────────┘      │
│           │                 │
│  ┌────────┴────────┐      │
│  │  Gemini API      │──────┼──► External: Google Gemini
│  │  (gemini-1.5-    │      │
│  │   flash)        │      │
│  └────────┬─────────┘      │
│           │                 │
│           ▼                 │
│  ┌────────────────────┐   │
│  │  AI Response        │   │
│  │  (INR Currency)     │   │
│  └────────────────────┘   │
└────────────────────────────┘
```

### P6: Receipt Scanner (AI)
```
┌──────────────────────────────┐
│   P6: RECEIPT SCANNER          │
│                              │
│  ┌────────────────────┐      │
│  │ Upload Receipt    │      │
│  │ (Image File)       │      │
│  └────────┬─────────┘      │
│           │                 │
│  ┌────────┴────────┐      │
│  │  Base64 Encode   │      │
│  └────────┬─────────┘      │
│           │                 │
│  ┌────────┴────────┐      │
│  │  Gemini Vision   │──────┼──► External: Google Gemini
│  │  API             │      │
│  └────────┬─────────┘      │
│           │                 │
│           ▼                 │
│  ┌────────────────────┐   │
│  │  Extracted Data    │   │
│  │  • Amount          │   │
│  │  • Date            │   │
│  │  • Merchant       │   │
│  │  • Category       │   │
│  └────────────────────┘   │
└────────────────────────────┘
```

## Technology Stack

```
┌─────────────────────────────────────────────────────────────────────┐
│                    TECHNOLOGY STACK                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  FRONTEND                    │  BACKEND                             │
│  ─────────                   │  ───────                             │
│  • Next.js 15 (App Router)   │  • Next.js 15 (Server Actions)        │
│  • React 19                 │  • Prisma ORM                        │
│  • Tailwind CSS             │  • PostgreSQL (Supabase)              │
│  • Shadcn UI               │  • Clerk Authentication               │
│  • Radix UI                 │  • Arcjet (Rate Limiting)           │
│  • Recharts               │  • Inngest (Background Jobs)          │
│  • Lucide React            │  • Resend (Email)                     │
│                           │                                       │
│  AI/ML                      │  INTEGRATIONS                       │
│  ─────                      │  ────────────                        │
│  • Gemini 1.5 Flash        │  • Google Gemini AI                  │
│  • Vision API              │  • Clerk (Auth)                       │
│                           │  • Supabase (DB)                      │
│                           │  • Resend (Email)                     │
│                           │  • Inngest (Jobs)                     │
│                           │  • Arcjet (Security)                  │
└─────────────────────────────────────────────────────────────���─���─────┘
```

## User Flows

### Flow 1: User Login & Dashboard
```
User → Clerk Auth → /sign-in → Verify → Dashboard
                                         ↓
                              Display: Accounts, Budget, Transactions
```

### Flow 2: Add Transaction
```
User → Transaction Form → Receipt Scan (Optional)
            ↓
    AI Extract Data (Gemini)
            ↓
  Create Transaction → Update Account Balance
            ↓
Redirect to Account Detail
```

### Flow 3: Chat with Welth AI
```
User → Chatbot Widget → Send Message
         ↓
  Fetch User Financial Data
         ↓
  Send to Gemini API with Context
         ↓
  Display AI Response (INR)
```

### Flow 4: Monthly Report (Automated)
```
Inngest Trigger (Monthly)
    ↓
Fetch Financial Data
    ↓
Generate AI Insights (Gemini)
    ↓
Render Email Template
    ↓
Send via Resend
    ↓
User Receives Report
```

## Database Schema (Prisma)

```
┌─────────────────────────────────────────────────────────────────┐
│                    DATABASE SCHEMA                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  User ────────── Account ────────── Transaction                  │
│  ─────         ────────           ────────────                  │
│  id            id                  id                            │
│  clerkUserId   userId ──────────►  id                            │
│  email         name               userId ─────────►              │
│  name         balance             accountId ◄───────             │
│  createdAt    type                amount                         │
│  updatedAt   isDefault            type (INCOME/EXPENSE)          │
│              createdAt            category                       │
│              updatedAt            description                   │
│                                   date                          │
│                                   isRecurring                   │
│                                   recurringInterval            │
│                                                                 │
│  Budget                                                       │
│  ──────                                                       │
│  id                                                           │
│  userId ──────────►                                          │
│  amount                                                      │
│  lastAlertSent                                                │
│  createdAt                                                    │
│  updatedAt                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## API Routes

```
┌─────────────────────────────────────────────────────────────────┐
│                    API ROUTES                                   │
├────────────────────────────────────────────────���─���──────────────┤
│                                                                 │
│  PUBLIC ROUTES:                                                 │
│  ─────────────                                                 │
│  GET  /                    - Landing page                      │
│  GET  /sign-in              - Clerk sign-in                      │
│  GET  /sign-up              - Clerk sign-up                      │
│                                                                 │
│  PROTECTED ROUTES (require auth):                                │
│  ──────────────────────────                                    │
│  GET   /dashboard           - Main dashboard                    │
│  GET   /account/[id]        - Account detail + chart           │
│  GET   /transaction/create  - Create transaction form        │
│                                                                 │
│  API ENDPOINTS:                                                 │
│  ────────────                                                  │
│  POST  /api/seed           - Database seeding                  │
│  POST  /api/inngest       - Inngest webhook                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Security & Rate Limiting

```
┌─────────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. AUTHENTICATION                                             │
│     • Clerk for user identity                                  │
│     • Middleware protection on routes                          │
│                                                                 │
│  2. RATE LIMITING (Arcjet)                                     │
│     • Token bucket algorithm                                   │
│     • Per-user tracking via Clerk ID                           │
│     • Protects API abuse                                      │
│                                                                 │
│  3. DATABASE                                                 │
│     • Prisma with parameterized queries                        │
│     • Connection pooling via Supabase                         │
│                                                                 │
│  4. INPUT VALIDATION                                          │
│     • Zod schemas on forms                                   │
│     • Server-side validation in actions                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Summary

- **Total External Entities**: 4
- **Total Processes**: 10
- **Total Data Stores**: 6
- **Technology Integrations**: 6
- **Database Models**: 4 (User, Account, Transaction, Budget)
- **AI Features**: 2 (Chat Assistant, Receipt Scanner)
- **Automated Jobs**: Monthly financial reports via Inngest