/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as http from "../http.js";
import type * as legacyImport from "../legacyImport.js";
import type * as legacyOwners from "../legacyOwners.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_google from "../lib/google.js";
import type * as lib_redirects from "../lib/redirects.js";
import type * as lib_testLogin from "../lib/testLogin.js";
import type * as warranties from "../warranties.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  http: typeof http;
  legacyImport: typeof legacyImport;
  legacyOwners: typeof legacyOwners;
  "lib/access": typeof lib_access;
  "lib/google": typeof lib_google;
  "lib/redirects": typeof lib_redirects;
  "lib/testLogin": typeof lib_testLogin;
  warranties: typeof warranties;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
