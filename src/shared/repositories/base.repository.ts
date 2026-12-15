// src/shared/repositories/base.repository.ts

export abstract class BaseRepository<
  TEntity,
  TDelegate extends {
    findUnique: (...args: any[]) => Promise<TEntity | null>;
    update: (...args: any[]) => Promise<TEntity>;
    delete: (...args: any[]) => Promise<TEntity>;
  },
> {
  protected constructor(protected readonly delegate: TDelegate) {}

  async findById(id: string): Promise<TEntity | null> {
    return this.delegate.findUnique({ where: { id } });
  }

  async delete(id: string): Promise<void> {
    await this.delegate.delete({ where: { id } });
  }
}
