using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using PosErp.Infrastructure.Data.Identity;

namespace PosErp.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly UserManager<AppUser> _userManager;
    private readonly IPasswordHasher<AppUser> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthController(
        UserManager<AppUser> userManager,
        IPasswordHasher<AppUser> passwordHasher,
        IConfiguration configuration)
    {
        _userManager = userManager;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null)
        {
            // Hash jetable : même coût qu'une vérification de mot de passe, pour ne pas
            // révéler par le temps de réponse qu'aucun compte n'existe.
            _passwordHasher.HashPassword(new AppUser(), request.Password);
            return Unauthorized(new { message = "Identifiants invalides." });
        }

        if (!await _userManager.CheckPasswordAsync(user, request.Password))
        {
            return Unauthorized(new { message = "Identifiants invalides." });
        }

        if (!user.IsActive)
        {
            return Unauthorized(new { message = "Identifiants invalides." });
        }

        var roles = (await _userManager.GetRolesAsync(user)).ToList();
        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(ExpirationMinutes());

        return Ok(new LoginResponse(
            CreateToken(user, roles, expiresAt),
            expiresAt,
            new UserDto(user.Id, user.Email ?? string.Empty, user.FullName, roles)));
    }

    private string CreateToken(AppUser user, IReadOnlyCollection<string> roles, DateTimeOffset expiresAt)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
        };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: expiresAt.UtcDateTime,
            signingCredentials: new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private int ExpirationMinutes() =>
        int.TryParse(_configuration["Jwt:ExpirationMinutes"], out var minutes) && minutes > 0
            ? minutes
            : 60;
}

public sealed record LoginRequest([Required] string Email, [Required] string Password);

public sealed record LoginResponse(string Token, DateTimeOffset ExpiresAt, UserDto User);

public sealed record UserDto(Guid Id, string Email, string FullName, IReadOnlyList<string> Roles);
