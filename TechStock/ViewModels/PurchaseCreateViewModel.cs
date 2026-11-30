namespace TechStock.ViewModels
{
    public class PurchaseCreateViewModel
    {
        public int SupplierId { get; set; }
        public List<PurchaseLineViewModel> Lines { get; set; } = new();
    }

    public class PurchaseLineViewModel
    {
        // Existing product: ProductId is set. New product: ProductId is null and the NewProduct* fields are used
        public int? ProductId { get; set; }
        public string? NewProductName { get; set; }
        public string? NewProductCategory { get; set; }
        public decimal? NewProductPrice { get; set; }

        public int Quantity { get; set; }
        public decimal UnitCost { get; set; }
    }
}
