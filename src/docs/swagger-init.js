/* global SwaggerUIBundle */

// The session lives in an HttpOnly cookie set by POST /auth/login, so the page
// offers no way to type a token: no Authorize button, and the lock on a
// protected operation is a closed padlock that is not a button.
function SessionCookieAuth() {
  return {
    wrapComponents: {
      authorizeBtn: () => () => null,
      authorizeOperationBtn: (_Original, system) => () => {
        const { createElement } = system.React;
        const LockIcon = system.getComponent("LockAuthOperationIcon", true);
        return createElement(
          "span",
          {
            className: "authorization__btn",
            role: "img",
            "aria-label": "requires a session: log in with POST /auth/login",
          },
          createElement(LockIcon, { className: "locked" }),
        );
      },
    },
  };
}

SwaggerUIBundle({
  url: "/docs/openapi.yaml",
  dom_id: "#swagger-ui",
  deepLinking: true,
  // Without this, Swagger UI loads a badge from validator.swagger.io on any
  // host other than localhost.
  validatorUrl: null,
  plugins: [SessionCookieAuth],
});
