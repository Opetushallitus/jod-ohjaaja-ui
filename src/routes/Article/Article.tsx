import { useLoaderData } from 'react-router';

import { ContentView } from '@/components';

import { LoaderData } from './loader';

const Article = () => {
  const { data } = useLoaderData<LoaderData>();
  return <ContentView content={data} />;
};

export default Article;
