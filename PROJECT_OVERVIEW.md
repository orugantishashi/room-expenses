Project Title: EquiRoom – Personal and Shared Room Expense Management System
Tagline: Personal & Room Expenses, Simplified.

1. Introduction
Managing daily expenses in a shared flat or hostel room is often confusing when different roommates pay for groceries, rent, electricity, Wi-Fi, and household bills at different times. Tracking everything manually in notebooks or chat messages leads to calculation mistakes and confusion at the end of the month.

EquiRoom is a full-stack cloud web application built to solve this problem. It provides a shared digital ledger for roommates alongside a personal expense and savings tracker in one platform. Every member can log expenses, split shared costs automatically, monitor monthly budgets, receive automated email warnings, and see who owes whom in real time.

2. Objectives
- Replace manual calculations with automated equal expense splitting and settlement tracking.
- Keep shared room expenses and personal expenses clearly separated within the same account.
- Provide real-time synchronization so all roommates see updates immediately across devices.
- Prevent overspending through monthly budget limits and automated email alerts.
- Track personal and room savings with monthly and yearly credit/debit summaries.

3. Key Features
- User Authentication & Room Sharing: Secure login and registration where roommates create a room using a unique 6-character room code or join an existing room with admin approval.
- Shared & Personal Expense Management: Log expenses with amount, description, category, payer, date, and notes. Shared expenses split automatically among room members, while personal expenses stay separate.
- Automated Settlement Calculator: Calculates each member's net balance and shows the minimum direct transfers needed to settle all pending dues.
- Monthly Budget & Email Alert System: Allows setting monthly room and personal budget limits. Automatically sends an email warning at 80% usage and an exceeded alert at 100% usage (with extra amount spent), while preventing duplicate emails in the same month.
- Savings Ledger: Dedicated module to record savings deposits (Credit) and withdrawals (Debit) with reasons, categories, monthly net balance, and full-year summary.
- Analytics & Monthly History: Visual charts (doughnut and bar graphs) for category-wise spending and month-to-month expense comparisons.
- Recurring Bill Reminders: Track monthly due dates (such as Rent, Wi-Fi, and Electricity) and convert paid reminders into expenses in one click.
- Data Export & Password Recovery: Export expense records to CSV/JSON, switch between Light and Dark themes, and reset forgotten passwords via email verification OTP.

4. Technologies Used
- Frontend: React.js, Vite, Tailwind CSS, Lucide Icons, Chart.js, Axios, Socket.IO Client, and Progressive Web App (PWA) support.
- Backend: Node.js, Express.js, Socket.IO (for real-time updates), and Nodemailer (Gmail SMTP for email notifications and password recovery).
- Database: MongoDB Atlas with Mongoose ODM (storing users, rooms, expenses, budgets, savings, categories, and bill reminders).
- Security: JSON Web Tokens (JWT) for authentication, bcryptjs for password hashing, Helmet for HTTP security headers, CORS protection, rate limiting, and NoSQL injection sanitization.

5. How It Works (System Flow)
1. A user registers or logs into EquiRoom and either creates a new room or joins an existing room using a room code.
2. Whenever any roommate adds, edits, or deletes an expense, the backend saves it to MongoDB and broadcasts the update via Socket.IO to all connected room members instantly.
3. The dashboard engine recalculates total monthly spending, category breakdowns, and pairwise settlement balances automatically.
4. At the same time, the budget monitoring service checks total spending against the configured monthly budget and triggers an 80% warning or 100% exceeded email via Nodemailer if the threshold is crossed for the first time that month.

6. Conclusion
EquiRoom brings transparency, accuracy, and convenience to shared living finances. By combining real-time expense splitting, savings tracking, visual analytics, and automated budget email alerts in a mobile-friendly web application, it helps individuals and flatmates manage their money effortlessly.
