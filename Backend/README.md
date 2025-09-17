# Akeray Property Management System - Backend

## Overview

This is the backend API for the Akeray Property Management System (APMS), built with NestJS, TypeORM, and PostgreSQL. It provides RESTful endpoints for managing properties, users, leases, payments, and more.

## Key Features

- User management with role-based access (Admin, Owner, Tenant)
- Property and unit management (CRUD operations)
- Lease agreements and payment processing
- Maintenance request handling
- JWT authentication and authorization
- File upload support
- API documentation with Swagger
- Dockerized for easy deployment

## 🏗️ Backend Architecture

The backend follows a modular architecture pattern with clear separation of concerns:

- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic
- **Entities**: Define database models using TypeORM
- **Modules**: Organize related functionality
- **Middleware**: Handle cross-cutting concerns like authentication

## 📁 Backend Folder Structure

```
Backend/
├── src/                          # Source code directory
│   ├── app.controller.ts         # Root controller
│   ├── app.module.ts            # Root module
│   ├── app.service.ts           # Root service
│   ├── main.ts                  # Application entry point
│   │
│   ├── @types/                  # TypeScript type definitions
│   │   └── express/             # Express.js type extensions
│   │
│   ├── admin/                   # Admin dashboard functionality
│   │   ├── admin.controller.ts  # Admin endpoints
│   │   ├── admin.module.ts      # Admin module
│   │   ├── admin.services.ts    # Admin business logic
│   │   ├── admin-dashboard/     # Admin dashboard data
│   │   └── entities/            # Admin-related entities
│   │
│   ├── amenity/                 # Property amenities management
│   │   └── amenity.entity.ts    # Amenity database model
│   │
│   ├── auth/                    # Authentication & authorization
│   │   ├── auth.controller.ts   # Auth endpoints (login, register)
│   │   ├── auth.service.ts      # Authentication logic
│   │   ├── auth.module.ts       # Auth module configuration
│   │   ├── strategies/          # JWT, Local strategies
│   │   ├── guards/              # Route protection guards
│   │   ├── dto/                 # Data transfer objects
│   │   ├── email/               # Email service integration
│   │   ├── otp/                 # One-time password functionality
│   │   └── interfaces/          # Auth-related interfaces
│   │
│   ├── config/                  # Configuration management
│   │   ├── config.module.ts     # Configuration module
│   │   ├── database.config.ts   # Database connection settings
│   │   ├── jwt.config.ts        # JWT token configuration
│   │   ├── sms.config.ts        # SMS service configuration
│   │   └── swaggers.ts          # API documentation setup
│   │
│   ├── dashboard/               # Dashboard analytics
│   │   ├── dashboard.controller.ts # Dashboard endpoints
│   │   ├── dashboard.service.ts    # Dashboard data aggregation
│   │   └── dashboard.module.ts     # Dashboard module
│   │
│   ├── database/                # Database configuration
│   │   ├── database.module.ts   # Database module
│   │   ├── database.providers.ts # Database connection providers
│   │   ├── migrations/          # Database migrations
│   │   └── seed.ts             # Database seeding scripts
│   │
│   ├── landlord/               # Landlord management
│   │   ├── landlord.entity.ts   # Landlord database model
│   │   ├── landlord.module.ts   # Landlord module
│   │   ├── landlord.service.ts  # Landlord business logic
│   │   └── LandlordController.ts # Landlord endpoints
│   │
│   ├── leases/                 # Lease management
│   │   ├── lease.controller.ts  # Lease endpoints
│   │   ├── lease.entity.ts      # Lease database model
│   │   ├── lease.service.ts     # Lease business logic
│   │   └── lease.module.ts      # Lease module
│   │
│   ├── notifications/          # Notification system
│   │   ├── notifications.module.ts    # Notification module
│   │   ├── notifications.service.ts   # Notification service
│   │   └── events/           # Event handlers
│   │
│   ├── owner/                # Property owner management
│   │   ├── owner.controller.ts  # Owner endpoints
│   │   ├── owner.service.ts     # Owner business logic
│   │   ├── owner.module.ts      # Owner module
│   │   ├── entities/            # Owner-related entities
│   │   ├── owner-dashboard/     # Owner dashboard data
│   │   └── payments/            # Owner payment management
│   │
│   ├── payments/             # Payment processing
│   │   ├── payment.entity.ts    # Payment database model
│   │   ├── payments.controller.ts # Payment endpoints
│   │   ├── payments.service.ts    # Payment processing logic
│   │   └── payments.module.ts     # Payment module
│   │
│   ├── properties/           # Property management
│   │   ├── properties.controller.ts  # Property endpoints
│   │   ├── properties.service.ts     # Property business logic
│   │   ├── properties.module.ts      # Property module
│   │   ├── dto/              # Property data transfer objects
│   │   └── entities/         # Property database models
│   │
│   ├── reports/              # Report generation
│   │   ├── reports.controller.ts  # Report endpoints
│   │   └── reports.service.ts     # Report generation logic
│   │
│   ├── tenant/               # Tenant management
│   │   ├── tenant.controller.ts   # Tenant endpoints
│   │   ├── tenant.service.ts      # Tenant business logic
│   │   ├── tenant.module.ts       # Tenant module
│   │   ├── entities/              # Tenant database models
│   │   ├── tenant-dashboard/      # Tenant dashboard data
│   │   └── maintenance/           # Tenant maintenance requests
│   │
│   ├── units/                # Unit management
│   │   ├── units.controller.ts    # Unit endpoints
│   │   ├── units.service.ts       # Unit business logic
│   │   ├── units.module.ts        # Unit module
│   │   ├── dto/                   # Unit data transfer objects
│   │   └── entities/              # Unit database models
│   │
│   └── utils/                # Utility functions
│       ├── date.util.ts         # Date manipulation utilities
│       ├── env.ts               # Environment variable helpers
│       └── token.util.ts        # JWT token utilities
│
├── uploads/                  # File upload storage
│   ├── properties/           # Property images & documents
│   ├── units/                # Unit-specific documents
│   └── ownership-proofs/     # Property ownership verification
│
├── test/                     # Test files
├── .env                      # Environment variables
├── .env.example             # Environment variables template
├── docker-compose.yml       # Docker services configuration
├── Dockerfile              # Docker container configuration
├── nest-cli.json           # NestJS CLI configuration
├── package.json            # Dependencies & scripts
└── tsconfig.json           # TypeScript configuration
```

