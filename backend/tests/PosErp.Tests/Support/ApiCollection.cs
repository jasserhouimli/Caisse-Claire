namespace PosErp.Tests.Support;

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<PosErpApiFactory>
{
    public const string Name = "api";
}
