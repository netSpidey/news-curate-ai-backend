import OpenAI from 'openai';

import { env } from '../config/env';
import { TopicSummary } from '../modules/summaries/summaries.schema';
import { ExtractedArticleContent } from './article-content.service';

const client = new OpenAI({
  apiKey: env.OPENAI_API_KEY
});

interface AiSummaryResult {
  overview: string;
  storySummary: string;
  keyTakeaways: string[];
  topThemes: string[];
  sourceHighlights: string[];
  risksToWatch: string[];
}

function stripCodeFence(text: string): string {
  return text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '').trim();
}

export class OpenAiSummaryService {
  async generateTopicSummary(input: {
    topic: string;
    extractedArticles: ExtractedArticleContent[];
    fallbackSummary: TopicSummary;
  }): Promise<AiSummaryResult> {
    const articleBlocks = input.extractedArticles
      .map(
        (item, index) =>
          `Article ${index + 1}\nTitle: ${item.article.title}\nSource: ${item.article.sourceName}\nURL: ${item.article.articleUrl}\nContent: ${item.extractedText}`
      )
      .join('\n\n');

    const prompt = [
      `You are summarizing news coverage about: ${input.topic}.`,
      'Read the article excerpts and produce a simple, trustworthy synthesis.',
      'Return valid JSON only with these fields:',
      'overview: string',
      'storySummary: string',
      'keyTakeaways: string[]',
      'topThemes: string[]',
      'sourceHighlights: string[]',
      'risksToWatch: string[]',
      'Requirements:',
      '- storySummary must be written in simple English for a general reader.',
      '- Avoid hype and avoid making up facts not supported by the excerpts.',
      '- Keep keyTakeaways to 3 or 4 items.',
      '- Keep topThemes to 3 or 4 short phrases.',
      '- Keep sourceHighlights to 2 or 3 short items.',
      '- Keep risksToWatch to 2 or 3 short items.',
      'Here are the article excerpts:',
      articleBlocks
    ].join('\n');

    const response = await client.responses.create({
      model: env.OPENAI_SUMMARY_MODEL,
      input: prompt
    });

    const outputText = response.output_text;
    if (!outputText) {
      throw new Error('OpenAI summary response was empty.');
    }

    const parsed = JSON.parse(stripCodeFence(outputText)) as Partial<AiSummaryResult>;

    if (
      !parsed.overview ||
      !parsed.storySummary ||
      !Array.isArray(parsed.keyTakeaways) ||
      !Array.isArray(parsed.topThemes)
    ) {
      throw new Error('OpenAI summary response was incomplete.');
    }

    return {
      overview: parsed.overview,
      storySummary: parsed.storySummary,
      keyTakeaways: parsed.keyTakeaways.slice(0, 4).map(String),
      topThemes: parsed.topThemes.slice(0, 4).map(String),
      sourceHighlights: Array.isArray(parsed.sourceHighlights)
        ? parsed.sourceHighlights.slice(0, 3).map(String)
        : input.fallbackSummary.sourceHighlights,
      risksToWatch: Array.isArray(parsed.risksToWatch)
        ? parsed.risksToWatch.slice(0, 3).map(String)
        : input.fallbackSummary.risksToWatch
    };
  }
}

export const openAiSummaryService = new OpenAiSummaryService();
