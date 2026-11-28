import { isRouteErrorResponse, useRouteError } from "react-router";

function getRouteErrorMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${error.status} ${error.statusText}`;
  }

  return "Something went wrong.";
}

export function RouteError() {
  const error = useRouteError();

  return (
    <main className="min-h-svh">
      <p>{getRouteErrorMessage(error)}</p>
    </main>
  );
}
