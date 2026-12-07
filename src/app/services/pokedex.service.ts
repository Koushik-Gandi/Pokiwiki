import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { EMPTY, Observable, expand, map, reduce, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pokemon } from '../models/pokemon.model';

export interface PokemonPage {
  content: Pokemon[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PokemonGeneration {
  generation: number;
  name: string;
  count: number;
}

export interface PokemonQuery {
  generation?: number;
  search?: string;
  type?: string;
  page?: number;
  size?: number;
}

interface LocalPokemonDatabase {
  PokemonList: {
    Generations: Record<string, Pokemon[]>;
  };
}

@Injectable({
  providedIn: 'root'
})
export class PokedexService {
  private readonly apiUrl = `${environment.apiBaseUrl}/`;

  constructor(private readonly http: HttpClient) {}

  fetchPokemonList(query: PokemonQuery = {}): Observable<PokemonPage> {
    if (environment.useLocalPokemonData) {
      return this.fetchLocalPokemon().pipe(
        map((pokemon) => {
          const search = query.search?.trim().toLowerCase();
          const type = query.type?.toLowerCase();
          const filteredPokemon = pokemon.filter((entry) =>
            (query.generation === undefined || entry.generation === query.generation) &&
            (!search || entry.name.toLowerCase().includes(search) || entry.index.toString().includes(search)) &&
            (!type || entry.type.some((entryType) => entryType.toLowerCase() === type))
          );
          const page = query.page ?? 0;
          const size = query.size ?? 20;
          const start = page * size;
          const totalElements = filteredPokemon.length;

          return {
            content: filteredPokemon.slice(start, start + size),
            page,
            size,
            totalElements,
            totalPages: Math.ceil(totalElements / size)
          };
        })
      );
    }

    let params = new HttpParams();
    if (query.generation !== undefined) {
      params = params.set('generation', query.generation);
    }
    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.type) {
      params = params.set('type', query.type);
    }
    if (query.page !== undefined) {
      params = params.set('page', query.page);
    }
    if (query.size !== undefined) {
      params = params.set('size', query.size);
    }

    return this.http.get<PokemonPage>(`${this.apiUrl}fetch-pokemon`, { params });
  }

  fetchAllPokemon(pageSize = 100): Observable<Pokemon[]> {
    if (environment.useLocalPokemonData) {
      return this.fetchLocalPokemon();
    }

    return this.fetchPokemonList({ page: 0, size: pageSize }).pipe(
      expand((response) =>
        response.page + 1 < response.totalPages
          ? this.fetchPokemonList({ page: response.page + 1, size: pageSize })
          : EMPTY
      ),
      map((response) => response.content),
      reduce((pokemon, page) => pokemon.concat(page), [] as Pokemon[])
    );
  }

  fetchByID(id: number): Observable<Pokemon | null> {
    if (environment.useLocalPokemonData) {
      return this.fetchLocalPokemon().pipe(
        map((pokemon) => pokemon.find((entry) => entry.index === id) ?? null)
      );
    }

    return this.http.get<Pokemon>(`${this.apiUrl}fetch-pokemon-by-id/${id}`);
  }

  fetchGenerations(): Observable<PokemonGeneration[]> {
    if (environment.useLocalPokemonData) {
      return this.fetchLocalPokemon().pipe(
        map((pokemon) => {
          const counts = new Map<number, number>();
          pokemon.forEach((entry) => {
            if (entry.generation !== undefined) {
              counts.set(entry.generation, (counts.get(entry.generation) ?? 0) + 1);
            }
          });
          return Array.from(counts, ([generation, count]) => ({
            generation,
            name: `Gen${generation}`,
            count
          }));
        })
      );
    }

    return this.http.get<PokemonGeneration[]>(`${this.apiUrl}generations`);
  }

  fetchTypes(): Observable<string[]> {
    if (environment.useLocalPokemonData) {
      return this.fetchLocalPokemon().pipe(
        map((pokemon) => Array.from(new Set(
          pokemon.reduce((types, entry) => types.concat(entry.type), [] as string[])
        )))
      );
    }

    return this.http.get<string[]>(`${this.apiUrl}types`);
  }

  createPokemon(pokemon: Pokemon): Observable<Pokemon> {
    if (environment.useLocalPokemonData) {
      return throwError(() => new Error('The bundled Pokémon data is read-only.'));
    }

    return this.http.post<Pokemon>(`${this.apiUrl}create-pokemon`, pokemon);
  }

  updatePokemon(id: number, pokemon: Pokemon): Observable<Pokemon> {
    if (environment.useLocalPokemonData) {
      return throwError(() => new Error('The bundled Pokémon data is read-only.'));
    }

    return this.http.put<Pokemon>(`${this.apiUrl}update-pokemon/${id}`, pokemon);
  }

  deletePokemon(id: number): Observable<void> {
    if (environment.useLocalPokemonData) {
      return throwError(() => new Error('The bundled Pokémon data is read-only.'));
    }

    return this.http.delete<void>(`${this.apiUrl}delete-pokemon/${id}`);
  }

  private fetchLocalPokemon(): Observable<Pokemon[]> {
    return this.http.get<LocalPokemonDatabase>(environment.pokemonDataUrl).pipe(
      map((database) =>
        Object.keys(database.PokemonList.Generations).reduce((allPokemon, name) => {
          const generation = Number(name.replace('Gen', ''));
          const pokemon = database.PokemonList.Generations[name];
          return allPokemon.concat(pokemon.map((entry) => ({ ...entry, generation })));
        }, [] as Pokemon[])
      )
    );
  }
}
