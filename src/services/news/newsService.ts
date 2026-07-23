import apiClient from '../../lib/apiClient';

export interface NewsArticle {
  title: string;
  description: string;
  url: string;
  urlToImage: string;
  publishedAt: string;
  source: { name: string };
}

export const fetchNews = async (): Promise<NewsArticle[]> => {
  const response = await apiClient.get('/news');
  return response.data.articles || [];
};

// GDELT Live Events (keyless)
export const fetchGdeltEvents = async () => {
  const response = await fetch('https://api.gdeltproject.org/api/v2/doc/doc?query=Hormuz&mode=artlist&maxrecords=50&format=json');
  if (!response.ok) {
    throw new Error('Failed to fetch GDELT data');
  }
  const data = await response.json();
  return data.articles || [];
};
