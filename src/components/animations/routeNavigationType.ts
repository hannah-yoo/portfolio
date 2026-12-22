import { createContext } from "react";
import { NavigationType } from "react-router-dom";

/**
 * The router's navigation type (PUSH / REPLACE / POP) for the current page.
 * `<Routes location={…}>` wraps the matched route in a scoped
 * LocationContext that always reports POP, so `useNavigationType()` inside a
 * page cannot tell a click apart from the back button. The app reads the real
 * value at router level and shares it through this context.
 */
export const RouteNavigationTypeContext = createContext<NavigationType>(NavigationType.Pop);
