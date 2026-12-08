using System.Security.Claims;
using System.Text;
using backend.Data;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHttpClient<UpstreamMovieSource>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Host=localhost;Port=5432;Database=pray4movies;Username=pray4movies;Password=pray4movies";
builder.Services.AddDbContext<ApplicationDbContext>(options => options.UseNpgsql(connectionString));

builder.Services.AddIdentityCore<ApplicationUser>(options =>
{
    options.Password.RequiredLength = 8;
    options.Password.RequireDigit = true;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = true;
    options.Password.RequireNonAlphanumeric = false;
    options.User.RequireUniqueEmail = true;
})
.AddRoles<IdentityRole<Guid>>()
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddSignInManager()
.AddDefaultTokenProviders();

var jwtKey = builder.Configuration["Jwt:Key"] ?? "development-only-key-change-before-production-32-chars";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "pray4movies",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "pray4movies-client",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>()
            ?? new[] { "http://localhost:5173", "http://127.0.0.1:5173" };
        policy.WithOrigins(origins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddScoped<AuthService>();

var app = builder.Build();

app.UseCors("FrontendPolicy");
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/movies", async (UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetLatestMoviesAsync()));

app.MapGet("/api/movies/latest", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetLatestMoviesAsync(page ?? 1)));

app.MapGet("/api/movies/trending", async (UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetTrendingMoviesAsync()));

app.MapGet("/api/categories", async (UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetCategoriesAsync()));

app.MapGet("/api/countries", async (UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetCountriesAsync()));

app.MapGet("/api/movies/category/{slug}", async (string slug, int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByCategoryAsync(slug, page ?? 1)));

app.MapGet("/api/movies/country/{slug}", async (string slug, int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByCountryAsync(slug, page ?? 1)));

app.MapGet("/api/movies/phim-bo", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByTypeAsync("phim-bo", page ?? 1)));

app.MapGet("/api/movies/phim-le", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByTypeAsync("phim-le", page ?? 1)));

app.MapGet("/api/movies/tv-shows", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByTypeAsync("tv-shows", page ?? 1)));

app.MapGet("/api/movies/hoat-hinh", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByTypeAsync("hoat-hinh", page ?? 1)));

app.MapGet("/api/movies/phim-chieu-rap", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.GetMoviesByTypeAsync("phim-chieu-rap", page ?? 1)));

app.MapGet("/api/movies/search", async (string? keyword, int? page, int? limit, UpstreamMovieSource upstreamMovieSource) =>
    TypedResults.Ok(await upstreamMovieSource.SearchMoviesAsync(keyword ?? string.Empty, page ?? 1, limit ?? 24)));

app.MapGet("/api/movies/{slug}", async Task<Results<Ok<MovieDetailDto>, NotFound>> (string slug, UpstreamMovieSource upstreamMovieSource) =>
{
    var movie = await upstreamMovieSource.GetMovieDetailAsync(slug);
    return movie is null ? TypedResults.NotFound() : TypedResults.Ok(movie);
});

var account = app.MapGroup("/api/account");

account.MapPost("/register", async (RegisterRequest request, UserManager<ApplicationUser> users, AuthService auth, HttpContext http) =>
{
    var email = request.Email.Trim().ToLowerInvariant();
    if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(request.Password))
        return Results.BadRequest(new { message = "Email and password are required." });

    var existing = await users.FindByEmailAsync(email);
    if (existing is not null)
        return Results.Conflict(new { message = "An account with this email already exists." });

    var user = new ApplicationUser
    {
        Id = Guid.NewGuid(),
        UserName = email,
        Email = email,
        DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? email.Split('@')[0] : request.DisplayName.Trim(),
        EmailConfirmed = false,
    };
    var result = await users.CreateAsync(user, request.Password);
    if (!result.Succeeded)
        return Results.BadRequest(new { message = "Account could not be created.", errors = result.Errors.Select(error => error.Description) });

    return Results.Ok(await auth.CreateTokensAsync(user, http));
});

account.MapPost("/login", async (LoginRequest request, UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn, AuthService auth, HttpContext http) =>
{
    var email = request.Email.Trim().ToLowerInvariant();
    var user = await users.FindByEmailAsync(email);
    if (user is null)
        return Results.Unauthorized();

    var valid = await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
    if (!valid.Succeeded)
        return Results.Unauthorized();

    return Results.Ok(await auth.CreateTokensAsync(user, http));
});

account.MapPost("/refresh", async (RefreshRequest request, AuthService auth, HttpContext http) =>
{
    var response = await auth.RefreshAsync(request.RefreshToken, http);
    return response is null ? Results.Unauthorized() : Results.Ok(response);
});

account.MapPost("/logout", async (RefreshRequest request, AuthService auth) =>
{
    await auth.RevokeAsync(request.RefreshToken);
    return Results.NoContent();
});

