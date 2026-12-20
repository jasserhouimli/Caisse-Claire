namespace PosErp.Domain.Identity;

public static class RoleNames
{
    public const string Admin = "Admin";

    public const string Caissier = "Caissier";

    public static readonly IReadOnlyList<string> All = [Admin, Caissier];
}
