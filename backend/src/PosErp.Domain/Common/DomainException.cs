namespace PosErp.Domain.Common;

/// <summary>
/// Erreur levée quand une règle métier du domaine n'est pas respectée.
/// </summary>
public sealed class DomainException : Exception
{
    public DomainException(string message)
        : base(message)
    {
    }
}
