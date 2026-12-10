// hls.js no publica tipos para su versión ligera: son los mismos que los de la completa.
declare module "hls.js/light" {
  export * from "hls.js";
  export { default } from "hls.js";
}
