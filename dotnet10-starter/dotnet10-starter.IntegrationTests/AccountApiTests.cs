using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace dotnet10_starter.IntegrationTests;

public class AccountApiTests
{
    private const string Email = "visitor@example.com";
    private const string Password = "Forecast!42";

    [Fact]
    public async Task SignedOutVisitorCannotAccessTheForecast()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();

        using var response = await client.GetAsync("/weatherforecast");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task RegisteringAnAccountReturnsSuccessAndLeavesTheVisitorSignedOut()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();

        using var registration = await SendAccountRequest(client, "register", Email, Password);
        using var currentAccount = await client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.NoContent, registration.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, currentAccount.StatusCode);
    }

    [Fact]
    public async Task ARegisteredVisitorCanSignInAndReadTheirAccountAndForecast()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        using var registration = await SendAccountRequest(client, "register", Email, Password);
        registration.EnsureSuccessStatusCode();

        using var signIn = await SendAccountRequest(client, "sign-in", Email.ToUpperInvariant(), Password);

        Assert.Equal(HttpStatusCode.OK, signIn.StatusCode);
        Assert.Equal(Email, (await signIn.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("email").GetString());
        Assert.Contains(signIn.Headers.GetValues("Set-Cookie"), cookie =>
            cookie.Contains("; secure", StringComparison.OrdinalIgnoreCase) &&
            cookie.Contains("; httponly", StringComparison.OrdinalIgnoreCase));
        var account = await client.GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal(Email, account.GetProperty("email").GetString());
        var forecast = await client.GetFromJsonAsync<JsonElement>("/weatherforecast");
        Assert.Equal(5, forecast.GetArrayLength());
        Assert.True(forecast[0].TryGetProperty("temperatureC", out _));
    }

    [Fact]
    public async Task SigningOutRequiresATokenForTheSignedInAccountAndClearsItsSession()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        using var registration = await SendAccountRequest(client, "register", Email, Password);
        registration.EnsureSuccessStatusCode();
        var anonymousToken = await GetRequestToken(client);
        using var signIn = await PostAccountRequest(client, "sign-in", anonymousToken, new { email = Email, password = Password });
        signIn.EnsureSuccessStatusCode();

        using var missingTokenSignOut = await PostAccountRequest(client, "sign-out", token: null);
        using var staleTokenSignOut = await PostAccountRequest(client, "sign-out", anonymousToken);
        Assert.Equal(HttpStatusCode.BadRequest, missingTokenSignOut.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, staleTokenSignOut.StatusCode);
        using var currentAccount = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, currentAccount.StatusCode);

        using var signOut = await PostAccountRequest(client, "sign-out", await GetRequestToken(client));
        Assert.Equal(HttpStatusCode.NoContent, signOut.StatusCode);
        using var accountAfterSignOut = await client.GetAsync("/api/auth/me");
        using var forecastAfterSignOut = await client.GetAsync("/weatherforecast");
        Assert.Equal(HttpStatusCode.Unauthorized, accountAfterSignOut.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, forecastAfterSignOut.StatusCode);
    }

    [Fact]
    public async Task RegisteringAnExistingEmailReturnsOneEmailError()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        using var registration = await SendAccountRequest(client, "register", Email, Password);
        registration.EnsureSuccessStatusCode();

        using var duplicate = await SendAccountRequest(client, "register", Email.ToUpperInvariant(), Password);

        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        var problem = await duplicate.Content.ReadFromJsonAsync<JsonElement>();
        var messages = problem.GetProperty("errors").GetProperty("Email").EnumerateArray();
        Assert.Equal("An account already exists with this email address.", Assert.Single(messages).GetString());
    }

    [Theory]
    [InlineData("invalid-email", Password, "Email")]
    [InlineData(Email, "short", "Password")]
    public async Task RegistrationReturnsErrorsForInvalidFields(string email, string password, string field)
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();

        using var response = await SendAccountRequest(client, "register", email, password);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.NotEmpty(problem.GetProperty("errors").GetProperty(field).EnumerateArray());
    }

    [Fact]
    public async Task AnIncorrectPasswordReturnsAnErrorWithoutCreatingASession()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        using var registration = await SendAccountRequest(client, "register", Email, Password);
        registration.EnsureSuccessStatusCode();

        using var response = await SendAccountRequest(client, "sign-in", Email, "incorrect");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Sign-in failed", problem.GetProperty("title").GetString());
        using var currentAccount = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, currentAccount.StatusCode);
    }

    [Fact]
    public async Task RepeatedFailedSignInsTemporarilyLockTheAccount()
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        using var registration = await SendAccountRequest(client, "register", Email, Password);
        registration.EnsureSuccessStatusCode();

        for (var attempt = 0; attempt < 5; attempt++)
        {
            using var failedSignIn = await SendAccountRequest(client, "sign-in", Email, "incorrect");
            Assert.Equal(HttpStatusCode.Unauthorized, failedSignIn.StatusCode);
        }

        using var lockedSignIn = await SendAccountRequest(client, "sign-in", Email, Password);
        Assert.Equal(HttpStatusCode.Unauthorized, lockedSignIn.StatusCode);
    }

    [Theory]
    [InlineData("register", null)]
    [InlineData("register", "invalid-token")]
    [InlineData("sign-in", null)]
    [InlineData("sign-in", "invalid-token")]
    public async Task PublicAccountActionsRejectMissingOrInvalidAntiforgeryTokens(string action, string? token)
    {
        await using var app = new AccountApiFactory();
        using var client = app.CreateBrowser();
        await GetRequestToken(client);

        using var response = await PostAccountRequest(client, action, token, new { email = Email, password = Password });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static async Task<HttpResponseMessage> SendAccountRequest(
        HttpClient client, string action, string email, string password)
        => await PostAccountRequest(client, action, await GetRequestToken(client), new { email, password });

    private static async Task<string> GetRequestToken(HttpClient client)
    {
        var token = await client.GetFromJsonAsync<JsonElement>("/api/auth/token");
        return Assert.IsType<string>(token.GetProperty("requestToken").GetString());
    }

    private static async Task<HttpResponseMessage> PostAccountRequest(
        HttpClient client, string action, string? token, object? credentials = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/auth/{action}");
        if (token is not null)
        {
            request.Headers.Add("X-CSRF-TOKEN", token);
        }
        if (credentials is not null)
        {
            request.Content = JsonContent.Create(credentials);
        }
        return await client.SendAsync(request);
    }
}
