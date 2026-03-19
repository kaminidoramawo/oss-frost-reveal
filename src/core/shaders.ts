export const vertexShader = `
attribute vec2 position;
attribute vec2 texcoord;
varying vec2 vUv;

void main() {
  vUv = texcoord;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

export const fragmentShader = `
precision mediump float;

varying vec2 vUv;

uniform sampler2D uCondensation;
uniform sampler2D uMask;
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform float uFrostOpacity;
uniform float uGlobalOpacity;

void main() {
  // Mask: 1.0 = unrevealed (frosted), 0.0 = revealed (clear)
  float mask = texture2D(uMask, vUv).r;

  // Background gradient (clear state)
  vec3 clearBg = mix(uPrimaryColor, uSecondaryColor, vUv.y);

  // Frosted background (white overlay)
  vec3 frostedBg = mix(clearBg, vec3(1.0), uFrostOpacity);

  // Mix based on mask
  vec3 base = mix(clearBg, frostedBg, mask);

  // Condensation texture (multiply blend, masked)
  vec4 condensation = texture2D(uCondensation, vUv);
  vec3 multiplied = base * condensation.rgb;
  base = mix(base, multiplied, condensation.a * mask);

  gl_FragColor = vec4(base, uGlobalOpacity);
}
`;
