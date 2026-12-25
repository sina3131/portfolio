import { CustomBlending, type IUniform, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial } from "three";

/**
 * A flat sheet that always faces us. Its shader paints something that looks deep, for the price of
 * a few pixels. It gets "spot": the place on the sheet, from -1 to 1. Alpha hides what is behind,
 * and colour without alpha is light on top of it.
 */
export function createSheet(fragmentShader: string, uniforms: Record<string, IUniform>, order: number) {
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 spot;
      varying vec3 way;
      void main() {
        spot = position.xy;
        vec4 world = modelMatrix * vec4(position, 1.0);
        way = world.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `varying vec2 spot;\nvarying vec3 way;\n${fragmentShader}`,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), material);
  sheet.renderOrder = order;
  return sheet;
}
