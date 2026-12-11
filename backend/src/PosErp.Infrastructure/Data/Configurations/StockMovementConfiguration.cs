using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class StockMovementConfiguration : IEntityTypeConfiguration<StockMovement>
{
    public void Configure(EntityTypeBuilder<StockMovement> builder)
    {
        builder.ToTable("stock_movements");

        builder.Property(m => m.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(m => m.ProductId)
            .HasColumnName("product_id");

        // Pas de clé étrangère vers les utilisateurs : ils viennent d'ASP.NET Identity (#2).
        builder.Property(m => m.UserId)
            .HasColumnName("user_id");

        builder.Property(m => m.SaleId)
            .HasColumnName("sale_id");

        builder.Property(m => m.Type)
            .HasColumnName("type")
            .HasMaxLength(30)
            .HasConversion<string>();

        builder.Property(m => m.Quantity)
            .HasColumnName("quantity");

        builder.Property(m => m.Reason)
            .HasColumnName("reason")
            .HasMaxLength(500);

        builder.Property(m => m.CreatedAt)
            .HasColumnName("created_at");

        builder.HasIndex(m => new { m.ProductId, m.CreatedAt });

        builder.HasIndex(m => m.SaleId);

        // L'historique des mouvements n'est pas supprimé avec la vente ou le produit.
        builder.HasOne<Sale>()
            .WithMany()
            .HasForeignKey(m => m.SaleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Product>()
            .WithMany()
            .HasForeignKey(m => m.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
