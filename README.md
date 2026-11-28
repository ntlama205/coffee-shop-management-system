
# ☕ Bean & Basalt: Coffee Shop Management System

A full-stack web application for a local coffee shop. Customers can browse the menu, add items to their cart, place orders and track them. Staff can manage the menu, process orders and view sales statistics.

## Technology Stack

- React 19 (Vite)
- Express 5
- Fetch API
- Redis Cloud (key-value NoSQL database)
- GitHub

## Main Features

### Customer Features
- Browse available menu items.
- Search and filter menu items.
- Add products to a shopping cart.
- Update quantities and remove items.
- Place orders.
- Track orders using an order number.

### Staff Features
- Secure staff login.
- View the dashboard and sales statistics.
- Add, edit and delete menu items.
- Manage customer orders.
- Update order statuses:
  Pending → Preparing → Ready → Collected.

## Project Structure

- `backend/` – Express API and Redis database connection.
- `frontend/` – React application.
- `docs/` – Project documentation.
- `screenshots/` – Application screenshots.

## Running the Project Locally

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Configure the required environment variables using the provided `.env.example` files. Never upload real passwords, database credentials or secret keys to GitHub.

## Database

The application uses Redis Cloud to store menu items, customer orders and staff account information.

## Contributors

This project was developed as a group assignment. Each member should contribute their assigned work through their own GitHub account and commits.
