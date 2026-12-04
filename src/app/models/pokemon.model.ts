export interface PokemonBaseStats {
  HP: number;
  Attack: number;
  Defense: number;
  'Sp. Attack': number;
  'Sp. Defense': number;
  Speed: number;
}

export class Pokemon {
  index!: number;
  name!: string;
  generation?: number;
  type!: string[];
  evolution!: string;
  description!: string;
  abilities?: string[];
  baseStats?: PokemonBaseStats;
  imagePath!: string;
}

export class Generations {
  generation1?: Pokemon[];
  generation2?: Pokemon[];
  generation3?: Pokemon[]; 
}