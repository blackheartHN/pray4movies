using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddHttpClient<UpstreamMovieSource>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("FrontendPolicy");
app.UseHttpsRedirection();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/movies", async (UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetLatestMoviesAsync();
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/latest", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetLatestMoviesAsync(page ?? 1);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/trending", async (UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetTrendingMoviesAsync();
    return TypedResults.Ok(movies);
});

app.MapGet("/api/categories", async (UpstreamMovieSource upstreamMovieSource) =>
{
    var categories = await upstreamMovieSource.GetCategoriesAsync();
    return TypedResults.Ok(categories);
});

app.MapGet("/api/countries", async (UpstreamMovieSource upstreamMovieSource) =>
{
    var countries = await upstreamMovieSource.GetCountriesAsync();
    return TypedResults.Ok(countries);
});

app.MapGet("/api/movies/category/{slug}", async (string slug, int? page, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetMoviesByCategoryAsync(slug, page ?? 1);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/country/{slug}", async (string slug, int? page, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetMoviesByCountryAsync(slug, page ?? 1);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/phim-bo", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetMoviesByTypeAsync("phim-bo", page ?? 1);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/phim-le", async (int? page, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetMoviesByTypeAsync("phim-le", page ?? 1);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/search", async (string? keyword, int? page, int? limit, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.SearchMoviesAsync(keyword ?? string.Empty, page ?? 1, limit ?? 24);
    return TypedResults.Ok(movies);
});

app.MapGet("/api/movies/{slug}", async Task<Results<Ok<MovieDetailDto>, NotFound>> (string slug, UpstreamMovieSource upstreamMovieSource) =>
{
    var movie = await upstreamMovieSource.GetMovieDetailAsync(slug);
    return movie is null
        ? TypedResults.NotFound()
        : TypedResults.Ok(movie);
});

app.Run();
