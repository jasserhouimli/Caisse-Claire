using Microsoft.EntityFrameworkCore;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data;

public class PosErpDbContext : DbContext
{
    public PosErpDbContext(DbContextOptions<PosErpDbContext> options)
        : base(options)
    {
    }

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<Product> Products => Set<Product>();

    public DbSet<Stock> Stocks => Set<Stock>();

    public DbSet<StockMovement> StockMovements => Set<StockMovement>();

    public DbSet<Sale> Sales => Set<Sale>();

    public DbSet<SaleLine> SaleLines => Set<SaleLine>();

    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PosErpDbContext).Assembly);
    }
}
