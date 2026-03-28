import { ObjectId } from 'mongodb';

import { DateRangeValue } from '../../db/documents';
import { mongo } from '../../db/mongo';
import { ArticleResponse } from '../articles/articles.schema';
import { TopicSummary } from './summaries.schema';

const STOP_WORDS = new Set([
  'a',
  'about',
  'after',
  'all',
  'and',
  'are',
  'as',
  'at',
  'be',
  'been',
  'but',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'into',
  'is',
  'it',
  'its',
  'more',
  'new',
  'not',
  'of',
  'on',
  'or',
  'that',
  'the',
  'their',
  'this',
  'to',
  'was',
  'with'
]);

function getTopEntries(record: Record<string, number>, limit: number) {
  return Object.entries(record)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

function buildOverview(topic: string, articleCount: number, topThemes: string[], topSources: string[]) {
  const themeText =
    topThemes.length > 0 ? topThemes.slice(0, 3).join(', ') : 'performance shifts and market context';
  const sourceText =
    topSources.length > 0 ? topSources.slice(0, 2).join(' and ') : 'a range of publishers';

  return `Across the top ${articleCount} articles on ${topic}, coverage is mainly focused on ${themeText}. The strongest concentration of reporting comes from ${sourceText}, giving a broad snapshot of the latest developments.`;
}

function buildSourceHighlights(topSources: string[], articleCount: number) {
  if (topSources.length === 0) {
    return ['Coverage is spread across multiple publishers.'];
  }

  return [
    `This summary draws from ${articleCount} article pages or article previews.`,
    `The main source mix includes ${topSources.slice(0, 3).join(', ')}.`
  ];
}

function buildRisks(topThemes: string[]) {
  if (topThemes.length === 0) {
    return ['Some articles may be inaccessible or offer limited detail.'];
  }

  return [
    `Watch how coverage around ${topThemes[0]} changes over the next few days.`,
    'Some publishers may emphasize different angles, so the summary should be read as a snapshot.'
  ];
}

function buildTakeaways(articles: ArticleResponse[], topThemes: string[], topSources: string[]) {
  const takeaways: string[] = [];

  if (topThemes.length > 0) {
    takeaways.push(`The most repeated themes are ${topThemes.slice(0, 3).join(', ')}.`);
  }

  if (topSources.length > 0) {
    takeaways.push(`The leading sources in this set are ${topSources.slice(0, 3).join(', ')}.`);
  }

  const earliest = [...articles].sort(
    (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
  )[0];
  const latest = [...articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  )[0];

  if (latest) {
    takeaways.push(`The newest article in this batch is "${latest.title}".`);
  }

  if (earliest && earliest.id !== latest?.id) {
    takeaways.push(`The time span in the current view begins with "${earliest.title}".`);
  }

  return takeaways.slice(0, 4);
}

function buildStorySummary(
  topic: string,
  articles: ArticleResponse[],
  topThemes: string[],
  topSources: string[]
) {
  const latest = [...articles].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  )[0];
  const earliest = [...articles].sort(
    (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
  )[0];

  const themeText =
    topThemes.length > 0
      ? topThemes.slice(0, 3).join(', ')
      : 'new developments and changing market signals';
  const sourceText =
    topSources.length > 0 ? topSources.slice(0, 2).join(' and ') : 'several publishers';
  const latestTitle = latest?.title ?? 'the latest report in this set';
  const earliestTitle = earliest?.title ?? 'earlier reporting';

  return `Here is the simple story from the latest ${articles.length} articles about ${topic}: the conversation is mostly moving around ${themeText}. Much of the coverage is being driven by ${sourceText}. The newest angle in this set comes from "${latestTitle}", while the broader story started with pieces like "${earliestTitle}". Overall, the topic is being covered as an active and still-developing story rather than a single isolated event.`;
}

function extractKeywordFrequency(articles: ArticleResponse[]) {
  const counts: Record<string, number> = {};
  const text = articles
    .map((article) => `${article.title} ${article.description ?? ''}`)
    .join(' ')
    .toLowerCase();

  const tokens = text.match(/[a-z]{4,}/g) ?? [];

  for (const token of tokens) {
    if (STOP_WORDS.has(token)) {
      continue;
    }

    counts[token] = (counts[token] ?? 0) + 1;
  }

  return getTopEntries(counts, 6).map(([label, value]) => ({
    label,
    value
  }));
}

function buildSourceDistribution(articles: ArticleResponse[]) {
  const counts: Record<string, number> = {};

  for (const article of articles) {
    counts[article.sourceName] = (counts[article.sourceName] ?? 0) + 1;
  }

  return getTopEntries(counts, 5).map(([label, value]) => ({
    label,
    value
  }));
}

function buildArticlesByDay(articles: ArticleResponse[], dateRange: DateRangeValue) {
  const counts: Record<string, number> = {};

  for (const article of articles) {
    const day = article.publishedAt.slice(0, 10);
    counts[day] = (counts[day] ?? 0) + 1;
  }

  const start = new Date(dateRange.from);
  const end = new Date(dateRange.to);
  const days: { date: string; count: number }[] = [];

  for (
    const cursor = new Date(start);
    cursor.getTime() <= end.getTime();
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  ) {
    const day = cursor.toISOString().slice(0, 10);
    days.push({
      date: day,
      count: counts[day] ?? 0
    });
  }

  return days;
}

export class SummariesService {
  generateSummary(input: {
    topic: string;
    articles: ArticleResponse[];
    dateRange: DateRangeValue;
    requestedArticleLimit?: number;
    analyzedArticleCount?: number;
    inaccessibleArticleCount?: number;
    summaryMode?: 'ai' | 'fallback';
    sourceHighlights?: string[];
    risksToWatch?: string[];
    analyzedArticles?: {
      articleId: string;
      title: string;
      articleUrl: string;
      sourceName: string;
    }[];
    aiContent?: Partial<
      Pick<
        TopicSummary,
        'overview' | 'storySummary' | 'keyTakeaways' | 'topThemes' | 'sourceHighlights' | 'risksToWatch'
      >
    >;
  }): TopicSummary {
    const topArticles = input.articles.slice(0, 10);
    const keywordFrequency = extractKeywordFrequency(topArticles);
    const computedThemes = keywordFrequency.slice(0, 4).map((item) => item.label);
    const topThemes = input.aiContent?.topThemes?.length ? input.aiContent.topThemes : computedThemes;
    const sourceDistribution = buildSourceDistribution(topArticles);
    const topSources = sourceDistribution.map((item) => item.label);

    return {
      topic: input.topic,
      articleCount: topArticles.length,
      requestedArticleLimit: input.requestedArticleLimit ?? 3,
      analyzedArticleCount: input.analyzedArticleCount ?? topArticles.length,
      inaccessibleArticleCount: input.inaccessibleArticleCount ?? 0,
      overview:
        input.aiContent?.overview ?? buildOverview(input.topic, topArticles.length, topThemes, topSources),
      storySummary:
        input.aiContent?.storySummary ??
        buildStorySummary(input.topic, topArticles, topThemes, topSources),
      keyTakeaways:
        input.aiContent?.keyTakeaways?.length
          ? input.aiContent.keyTakeaways
          : buildTakeaways(topArticles, topThemes, topSources),
      topThemes,
      sourceDistribution,
      keywordFrequency,
      articlesByDay: buildArticlesByDay(topArticles, input.dateRange),
      summaryMode: input.summaryMode ?? 'fallback',
      sourceHighlights:
        input.aiContent?.sourceHighlights?.length
          ? input.aiContent.sourceHighlights
          : input.sourceHighlights ?? buildSourceHighlights(topSources, input.analyzedArticleCount ?? topArticles.length),
      risksToWatch:
        input.aiContent?.risksToWatch?.length
          ? input.aiContent.risksToWatch
          : input.risksToWatch ?? buildRisks(topThemes),
      analyzedArticles:
        input.analyzedArticles?.map((article) => ({
          articleId: new ObjectId(article.articleId).toHexString(),
          title: article.title,
          articleUrl: article.articleUrl,
          sourceName: article.sourceName
        })) ?? []
    };
  }

  async saveSummary(searchId: string, summary: TopicSummary): Promise<TopicSummary> {
    const now = new Date();

    await mongo.summaries.updateOne(
      { searchId: new ObjectId(searchId) },
      {
        $set: {
          searchId: new ObjectId(searchId),
          topic: summary.topic,
          articleCount: summary.articleCount,
          requestedArticleLimit: summary.requestedArticleLimit,
          analyzedArticleCount: summary.analyzedArticleCount,
          inaccessibleArticleCount: summary.inaccessibleArticleCount,
          overview: summary.overview,
          storySummary: summary.storySummary,
          keyTakeaways: summary.keyTakeaways,
          topThemes: summary.topThemes,
          sourceDistribution: summary.sourceDistribution,
          keywordFrequency: summary.keywordFrequency,
          articlesByDay: summary.articlesByDay,
          summaryMode: summary.summaryMode,
          sourceHighlights: summary.sourceHighlights,
          risksToWatch: summary.risksToWatch,
          analyzedArticles: summary.analyzedArticles.map((article) => ({
            articleId: new ObjectId(article.articleId),
            title: article.title,
            articleUrl: article.articleUrl,
            sourceName: article.sourceName
          })),
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now
        }
      },
      { upsert: true }
    );

    return summary;
  }
}

export const summariesService = new SummariesService();
