export class Pokemon {
  index!: number;
  name!: string;
  generation?: number;
  type!: string[];
  evolution!: string;
  description!: string;
  abilities?: string[];
  baseStats?: { [key: string]: number };
  imagePath!: string;
}

export class Generations {
  generation1?: Pokemon[];
  generation2?: Pokemon[];
  generation3?: Pokemon[]; 
}