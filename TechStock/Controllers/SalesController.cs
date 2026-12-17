using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TechStock.Models;
using TechStock.ViewModels;
using TechStock.Web.Data;

namespace TechStock.Web.Controllers;

public class SalesController : Controller
{
    private const decimal TaxRate = 13.00m;

    private readonly TechStockContext _context;

    public SalesController(TechStockContext context)
    {
        _context = context;
    }

    public async Task<IActionResult> Index()
    {
        var sales = await _context.Sales
            .OrderByDescending(s => s.Date)
            .ToListAsync();

        return View(sales);
    }

    public async Task<IActionResult> Create()
    {
        // Only active products with stock can be sold
        ViewBag.Products = await _context.Products
            .Where(p => p.IsActive && p.Stock > 0)
            .OrderBy(p => p.Name)
            .ToListAsync();

        return View(new SalesCreateViewModel());
    }

    [HttpPost]
    public async Task<IActionResult> Create(SalesCreateViewModel model)
    {
        var errors = new List<string>();

        if (!ModelState.IsValid)
        {
            errors.Add("Some values are not valid.");
        }

        if (model.Lines.Count == 0)
        {
            errors.Add("A sale needs at least one line.");
        }

        // Load all the products of the sale in one query
        var productIds = model.Lines.Select(l => l.ProductId).Distinct().ToList();
        var products = await _context.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        for (int i = 0; i < model.Lines.Count; i++)
        {
            var line = model.Lines[i];
            var label = $"Line {i + 1}";

            if (!products.TryGetValue(line.ProductId, out var product) || !product.IsActive)
            {
                errors.Add($"{label}: the product is not available.");
                continue;
            }

            if (line.Quantity < 1)
            {
                errors.Add($"{label}: quantity must be at least 1.");
            }

            if (line.DiscountAmount < 0 || line.DiscountAmount > line.Quantity * product.Price)
            {
                errors.Add($"{label}: the discount must be between 0 and the line amount.");
            }
        }

        // The same product could come in two lines, so the units are added up before comparing with the stock
        var requested = model.Lines
            .GroupBy(l => l.ProductId)
            .ToDictionary(g => g.Key, g => g.Sum(l => l.Quantity));

        foreach (var item in requested)
        {
            if (products.TryGetValue(item.Key, out var product) && product.Stock < item.Value)
            {
                errors.Add($"{product.Name}: only {product.Stock} in stock, {item.Value} requested.");
            }
        }

        if (errors.Count > 0)
        {
            TempData["Error"] = string.Join(" | ", errors);
            return RedirectToAction("Create");
        }

        var sale = new Sale();

        foreach (var line in model.Lines)
        {
            var product = products[line.ProductId];
            var discount = Math.Round(line.DiscountAmount, 2);
            var gross = line.Quantity * product.Price;
            var taxAmount = Math.Round((gross - discount) * TaxRate / 100, 2, MidpointRounding.AwayFromZero);

            sale.Details.Add(new SaleDetail
            {
                Product = product,
                Quantity = line.Quantity,
                UnitPrice = product.Price,
                DiscountAmount = discount,
                TaxRate = TaxRate,
                TaxAmount = taxAmount
            });

            product.Stock -= line.Quantity;

            // Sales remove stock, so the movement has a negative quantity
            _context.StockMovements.Add(new StockMovement
            {
                Type = "Sale",
                Quantity = -line.Quantity,
                Product = product,
                Sale = sale
            });
        }

        // All the amounts are calculated here, never taken from the form
        sale.Subtotal = sale.Details.Sum(d => d.Quantity * d.UnitPrice);
        sale.DiscountTotal = sale.Details.Sum(d => d.DiscountAmount);
        sale.TaxTotal = sale.Details.Sum(d => d.TaxAmount);
        sale.Total = sale.Subtotal - sale.DiscountTotal + sale.TaxTotal;

        _context.Sales.Add(sale);
        await _context.SaveChangesAsync();

        return RedirectToAction("Index");
    }
    public async Task<IActionResult> Details(int id)
    {
        var sale = await _context.Sales
            .Include(s => s.Details)
                .ThenInclude(d => d.Product)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (sale == null)
        {
            return NotFound();
        }

        return View(sale);
    }

    [HttpPost]
    public async Task<IActionResult> Cancel(int id, bool confirmed)
    {
        // Details and their products are loaded because the stock of each product has to be returned
        var sale = await _context.Sales
            .Include(s => s.Details)
                .ThenInclude(d => d.Product)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (sale == null)
        {
            return NotFound();
        }

        // The checkbox is also checked here: the page alone cannot be trusted
        if (!confirmed)
        {
            TempData["Error"] = "Tick the confirmation box to cancel the sale.";
            return RedirectToAction("Details", new { id });
        }

        if (sale.IsCancelled)
        {
            TempData["Error"] = "This sale is already cancelled.";
            return RedirectToAction("Details", new { id });
        }

        // A product could appear in more than one line, so the quantities are added up per product
        var toReturn = sale.Details
            .GroupBy(d => d.Product!)
            .Select(g => new { Product = g.Key, Quantity = g.Sum(d => d.Quantity) })
            .ToList();

        // No stock check is needed: giving units back can never leave the stock below 0
        foreach (var item in toReturn)
        {
            item.Product.Stock += item.Quantity;

            // The stock history is never edited: the return is a new movement with a positive quantity
            _context.StockMovements.Add(new StockMovement
            {
                Type = "Sale",
                Quantity = item.Quantity,
                Product = item.Product,
                Sale = sale,
                Notes = $"Cancelled sale #{sale.Id}"
            });
        }

        sale.IsCancelled = true;
        await _context.SaveChangesAsync();

        return RedirectToAction("Details", new { id });
    }
}