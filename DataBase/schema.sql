IF DB_ID('TechStock') IS NULL
    CREATE DATABASE TechStock;
GO

USE TechStock;
GO

CREATE TABLE Supplier (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Email NVARCHAR(150) NULL,
    Phone NVARCHAR(30) NULL
);

CREATE TABLE Product (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Category NVARCHAR(100) NOT NULL,
    Description NVARCHAR(500) NULL,
    Price DECIMAL(10,2) NOT NULL CHECK (Price >= 0),
    Stock INT NOT NULL DEFAULT 0 CHECK (Stock >= 0),
    IsActive BIT NOT NULL DEFAULT 1
);

CREATE TABLE ProductSupplier (
    ProductId INT NOT NULL,
    SupplierId INT NOT NULL,
    CONSTRAINT PK_ProductSupplier PRIMARY KEY (ProductId, SupplierId),
    CONSTRAINT FK_ProductSupplier_Product FOREIGN KEY (ProductId) REFERENCES Product(Id),
    CONSTRAINT FK_ProductSupplier_Supplier FOREIGN KEY (SupplierId) REFERENCES Supplier(Id)
);

CREATE TABLE Purchase (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Date DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    Total DECIMAL(18,2) NOT NULL DEFAULT 0 CHECK (Total >= 0),
    IsCancelled BIT NOT NULL DEFAULT 0,
    SupplierId INT NOT NULL,
    CONSTRAINT FK_Purchase_Supplier FOREIGN KEY (SupplierId) REFERENCES Supplier(Id)
);

CREATE TABLE PurchaseDetail (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Quantity INT NOT NULL CHECK (Quantity > 0),
    UnitCost DECIMAL(10,2) NOT NULL CHECK (UnitCost >= 0),
    PurchaseId INT NOT NULL,
    ProductId INT NOT NULL,
    CONSTRAINT FK_PurchaseDetail_Purchase FOREIGN KEY (PurchaseId) REFERENCES Purchase(Id),
    CONSTRAINT FK_PurchaseDetail_Product FOREIGN KEY (ProductId) REFERENCES Product(Id)
);

CREATE TABLE Sale (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Date DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    Subtotal DECIMAL(18,2) NOT NULL DEFAULT 0 CHECK (Subtotal >= 0),
    DiscountTotal DECIMAL(18,2) NOT NULL DEFAULT 0 CHECK (DiscountTotal >= 0),
    TaxTotal DECIMAL(18,2) NOT NULL DEFAULT 0 CHECK (TaxTotal >= 0),
    Total DECIMAL(18,2) NOT NULL DEFAULT 0 CHECK (Total >= 0),
    IsCancelled BIT NOT NULL DEFAULT 0
);

CREATE TABLE SaleDetail (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Quantity INT NOT NULL CHECK (Quantity > 0),
    UnitPrice DECIMAL(10,2) NOT NULL CHECK (UnitPrice >= 0),
    DiscountAmount DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (DiscountAmount >= 0),
    TaxRate DECIMAL(5,2) NOT NULL DEFAULT 13.00 CHECK (TaxRate >= 0 AND TaxRate <= 100),
    TaxAmount DECIMAL(10,2) NOT NULL DEFAULT 0 CHECK (TaxAmount >= 0),
    SaleId INT NOT NULL,
    ProductId INT NOT NULL,
    CONSTRAINT CK_SaleDetail_Discount CHECK (DiscountAmount <= Quantity * UnitPrice),
    CONSTRAINT FK_SaleDetail_Sale FOREIGN KEY (SaleId) REFERENCES Sale(Id),
    CONSTRAINT FK_SaleDetail_Product FOREIGN KEY (ProductId) REFERENCES Product(Id)
);

CREATE TABLE StockMovement (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Type NVARCHAR(20) NOT NULL
        CHECK (Type IN ('Purchase', 'Sale', 'Adjustment')),
    Quantity INT NOT NULL CHECK (Quantity <> 0),
    Date DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    Notes NVARCHAR(255) NULL,
    ProductId INT NOT NULL,
    PurchaseId INT NULL,
    SaleId INT NULL,
    CONSTRAINT FK_StockMovement_Product FOREIGN KEY (ProductId) REFERENCES Product(Id),
    CONSTRAINT FK_StockMovement_Purchase FOREIGN KEY (PurchaseId) REFERENCES Purchase(Id),
    CONSTRAINT FK_StockMovement_Sale FOREIGN KEY (SaleId) REFERENCES Sale(Id)
);
GO