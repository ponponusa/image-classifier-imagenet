/**
 * 画像分析リポジトリ
 *
 * @description 画像分析データの CRUD 操作を提供
 */

import type { Kysely, Selectable } from 'kysely';
import type {
  Database,
  NewImageAnalysis,
  NewAnalysisMetadata,
  ImageAnalysisTable,
  AnalysisMetadataTable,
  ClassStatisticsView,
} from './types/database.js';

/**
 * ソート順序
 */
export type SortOrder = 'asc' | 'desc';

/**
 * 画像リスト取得オプション
 */
export interface ListImagesOptions {
  limit?: number;
  offset?: number;
  sortBy?: 'id' | 'analyzed_at' | 'confidence';
  order?: SortOrder;
}

/**
 * クラス別画像リスト取得オプション
 */
export interface ListImagesByClassOptions {
  className: string;
  limit?: number;
  offset?: number;
  sortBy?: 'id' | 'image_path' | 'confidence';
  order?: SortOrder;
}

/**
 * クラス統計リスト取得オプション
 */
export interface ListClassesOptions {
  sortBy?: 'class_name' | 'image_count' | 'avg_confidence';
  order?: SortOrder;
}

/**
 * 画像分析リポジトリクラス
 */
export class ImageAnalysisRepository {
  /**
   * コンストラクタ
   *
   * @param {Kysely<Database>} db データベースインスタンス
   */
  constructor(private db: Kysely<Database>) {}

  /**
   * 画像分析結果を挿入
   *
   * @param {NewImageAnalysis} data 挿入するデータ
   * @returns {Promise<number>} 挿入されたレコードのID
   */
  async insert(data: NewImageAnalysis): Promise<number> {
    const result = await this.db
      .insertInto('image_analysis')
      .values(data)
      .executeTakeFirstOrThrow();

    return Number(result.insertId);
  }

  /**
   * IDで画像分析結果を取得
   *
   * @param {number} id 画像ID
   * @returns {Promise<Selectable<ImageAnalysisTable> | undefined>} 画像分析結果
   */
  async findById(id: number): Promise<Selectable<ImageAnalysisTable> | undefined> {
    return await this.db
      .selectFrom('image_analysis')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
  }

  /**
   * 画像リストを取得
   *
   * @param {ListImagesOptions} options リスト取得オプション
   * @returns {Promise<Selectable<ImageAnalysisTable>[]>} 画像リスト
   */
  async list(options: ListImagesOptions = {}): Promise<Selectable<ImageAnalysisTable>[]> {
    const { limit = 10, offset = 0, sortBy = 'id', order = 'asc' } = options;

    let query = this.db.selectFrom('image_analysis').selectAll();

    query = query.orderBy(sortBy, order);

    if (limit > 0) {
      query = query.limit(limit);
    }

    if (offset > 0) {
      query = query.offset(offset);
    }

    return await query.execute();
  }

  /**
   * 画像の総数を取得
   *
   * @returns {Promise<number>} 画像の総数
   */
  async count(): Promise<number> {
    const result = await this.db
      .selectFrom('image_analysis')
      .select((eb) => eb.fn.count<number>('id').as('count'))
      .executeTakeFirstOrThrow();

    return Number(result.count);
  }

  /**
   * クラス別画像リストを取得
   *
   * @param {ListImagesByClassOptions} options リスト取得オプション
   * @returns {Promise<Selectable<ImageAnalysisTable>[]>} 画像リスト
   */
  async listByClass(options: ListImagesByClassOptions): Promise<Selectable<ImageAnalysisTable>[]> {
    const { className, limit = 10, offset = 0, sortBy = 'id', order = 'asc' } = options;

    let query = this.db
      .selectFrom('image_analysis')
      .selectAll()
      .where('predicted_class', '=', className);

    query = query.orderBy(sortBy, order);

    if (limit > 0) {
      query = query.limit(limit);
    }

    if (offset > 0) {
      query = query.offset(offset);
    }

    return await query.execute();
  }

  /**
   * クラス別の画像数を取得
   *
   * @param {string} className クラス名
   * @returns {Promise<number>} 画像数
   */
  async countByClass(className: string): Promise<number> {
    const result = await this.db
      .selectFrom('image_analysis')
      .select((eb) => eb.fn.count<number>('id').as('count'))
      .where('predicted_class', '=', className)
      .executeTakeFirstOrThrow();

    return Number(result.count);
  }

  /**
   * クラス統計のリストを取得
   *
   * @param {ListClassesOptions} options リスト取得オプション
   * @returns {Promise<ClassStatisticsView[]>} クラス統計リスト
   */
  async listClasses(options: ListClassesOptions = {}): Promise<ClassStatisticsView[]> {
    const { sortBy = 'class_name', order = 'asc' } = options;

    return await this.db
      .selectFrom('class_statistics')
      .selectAll()
      .orderBy(sortBy, order)
      .execute();
  }

