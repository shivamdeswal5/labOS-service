export class ListPanelsQuery {
  constructor(
    public readonly labId: string,
    /** Whether the reader sets prices, and so may see what a test costs the lab. */
    public readonly canSeeCost: boolean,
    public readonly category?: string,
  ) {}
}
