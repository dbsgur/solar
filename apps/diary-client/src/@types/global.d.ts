/** webpack DefinePlugin 으로 빌드 시점에 주입되는 상수 */
declare const __API_HOST__: string;
declare const __COMMIT_HASH__: string;

declare module '*.png' {
  const src: string;
  export default src;
}
declare module '*.jpg' {
  const src: string;
  export default src;
}
declare module '*.svg' {
  const src: string;
  export default src;
}
