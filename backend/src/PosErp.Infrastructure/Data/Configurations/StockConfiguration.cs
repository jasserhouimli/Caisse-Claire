using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class StockConfiguration : IEntityTypeConfiguration<Stock>
{
    public void Configure(EntityTypeBuilder<Stock> builder)
    {
        builder.ToTable("stocks");

        // Pas d'identifiant propre : le produit est la clé.
        builder.HasKey(s => s.ProductId);

        builder.Property(s => s.ProductId)
            .HasColumnName("product_id")
            .ValueGeneratedNever();

        builder.Property(s => s.Quantity)
            .HasColumnName("quantity")
            .HasDefaultValue(0);

        builder.Property(s => s.ReorderLevel)
            .HasColumnName("reorder_level")
            .HasDefaultValue(0);

        // Garde-fou SQL : la règle métier refuse déjà un stock négatif,
        // la contrainte protège aussi les écritures directes en base.
        builder.ToTable(t => t.HasCheckConstraint(
            "ck_stocks_quantity_non_negative",
            "\"quantity\" >= 0"));
    }
}
