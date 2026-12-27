import { BackSide, Color, FrontSide, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SphereGeometry, Vector3, type WebGLRenderer } from "three";

/** What shiny metal mirrors: the dark, the sun, and the light from the planet below. */
export function createMirror(renderer: WebGLRenderer, sun: Vector3, planet: Color, isWeak: boolean) {
  const room = new Scene();
  const add = (radius: number, colour: Color, at: Vector3, isInside = false) => {
    const ball = new Mesh(new SphereGeometry(radius, 32, 16), new MeshBasicMaterial({ color: colour, side: isInside ? BackSide : FrontSide }));
    ball.position.copy(at);
    room.add(ball);
  };
  add(20, new Color("#05070c"), new Vector3(), true);
  add(4, new Color(44, 40, 34), sun.clone().multiplyScalar(17));
  add(14, planet, new Vector3(5, -22, 3));
  // The Milky Way is weak, but dark metal shows it as a soft stripe.
  add(7, new Color(0.05, 0.065, 0.1), new Vector3(14, 6, -14));
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, isWeak ? 0 : 0.02, 0.1, 100, { size: isWeak ? 64 : 256 });
  maker.dispose();
  room.traverse((thing) => {
    if (!(thing instanceof Mesh)) return;
    thing.geometry.dispose();
    thing.material.dispose();
  });
  return texture;
}