account.MapGet("/me", async (ClaimsPrincipal principal, UserManager<ApplicationUser> users) =>
{
    var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    if (!Guid.TryParse(userId, out var id)) return Results.Unauthorized();
    var user = await users.FindByIdAsync(id.ToString());
    return user is null ? Results.Unauthorized() : Results.Ok(AuthService.ToUserDto(user));
}).RequireAuthorization();

account.MapPut("/profile", async (UpdateProfileRequest request, ClaimsPrincipal principal, UserManager<ApplicationUser> users) =>
{
    var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    if (!Guid.TryParse(userId, out var id)) return Results.Unauthorized();
    var user = await users.FindByIdAsync(id.ToString());
    if (user is null) return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(request.DisplayName)) return Results.BadRequest(new { message = "Display name is required." });

    user.DisplayName = request.DisplayName.Trim();
    var result = await users.UpdateAsync(user);
    return result.Succeeded
        ? Results.Ok(AuthService.ToUserDto(user))
        : Results.BadRequest(new { message = "Profile could not be updated.", errors = result.Errors.Select(error => error.Description) });
}).RequireAuthorization();

account.MapPut("/password", async (ChangePasswordRequest request, ClaimsPrincipal principal, UserManager<ApplicationUser> users) =>
{
    var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    if (!Guid.TryParse(userId, out var id)) return Results.Unauthorized();
    var user = await users.FindByIdAsync(id.ToString());
    if (user is null) return Results.Unauthorized();

    var result = await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
    return result.Succeeded
        ? Results.Ok(new { message = "Password updated." })
        : Results.BadRequest(new { message = "Password could not be updated.", errors = result.Errors.Select(error => error.Description) });
}).RequireAuthorization();

account.MapGet("/export", async (ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    if (!Guid.TryParse(userId, out var id)) return Results.Unauthorized();

    var user = await db.Users.FindAsync(id);
    if (user is null) return Results.Unauthorized();
    var favorites = await db.FavoriteMovies.Where(item => item.UserId == id).ToListAsync();
    var history = await db.WatchHistoryEntries.Where(item => item.UserId == id).ToListAsync();
    var comments = await db.MovieComments.Where(item => item.UserId == id).ToListAsync();
    return Results.Ok(new
    {
        user.Id,
        user.Email,
        user.DisplayName,
        user.CreatedAt,
        Favorites = favorites,
        WatchHistory = history,
        Comments = comments,
    });
}).RequireAuthorization();

account.MapDelete("", async (ClaimsPrincipal principal, UserManager<ApplicationUser> users, ApplicationDbContext db, AuthService auth) =>
{
    var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    if (!Guid.TryParse(userId, out var id)) return Results.Unauthorized();
    var user = await users.FindByIdAsync(id.ToString());
    if (user is null) return Results.Unauthorized();

    await auth.RevokeAllAsync(id);
    var result = await users.DeleteAsync(user);
    return result.Succeeded ? Results.NoContent() : Results.BadRequest(new { message = "Account could not be deleted." });
}).RequireAuthorization();

var favorites = app.MapGroup("/api/account/favorites").RequireAuthorization();

favorites.MapGet("", async (ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var items = await db.FavoriteMovies.Where(item => item.UserId == userId.Value)
        .OrderByDescending(item => item.CreatedAt).ToListAsync();
    return Results.Ok(items.Select(item => new FavoriteDto(item.Id, item.MovieSlug, item.MovieTitle, item.PosterUrl, item.CreatedAt)));
});

favorites.MapPut("/{movieSlug}", async (string movieSlug, FavoriteRequest request, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var slug = Uri.UnescapeDataString(movieSlug);
    var existing = await db.FavoriteMovies.FirstOrDefaultAsync(item => item.UserId == userId.Value && item.MovieSlug == slug);
    if (existing is not null)
        return Results.Ok(new FavoriteDto(existing.Id, existing.MovieSlug, existing.MovieTitle, existing.PosterUrl, existing.CreatedAt));

    var favorite = new FavoriteMovie
    {
        Id = Guid.NewGuid(),
        UserId = userId.Value,
        MovieSlug = slug,
        MovieTitle = request.MovieTitle,
        PosterUrl = request.PosterUrl,
    };
    db.FavoriteMovies.Add(favorite);
    await db.SaveChangesAsync();
    return Results.Ok(new FavoriteDto(favorite.Id, favorite.MovieSlug, favorite.MovieTitle, favorite.PosterUrl, favorite.CreatedAt));
});

favorites.MapDelete("/{movieSlug}", async (string movieSlug, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var slug = Uri.UnescapeDataString(movieSlug);
    var existing = await db.FavoriteMovies.FirstOrDefaultAsync(item => item.UserId == userId.Value && item.MovieSlug == slug);
    if (existing is not null)
    {
        db.FavoriteMovies.Remove(existing);
        await db.SaveChangesAsync();
    }
    return Results.NoContent();
});

