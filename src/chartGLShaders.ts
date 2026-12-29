export const VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec4 a_color;
uniform vec2 u_resolution;
uniform mediump float u_size;
varying vec4 v_color;

void main() {
  vec2 clip = a_position / u_resolution * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = u_size;
  v_color = a_color;
}
`;

export const FRAGMENT_SHADER = `
precision mediump float;
uniform mediump float u_size;
uniform float u_opacity;
varying vec4 v_color;

void main() {
  float coverage = 1.0;
  if (u_size > 0.0) {
    float radius = length(gl_PointCoord - vec2(0.5));
    coverage = 1.0 - smoothstep(0.5 - 1.0 / u_size, 0.5, radius);
  }
  float alpha = v_color.a * coverage * u_opacity;
  gl_FragColor = vec4(v_color.rgb * alpha, alpha);
}
`;
