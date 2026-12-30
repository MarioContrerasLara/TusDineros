TusDineros – Project Overview and Initial Planning
1. Project Overview

I want to create TusDineros, a personal finance and investment tracking application.

The goal is to build a platform where users can track their investments, monitor their personal finances, understand their financial situation, and compare the performance of their investments against relevant market benchmarks.

This is the GitHub repository where all the application's source code and related files will be stored.

2. Infrastructure and Hosting

One of my main priorities is to keep the project as independent and cost-free as possible, avoiding vendor lock-in and unnecessary recurring expenses.

I've purchased the domain mariocl.com through IONOS and configured it to be managed through Cloudflare.

I want to host the entire application using Cloudflare's free-tier services wherever possible, including:

Cloudflare Pages: Frontend hosting.
Cloudflare Workers: Backend logic and API endpoints.
Cloudflare D1: Database.
Cloudflare's authentication capabilities: User authentication and access control.
Other Cloudflare services where they provide a useful benefit without introducing unnecessary costs.

The architecture should prioritize simplicity, security, scalability, and minimal operational overhead.

3. Investment Tracking
3.1. Investment Data Import

Security is a major priority. I don't want to connect directly to users' bank accounts or brokerage accounts through third-party APIs.

Direct integrations could introduce serious security risks, including potential exposure of sensitive financial information or, even worse, unauthorized access to users' assets.

Instead, the application will support manual data imports.

Users will be able to export their investment information from their brokers or financial institutions in formats such as CSV, Excel, or other supported formats.

The application will then process these files and store the relevant information in its database.

Imported information could include:

Assets and financial instruments.
Purchase dates.
Purchase quantities.
Purchase prices.
Transactions and movements.
Dividends and other income.
Sales and withdrawals.
Fees and commissions.

Users should also be able to enter transactions manually through the application.

3.2. Asset Prices and Historical Data

I don't think we should store continuously updated asset prices in our database. Instead, we should primarily store users' transactions and holdings, retrieving current market prices and historical price information through external market-data APIs.

This would allow us to calculate the current value and performance of each investment based on:

The asset's current market price.
The quantity owned.
The purchase date.
The purchase price.
The transaction history.

We should evaluate which market-data providers offer suitable free tiers and support the different asset classes we want to track.

We may still need to cache market data to avoid excessive API requests and respect provider limitations.

3.3. Investment Comparisons and Benchmarks

Users should be able to compare their investments against relevant benchmarks, including:

Major ETFs.
Individual stocks.
Market indices.
Other relevant investment benchmarks.

The objective is to help users understand how their investments are performing relative to the broader market and make more informed investment decisions, including whether to hold, increase, or sell a position.

3.4. Automatic Investments

Some users make scheduled investments, such as monthly ETF purchases or recurring deposits.

We should support recurring investment transactions so users can configure scheduled purchases that are automatically added to their portfolio without having to enter each transaction manually.

These should be clearly identified as scheduled or planned transactions until they actually take place. Users should be able to confirm, edit, or cancel them.

3.5. Supported Investment Types

The application should support the following asset classes:

ETFs.
Individual stocks.
Mutual funds and index funds (fondos indexados).
Cryptocurrencies.
Precious metals, such as gold and silver.
Bonds.
High-yield savings accounts.
Bank deposits and term deposits.

We should design the data model to accommodate these different investment types without having to create an entirely separate system for each one.

3.6. Investment Views and Dashboards

Users should have several ways to visualize and analyze their portfolios.

By broker or financial institution

A separate view for each broker, allowing users to understand their performance and holdings within each institution.

By investment category

Views separating investments into categories such as fixed income (renta fija) and variable income (renta variable).

By financial instrument

Views showing the performance of specific investment types, such as ETFs, stocks, bonds, deposits, and precious metals.

Overall portfolio

A consolidated dashboard showing the user's complete investment portfolio, regardless of the broker or investment category.

4. Personal Finance Tracking

Besides investments, I want TusDineros to include a comprehensive personal finance management system.

Users should be able to track their income, expenses, cash balances, liabilities, and overall financial position.

4.1. Income

Users should be able to register different income sources, including:

Salaries.
Freelance income.
Rental income.
Dividends.
Interest.
Other recurring or occasional income.
4.2. Housing Expenses

Housing expenses should have their own category, including:

Rent.
Mortgage payments.
Property-related expenses.
Community fees.
Home insurance.
Maintenance and repairs.

If the user has a mortgage, they should be able to specify the interest component separately from the principal repayment.

4.3. Bills and Subscriptions

Users should be able to categorize recurring bills and subscriptions.

Examples include:

Electricity.
Gas.
Water.
Mobile phone.
Internet.
Gym memberships.
Content subscriptions.
Music services.
Netflix and other streaming platforms.
Software subscriptions, such as ChatGPT.
Gaming subscriptions, such as Nintendo Switch Online.
Other recurring services.

Users should ideally be able to create custom categories and subcategories.

4.4. Groceries and Household Shopping

Groceries should support more detailed categorization, allowing users to understand where their money is going.