favorites.MapGet("/{movieSlug}", async (string movieSlug, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var slug = Uri.UnescapeDataString(movieSlug);
    var exists = await db.FavoriteMovies.AnyAsync(item => item.UserId == userId.Value && item.MovieSlug == slug);
    return Results.Ok(new { exists });
});

var history = app.MapGroup("/api/account/history").RequireAuthorization();

history.MapGet("", async (ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var items = await db.WatchHistoryEntries.Where(item => item.UserId == userId.Value)
        .OrderByDescending(item => item.UpdatedAt).Take(100).ToListAsync();
    return Results.Ok(items.Select(item => new WatchHistoryDto(item.Id, item.MovieSlug, item.MovieTitle, item.PosterUrl, item.EpisodeSlug, item.EpisodeName, item.UpdatedAt)));
});

history.MapPut("", async (WatchHistoryRequest request, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var slug = request.MovieSlug.Trim();
    if (string.IsNullOrWhiteSpace(slug)) return Results.BadRequest(new { message = "Movie slug is required." });

    var entry = await db.WatchHistoryEntries.FirstOrDefaultAsync(item => item.UserId == userId.Value && item.MovieSlug == slug);
    if (entry is null)
    {
        entry = new WatchHistoryEntry { Id = Guid.NewGuid(), UserId = userId.Value, MovieSlug = slug };
        db.WatchHistoryEntries.Add(entry);
    }
    entry.MovieTitle = request.MovieTitle;
    entry.PosterUrl = request.PosterUrl;
    entry.EpisodeSlug = request.EpisodeSlug;
    entry.EpisodeName = request.EpisodeName;
    entry.UpdatedAt = DateTimeOffset.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(new WatchHistoryDto(entry.Id, entry.MovieSlug, entry.MovieTitle, entry.PosterUrl, entry.EpisodeSlug, entry.EpisodeName, entry.UpdatedAt));
});

var movieComments = app.MapGroup("/api/movies/{movieSlug}/comments");

movieComments.MapGet("", async (string movieSlug, int? page, int? pageSize, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var slug = Uri.UnescapeDataString(movieSlug).Trim();
    var currentPage = Math.Max(1, page ?? 1);
    var size = Math.Clamp(pageSize ?? 20, 1, 50);

    var query = db.MovieComments
        .Include(comment => comment.User)
        .Where(comment => comment.MovieSlug == slug && comment.ParentCommentId == null);
    var totalItems = await query.CountAsync();
    var comments = await query
        .OrderByDescending(comment => comment.CreatedAt)
        .Skip((currentPage - 1) * size)
        .Take(size)
        .ToListAsync();

    var commentIds = comments.Select(comment => comment.Id).ToList();
    var replyCounts = await db.MovieComments
        .Where(comment => comment.ParentCommentId != null && commentIds.Contains(comment.ParentCommentId.Value))
        .GroupBy(comment => comment.ParentCommentId)
        .Select(group => new { ParentId = group.Key, Count = group.Count() })
        .ToDictionaryAsync(item => item.ParentId!.Value, item => item.Count);

    var userId = GetUserId(principal);
    var items = comments.Select(comment => ToCommentDto(comment, userId, replyCounts.GetValueOrDefault(comment.Id))).ToList();
    var totalPages = Math.Max(1, (int)Math.Ceiling(totalItems / (double)size));
    return Results.Ok(new PagedCommentsDto(items, currentPage, size, totalItems, totalPages));
});

movieComments.MapGet("/{commentId}/replies", async (string movieSlug, Guid commentId, int? page, int? pageSize, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var slug = Uri.UnescapeDataString(movieSlug).Trim();
    var currentPage = Math.Max(1, page ?? 1);
    var size = Math.Clamp(pageSize ?? 20, 1, 50);

    var parent = await db.MovieComments.AsNoTracking()
        .FirstOrDefaultAsync(comment => comment.Id == commentId && comment.MovieSlug == slug && comment.ParentCommentId == null);
    if (parent is null) return Results.NotFound();

    var query = db.MovieComments.Include(comment => comment.User)
        .Where(comment => comment.ParentCommentId == commentId && comment.MovieSlug == slug);
    var totalItems = await query.CountAsync();
    var replies = await query.OrderBy(comment => comment.CreatedAt)
        .Skip((currentPage - 1) * size)
        .Take(size)
        .ToListAsync();

    var userId = GetUserId(principal);
    var items = replies.Select(comment => ToCommentDto(comment, userId, 0)).ToList();
    var totalPages = Math.Max(1, (int)Math.Ceiling(totalItems / (double)size));
    return Results.Ok(new PagedCommentsDto(items, currentPage, size, totalItems, totalPages));
});

