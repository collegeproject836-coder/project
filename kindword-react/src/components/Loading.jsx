export function Loading({ offline }) {
  return (
    <section className="band loading" role="status">
      {offline ? (
        <>
          <h1>Cannot reach Kindword</h1>
          <p>Check your internet connection. This page will continue by itself.</p>
        </>
      ) : (
        <p>Loading...</p>
      )}
    </section>
  )
}
