using PosErp.Domain.Common;
using PosErp.Domain.Entities;
using PosErp.Domain.Enums;

namespace PosErp.Tests.Domain;

public class PaymentTests
{
    private static readonly Guid SaleId = Guid.NewGuid();

    [Fact]
    public void Constructor_StartsPending()
    {
        var payment = new Payment(SaleId, PaymentMethod.Cash, 12.50m);

        Assert.Equal(PaymentStatus.Pending, payment.Status);
        Assert.False(payment.IsAccepted);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void Constructor_RejectsNonPositiveAmount(decimal amount)
    {
        Assert.Throws<DomainException>(() => new Payment(SaleId, PaymentMethod.Card, amount));
    }

    [Fact]
    public void Constructor_RejectsEmptySale()
    {
        Assert.Throws<DomainException>(() => new Payment(Guid.Empty, PaymentMethod.Cash, 10m));
    }

    [Fact]
    public void Accept_ThenRefuse_IsRefused()
    {
        var payment = new Payment(SaleId, PaymentMethod.Card, 10m);

        payment.Accept("TX-42");

        Assert.True(payment.IsAccepted);
        Assert.Equal("TX-42", payment.Reference);
        Assert.Throws<DomainException>(() => payment.Refuse());
    }

    [Fact]
    public void Refuse_ThenAccept_IsRefused()
    {
        var payment = new Payment(SaleId, PaymentMethod.Cash, 10m);

        payment.Refuse("espèces insuffisantes");

        Assert.Equal(PaymentStatus.Refused, payment.Status);
        Assert.Throws<DomainException>(() => payment.Accept());
    }
}
