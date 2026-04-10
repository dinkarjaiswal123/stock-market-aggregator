declare module 'sentiment' {
  interface SentimentAnalysisResult {
    score: number;
    comparative: number;
    tokens: string[];
    words: string[];
    negative: string[];
    positive: string[];
  }

  class Sentiment {
    analyze(text: string): SentimentAnalysisResult;
  }

  export = Sentiment;
}
