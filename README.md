# Identity Hub

**[English](README.md) · [Tiếng Việt](README.vi.md)**

> A SaaS identity and access foundation built with Next.js, Better Auth, Prisma, PostgreSQL, and Stripe.

Identity Hub is a portfolio project focused on building the authentication, authorization, multi tenancy, security, and subscription infrastructure commonly required by a SaaS application.

The project goes beyond basic authentication by combining multiple authentication methods, organization level access control, server side authorization, security sensitive workflows, and subscription billing within a modular application architecture.

[![Next.js](https://img.shields.io/badge/Next.js-16.3.5-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.4-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Better Auth](https://img.shields.io/badge/Better%20Auth-1.5.2-black?style=flat-square)](https://www.better-auth.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7.3.0-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Stripe](https://img.shields.io/badge/Stripe-20-635BFF?style=flat-square&logo=stripe)](https://stripe.com/)
[![pnpm](https://img.shields.io/badge/pnpm-11.17.0-F69220?style=flat-square&logo=pnpm)](https://pnpm.io/)

**[Live Demo](#demo)** · **[Architecture](#architecture)** · **[Getting Started](#getting-started)**

---

## Demo Accounts

Try the live demo using either sandbox account:

| Account        | Email                            | Password   | Purpose                                                    |
| -------------- | -------------------------------- | ---------- | ---------------------------------------------------------- |
| **Admin**      | `sandbox-admin@tridecent.me`     | `Test123@` | User management, roles, impersonation, and admin features  |
| **Moderator**  | `sandbox-moderator@tridecent.me` | `Test123@` | Account security, organizations, and subscriptions         |

> These accounts are for demonstration and testing only; do not use them in production.

---

## Overview

Identity Hub focuses on the infrastructure behind a SaaS application rather than a specific business domain.

The project covers four closely related areas:

```text
Authentication
      +
Authorization
      +
Multi-Tenancy
      +
Billing
```

These concerns are implemented as separate application boundaries while still working together as a single system.

### Core Capabilities

- Multiple authentication methods including OAuth, TOTP, and passkeys
- User account security and recovery workflows
- Multi-tenant organizations and invitations
- Role and policy based authorization with CASL
- Server side protection for authenticated operations
- Stripe subscription lifecycle management
- Transactional email workflows
- Arcjet request protection and rate limiting
- Feature-scoped services and repositories
- S3-compatible image storage, feedback submission, and user data exports

---

## Features

### Authentication

- Email/password authentication
- GitHub OAuth
- Discord OAuth
- Additional social sign-in providers
- Account linking
- Email verification
- Password reset
- Email address change flow
- Session management
- Session revocation
- Account deletion
- Welcome and transactional emails

### Authentication Security

- TOTP-based two-factor authentication
- Backup codes
- WebAuthn passkeys
- Sensitive-action re-authentication through sudo mode
- Time-limited sudo sessions with automatic expiration after inactivity
- Server side authorization checks
- Arcjet rate limiting and bot protection

### Organizations & Multi-Tenancy

- Create and manage organizations
- Active organization switching
- Organization members
- Organization roles
- Member role management
- Member removal
- Organization invitations
- Invitation cancellation
- Invitation approval and rejection
- Organization-level access control
- Organization-specific subscription authorization

### Administration

- User management
- Role management
- User banning
- Session revocation
- User impersonation
- Controlled impersonation duration
- Permission-based administrative actions
- Permission-protected user exports in JSON, JSON Lines (`.txt`), or CSV format, streamed into a ZIP download

The export endpoint is `GET /api/export/users?type=json` (also accepts `txt` or `csv`). It returns `users-export.zip` containing `users-export.<type>`; records are fetched and serialized incrementally rather than assembled into one in-memory file.

### Profiles, Feedback & Storage

- Profile editing and avatar uploads
- Feedback submission for bugs, UI/UX, general feedback, and feature requests
- Optional image attachments for feedback
- S3-compatible object storage (Cloudflare R2 in the current configuration) using signed upload and download URLs

### Subscriptions & Billing

- Stripe Billing integration
- Standard, Pro, and Enterprise plans
- Monthly and yearly billing
- Free-trial support
- Subscription upgrades
- Subscription cancellation
- Stripe Customer Portal
- Subscription lifecycle handling
- Subscription-related transactional emails

---

## Architecture

The application uses a **feature-driven architecture**. UI, actions, services, and repositories are grouped by domain; shared infrastructure provides service composition, execution boundaries, and external integrations.

```text
src/
├── app/              # Next.js routes, layouts, and API handlers
├── features/         # Domain UI, actions, services, and repositories
├── infrastructure/   # Service composition and execution boundaries
├── lib/              # Auth, security, provider clients, and configuration
├── shared/           # Reusable UI, schemas, hooks, and utilities
├── hooks/            # Shared React hooks
└── generated/        # Generated Prisma client
```

### Request Flow

The main application flow keeps authorization and integration details behind explicit boundaries:

```text
┌────────────────────────────┐
│ Next.js Route / Server     │
│ Action                     │
└─────────────┬──────────────┘
              ↓
┌────────────────────────────┐
│ Feature                    │
│ UI / Feature Action        │
└─────────────┬──────────────┘
              ↓
┌────────────────────────────┐
│ Feature Service            │
│ Policy / Executor          │
└─────────────┬──────────────┘
              ↓
┌────────────────────────────┐
│ Feature Repository /       │
│ External Integration       │
└─────────────┬──────────────┘
              ↓
   PostgreSQL / Stripe / Resend / R2
```

### Architectural Decisions

#### Feature-driven organization

Business features are grouped under `src/features` instead of organizing the entire application around technical file types.

For example:

```text
features/
├── auth/
├── organizations/
├── invitations/
├── subscription/
├── admin/
└── settings/
```

This keeps feature-specific UI and actions close together and makes large application areas easier to navigate.

#### Feature-scoped services and repositories

Application workflows and persistence adapters live alongside their owning features:

```text
features/
├── auth/server/
├── user/server/      and user/repo/
├── organizations/server/ and organizations/repo/
├── subscription/server/ and subscription/repo/
└── feedback/server/  and feedback/repo/
```

This keeps business rules out of route handlers and UI components while keeping domain logic and persistence contracts close to each feature. `src/infrastructure` composes services and provides execution boundaries; feature repositories are stored with their respective features.

#### Explicit authorization boundary

The application does not treat authentication as authorization.

Authentication establishes identity, while CASL policies determine what the authenticated user is allowed to do.

Authorization policies are defined separately for domains such as:

```text
User
Organization
Role
Invitation
Subscription
```

This makes permission rules explicit and reusable across server side operations.

---

## Authentication & Authorization

Better Auth provides the authentication foundation, while authorization is handled separately through CASL.

### Authentication

The authentication system supports:

- Password authentication
- OAuth providers
- Passkeys
- Two-factor authentication
- Sessions
- Organizations
- Administrative capabilities

### Authorization

CASL is used to define application permissions based on contextual information such as:

- User role
- Organization membership
- Organization role
- Resource ownership
- Subscription state

The application distinguishes between:

```text
Authentication
"Who is this user?"

Authorization
"What can this user do?"
```

Authorization checks are performed on the server so that client-side UI state is not treated as a security boundary.

---

## Security-Sensitive Operations

Some operations require stronger verification than an existing authenticated session.

Identity Hub implements a reusable sudo-mode flow for sensitive actions such as:

```text
Change Password
Delete Account
Modify Security Settings
Manage Two-Factor Authentication
Manage Passkeys
Administrative Operations
```

Sudo authorization is time-limited. After successful re-authentication, the elevated authorization remains valid only for a limited period of user activity. If the user remains inactive beyond the configured timeout, the sudo state expires and the user must re-authenticate before performing another sensitive operation.

The security model combines multiple layers:

```text
Better Auth
    +
TOTP / Passkeys
    +
Sudo Re-authentication
    +
CASL Authorization
    +
Arcjet Request Protection
```

Each layer addresses a different part of the security model rather than relying on a single mechanism.

---

## Multi-Tenancy

Organizations are modeled as first-class tenants.

The organization subsystem provides:

- Organization creation and management
- Active organization context
- Member management
- Role management
- Invitation workflows
- Invitation approval/rejection
- Organization metadata
- Organization-level authorization
- Organization-level subscription access

The authorization model can therefore take tenant context into account instead of treating authorization as purely global user roles.

---

## Subscription Architecture

Stripe is used as the external billing provider while application-specific subscription rules remain within the application.

Supported subscription tiers include:

```text
Standard
Pro
Enterprise
```

Billing supports:

```text
Monthly
Yearly
Free Trial
Upgrade
Cancellation
Customer Portal
```

Subscription operations are represented as a dedicated feature and service boundary rather than being embedded into unrelated user or organization logic.

Subscription lifecycle events are also connected to transactional email templates.

---

## Tech Stack

| Category | Technologies |
| --- | --- |
| **Framework** | Next.js 16.3.5, React 19.2.4, TypeScript |
| **Styling** | Tailwind CSS 4 |
| **UI** | Base UI, Radix UI, Framer Motion |
| **Forms & Validation** | React Hook Form, Zod |
| **Authentication** | Better Auth 1.5.2, Passkeys, TOTP |
| **Authorization** | CASL |
| **Security** | Arcjet, JOSE |
| **Database** | PostgreSQL |
| **ORM** | Prisma 7.3.0 with PostgreSQL driver adapter |
| **Payments** | Stripe 20 |
| **Email** | Resend, React Email |
| **Object Storage** | S3-compatible storage (Cloudflare R2) |
| **Tables** | TanStack Table |
| **State Management** | Redux Toolkit, Zustand |
| **UI Utilities** | React Icons, Lucide React, Sonner |
| **Package Manager** | pnpm 11 |

---

## Project Structure

The most important application boundaries are:

```text
src/
├── app/
│   └── Next.js application layer
│
├── features/
│   ├── auth/
│   ├── authorization/
│   ├── admin/
│   ├── user/ (profile, API, and export)
│   ├── feedback/
│   ├── storage/
│   ├── organizations/
│   ├── invitations/
│   ├── subscription/
│   └── email/
│
├── infrastructure/
│   ├── composition/
│   └── executors/
│
├── lib/
│   ├── auth/
│   ├── arcjet/
│   ├── stripe/
│   ├── s3/
│   └── env/
│
├── shared/
│   ├── components/
│   ├── schema/
│   ├── context/
│   └── utils/
│
├── hooks/
└── generated/prisma/
```

---

## Demo

### Live Demo

> <https://saas.tridecent.me/>

---

## Getting Started

### Prerequisites

- Node.js
- pnpm 11+
- PostgreSQL
- Stripe account
- Resend account
- Arcjet account
- OAuth applications for the providers you want to enable
- Cloudflare R2 (or another S3-compatible object storage service)

### Installation

```bash
git clone https://github.com/TriDecent/next-saas-starter.git
cd next-saas-starter
pnpm install
```

### Environment Variables

Create a `.env` file in the project root.

<details>
<summary>View environment variables</summary>

```env
DATABASE_URL=

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BASE_URL=http://localhost:3000

ARCJET_KEY=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
X_CLIENT_ID=
X_CLIENT_SECRET=

RESEND_API_KEY=
RESEND_FROM_EMAIL=

SUDO_CLIENT_ACTION_PUBLIC_KEY=
SUDO_CLIENT_ACTION_PRIVATE_KEY=
ISSUER=

STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

STRIPE_STANDARD_SUBSCRIPTION_MONTHLY_PRICE_ID=
STRIPE_STANDARD_SUBSCRIPTION_YEARLY_PRICE_ID=

STRIPE_PRO_SUBSCRIPTION_MONTHLY_PRICE_ID=
STRIPE_PRO_SUBSCRIPTION_YEARLY_PRICE_ID=

STRIPE_ENTERPRISE_SUBSCRIPTION_MONTHLY_PRICE_ID=
STRIPE_ENTERPRISE_SUBSCRIPTION_YEARLY_PRICE_ID=

PASSKEY_RP_ID=
PASSKEY_RP_NAME=
PASSKEY_ORIGIN=

R2_TOKEN_VALUE=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_ENDPOINT=
R2_BUCKET_NAME=
R2_UPLOAD_URL_EXPIRES_IN_SECONDS=
R2_DOWNLOAD_URL_EXPIRES_IN_SECONDS=
```

</details>

### Database Setup

Generate the Prisma client:

```bash
pnpm generate
```

Apply migrations:

```bash
pnpm migrate
```

### Run the Application

```bash
pnpm dev
```

Open `http://localhost:3000`.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Generate Prisma Client and build the application |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm generate` | Generate Prisma Client |
| `pnpm migrate` | Run Prisma database migrations |

---

## What This Project Demonstrates

Identity Hub was built to explore the engineering problems surrounding identity in a SaaS application.

The project demonstrates:

- Feature-oriented application organization
- Feature-scoped services and repository-based persistence
- Authentication with multiple identity mechanisms
- Server side authorization with CASL
- Multi-tenant organization modeling
- Invitation and membership workflows
- Security-sensitive re-authentication
- Stripe subscription lifecycle integration
- Transactional email workflows
- S3-compatible image storage and feedback workflows
- Permission-protected, streaming user exports (JSON, JSON Lines, and CSV inside a ZIP archive)
- Request protection and rate limiting
- Separation of framework, domain, persistence, and integration concerns

The primary goal is not simply to implement authentication screens, but to design an application foundation where identity, permissions, tenancy, and billing can evolve without becoming tightly coupled.

---

## License

Distributed under the MIT License.
