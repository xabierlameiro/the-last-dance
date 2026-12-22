/**
 * @description `getStaticProps` of a page that needs no data.
 *
 * A page without one has no data file either. When a proxy exists the router asks for that file before
 * it navigates: Vercel answers an empty object, Amplify a 404, and on a 404 the router loads the whole
 * page again.
 */
export const getStaticProps = () => ({ props: {}, revalidate: 86400 });
