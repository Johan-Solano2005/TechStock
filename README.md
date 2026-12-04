# TechStock

TechStock is an inventory and sales management web app for a small technology store. It keeps track of products, suppliers, purchases and sales, and records every stock change. It is a portfolio project built to practice ASP.NET Core MVC with a real relational database.

> **Status:** in progress. Products and suppliers are done; purchases and sales are next.

## Tech stack

- **C#** and **ASP.NET Core MVC** (.NET 10)
- **Entity Framework Core** with the SQL Server provider
- **SQL Server**
- **Razor views** with **Bootstrap** for the interface

## Features

**Products**
- List, create and edit products from the same page, using modals
- Deactivate a product instead of deleting it, so its history is kept
- Inactive products are hidden by default, with a checkbox to show them
- Validation of the price and the other fields

**Suppliers**
- List, create and edit suppliers
- Validation of the email format
- Duplicate supplier names are rejected

## Design decisions

- **Deactivate, don't delete.** Products have an `IsActive` flag, because other records may refer to them.
- **Cancel, don't delete.** Purchases and sales are cancelled with an `IsCancelled` flag.
- **Stock history.** A `StockMovement` table records each change in stock, so stock is only modified through purchases and sales.
- **Database first.** The tables are created with a SQL script, and the models and `DbContext` are mapped to them.

## Getting started

### Requirements

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- SQL Server (Express edition is enough)
- Visual Studio 2026 (optional, but recommended)

### Set up the database

1. Run the script `Database/schema.sql` in SQL Server Management Studio. It creates the `TechStock` database and its 8 tables.
2. Check the connection string `DefaultConnection` in `TechStock/appsettings.json` and adjust the server name if yours is different:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=.\\SQLEXPRESS;Database=TechStock;Trusted_Connection=True;TrustServerCertificate=True"
}
```

The connection uses Windows authentication, so no username or password is stored in the repository.

### Run the app

Open `TechStock.slnx` in Visual Studio and press **F5**. You can also use the command line from the repository root:

```bash
dotnet run --project TechStock
```

## Future improvements

- Remove manual stock editing from the product forms (stock should only change through purchases and sales)
- Sales: apply discounts and taxes, update stock, and cancel
- Product category is free text; replace with suggestions or a `Category` table to avoid duplicates
