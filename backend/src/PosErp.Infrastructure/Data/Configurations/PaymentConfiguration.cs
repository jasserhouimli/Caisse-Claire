using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Configurations;

public sealed class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("payments");

        builder.Property(p => p.Id)
            .HasColumnName("id")
            .ValueGeneratedNever();

        builder.Property(p => p.SaleId)
            .HasColumnName("sale_id");

        builder.Property(p => p.Method)
            .HasColumnName("method")
            .HasMaxLength(30)
            .HasConversion<string>();

        builder.Property(p => p.Amount)
            .HasColumnName("amount")
            .HasPrecision(18, 2);

        builder.Property(p => p.Status)
            .HasColumnName("status")
            .HasMaxLength(30)
            .HasConversion<string>();

        builder.Property(p => p.Reference)
            .HasColumnName("reference")
            .HasMaxLength(200);

        builder.Property(p => p.CreatedAt)
            .HasColumnName("created_at");

        builder.HasIndex(p => p.SaleId);

        builder.HasOne<Sale>()
            .WithMany()
            .HasForeignKey(p => p.SaleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
