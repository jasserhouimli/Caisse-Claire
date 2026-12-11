using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class SaleLineConfiguration : IEntityTypeConfiguration<SaleLine>
{
    public void Configure(EntityTypeBuilder<SaleLine> builder)
    {
        builder.ToTable("sale_lines");

        builder.Property(l => l.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(l => l.SaleId)
            .HasColumnName("sale_id");

        builder.Property(l => l.ProductId)
            .HasColumnName("product_id");

        builder.Property(l => l.Quantity)
            .HasColumnName("quantity");

        builder.Property(l => l.UnitPrice)
            .HasColumnName("unit_price")
            .HasPrecision(18, 2);

        builder.Property(l => l.TaxRate)
            .HasColumnName("tax_rate")
            .HasPrecision(9, 6);

        builder.Property(l => l.LineDiscount)
            .HasColumnName("line_discount")
            .HasPrecision(18, 2);

        builder.HasIndex(l => l.SaleId);

        builder.HasIndex(l => l.ProductId);

        // Le prix et la TVA sont figés sur la ligne : supprimer le produit
        // ne doit pas détruire l'historique de la vente.
        builder.HasOne<Product>()
            .WithMany()
            .HasForeignKey(l => l.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