movieComments.MapPost("", async (string movieSlug, CreateCommentRequest request, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();

    var content = NormalizeComment(request.Content);
    if (content.Length is < 1 or > 2000)
        return Results.BadRequest(new { message = "Nội dung bình luận phải từ 1 đến 2000 ký tự." });

    var slug = Uri.UnescapeDataString(movieSlug).Trim();
    if (request.ParentCommentId.HasValue)
    {
        var parent = await db.MovieComments.FirstOrDefaultAsync(comment =>
            comment.Id == request.ParentCommentId.Value && comment.MovieSlug == slug && comment.ParentCommentId == null);
        if (parent is null) return Results.BadRequest(new { message = "Bình luận được trả lời không tồn tại." });
    }

    var user = await db.Users.FirstOrDefaultAsync(item => item.Id == userId.Value);
    if (user is null) return Results.Unauthorized();

    var comment = new MovieComment
    {
        Id = Guid.NewGuid(),
        UserId = userId.Value,
        MovieSlug = slug,
        MovieTitle = request.MovieTitle?.Trim(),
        ParentCommentId = request.ParentCommentId,
        Content = content,
    };
    db.MovieComments.Add(comment);
    await db.SaveChangesAsync();

    comment.User = user;
    return Results.Created($"/api/movies/{Uri.EscapeDataString(slug)}/comments/{comment.Id}", ToCommentDto(comment, userId, 0));
}).RequireAuthorization();

var accountComments = app.MapGroup("/api/account/comments").RequireAuthorization();

accountComments.MapGet("", async (int? page, int? pageSize, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var currentPage = Math.Max(1, page ?? 1);
    var size = Math.Clamp(pageSize ?? 20, 1, 50);

    var query = db.MovieComments.Include(comment => comment.User)
        .Where(comment => comment.UserId == userId.Value);
    var totalItems = await query.CountAsync();
    var comments = await query.OrderByDescending(comment => comment.CreatedAt)
        .Skip((currentPage - 1) * size)
        .Take(size)
        .ToListAsync();

    var items = comments.Select(comment => ToCommentDto(comment, userId, 0)).ToList();
    var totalPages = Math.Max(1, (int)Math.Ceiling(totalItems / (double)size));
    return Results.Ok(new PagedCommentsDto(items, currentPage, size, totalItems, totalPages));
});

accountComments.MapPut("/{commentId}", async (Guid commentId, UpdateCommentRequest request, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();
    var content = NormalizeComment(request.Content);
    if (content.Length is < 1 or > 2000)
        return Results.BadRequest(new { message = "Nội dung bình luận phải từ 1 đến 2000 ký tự." });

    var comment = await db.MovieComments.Include(item => item.User).FirstOrDefaultAsync(item => item.Id == commentId);
    if (comment is null) return Results.NotFound();
    if (comment.UserId != userId.Value) return Results.Forbid();

    comment.Content = content;
    comment.UpdatedAt = DateTimeOffset.UtcNow;
    await db.SaveChangesAsync();
    return Results.Ok(ToCommentDto(comment, userId, 0));
});

accountComments.MapDelete("/{commentId}", async (Guid commentId, ClaimsPrincipal principal, ApplicationDbContext db) =>
{
    var userId = GetUserId(principal);
    if (userId is null) return Results.Unauthorized();

    var comment = await db.MovieComments.FirstOrDefaultAsync(item => item.Id == commentId);
    if (comment is null) return Results.NotFound();
    if (comment.UserId != userId.Value) return Results.Forbid();

    if (await db.MovieComments.AnyAsync(item => item.ParentCommentId == commentId))
    {
        comment.Content = "Bình luận đã bị xóa.";
        comment.IsDeleted = true;
        comment.UpdatedAt = DateTimeOffset.UtcNow;
    }
    else
    {
        db.MovieComments.Remove(comment);
    }
    await db.SaveChangesAsync();
    return Results.NoContent();
});

if (!app.Environment.IsEnvironment("Testing"))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await db.Database.MigrateAsync();
}

app.Run();

static CommentDto ToCommentDto(MovieComment comment, Guid? currentUserId, int replyCount) =>
    new(
        comment.Id,
        comment.UserId,
        comment.IsDeleted ? "Người dùng đã xóa" : comment.User.DisplayName,
        comment.MovieSlug,
        comment.MovieTitle,
        comment.ParentCommentId,
        comment.Content,
        comment.CreatedAt,
        comment.UpdatedAt,
        comment.IsDeleted,
        currentUserId == comment.UserId,
        replyCount);

static string NormalizeComment(string? content) =>
    string.Join(' ', (content ?? string.Empty).Trim().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

static Guid? GetUserId(ClaimsPrincipal principal)
{
    var value = principal.FindFirstValue(ClaimTypes.NameIdentifier);
    return Guid.TryParse(value, out var id) ? id : null;
}
