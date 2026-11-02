declare module '@playwright/test' {
  export interface Locator {
    click(options?: Record<string, unknown>): Promise<void>;
    fill(value: string): Promise<void>;
    selectOption(value: string | string[]): Promise<string[]>;
    check(): Promise<void>;
    uncheck(): Promise<void>;
    focus(): Promise<void>;
    count(): Promise<number>;
    nth(index: number): Locator;
    first(): Locator;
    last(): Locator;
    locator(selector: string): Locator;
    getAttribute(name: string): Promise<string | null>;
    textContent(): Promise<string | null>;
    innerText(): Promise<string>;
    isVisible(): Promise<boolean>;
    boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null>;
    evaluate<R, Arg = void>(pageFunction: (element: HTMLElement, arg: Arg) => R | Promise<R>, arg?: Arg): Promise<R>;
    evaluateAll<R, Arg = void>(pageFunction: (elements: HTMLElement[], arg: Arg) => R | Promise<R>, arg?: Arg): Promise<R>;
    screenshot(options?: Record<string, unknown>): Promise<Buffer>;
  }

  export interface RouteRequest {
    url(): string;
    method(): string;
    headers(): Record<string, string>;
    postData(): string | null;
    postDataJSON<T = any>(): T;
  }

  export interface Route {
    request(): RouteRequest;
    fulfill(response: {
      status?: number;
      contentType?: string;
      headers?: Record<string, string>;
      body?: string | Buffer;
      json?: unknown;
    }): Promise<void>;
    continue(overrides?: Record<string, unknown>): Promise<void>;
    abort(errorCode?: string): Promise<void>;
  }

  export interface Keyboard {
    press(key: string): Promise<void>;
    type(text: string): Promise<void>;
  }

  export interface Page {
    goto(url: string, options?: Record<string, unknown>): Promise<unknown>;
    setContent(html: string, options?: Record<string, unknown>): Promise<void>;
    setViewportSize(viewportSize: { width: number; height: number }): Promise<void>;
    fill(selector: string, value: string, options?: Record<string, unknown>): Promise<void>;
    click(selector: string, options?: Record<string, unknown>): Promise<void>;
    selectOption(selector: string, values: string | string[], options?: Record<string, unknown>): Promise<string[]>;
    check(selector: string, options?: Record<string, unknown>): Promise<void>;
    uncheck(selector: string, options?: Record<string, unknown>): Promise<void>;
    locator(selector: string): Locator;
    getByRole(role: string, options?: Record<string, unknown>): Locator;
    getByText(text: string | RegExp, options?: Record<string, unknown>): Locator;
    getByLabel(text: string | RegExp, options?: Record<string, unknown>): Locator;
    getByPlaceholder(text: string | RegExp, options?: Record<string, unknown>): Locator;
    getByTestId(testId: string | RegExp): Locator;
    getAttribute(selector: string, name: string): Promise<string | null>;
    route(url: string | RegExp, handler: (route: Route) => Promise<unknown> | unknown): Promise<void>;
    evaluate<R>(pageFunction: () => R | Promise<R>): Promise<R>;
    evaluate<R, Arg>(pageFunction: (arg: Arg) => R | Promise<R>, arg: Arg): Promise<R>;
    waitForTimeout(timeout: number): Promise<void>;
    waitForSelector(selector: string, options?: Record<string, unknown>): Promise<unknown>;
    screenshot(options?: Record<string, unknown>): Promise<Buffer>;
    url(): string;
    title(): Promise<string>;
    keyboard: Keyboard;
  }

  export interface APIResponse {
    status(): number;
    ok(): boolean;
    json<T = any>(): Promise<T>;
    text(): Promise<string>;
    headers(): Record<string, string>;
  }

  export interface APIRequestContext {
    get(url: string, options?: Record<string, unknown>): Promise<APIResponse>;
    post(url: string, options?: Record<string, unknown>): Promise<APIResponse>;
    put(url: string, options?: Record<string, unknown>): Promise<APIResponse>;
    patch(url: string, options?: Record<string, unknown>): Promise<APIResponse>;
    delete(url: string, options?: Record<string, unknown>): Promise<APIResponse>;
  }

  export interface TestArgs {
    page: Page;
    request: APIRequestContext;
  }

  export interface TestFunction {
    (title: string, fn: (args: TestArgs) => Promise<void> | void): void;
    describe(title: string, fn: () => void): void;
    use(options: Record<string, unknown>): void;
    beforeEach(fn: (args: TestArgs) => Promise<void> | void): void;
    afterEach(fn: (args: TestArgs) => Promise<void> | void): void;
    skip(condition?: boolean, description?: string): void;
  }

  export const test: TestFunction;
  export function expect(actual: unknown, message?: string): any;
  export const devices: Record<string, Record<string, unknown>>;
  export function defineConfig<T extends Record<string, unknown>>(config: T): T;
}
