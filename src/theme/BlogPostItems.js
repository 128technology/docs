import React from 'react';
import {matchPath, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import BlogPostItems from '@theme-original/BlogPostItems';

export default function BlogPostItemsWrapper(props) {
  const kbUrl = useBaseUrl('/kb');
  const rssUrl = useBaseUrl('/kb/rss.xml');
  const {pathname} = useLocation();
  const isKbLandingPage = matchPath(pathname, {path: kbUrl, exact: true});

  return (
    <>
      {isKbLandingPage && (
        <p>
          <strong>Subscribe:</strong> Copy the{' '}
          <a href={rssUrl}>Knowledge Base RSS feed URL</a> and add it to your
          feed reader to follow new articles.
        </p>
      )}
      <BlogPostItems {...props} />
    </>
  );
}
