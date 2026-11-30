using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TechStock.Models;
using TechStock.ViewModels;
using TechStock.Web.Data;

namespace TechStock.Web.Controllers;

public class PurchasesController : Controller
{
    private readonly TechStockContext _context;

    public PurchasesController(TechStockContext context)
    {
        _context = context;
    }

    public async Task<IActionResult> Index()
    {
        // Include loads the related supplier; without it, purchase.Supplier would be null
        var purchases = await _context.Purchases
            .Include(p => p.Supplier)
            .OrderByDescending(p => p.Date)
            .ToListAsync();

        return View(purchases);
    }

    public async Task<IActionResult> Create()
    {
        // Data for the dropdowns and the category suggestions
        ViewBag.Suppliers = await _context.Suppliers.OrderBy(s => s.Name).ToListAsync();
        ViewBag.Products = await _context.Products.Where(p => p.IsActive).OrderBy(p => p.Name).ToListAsync();
        ViewBag.Categories = await _context.Products.Select(p => p.Category).Distinct().OrderBy(c => c).ToListAsync();

        return View(new PurchaseCreateViewModel());
    }

    [HttpPost]
    public async Task<IActionResult> Create(PurchaseCreateViewModel model)
    {
        var errors = new List<string>();

        if (!ModelState.IsValid)
        {
            errors.Add("Some values are not valid.");
        }

        if (model.Lines.Count == 0)
        {
            errors.Add("A purchase needs at least one line.");
        }

        if (!await _context.Suppliers.AnyAsync(s => s.Id == model.SupplierId))
        {
            errors.Add("Select a valid supplier.");
        }

        // Load the existing products used by the lines in one query, instead of one query per line
        var productIds = model.Lines
            .Where(l => l.ProductId.HasValue)
            .Select(l => l.ProductId!.Value)
            .Distinct()
            .ToList();

        var existingProducts = await _context.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        // Catches the same new product typed twice inside this purchase
        var newNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (int i = 0; i < model.Lines.Count; i++)
        {
            var line = model.Lines[i];
            var label = $"Line {i + 1}";

            if (line.Quantity < 1)
            {
                errors.Add($"{label}: quantity must be at least 1.");
            }

            if (line.UnitCost <= 0)
            {
                errors.Add($"{label}: unit cost must be greater than 0.");
            }

            if (line.ProductId.HasValue)
            {
                if (!existingProducts.ContainsKey(line.ProductId.Value))
                {
                    errors.Add($"{label}: the product does not exist.");
                }
            }
            else
            {
                var name = line.NewProductName?.Trim();

                if (string.IsNullOrEmpty(name)
                    || string.IsNullOrWhiteSpace(line.NewProductCategory)
                    || line.NewProductPrice is null or <= 0)
                {
                    errors.Add($"{label}: a new product needs a name, a category and a sale price.");
                }
                else if (!newNames.Add(name))
                {
                    errors.Add($"{label}: '{name}' is repeated in this purchase.");
                }
                else if (await _context.Products.AnyAsync(p => p.Name == name))
                {
                    errors.Add($"{label}: a product named '{name}' already exists.");
                }
            }
        }

        if (errors.Count > 0)
        {
            TempData["Error"] = string.Join(" | ", errors);
            return RedirectToAction("Create");
        }

        var purchase = new Purchase { SupplierId = model.SupplierId };

        foreach (var line in model.Lines)
        {
            // Existing products come from the database; new ones are created here (Stock starts at 0, IsActive at true)
            var product = line.ProductId.HasValue
                ? existingProducts[line.ProductId.Value]
                : new Product
                {
                    Name = line.NewProductName!.Trim(),
                    Category = line.NewProductCategory!.Trim(),
                    Price = line.NewProductPrice!.Value
                };

            product.Stock += line.Quantity;

            purchase.Details.Add(new PurchaseDetail
            {
                Product = product,
                Quantity = line.Quantity,
                UnitCost = line.UnitCost
            });

            _context.StockMovements.Add(new StockMovement
            {
                Type = "Purchase",
                Quantity = line.Quantity,
                Product = product,
                Purchase = purchase
            });
        }

        // The total is calculated here, never taken from the form
        purchase.Total = purchase.Details.Sum(d => d.Quantity * d.UnitCost);

        _context.Purchases.Add(purchase);
        await _context.SaveChangesAsync();

        return RedirectToAction("Index");
    }
}