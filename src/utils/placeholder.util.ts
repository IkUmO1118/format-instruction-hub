import { BenchmarkDataset } from '../entities/saas/BenchmarkDataset';
import { Prompt } from '../entities/saas/Prompt';

export class PlaceholderUtil {
  // ${formatInstruction}を置換
  static replacePlaceholder(
    template: string,
    formatInstruction: string
  ): string {
    return template.replace('${formatInstruction}', formatInstruction);
  }

  // プレースホルダーが含まれているかチェック
  static hasPlaceholder(template: string): boolean {
    return template.includes('${formatInstruction}');
  }

  // プロンプトとベンチマークアイテムを組み合わせて最終的なプロンプトを生成
  static generateFinalPrompt(
    datasetItem: BenchmarkDataset,
    prompt: Prompt
  ): string {
    return this.replacePlaceholder(
      datasetItem.input_text,
      prompt.formatInstruction
    );
  }
}
