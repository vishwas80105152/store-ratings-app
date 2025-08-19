# Store Ratings Application

A full-stack web application that allows users to submit ratings for stores registered on the platform. Built with Express.js, PostgreSQL, and React.js.

## Features

### User Roles & Functionalities

#### System Administrator
- **Dashboard**: View total users, stores, and ratings
- **User Management**: Add, edit, and delete users with different roles
- **Store Management**: Add, edit, and delete stores
- **Advanced Filtering**: Search and filter users/stores by name, email, address, and role
- **Role-based Access Control**: Full system access

#### Normal User
- **Registration & Login**: Secure authentication system
- **Store Browsing**: View all registered stores with ratings
- **Store Search**: Search stores by name and address
- **Rating System**: Submit and modify ratings (1-5 stars)
- **Profile Management**: Update personal information and password

#### Store Owner
- **Dashboard**: View store performance metrics
- **Rating Analytics**: See average rating and user feedback
- **User Insights**: View list of users who rated their store

### Technical Features

- **Secure Authentication**: JWT-based authentication with bcrypt password hashing
- **Form Validation**: Comprehensive client and server-side validation
- **Responsive Design**: Modern UI built with Tailwind CSS
- **Real-time Updates**: Dynamic data fetching and state management
- **Sorting & Pagination**: Advanced data management with sorting and pagination
- **Error Handling**: Comprehensive error handling and user feedback
- **Security**: Rate limiting, CORS, and security headers

## Tech Stack

### Backend
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT + bcrypt
- **Validation**: express-validator
- **Security**: helmet, cors, rate-limiting

### Frontend
- **Framework**: React.js 18
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Forms**: React Hook Form
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Icons**: Lucide React

## Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd store-ratings-app
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Return to root
cd ..
```

### 3. Database Setup

#### Create PostgreSQL Database
```sql
CREATE DATABASE store_ratings_db;
```

#### Configure Environment Variables
```bash
cd backend
cp env.example .env
```

Edit `.env` file with your database credentials:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=store_ratings_db
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password

# JWT Configuration
JWT_SECRET=your_secure_jwt_secret_key_here
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Run Database Migrations
```bash
cd backend
npm run db:migrate
```

#### Seed Initial Data
```bash
npm run db:seed
```

### 4. Start the Application

#### Development Mode (Both Backend & Frontend)
```bash
# From root directory
npm run dev
```

#### Individual Services
```bash
# Backend only
npm run server

# Frontend only
npm run client
```

#### Production Mode
```bash
# Build frontend
npm run build

# Start production server
npm start
```

## Default Login Credentials

After running the seed script, you can use these demo accounts:

### System Administrator
- **Email**: admin@store-ratings.com
- **Password**: Admin@123

### Store Owner
- **Email**: storeowner@example.com
- **Password**: Owner@123

### Normal User
- **Email**: user@example.com
- **Password**: User@123

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Users
- `PUT /api/users/profile` - Update user profile
- `PUT /api/users/password` - Update password

### Stores
- `GET /api/stores` - Get all stores with search/filtering
- `GET /api/stores/:id` - Get store details
- `POST /api/stores` - Create store (Admin only)
- `PUT /api/stores/:id` - Update store (Admin only)
- `DELETE /api/stores/:id` - Delete store (Admin only)

### Ratings
- `POST /api/ratings/:storeId` - Submit/update rating
- `GET /api/ratings/:storeId` - Get store ratings
- `GET /api/ratings/:storeId/my-rating` - Get user's rating for store
- `DELETE /api/ratings/:storeId` - Delete user's rating
- `GET /api/ratings/:storeId/stats` - Get store rating statistics

### Admin
- `GET /api/admin/dashboard` - Admin dashboard statistics
- `GET /api/admin/users` - Get all users with filtering
- `POST /api/admin/users` - Create new user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/stores` - Get all stores with filtering

## Form Validation Rules

### User Registration/Update
- **Name**: 20-60 characters
- **Email**: Valid email format
- **Address**: Maximum 400 characters
- **Password**: 8-16 characters, must include uppercase letter and special character

### Store Creation/Update
- **Name**: Maximum 100 characters
- **Email**: Valid email format, unique
- **Address**: Maximum 400 characters

### Rating Submission
- **Rating**: Integer between 1-5

## Database Schema

### Users Table
- `id` (SERIAL PRIMARY KEY)
- `name` (VARCHAR(60))
- `email` (VARCHAR(255) UNIQUE)
- `password_hash` (VARCHAR(255))
- `address` (VARCHAR(400))
- `role` (ENUM: 'system_admin', 'normal_user', 'store_owner')
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### Stores Table
- `id` (SERIAL PRIMARY KEY)
- `name` (VARCHAR(100))
- `email` (VARCHAR(255) UNIQUE)
- `address` (VARCHAR(400))
- `owner_id` (INTEGER REFERENCES users(id))
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### Ratings Table
- `id` (SERIAL PRIMARY KEY)
- `user_id` (INTEGER REFERENCES users(id))
- `store_id` (INTEGER REFERENCES stores(id))
- `rating` (INTEGER CHECK 1-5)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)
- **Unique Constraint**: (user_id, store_id)

## Project Structure

```
store-ratings-app/
├── backend/                 # Express.js backend
│   ├── config/             # Database configuration
│   ├── middleware/         # Authentication & validation middleware
│   ├── routes/             # API route handlers
│   ├── scripts/            # Database migration & seeding
│   ├── package.json
│   └── server.js
├── frontend/               # React.js frontend
│   ├── public/             # Static assets
│   ├── src/                # Source code
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   ├── App.js
│   │   └── index.js
│   ├── package.json
│   └── tailwind.config.js
├── package.json            # Root package.json
└── README.md
```

## Development

### Adding New Features
1. Create backend API endpoints in appropriate route files
2. Add frontend components in the components directory
3. Update navigation and routing as needed
4. Test thoroughly with different user roles

### Database Changes
1. Update migration script in `backend/scripts/migrate.js`
2. Run `npm run db:migrate` to apply changes
3. Update seed script if needed

### Styling
- Use Tailwind CSS utility classes
- Custom components defined in `frontend/src/index.css`
- Responsive design with mobile-first approach

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Input Validation**: Server-side validation with express-validator
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Configured CORS for security
- **Security Headers**: Helmet.js for security headers
- **SQL Injection Protection**: Parameterized queries with pg

## Testing

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
npm test
```

## Deployment

### Environment Variables
- Set `NODE_ENV=production`
- Configure production database credentials
- Set secure `JWT_SECRET`
- Configure CORS origins for production domain

### Build Process
```bash
# Build frontend
cd frontend && npm run build

# Start production server
cd ../backend && npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please open an issue in the repository or contact the development team. 