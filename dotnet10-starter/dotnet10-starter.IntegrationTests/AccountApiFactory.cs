using dotnet10_starter.Server.Controllers;
using dotnet10_starter.Server.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace dotnet10_starter.IntegrationTests;

internal sealed class AccountApiFactory : WebApplicationFactory<WeatherForecastController>
{
    private readonly SqliteConnection database =
        new($"Data Source=accounts-{Guid.NewGuid():N};Mode=Memory;Cache=Shared;Pooling=False");

    private AccountApiFactory()
    {
    }

    public static async Task<AccountApiFactory> StartAsync()
    {
        var app = new AccountApiFactory();
        try
        {
            await app.database.OpenAsync();
            await using var scope = app.Services.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<AccountsDbContext>().Database.MigrateAsync();
            return app;
        }
        catch
        {
            await app.DisposeAsync();
            throw;
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
            new Dictionary<string, string?> { ["ConnectionStrings:Accounts"] = database.ConnectionString }));
    }

    public HttpClient CreateBrowser()
    {
        return CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await database.DisposeAsync();
    }
}
