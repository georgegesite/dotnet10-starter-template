using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace dotnet10_starter.Server.Data;

public class AccountsDbContext(DbContextOptions<AccountsDbContext> options)
    : IdentityUserContext<IdentityUser>(options);
