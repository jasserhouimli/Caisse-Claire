using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class SaleConfiguration : IEntityTypeConfiguration<Sale>
{
    public void Configure(EntityTypeBuilder<Sale> builder)
    {
        builder.ToTable("sales");

        builder.Property(s => s.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        // Pas de clé étrangère vers les utilisateurs : ils viennent d'ASP.NET Identity (#2).
        builder.Property(s => s.CashierId)
            .HasColumnName("cashier_id");

        builder.Property(s => s.Status)
            .HasColumnName("status")
            .HasMaxLength(30)
            .HasConversion<string>();

        builder.Property(s => s.Subtotal)
            .HasColumnName("subtotal")
            .HasPrecision(18, 2);

        builder.Property(s => s.TaxTotal)
            .HasColumnName("tax_total")
            .HasPrecision(18, 2);

        builder.Property(s => s.DiscountTotal)
            .HasColumnName("discount_total")
            .HasPrecision(18, 2);

        builder.Property(s => s.Total)
            .HasColumnName("total")
            .HasPrecision(18, 2);

        builder.Property(s => s.CreatedAt)
            .HasColumnName("created_at");

        builder.Property(s => s.PaidAt)
            .HasColumnName("paid_at");

        builder.HasIndex(s => s.CreatedAt);
        builder.HasIndex(s => s.Status);

        // Les lignes sont portées par le champ _lines de l'entité (liste en lecture seule).
        builder.HasMany(s => s.Lines)
            .WithOne()
            .HasForeignKey(l => l.SaleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(s => s.Lines)
            .HasField("_lines")
            .UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}
