namespace backend.Models;

public sealed record MoviePageDto(MovieDto[] Items, int TotalItems, int CurrentPage, int TotalPages);
