using PosErp.Domain.Common;

namespace PosErp.Domain.Entities;

public class Category
{
    public Guid Id { get; private set; }

    public string Name { get; private set; } = string.Empty;

    private Category()
    {
        // Constructeur requis par EF Core.
    }

    public Category(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new DomainException("Le nom d'une catégorie est obligatoire.");
        }

        Id = Guid.NewGuid();
        Name = name.Trim();
    }
}
