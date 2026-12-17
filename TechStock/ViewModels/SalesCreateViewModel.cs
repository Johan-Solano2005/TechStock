namespace TechStock.ViewModels;

public class SalesCreateViewModel
{
    public List<SalesLineViewModel> Lines { get; set; } = new();
}

public class SalesLineViewModel
{
    // The price is not here on purpose: the server reads it from the product
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal DiscountAmount { get; set; }
}