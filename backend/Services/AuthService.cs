using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace backend.Services;

public sealed class AuthService(
    ApplicationDbContext db,
    IConfiguration configuration)
{
    public async Task<AuthResponse> CreateTokensAsync(ApplicationUser user, HttpContext httpContext, bool isRefreshSession = false)
    {
        var jwtSettings = configuration.GetSection("Jwt");
        var key = jwtSettings["Key"] ?? throw new InvalidOperationException("JWT signing key is not configured.");
        var issuer = jwtSettings["Issuer"] ?? "pray4movies";
        var audience = jwtSettings["Audience"] ?? "pray4movies-client";
        var accessMinutes = int.TryParse(jwtSettings["AccessTokenMinutes"], out var parsedMinutes) ? parsedMinutes : 15;

        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(accessMinutes);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.DisplayName),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
        };

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);
        var accessToken = new JwtSecurityTokenHandler().WriteToken(token);

        if (isRefreshSession)
            return new AuthResponse(ToUserDto(user), accessToken, string.Empty, expiresAt);

        var refreshToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        var refreshDays = int.TryParse(jwtSettings["RefreshTokenDays"], out var parsedDays) ? parsedDays : 30;
        var session = new RefreshSession
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = HashRefreshToken(refreshToken),
            ExpiresAt = DateTimeOffset.UtcNow.AddDays(refreshDays),
            IpAddress = httpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = httpContext.Request.Headers.UserAgent.ToString(),
        };
        db.RefreshSessions.Add(session);
        await db.SaveChangesAsync();

        return new AuthResponse(ToUserDto(user), accessToken, refreshToken, expiresAt);
    }

    public async Task<AuthResponse?> RefreshAsync(string refreshToken, HttpContext httpContext)
    {
        var tokenHash = HashRefreshToken(refreshToken);
        var session = await db.RefreshSessions
            .Include(item => item.User)
            .FirstOrDefaultAsync(item => item.TokenHash == tokenHash);

        if (session is null || session.RevokedAt.HasValue || session.ExpiresAt <= DateTimeOffset.UtcNow)
            return null;

        var now = DateTimeOffset.UtcNow;
        session.RevokedAt = now;

        var newRefreshToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        var jwtSettings = configuration.GetSection("Jwt");
        var refreshDays = int.TryParse(jwtSettings["RefreshTokenDays"], out var parsedDays) ? parsedDays : 30;
        var replacement = new RefreshSession
        {
            Id = Guid.NewGuid(),
            UserId = session.UserId,
            TokenHash = HashRefreshToken(newRefreshToken),
            ExpiresAt = now.AddDays(refreshDays),
            IpAddress = httpContext.Connection.RemoteIpAddress?.ToString(),
            UserAgent = httpContext.Request.Headers.UserAgent.ToString(),
        };
        session.ReplacedBySessionId = replacement.Id;
        db.RefreshSessions.Add(replacement);
        await db.SaveChangesAsync();

        var response = await CreateTokensAsync(session.User, httpContext, true);
        return response with { RefreshToken = newRefreshToken };
    }

    public async Task<bool> RevokeAllAsync(Guid userId)
    {
        var activeSessions = await db.RefreshSessions
            .Where(session => session.UserId == userId && session.RevokedAt == null)
            .ToListAsync();
        foreach (var session in activeSessions)
            session.RevokedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RevokeAsync(string refreshToken)
    {
        var tokenHash = HashRefreshToken(refreshToken);
        var session = await db.RefreshSessions.FirstOrDefaultAsync(item => item.TokenHash == tokenHash);
        if (session is null || session.RevokedAt.HasValue) return false;
        session.RevokedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();
        return true;
    }

    public static AuthUserDto ToUserDto(ApplicationUser user) =>
        new(user.Id, user.Email ?? string.Empty, user.DisplayName);

    private static string HashRefreshToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
