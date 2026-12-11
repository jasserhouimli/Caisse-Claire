using PosErp.Domain.Common;

namespace PosErp.Domain.Entities;

public class Product
{
    public Guid Id { get; private set; }

    public string Sku { get; private set; } = string.Empty;

    public string? Barcode { get; private set; }

    public string Name { get; private set; } = string.Empty;

    public decimal Price { get; private set; }

    // Fraction : 0.20 pour 20 %. HT / TTC à trancher dans #10.
    public decimal TaxRate { get; private set; }

    public Guid CategoryId { get; private set; }

    public Category? Category { get; private set; }

    public bool IsActive { get; private set; } = true;

    public Stock Stock { get; private set; } = null!;

    private Product()
    {
        // Constructeur requis par EF Core.
    }

    public Product(string sku, string name, decimal price, decimal taxRate, Guid categoryId, string? barcode = null)
    {
        if (string.IsNullOrWhiteSpace(sku))
        {
            throw new DomainException("Le SKU d'un produit est obligatoire.");
        }

        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Le nom d'un produit est obligatoire.");
        }

        if (price < 0)
        {
            throw new DomainException("Le prix d'un produit ne peut pas être négatif.");
        }

        if (taxRate is < 0 or > 1)
        {
            throw new DomainException("Le taux de TVA doit être compris entre 0 et 1 (0.20 = 20 %).");
        }

        if (categoryId == Guid.Empty)
        {
            throw new DomainException("Un produit doit appartenir à une catégorie.");
        }

        Id = Guid.NewGuid();
        Sku = sku.Trim();
        Name = name.Trim();
        Barcode = string.IsNullOrWhiteSpace(barcode) ? null : barcode.Trim();
        Price = price;
        TaxRate = taxRate;
        CategoryId = categoryId;
        IsActive = true;
        Stock = new Stock(Id);
    }
}
