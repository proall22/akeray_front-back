# Akeray Property Management System - Frontend

This is the frontend web application for the Akeray Property Management System (APMS), built with Next.js, React, and Tailwind CSS. It provides a modern, responsive interface for property owners, tenants, and administrators.

## Key Features

- Responsive design for all devices
- User authentication and role-based dashboards
- Property search and listing management
- Lease and payment tracking
- Maintenance request submission
- File upload and image management
- Dark/light theme support
- Real-time notifications

### Dashboard Interfaces

**Admin Dashboard**: Full system overview
**Owner Dashboard**: Property and financial management
**Landlord Dashboard**: Property and tenant management
**Tenant Dashboard**: Personal dashboard and maintenance requests

Property Management UI

- Property listing and search
- Unit management interface
- Property image gallery
- Document upload interface
- Property status tracking

### Financial Management

- Payment tracking interface
- Invoice generation and viewing
- Payment history
- Financial reports visualization

## Technology Stack

- Next.js 14 (React framework)
- TypeScript
- Tailwind CSS (Styling)
- Radix UI (Component library)
- React Hook Form (Form handling)
- Axios (HTTP client)
- Docker (Containerization)

## Project Structure

```
Frontend/
├── app/                   # Next.js App Router pages
├── components/            # Reusable React components
├── lib/                   # Utility functions and API clients
├── hooks/                 # Custom React hooks
├── public/                # Static assets
├── styles/                # Global styles
├── next.config.mjs        # Next.js configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── package.json           # NPM dependencies and scripts
└── README.md              # This file
```

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn

## Installation & Setup

1. Clone the repository and navigate to the frontend folder:

```bash
git clone <repository-url>
cd Frontend
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env.local` file in the root of the Frontend folder:

```env
NEXT_PUBLIC_API_URL=${process.env.NEXT_PUBLIC_API_URL}/api
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

4. Start the development server:

```bash
npm run dev
```

5. Open your browser and navigate to [http://localhost:3000](http://localhost:3000)

## Build for Production

```bash
npm run build
npm start
```

## Docker Usage

To run the frontend with Docker Compose (includes backend and database):

```bash
docker-compose up -d
```

Or build and run the frontend container manually:

```bash
docker build -t akeray-frontend .
docker run -p 3000:3000 akeray-frontend
```

## Testing

Run tests with:

```bash
npm run test
```

## Support

For support, contact support@akeray.et.

---

**Built with ❤️ for Ethiopia's property management needs**