  /**
   * IDで画像分析結果を削除
   *
   * @param {number} id 画像ID
   * @returns {Promise<void>}
   */
  async delete(id: number): Promise<void> {
    await this.db.deleteFrom('image_analysis').where('id', '=', id).execute();
  }

  /**
   * すべての画像分析結果を削除
   *
   * @returns {Promise<void>}
   */
  async deleteAll(): Promise<void> {
    await this.db.deleteFrom('image_analysis').execute();
  }

  /**
   * 分析メタデータを挿入
   *
   * @param {NewAnalysisMetadata} data 挿入するメタデータ
   * @returns {Promise<number>} 挿入されたレコードのID
   */
  async insertMetadata(data: NewAnalysisMetadata): Promise<number> {
    const result = await this.db
      .insertInto('analysis_metadata')
      .values(data)
      .executeTakeFirstOrThrow();

    return Number(result.insertId);
  }

  /**
   * 画像分析IDに紐づくメタデータを取得
   *
   * @param {number} imageAnalysisId 画像分析ID
   * @returns {Promise<Selectable<AnalysisMetadataTable> | undefined>} メタデータ
   */
  async findMetadataByImageAnalysisId(
    imageAnalysisId: number
  ): Promise<Selectable<AnalysisMetadataTable> | undefined> {
    return await this.db
      .selectFrom('analysis_metadata')
      .selectAll()
      .where('image_analysis_id', '=', imageAnalysisId)
      .executeTakeFirst();
  }

  /**
   * 画像分析結果とメタデータを結合して取得
   *
   * @param {number} id 画像分析ID
   * @returns {Promise<{image: Selectable<ImageAnalysisTable>, metadata: Selectable<AnalysisMetadataTable>} | undefined>}
   */
  async findByIdWithMetadata(
    id: number
  ): Promise<
    | { image: Selectable<ImageAnalysisTable>; metadata: Selectable<AnalysisMetadataTable> }
    | undefined
  > {
    const image = await this.findById(id);
    if (!image) return undefined;

    const metadata = await this.findMetadataByImageAnalysisId(id);
    if (!metadata) return undefined;

    return { image, metadata };
  }

  /**
   * AI分析ログを取得（課題モード用）
   *
   * @param {ListImagesOptions} options リスト取得オプション
   * @returns {Promise<Selectable<AiAnalysisLogTable>[]>} AI分析ログリスト
   */
  async listAiAnalysisLog(
    options: ListImagesOptions = {}
  ): Promise<Selectable<import('./types/database.js').AiAnalysisLogTable>[]> {
    const { limit = 10, offset = 0, sortBy = 'id', order = 'desc' } = options;

    let query = this.db.selectFrom('ai_analysis_log').selectAll();

    // ソート（ai_analysis_logテーブルの有効なカラムのみ）
    // analyzed_atはimage_analysisテーブルのカラムなので、idにフォールバック
    type AiLogColumn = keyof import('./types/database.js').AiAnalysisLogTable;
    const validSortBy: AiLogColumn = sortBy === 'analyzed_at' ? 'id' : (sortBy as AiLogColumn);
    query = query.orderBy(validSortBy, order);

    // ページネーション
    query = query.limit(limit).offset(offset);

    return await query.execute();
  }

  /**
   * AI分析ログの件数を取得
   *
   * @returns {Promise<number>} AI分析ログの総数
   */
  async countAiAnalysisLog(): Promise<number> {
    const result = await this.db
      .selectFrom('ai_analysis_log')
      .select(({ fn }) => fn.count<number>('id').as('count'))
      .executeTakeFirst();

    return result?.count || 0;
  }
}

/**
 * グローバルなリポジトリインスタンス
 */
let globalRepository: ImageAnalysisRepository | null = null;

/**
 * グローバルなリポジトリインスタンスを取得
 *
 * @description シングルトンパターンでリポジトリを管理
 * @param {Kysely<Database>} db データベースインスタンス（省略時はデフォルトDB）
 * @returns {ImageAnalysisRepository} リポジトリインスタンス
 */
export async function getRepository(db?: Kysely<Database>): Promise<ImageAnalysisRepository> {
  if (!globalRepository) {
    // dbが指定されていない場合はデフォルトのDBを取得
    const { getDatabase } = await import('./database.js');
    const database = db || getDatabase();
    globalRepository = new ImageAnalysisRepository(database);
  }
  return globalRepository;
}

/**
 * グローバルなリポジトリインスタンスをリセット
 *
 * @returns {void}
 */
export function resetRepository(): void {
  globalRepository = null;
}
