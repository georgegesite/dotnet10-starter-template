using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace dotnet10_starter.Server.Controllers;

[ApiController]
[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/auth")]
public class AccountController(
    UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn, IAntiforgery antiforgery) : ControllerBase
{
    private const int SqliteUniqueConstraint = 2067;

    [AllowAnonymous]
    [HttpGet("token")]
    public IActionResult Token()
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new { tokens.RequestToken });
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register(AccountCredentials credentials)
    {
        var user = new IdentityUser { UserName = credentials.Email, Email = credentials.Email };
        IdentityResult result;
        try
        {
            result = await users.CreateAsync(user, credentials.Password);
        }
        catch (DbUpdateException exception) when (exception.InnerException is
            SqliteException { SqliteExtendedErrorCode: SqliteUniqueConstraint })
        {
            // Concurrent registrations can both pass Identity validation before the unique index is checked.
            return DuplicateEmail();
        }

        if (result.Succeeded)
        {
            return NoContent();
        }

        foreach (var error in result.Errors)
        {
            if (error.Code is nameof(IdentityErrorDescriber.DuplicateEmail) or nameof(IdentityErrorDescriber.DuplicateUserName))
            {
                return DuplicateEmail();
            }

            var field = error.Code.StartsWith("Password", StringComparison.Ordinal)
                ? nameof(AccountCredentials.Password)
                : nameof(AccountCredentials.Email);
            ModelState.AddModelError(field, error.Description);
        }
        return ValidationProblem(ModelState);
    }

    private IActionResult DuplicateEmail()
    {
        ModelState.AddModelError(nameof(AccountCredentials.Email), "An account already exists with this email address.");
        return ValidationProblem(ModelState);
    }

    [HttpGet("me")]
    public async Task<IActionResult> CurrentAccount()
    {
        var user = await users.GetUserAsync(User);
        return user is null ? Unauthorized() : Ok(new { user.Email });
    }

    [AllowAnonymous]
    [HttpPost("sign-in")]
    public async Task<IActionResult> SignIn(AccountCredentials credentials)
    {
        var user = await users.FindByEmailAsync(credentials.Email);
        if (user is not null)
        {
            var result = await signIn.PasswordSignInAsync(
                user, credentials.Password, isPersistent: false, lockoutOnFailure: true);
            if (result.Succeeded)
            {
                return Ok(new { user.Email });
            }
        }

        return Problem(
            statusCode: StatusCodes.Status401Unauthorized,
            title: "Sign-in failed",
            detail: "Check your email and password. If you have tried several times, wait a few minutes before trying again.");
    }

    [HttpPost("sign-out")]
    public async Task<IActionResult> SignOutAccount()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }
}

public record AccountCredentials(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(1024)] string Password);