## Technology Stack

- NestJS (Node.js framework)
- PostgreSQL (Database)
- TypeORM (ORM)
- JWT for authentication
- Docker & Docker Compose

## Prerequisites

- Node.js (v16 or higher)
- npm
- PostgreSQL database
- Docker (optional)

## Installation & Setup

1. Clone the repository and navigate to the backend folder:

```bash
git clone <repository-url>
cd Backend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root of the Backend folder with the following variables:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/akeray_db
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=3600s
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d
TYPEORM_SYNC=true
DATABASE_SSL=false
RESET_PASSWORD_SECRET=your-reset-password-secret
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-email-app-password
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin-password
```

4. Ensure PostgreSQL is running and the database exists.

5. Run the application:

- Development mode with hot reload:

```bash
npm run start:dev
```

- Production mode:

```bash
npm run build
npm run start:prod
```

## Docker Usage

To run the backend with Docker Compose (includes database and frontend):

```bash
docker-compose up -d
```

Or build and run the backend container manually:

```bash
docker build -t akeray-backend .
docker run -p 5000:5000 --env-file .env akeray-backend
```

## Testing

Run unit and integration tests with:

```bash
npm run test
```

For coverage report:

```bash
npm run test:cov
```

## API Documentation

Swagger UI is available at `/api-docs` when the server is running.

## Support

For support, contact support@akeray.et.

---

**Built with ❤️ for Ethiopia's property management needs**
