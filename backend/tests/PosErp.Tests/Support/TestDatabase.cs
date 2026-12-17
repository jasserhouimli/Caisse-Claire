using Npgsql;

namespace PosErp.Tests.Support;

internal static class TestDatabase
{
    public static string ConnectionString { get; } =
        Environment.GetEnvironmentVariable("POSERP_TEST_CONNECTION_STRING")
        ?? "Host=localhost;Port=5432;Database=poserp_test;Username=poserp;Password=poserp_dev";

    public static async Task EnsureDatabaseAsync()
    {
        var target = new NpgsqlConnectionStringBuilder(ConnectionString);
        var database = target.Database
            ?? throw new InvalidOperationException("POSERP_TEST_CONNECTION_STRING doit nommer une base de test.");

        // Le nom sert d'identifiant SQL pour CREATE DATABASE : il ne peut pas être paramétré.
        if (database.Any(c => !char.IsAsciiLetterOrDigit(c) && c != '_'))
        {
            throw new InvalidOperationException($"Nom de base de test invalide : '{database}'.");
        }

        var admin = new NpgsqlConnectionStringBuilder(ConnectionString) { Database = "postgres" };
        await using var connection = new NpgsqlConnection(admin.ConnectionString);
        await connection.OpenAsync();

        await using var exists = connection.CreateCommand();
        exists.CommandText = "SELECT 1 FROM pg_database WHERE datname = @name";
        exists.Parameters.AddWithValue("name", database);
        if (await exists.ExecuteScalarAsync() is not null)
        {
            return;
        }

        await using var create = connection.CreateCommand();
        create.CommandText = $"CREATE DATABASE \"{database}\"";
        await create.ExecuteNonQueryAsync();
    }
}