Possible categories include:

Meat and fish.
Fruit and vegetables.
Dairy products.
Drinks.
Snacks and sweets.
Cleaning products.
Personal hygiene.
Household supplies.
Other groceries.
4.5. Other Expenses

Other expense categories should include:

Restaurants and leisure

Restaurants and meals out.
Bars and drinks.
Entertainment and activities.

Transport

Underground and metro.
Buses.
Taxis and VTC services.
Trains.
Flights.
Fuel.
Vehicle maintenance.

Travel

Holidays.
Accommodation.
Flights and other travel expenses.
Activities and excursions.

We should also consider additional categories such as healthcare, education, clothing, insurance, gifts, and miscellaneous expenses.

4.6. Bank Accounts and Cash Balances

Users should be able to register their bank accounts and track how much cash they have available in each one.

A single bank may have multiple accounts belonging to the same user, so the system should distinguish between individual accounts rather than grouping everything under one bank.

The application should provide:

Current balance per account.
Total cash across all accounts.
Account movements.
Income and expenses.
Transfers between accounts.

Ideally, users should be able to distinguish between available cash, savings, and money allocated to specific purposes.

4.7. Loans and Liabilities

Users should also be able to track their outstanding debts and financial obligations.

Examples include:

Personal loans.
Car loans.
Mortgages.
Other financing arrangements.

For each loan, users should be able to specify:

Initial loan amount.
Outstanding balance.
Interest rate.
Fixed or variable interest rate.
Payment frequency.
Instalment amount.
Next payment due date.
Loan maturity date.
Interest and principal components of each payment.

This would allow users to understand their outstanding liabilities and how they evolve over time.

5. Email Infrastructure

I've also configured an email service for the domain.

Cloudflare Email Routing: Used to receive emails and forward them to existing personal email addresses.
Brevo SMTP: Used to send emails through its free tier.

The application should use this infrastructure for relevant communications, such as account verification, password recovery, notifications, and other transactional emails.

6. Data Entry Methods

Users should have three main ways to introduce financial information into TusDineros:

File imports: Import CSV, Excel, or other supported files exported from banks and brokers.
Manual entry: Register transactions, purchases, income, expenses, and other financial movements directly in the application.
Scheduled transactions: Configure recurring purchases, income, expenses, and other financial movements that are automatically registered according to a predefined schedule.

All three methods should feed into a consistent underlying transaction and financial data model.

7. Architecture and Development Planning

Before starting implementation, I want to properly define the application's architecture and development roadmap.

The first priority should be deciding on the technical foundations.

7.1. Architecture Decisions

We should evaluate and decide on:

Programming language.
Frontend framework.
Backend architecture.
Database technology.
Database schema and relationships.
Authentication and authorization.
API architecture.
Market-data providers.
File-import and processing mechanisms.
Email integration.
Hosting and deployment strategy.
Security and data protection.
Testing and backup strategies.

The architecture should make the best possible use of Cloudflare's free services while avoiding unnecessary complexity and vendor lock-in.

7.2. Database Design

We should define the database structure before implementing the main features.

This includes identifying the necessary tables, relationships, constraints, and indexes.

The database should support both investment tracking and personal finance management, ideally using a coherent underlying financial transaction model.

We should also consider data integrity, historical records, multi-account support, and the possibility of expanding the application in the future.

7.3. Development Roadmap

Once the architecture and database schema are defined, we should divide the project into small, independent, manageable features.

Each feature should have a clear scope, implementation requirements, and acceptance criteria so that it can be developed and tested independently.

The roadmap should cover areas such as:

Infrastructure and project setup.
Authentication and user management.
Database implementation.
Financial accounts and institutions.
Investment portfolio management.
Investment file imports.
Market-data integration.
Investment dashboards and analytics.
Personal income and expense tracking.
Recurring transactions.
Loans and liabilities.
Financial dashboards and reporting.
Security improvements and testing.
7.4. UI and UX Planning

The user interface should also be considered as part of the development roadmap.

However, we need to decide how much UI work should happen at the beginning.

My preference is to establish a consistent design system and basic application structure early, without spending too much time polishing the interface before the underlying functionality is ready.

The application should ultimately provide a clean, modern, intuitive, and visually appealing experience, with clear dashboards and useful financial visualizations.

8. Main Priorities

The main principles guiding the development of TusDineros should be:

Security: Financial information must be properly protected. Avoid direct access to banks and brokers.
Cost efficiency: Make the most of free-tier services and avoid recurring expenses wherever possible.
Simplicity: Prefer straightforward solutions over unnecessarily complex architectures.
Data integrity: Financial transactions and balances must be accurate and consistent.
Modularity: Build the application through independent features that can be implemented and tested incrementally.
Scalability: Design the foundations to accommodate more users, assets, financial institutions, and features in the future.
User experience: Make complex financial information easy to understand through clear dashboards and visualizations.

Immediate objective: Before writing application code, let's finalize the technical architecture, choose the programming language and frameworks, design the database schema, and establish a prioritized development roadmap with clearly defined, manageable features.