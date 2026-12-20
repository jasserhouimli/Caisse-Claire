using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PosErp.Domain.Identity;
using PosErp.Infrastructure.Data.Identity;

namespace PosErp.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = RoleNames.Admin)]
public sealed class UsersController : ControllerBase
{
    private readonly UserManager<AppUser> _userManager;
    private readonly RoleManager<AppRole> _roleManager;

    public UsersController(UserManager<AppUser> userManager, RoleManager<AppRole> roleManager)
    {
        _userManager = userManager;
        _roleManager = roleManager;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AccountDto>>> List()
    {
        var users = await _userManager.Users.OrderBy(user => user.Email).ToListAsync();
        var accounts = new List<AccountDto>(users.Count);
        foreach (var user in users)
        {
            accounts.Add(await ToDtoAsync(user));
        }

        return Ok(accounts);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AccountDto>> GetById(Guid id)
    {
        var user = await _userManager.FindByIdAsync(id.ToString());
        return user is null ? NotFound() : Ok(await ToDtoAsync(user));
    }

    [HttpPost]
    public async Task<ActionResult<AccountDto>> Create(CreateUserRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FullName))
        {
            return BadRequest(new { message = "Le nom complet est obligatoire." });
        }

        var role = string.IsNullOrWhiteSpace(request.Role) ? RoleNames.Caissier : request.Role.Trim();
        if (!RoleNames.All.Contains(role, StringComparer.Ordinal))
        {
            return BadRequest(new
            {
                message = $"Rôle inconnu : '{role}'. Rôles acceptés : {string.Join(", ", RoleNames.All)}.",
            });
        }

        var email = request.Email.Trim();
        if (await _userManager.FindByEmailAsync(email) is not null)
        {
            return Conflict(new { message = "Un compte utilise déjà cet email." });
        }

        if (!await _roleManager.RoleExistsAsync(role))
        {
            var roleResult = await _roleManager.CreateAsync(new AppRole { Name = role });
            if (!roleResult.Succeeded)
            {
                return IdentityErrors(roleResult);
            }
        }

        var user = new AppUser
        {
            UserName = email,
            Email = email,
            FullName = request.FullName.Trim(),
            IsActive = true,
        };

        var created = await _userManager.CreateAsync(user, request.Password);
        if (!created.Succeeded)
        {
            return created.Errors.Any(error => error.Code is "DuplicateEmail" or "DuplicateUserName")
                ? Conflict(new { message = "Un compte utilise déjà cet email." })
                : IdentityErrors(created);
        }

        var assigned = await _userManager.AddToRoleAsync(user, role);
        if (!assigned.Succeeded)
        {
            await _userManager.DeleteAsync(user);
            return IdentityErrors(assigned);
        }

        return CreatedAtAction(nameof(GetById), new { id = user.Id }, await ToDtoAsync(user));
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<AccountDto>> SetStatus(Guid id, SetStatusRequest request)
    {
        var isActive = request.IsActive!.Value;
        var user = await _userManager.FindByIdAsync(id.ToString());
        if (user is null)
        {
            return NotFound();
        }

        if (user.IsActive == isActive)
        {
            return Ok(await ToDtoAsync(user));
        }

        if (!isActive && user.Id == CurrentUserId())
        {
            return BadRequest(new { message = "Un administrateur ne peut pas désactiver son propre compte." });
        }

        if (!isActive && await IsLastActiveAdminAsync(user))
        {
            return BadRequest(new { message = "Impossible de désactiver le dernier administrateur actif." });
        }

        user.IsActive = isActive;
        var updated = await _userManager.UpdateAsync(user);
        return updated.Succeeded ? Ok(await ToDtoAsync(user)) : IdentityErrors(updated);
    }

    private async Task<bool> IsLastActiveAdminAsync(AppUser user)
    {
        if (!user.IsActive || !await _userManager.IsInRoleAsync(user, RoleNames.Admin))
        {
            return false;
        }

        var admins = await _userManager.GetUsersInRoleAsync(RoleNames.Admin);
        return admins.Count(admin => admin.IsActive && admin.Id != user.Id) == 0;
    }

    private Guid? CurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);
        return Guid.TryParse(value, out var id) ? id : null;
    }

    private async Task<AccountDto> ToDtoAsync(AppUser user)
    {
        var roles = (await _userManager.GetRolesAsync(user)).ToList();
        return new(user.Id, user.Email ?? string.Empty, user.FullName, roles, user.IsActive);
    }

    private ActionResult IdentityErrors(IdentityResult result)
    {
        foreach (var error in result.Errors)
        {
            var key = error.Code.StartsWith("Password", StringComparison.Ordinal) ? "password" : "user";
            ModelState.AddModelError(key, error.Description);
        }

        return ValidationProblem(ModelState);
    }
}

public sealed record CreateUserRequest(
    [Required, EmailAddress] string Email,
    [Required, StringLength(200, MinimumLength = 1)] string FullName,
    [Required] string Password,
    string? Role = null);

public sealed record SetStatusRequest([Required] bool? IsActive);

public sealed record AccountDto(
    Guid Id,
    string Email,
    string FullName,
    IReadOnlyList<string> Roles,
    bool IsActive);
