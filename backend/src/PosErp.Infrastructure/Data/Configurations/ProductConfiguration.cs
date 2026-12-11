using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("products");

        builder.Property(p => p.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(p => p.Sku)
            .HasColumnName("sku")
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(p => p.Barcode)
            .HasColumnName("barcode")
            .HasMaxLength(50);

        builder.Property(p => p.Name)
            .HasColumnName("name")
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(p => p.Price)
            .HasColumnName("price")
            .HasPrecision(18, 2);

        // Fraction : 0.20 pour 20 %. La précision doit permettre des taux fins (0.0555).
        builder.Property(p => p.TaxRate)
            .HasColumnName("tax_rate")
            .HasPrecision(9, 6);

        builder.Property(p => p.CategoryId)
            .HasColumnName("category_id");

        builder.Property(p => p.IsActive)
            .HasColumnName("is_active")
            .HasDefaultValue(true);

        builder.HasIndex(p => p.Sku)
            .IsUnique();

        // Partiel : un code-barres n'est pas obligatoire, plusieurs NULL sont acceptés.
        builder.HasIndex(p => p.Barcode)
            .IsUnique()
            .HasFilter("\"barcode\" IS NOT NULL");

        builder.HasIndex(p => p.CategoryId);

        // Supprimer une catégorie qui contient des produits est refusé par la base.
        builder.HasOne(p => p.Category)
            .WithMany()
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        // Un produit a toujours exactement un stock, créé en même temps que lui.
        builder.HasOne(p => p.Stock)
            .WithOne()
            .HasForeignKey<Stock>(s => s.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
