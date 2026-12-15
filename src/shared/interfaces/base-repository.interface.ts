export interface FindOptions {
  include?: Record<string, boolean | object>;
}

export interface IBaseRepository<TEntity> {
  findById(id: string, options?: FindOptions): Promise<TEntity | null>;
  save(entity: TEntity): Promise<TEntity>;
  delete(id: string): Promise<void>;
}
