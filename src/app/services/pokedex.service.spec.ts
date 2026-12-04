import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Pokemon } from '../models/pokemon.model';
import { PokedexService } from './pokedex.service';

describe('PokedexService', () => {
  let service: PokedexService;
  let httpMock: HttpTestingController;
  const apiUrl = 'http://localhost:8080/api/v1';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(PokedexService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should fetch a filtered and paginated Pokémon list', () => {
    service.fetchPokemonList({ generation: 2, search: 'eevee', type: 'normal', page: 1, size: 10 }).subscribe();

    const request = httpMock.expectOne((req) => req.url === `${apiUrl}/fetch-pokemon`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('generation')).toBe('2');
    expect(request.request.params.get('search')).toBe('eevee');
    expect(request.request.params.get('type')).toBe('normal');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('10');
    request.flush({ content: [], page: 1, size: 10, totalElements: 0, totalPages: 0 });
  });

  it('should fetch every list page for the Pokédex screen', () => {
    const results: Pokemon[][] = [];
    service.fetchAllPokemon(2).subscribe((pokemon) => results.push(pokemon));

    const firstPage = httpMock.expectOne((req) => req.url === `${apiUrl}/fetch-pokemon` && req.params.get('page') === '0');
    firstPage.flush({
      content: [{ index: 1, name: 'Bulbasaur', generation: 1, type: ['Grass'] }],
      page: 0,
      size: 2,
      totalElements: 3,
      totalPages: 2
    });

    const secondPage = httpMock.expectOne((req) => req.url === `${apiUrl}/fetch-pokemon` && req.params.get('page') === '1');
    secondPage.flush({
      content: [{ index: 2, name: 'Ivysaur', generation: 1, type: ['Grass'] }],
      page: 1,
      size: 2,
      totalElements: 3,
      totalPages: 2
    });

    expect(results.length).toBe(1);
    expect(results[0].map((pokemon) => pokemon.index)).toEqual([1, 2]);
  });

  it('should call detail, lookup, create, update, and delete endpoints', () => {
    const pokemon = { index: 1, name: 'Bulbasaur', generation: 1, type: ['Grass'] } as Pokemon;

    service.fetchByID(1).subscribe();
    httpMock.expectOne(`${apiUrl}/fetch-pokemon-by-id/1`).flush(pokemon);

    service.fetchGenerations().subscribe();
    httpMock.expectOne(`${apiUrl}/generations`).flush([]);

    service.fetchTypes().subscribe();
    httpMock.expectOne(`${apiUrl}/types`).flush([]);

    service.createPokemon(pokemon).subscribe();
    const createRequest = httpMock.expectOne(`${apiUrl}/create-pokemon`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(pokemon);
    createRequest.flush(pokemon);

    service.updatePokemon(1, pokemon).subscribe();
    const updateRequest = httpMock.expectOne(`${apiUrl}/update-pokemon/1`);
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(pokemon);
    updateRequest.flush(pokemon);

    service.deletePokemon(1).subscribe();
    const deleteRequest = httpMock.expectOne(`${apiUrl}/delete-pokemon/1`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
  });
});
