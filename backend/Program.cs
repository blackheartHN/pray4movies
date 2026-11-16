using backend.Models;
using backend.Services;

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
    var movies = await upstreamMovieSource.GetMoviesAsync();
    return Results.Ok(movies);
});

app.MapGet("/api/movies/{id}", async (string id, UpstreamMovieSource upstreamMovieSource) =>
{
    var movies = await upstreamMovieSource.GetMoviesAsync();
    var movie = movies.FirstOrDefault(m => m.Id == id || m.Slug == id);
    return movie is null ? Results.NotFound() : Results.Ok(movie);
});

app.Run();
